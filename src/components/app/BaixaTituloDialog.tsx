import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useSessionData } from "@/hooks/useSessionData";
import {
  calcularBaixa,
  centavosBaixa,
  formaBancaria,
  type AjustesBaixa,
} from "@/lib/baixa-ajustes";
import { formasPagamento, hojeISO, type FormaPagamento } from "@/lib/financeiro";
import { brl, dateBR } from "@/lib/format";
import { invalidarFinanceiro } from "@/lib/financeiro-query";
import { calcularLote, type TituloLote } from "@/lib/financeiro-fase2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Titulo = { id: string; saldo: number; forma?: string };
export type LinhaBaixaExtrato = {
  id: string;
  conta_id: string;
  data: string;
  valor: number;
  descricao: string;
};

/** Montado somente ao abrir: os rascunhos e a chave idempotente pertencem a esta operação. */
export function BaixaTituloDialog({
  tipo,
  titulo,
  lote,
  linha,
  onFechar,
}: {
  tipo: "pagar" | "receber";
  titulo?: Titulo;
  lote?: TituloLote[];
  linha?: LinhaBaixaExtrato;
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const { data: session } = useSessionData();
  const tenant = session?.profile?.tenant_id;
  const [chave] = useState(() => crypto.randomUUID());
  const [ajustesLote, setAjustesLote] = useState<Record<string, AjustesBaixa>>(() =>
    Object.fromEntries(
      (lote ?? []).map((t) => [
        t.id,
        { principal: t.saldo.toFixed(2), juros: "0", multa: "0", desconto: "0" },
      ]),
    ),
  );
  const [pedidoLote, setPedidoLote] = useState<
    Database["public"]["Functions"]["financeiro_baixar_lote"]["Args"] | null
  >(null);
  const [tituloId, setTituloId] = useState(titulo?.id ?? "");
  const [busca, setBusca] = useState("");
  const [ajustes, setAjustes] = useState<AjustesBaixa>({
    principal: (titulo?.saldo ?? Math.abs(linha?.valor ?? 0)).toFixed(2),
    juros: "0",
    multa: "0",
    desconto: "0",
  });
  const [forma, setForma] = useState<FormaPagamento>(
    formasPagamento.find((f) => f.value === titulo?.forma)?.value ?? "transferencia",
  );
  const [data, setData] = useState(linha?.data ?? hojeISO());
  const [banco, setBanco] = useState(linha?.conta_id ?? "");
  const [caixa, setCaixa] = useState("nao");
  const [obs, setObs] = useState("");
  const { data: bancos = [], isError: erroBancos } = useQuery({
    queryKey: ["baixa-bancos", tenant],
    enabled: Boolean(tenant),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contas_bancarias")
        .select("id, apelido, padrao")
        .eq("tenant_id", tenant ?? "")
        .eq("ativa", true)
        .order("apelido");
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: caixas = [] } = useQuery({
    queryKey: ["baixa-caixas", tenant],
    enabled: Boolean(tenant) && !linha,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("caixas")
        .select("id, numero")
        .eq("tenant_id", tenant ?? "")
        .eq("situacao", "aberto")
        .order("aberto_em", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const {
    data: titulos = [],
    isLoading,
    isError: erroTitulos,
  } = useQuery({
    queryKey: ["baixa-titulos-extrato", tenant, tipo],
    enabled: Boolean(tenant && linha),
    queryFn: async () => {
      if (tipo === "pagar") {
        const { data, error } = await supabase
          .from("contas_pagar")
          .select(
            "id, numero, descricao, valor, valor_pago, vencimento, fornecedores(razao_social)",
          )
          .eq("tenant_id", tenant ?? "")
          .in("situacao", ["aberto", "parcial"])
          .order("vencimento");
        if (error) throw error;
        return (data ?? []).map((c) => ({
          id: c.id,
          saldo: Number(c.valor) - Number(c.valor_pago),
          numero: c.numero,
          descricao: c.descricao,
          vencimento: c.vencimento,
          pessoa: c.fornecedores?.razao_social ?? "Sem fornecedor",
        }));
      }
      const { data, error } = await supabase
        .from("contas_receber")
        .select("id, numero, descricao, valor, valor_recebido, vencimento, clientes(nome)")
        .eq("tenant_id", tenant ?? "")
        .in("situacao", ["aberto", "parcial"])
        .order("vencimento");
      if (error) throw error;
      return (data ?? []).map((c) => ({
        id: c.id,
        saldo: Number(c.valor) - Number(c.valor_recebido),
        numero: c.numero,
        descricao: c.descricao,
        vencimento: c.vencimento,
        pessoa: c.clientes?.nome ?? "Sem cliente",
      }));
    },
  });
  const saldo = titulo?.saldo ?? titulos.find((t) => t.id === tituloId)?.saldo ?? 0;
  const precisaBanco = formaBancaria(forma) && caixa === "nao";
  const bancoEscolhido = banco || bancos.find((b) => b.padrao)?.id || "";
  let liquido = 0;
  let erro = "";
  try {
    liquido =
      (centavosBaixa(ajustes.principal) +
        centavosBaixa(ajustes.juros) +
        centavosBaixa(ajustes.multa) -
        centavosBaixa(ajustes.desconto)) /
      100;
    if (lote) liquido = calcularLote(lote, ajustesLote).total;
    else calcularBaixa(ajustes, saldo, linha?.valor);
    if (!tituloId && !lote) erro = "Selecione o título";
    else if (precisaBanco && !bancoEscolhido) erro = "Selecione a conta bancária";
  } catch (e) {
    erro = e instanceof Error ? e.message : "Confira os valores";
  }

  const salvar = useMutation({
    mutationFn: async () => {
      if (lote) {
        if (!pedidoLote && erro) throw new Error(erro);
        const pedido = pedidoLote ?? {
          p_chave: chave,
          p_tipo: tipo,
          p_itens: calcularLote(lote, ajustesLote).itens,
          p_forma: forma,
          p_data: data,
          p_observacao: obs,
          ...(precisaBanco ? { p_banco_id: bancoEscolhido } : {}),
          ...(caixa !== "nao" ? { p_caixa_id: caixa } : {}),
        };
        setPedidoLote(pedido);
        const resposta = await supabase.rpc("financeiro_baixar_lote", pedido);
        if (resposta.error) {
          // Definite database rejection rolls the whole batch back; uncertain network errors retain the request.
          if (resposta.error.code && !["", "502", "503", "504"].includes(resposta.error.code))
            setPedidoLote(null);
          throw resposta.error;
        }
        return;
      }
      if (erro) throw new Error(erro);
      const r = calcularBaixa(ajustes, saldo, linha?.valor);
      const resposta = linha
        ? await supabase.rpc("banco_extrato_baixar", {
            p_linha_id: linha.id,
            p_conta_id: tituloId,
            p_principal: r.principal,
            p_juros: r.juros,
            p_multa: r.multa,
            p_desconto: r.desconto,
            p_forma: forma,
          })
        : await supabase.rpc("baixar_conta_ajustada", {
            p_tipo: tipo,
            p_conta_id: tituloId,
            p_chave: chave,
            p_principal: r.principal,
            p_juros: r.juros,
            p_multa: r.multa,
            p_desconto: r.desconto,
            p_valor: r.liquido,
            p_forma: forma,
            p_data: data,
            p_observacao: obs,
            ...(precisaBanco ? { p_banco_id: bancoEscolhido } : {}),
            ...(caixa !== "nao" ? { p_caixa_id: caixa } : {}),
          });
      if (resposta.error) throw resposta.error;
    },
    onSuccess: () => {
      invalidarFinanceiro(qc);
      toast.success(
        lote
          ? `${lote.length} títulos baixados.`
          : linha
            ? "Título baixado e extrato conciliado."
            : tipo === "pagar"
              ? "Pagamento registrado."
              : "Recebimento registrado.",
      );
      onFechar();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const candidatas = titulos.filter((t) =>
    `${t.numero} ${t.pessoa} ${t.descricao}`.toLowerCase().includes(busca.toLowerCase()),
  );

  return (
    <Dialog open onOpenChange={(o) => !o && !salvar.isPending && onFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {lote
              ? tipo === "pagar"
                ? "Pagar em lote"
                : "Receber em lote"
              : linha
                ? "Vincular título e conciliar"
                : tipo === "pagar"
                  ? "Registrar pagamento"
                  : "Registrar recebimento"}
          </DialogTitle>
          <DialogDescription>
            {lote
              ? `${lote.length} títulos selecionados · ${brl(lote.reduce((s, t) => s + t.saldo, 0))} em aberto`
              : linha
                ? `${dateBR(linha.data)} · ${linha.descricao} · ${brl(linha.valor)}`
                : `Saldo em aberto: ${brl(saldo)}`}
          </DialogDescription>
        </DialogHeader>
        <fieldset disabled={salvar.isPending || Boolean(pedidoLote)} className="grid min-w-0 gap-4">
          {linha && (
            <div className="grid gap-2">
              <Label htmlFor="baixa-busca">
                Título {tipo === "pagar" ? "a pagar" : "a receber"}
              </Label>
              <Input
                id="baixa-busca"
                placeholder="Buscar número, pessoa ou descrição"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
              <Select
                value={tituloId}
                onValueChange={(id) => {
                  setTituloId(id);
                  const t = titulos.find((t) => t.id === id);
                  if (t)
                    setAjustes({
                      principal: Math.min(t.saldo, Math.abs(linha.valor)).toFixed(2),
                      juros: "0",
                      multa: "0",
                      desconto: "0",
                    });
                }}
              >
                <SelectTrigger aria-label="Selecionar título" className="h-auto min-h-9">
                  <SelectValue placeholder="Selecionar título" />
                </SelectTrigger>
                <SelectContent>
                  {candidatas.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      Nº {t.numero} · {t.pessoa} · {t.descricao} · {brl(t.saldo)} ·{" "}
                      {dateBR(t.vencimento)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {isLoading
                  ? "Carregando títulos…"
                  : erroTitulos
                    ? "Não foi possível carregar os títulos."
                    : `${candidatas.length} título(s) em aberto · saldo selecionado: ${brl(saldo)}`}
              </p>
            </div>
          )}
          {lote ? (
            <div className="grid gap-4">
              {lote.map((t) => (
                <div key={t.id} className="min-w-0 border-b border-border pb-4">
                  <p className="mb-2 break-words text-sm font-medium">
                    Nº {t.numero} · {t.descricao}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ["principal", "Principal"],
                        ["juros", "Juros (+)"],
                        ["multa", "Multa (+)"],
                        ["desconto", "Desconto (−)"],
                      ] as const
                    ).map(([campo, label]) => (
                      <div key={campo} className="grid gap-1">
                        <Label htmlFor={`lote-${t.id}-${campo}`}>{label}</Label>
                        <Input
                          id={`lote-${t.id}-${campo}`}
                          inputMode="decimal"
                          value={ajustesLote[t.id]?.[campo] ?? "0"}
                          onChange={(e) =>
                            setAjustesLote((a) => {
                              const atual = a[t.id];
                              return atual
                                ? { ...a, [t.id]: { ...atual, [campo]: e.target.value } }
                                : a;
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["principal", "Principal a quitar"],
                  ["juros", "Juros (+)"],
                  ["multa", "Multa (+)"],
                  ["desconto", "Desconto (−)"],
                ] as const
              ).map(([campo, label]) => (
                <div className="grid gap-1.5" key={campo}>
                  <Label htmlFor={`baixa-${campo}`}>{label}</Label>
                  <Input
                    id={`baixa-${campo}`}
                    inputMode="decimal"
                    value={ajustes[campo]}
                    onChange={(e) => setAjustes((a) => ({ ...a, [campo]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between border-y border-border py-3">
            <span className="text-sm">
              Valor líquido {tipo === "pagar" ? "a pagar" : "a receber"}
            </span>
            <strong className="text-lg text-numeric">{brl(liquido)}</strong>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="baixa-data">Data</Label>
              <Input
                id="baixa-data"
                type="date"
                value={data}
                disabled={Boolean(linha)}
                onChange={(e) => setData(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Forma de pagamento</Label>
              <Select
                value={forma}
                onValueChange={(v) => {
                  const f = formasPagamento.find((f) => f.value === v);
                  if (f) setForma(f.value);
                }}
              >
                <SelectTrigger aria-label="Forma de pagamento">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {formasPagamento
                    .filter((f) => !linha || formaBancaria(f.value))
                    .map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {!linha && (
            <div className="grid gap-1.5">
              <Label>Caixa</Label>
              <Select value={caixa} onValueChange={setCaixa}>
                <SelectTrigger aria-label="Caixa">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nao">Não lançar no caixa</SelectItem>
                  {caixas.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      Caixa nº {c.numero}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {precisaBanco && (
            <div className="grid gap-1.5">
              <Label>Conta bancária</Label>
              <Select value={bancoEscolhido} onValueChange={setBanco} disabled={Boolean(linha)}>
                <SelectTrigger aria-label="Conta bancária">
                  <SelectValue placeholder="Selecionar conta bancária" />
                </SelectTrigger>
                <SelectContent>
                  {bancos.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.apelido}
                      {b.padrao ? " · padrão" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {erroBancos && (
                <p className="text-xs text-destructive">
                  Não foi possível carregar as contas bancárias.
                </p>
              )}
            </div>
          )}
          {!linha && (
            <div className="grid gap-1.5">
              <Label htmlFor="baixa-obs">Observação</Label>
              <Textarea
                id="baixa-obs"
                rows={2}
                value={obs}
                onChange={(e) => setObs(e.target.value)}
              />
            </div>
          )}
        </fieldset>
        {erro && (
          <p role="status" className="text-sm text-destructive">
            {erro}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={salvar.isPending} onClick={onFechar}>
            Cancelar
          </Button>
          <Button
            disabled={(!pedidoLote && Boolean(erro)) || !data || salvar.isPending}
            onClick={() => salvar.mutate()}
          >
            {salvar.isPending
              ? "Registrando…"
              : pedidoLote
                ? "Reenviar mesma confirmação"
                : linha
                  ? "Baixar e conciliar"
                  : "Confirmar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
