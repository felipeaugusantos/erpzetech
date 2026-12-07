import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Repeat, Pause, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { centavosBaixa } from "@/lib/baixa-ajustes";
import { vencimentoRecorrente } from "@/lib/financeiro-fase2";
import { invalidarFinanceiro } from "@/lib/financeiro-query";
import { formasPagamento, hojeISO, type FormaPagamento } from "@/lib/financeiro";
import { brl, dateBR } from "@/lib/format";
import { SeletorCategoria } from "./CategoriaFinanceira";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

export function RecorrenciasFinanceiras({ tipo }: { tipo: "pagar" | "receber" }) {
  const { data: session } = useSessionData();
  const permitido = session?.roles.some((r) =>
    ["administrador", "gestor", "financeiro"].includes(r),
  );
  const [aberto, setAberto] = useState(false);
  return permitido ? (
    <>
      <Button variant="outline" onClick={() => setAberto(true)}>
        <Repeat className="size-4" /> Recorrências
      </Button>
      {aberto && <EditorRecorrencias tipo={tipo} fechar={() => setAberto(false)} />}
    </>
  ) : null;
}

function EditorRecorrencias({ tipo, fechar }: { tipo: "pagar" | "receber"; fechar: () => void }) {
  const qc = useQueryClient();
  const { data: session } = useSessionData();
  const tenant = session?.profile?.tenant_id;
  const [novo, setNovo] = useState(false);
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [primeiro, setPrimeiro] = useState(hojeISO());
  const [fim, setFim] = useState("");
  const [forma, setForma] = useState<FormaPagamento>("boleto");
  const [pessoa, setPessoa] = useState("nenhuma");
  const [categoria, setCategoria] = useState("");
  const {
    data: lista = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["financeiro-recorrencias", tenant, tipo],
    queryFn: async () => {
      const r = await supabase
        .from("financeiro_recorrencias")
        .select("*")
        .eq("tenant_id", tenant ?? "")
        .eq("tipo", tipo)
        .order("created_at", { ascending: false });
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const { data: pessoas = [] } = useQuery({
    queryKey: ["recorrencia-pessoas", tenant, tipo],
    queryFn: async () => {
      if (tipo === "pagar") {
        const r = await supabase
          .from("fornecedores")
          .select("id, razao_social")
          .eq("tenant_id", tenant ?? "")
          .eq("ativo", true)
          .order("razao_social");
        if (r.error) throw r.error;
        return r.data.map((p) => ({ id: p.id, nome: p.razao_social }));
      }
      const r = await supabase
        .from("clientes")
        .select("id, nome")
        .eq("tenant_id", tenant ?? "")
        .eq("ativo", true)
        .order("nome");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const salvar = useMutation({
    mutationFn: async () => {
      const v = centavosBaixa(valor) / 100;
      if (!descricao.trim() || v <= 0 || !primeiro || (fim && fim < primeiro))
        throw new Error("Confira descrição, valor e vencimentos");
      const r = await supabase.rpc("financeiro_recorrencia_criar", {
        p_chave: chave,
        p_tipo: tipo,
        p_descricao: descricao.trim(),
        p_valor: v,
        p_primeiro: primeiro,
        p_forma: forma,
        ...(fim ? { p_fim: fim } : {}),
        ...(pessoa !== "nenhuma" ? { p_pessoa_id: pessoa } : {}),
        ...(categoria ? { p_categoria_id: categoria } : {}),
      });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success("Recorrência mensal cadastrada.");
      invalidarFinanceiro(qc);
      setNovo(false);
      setDescricao("");
      setValor("");
      setChave(crypto.randomUUID());
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const situacao = useMutation({
    mutationFn: async ({ id, ativa }: { id: string; ativa: boolean }) => {
      const r = await supabase.rpc("financeiro_recorrencia_situacao", { p_id: id, p_ativa: ativa });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      invalidarFinanceiro(qc);
      toast.success("Recorrência atualizada.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && !salvar.isPending && fechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {tipo === "pagar" ? "Despesas recorrentes" : "Receitas recorrentes"}
          </DialogTitle>
          <DialogDescription>Mensal · títulos do mês · sem baixa automática</DialogDescription>
        </DialogHeader>
        {!novo ? (
          <>
            <Button className="justify-self-start" onClick={() => setNovo(true)}>
              <Plus className="size-4" /> Nova recorrência
            </Button>
            {isLoading ? (
              <p>Carregando…</p>
            ) : isError ? (
              <p className="text-destructive">Não foi possível carregar as recorrências.</p>
            ) : !lista.length ? (
              <p className="py-4 text-sm text-muted-foreground">Nenhuma recorrência cadastrada.</p>
            ) : (
              <div className="divide-y divide-border">
                {lista.map((r) => {
                  const proxima = vencimentoRecorrente(r.primeiro_vencimento, r.proxima_parcela);
                  const encerrada = Boolean(r.fim && proxima > r.fim);
                  return (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-start justify-between gap-3 py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-medium">{r.descricao}</p>
                        <p className="text-sm">{brl(r.valor)} / mês</p>
                        <p className="text-xs text-muted-foreground">
                          {encerrada
                            ? "Período concluído"
                            : `Próximo vencimento: ${dateBR(proxima)}`}
                          {r.fim ? ` · Até ${dateBR(r.fim)}` : ""}
                        </p>
                        {r.erro_geracao && (
                          <p className="text-sm text-destructive">
                            Geração pendente: {r.erro_geracao}
                          </p>
                        )}
                      </div>
                      <Badge variant="outline">
                        {encerrada ? "Concluída" : r.ativa ? "Ativa" : "Pausada"}
                      </Badge>
                      {!encerrada && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={situacao.isPending}
                          onClick={() => situacao.mutate({ id: r.id, ativa: !r.ativa })}
                        >
                          {r.ativa ? <Pause className="size-4" /> : <Play className="size-4" />}
                          {r.ativa ? "Pausar" : "Retomar"}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <fieldset disabled={salvar.isPending} className="grid gap-4">
            <div className="grid gap-1">
              <Label htmlFor="rec-descricao">Descrição</Label>
              <Input
                id="rec-descricao"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label htmlFor="rec-valor">Valor mensal</Label>
                <Input
                  id="rec-valor"
                  inputMode="decimal"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label>Categoria</Label>
                <SeletorCategoria
                  tipo={tipo === "pagar" ? "despesa" : "receita"}
                  valor={categoria}
                  onChange={setCategoria}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label htmlFor="rec-primeiro">Primeiro vencimento</Label>
                <Input
                  id="rec-primeiro"
                  type="date"
                  value={primeiro}
                  onChange={(e) => setPrimeiro(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="rec-fim">Data final (opcional)</Label>
                <Input
                  id="rec-fim"
                  type="date"
                  min={primeiro}
                  value={fim}
                  onChange={(e) => setFim(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label>{tipo === "pagar" ? "Fornecedor" : "Cliente"}</Label>
              <Select value={pessoa} onValueChange={setPessoa}>
                <SelectTrigger
                  aria-label={tipo === "pagar" ? "Fornecedor recorrente" : "Cliente recorrente"}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhuma">Sem vínculo</SelectItem>
                  {pessoas.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <Label>Forma de pagamento</Label>
              <Select
                value={forma}
                onValueChange={(v) => {
                  const f = formasPagamento.find((f) => f.value === v);
                  if (f) setForma(f.value);
                }}
              >
                <SelectTrigger aria-label="Forma recorrente">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {formasPagamento
                    .filter((f) => f.value !== "crediario")
                    .map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNovo(false)}>
                Voltar
              </Button>
              <Button onClick={() => salvar.mutate()} disabled={salvar.isPending}>
                {salvar.isPending ? "Salvando…" : "Salvar recorrência"}
              </Button>
            </DialogFooter>
          </fieldset>
        )}
      </DialogContent>
    </Dialog>
  );
}
