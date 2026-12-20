import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, BadgePercent, MessageCircle, Plus, Search, Wallet } from "lucide-react";
import { AgingReceber } from "@/components/app/AgingReceber";
import { diasAtraso, linkWhatsApp, mensagemCobranca, telefoneWhatsApp } from "@/lib/aging-receber";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { brl, dateBR } from "@/lib/format";
import {
  corConta,
  estaVencida,
  formasPagamento,
  hojeISO,
  labelConta,
  labelForma,
  situacoesConta,
  somaDias,
} from "@/lib/financeiro";
import { Checkbox } from "@/components/ui/checkbox";
import { RecorrenciasFinanceiras } from "@/components/app/RecorrenciasFinanceiras";
import { BoletosCnab } from "@/components/app/BoletosCnab";
import type { TituloLote } from "@/lib/financeiro-fase2";
import { BaixaTituloDialog } from "@/components/app/BaixaTituloDialog";
import { PageHeader, EmptyState, StatCard } from "@/components/app/PageHeader";
import { HistoricoTitulo, type TituloHistorico } from "@/components/app/HistoricoTitulo";
import {
  AlterarCategoriaTitulo,
  SeletorCategoria,
  type TituloCategoria,
} from "@/components/app/CategoriaFinanceira";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/contas-receber")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Contas a receber — ERP Ze Tech" },
      {
        name: "description",
        content: "Recebimentos de clientes, parcelas, vencimentos e baixas no caixa.",
      },
      { property: "og:title", content: "Contas a receber — ERP Ze Tech" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:description", content: "Controle do que a loja tem para receber." },
    ],
  }),
  component: ContasReceber,
});

function ContasReceber() {
  const { data: session } = useSessionData();
  const profile = session?.profile ?? null;
  const queryClient = useQueryClient();
  const [filtro, setFiltro] = useState("aberto");
  const [busca, setBusca] = useState("");
  const [novaAberta, setNovaAberta] = useState(false);
  const [baixaAberta, setBaixaAberta] = useState(false);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [lote, setLote] = useState<TituloLote[] | null>(null);
  const podeBaixar = session?.roles.some((r) =>
    ["administrador", "gestor", "financeiro"].includes(r),
  );
  const [contaId, setContaId] = useState("");
  const [saldoConta, setSaldoConta] = useState(0);

  const [clienteId, setClienteId] = useState("");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [venc, setVenc] = useState(somaDias(hojeISO(), 30));
  const [parcelas, setParcelas] = useState("1");
  const [categoriaId, setCategoriaId] = useState("");
  const [trocaCategoria, setTrocaCategoria] = useState<TituloCategoria | null>(null);
  const [forma, setForma] = useState("boleto");

  const [creditoAberta, setCreditoAberta] = useState(false);
  const [credProf, setCredProf] = useState("");
  const [credValor, setCredValor] = useState("");
  const [credObs, setCredObs] = useState("");
  const [historico, setHistorico] = useState<TituloHistorico | null>(null);

  const { data: contas = [], isLoading } = useQuery({
    queryKey: ["contas-receber"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contas_receber")
        .select(
          "*, clientes(nome, profissional_id, telefone), pedidos(numero), financeiro_categorias(nome)",
        )
        .order("vencimento");
      if (error) throw error;
      return data;
    },
  });

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-lista"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id, nome")
        .eq("ativo", true)
        .order("nome");
      if (error) throw error;
      return data;
    },
  });

  /** Crédito de premiação disponível de cada profissional, para abater nas contas. */
  const { data: creditos = [] } = useQuery({
    queryKey: ["creditos-profissionais"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profissionais")
        .select("id, nome, cliente_id")
        .eq("ativo", true)
        .order("nome");
      if (error) throw error;
      const lista = data ?? [];
      const saldos = await Promise.all(
        lista.map(async (p) => {
          const { data: saldo } = await supabase.rpc("profissional_saldo_credito", {
            p_profissional_id: p.id,
          });
          return { ...p, saldo: Number(saldo ?? 0) };
        }),
      );
      return saldos.filter((p) => p.saldo > 0);
    },
  });

  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return contas.filter((c) => {
      if (filtro === "vencidas" && !estaVencida(c.situacao, c.vencimento)) return false;
      if (filtro !== "todas" && filtro !== "vencidas" && c.situacao !== filtro) return false;
      if (!t) return true;
      const cli = (c.clientes as { nome: string } | null)?.nome ?? "";
      return `${c.numero} ${cli} ${c.descricao}`.toLowerCase().includes(t);
    });
  }, [contas, filtro, busca]);

  const abertas = contas.filter((c) => ["aberto", "parcial"].includes(c.situacao));
  const saldoAberto = abertas.reduce((s, c) => s + (Number(c.valor) - Number(c.valor_recebido)), 0);
  const vencidas = abertas.filter((c) => estaVencida(c.situacao, c.vencimento));
  const venceHoje = abertas.filter((c) => c.vencimento === hojeISO());
  const proximos7 = abertas.filter(
    (c) => c.vencimento > hojeISO() && c.vencimento <= somaDias(hojeISO(), 7),
  );
  const recebidoMes = contas.reduce(
    (s, c) =>
      (c.updated_at ?? "").slice(0, 7) === new Date().toISOString().slice(0, 7)
        ? s + Number(c.valor_recebido)
        : s,
    0,
  );

  const criar = useMutation({
    mutationFn: async () => {
      if (!profile?.tenant_id) throw new Error("Usuário sem empresa vinculada");
      const v = Number(valor.replace(",", "."));
      if (!descricao.trim()) throw new Error("Informe a descrição");
      if (!v || v <= 0) throw new Error("Informe um valor maior que zero");
      const n = Math.trunc(Number(parcelas || 1));
      if (!Number.isFinite(n) || n < 1 || n > 120) throw new Error("Parcelas: de 1 a 120");
      // parcelas, vencimento mensal e arredondamento são feitos no banco, numa transação só
      const { error } = await supabase.rpc("conta_receber_parcelar", {
        p_descricao: descricao.trim(),
        p_valor: v,
        p_parcelas: n,
        p_primeiro_vencimento: venc,
        p_forma: forma as never,
        ...(clienteId ? { p_cliente_id: clienteId } : {}),
        ...(categoriaId ? { p_categoria_id: categoriaId } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Conta a receber criada.");
      setNovaAberta(false);
      setDescricao("");
      setValor("");
      setParcelas("1");
      setCategoriaId("");
      void queryClient.invalidateQueries({ queryKey: ["contas-receber"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancelar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("contas_receber")
        .update({ situacao: "cancelado", motivo_cancelamento: "Cancelada pelo usuário" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Conta cancelada.");
      void queryClient.invalidateQueries({ queryKey: ["contas-receber"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const creditoPorProfissional = useMemo(() => {
    const m = new Map<string, { nome: string; saldo: number }>();
    for (const p of creditos) m.set(p.id, { nome: p.nome, saldo: p.saldo });
    return m;
  }, [creditos]);

  const creditoTotal = creditos.reduce((s, p) => s + p.saldo, 0);
  const saldoCredProf = credProf ? (creditoPorProfissional.get(credProf)?.saldo ?? 0) : 0;
  const contaCredito = contas.find((c) => c.id === contaId) ?? null;
  const saldoContaCredito = contaCredito
    ? Number(contaCredito.valor) - Number(contaCredito.valor_recebido)
    : 0;

  function abrirCredito(conta: (typeof contas)[number], saldo: number) {
    const prof =
      (conta.clientes as { profissional_id: string | null } | null)?.profissional_id ?? "";
    const sugerido = prof && creditoPorProfissional.has(prof) ? prof : (creditos[0]?.id ?? "");
    const disponivel = sugerido ? (creditoPorProfissional.get(sugerido)?.saldo ?? 0) : 0;
    setContaId(conta.id);
    setSaldoConta(saldo);
    setCredProf(sugerido);
    setCredValor(Math.min(saldo, disponivel).toFixed(2));
    setCredObs("");
    setCreditoAberta(true);
  }

  const usarCredito = useMutation({
    mutationFn: async () => {
      const v = Number(credValor.replace(",", "."));
      if (!credProf) throw new Error("Escolha o profissional");
      if (!contaId) throw new Error("Escolha a conta");
      if (!v || v <= 0) throw new Error("Informe um valor maior que zero");
      const { error } = await supabase.rpc("premiacao_abater_conta", {
        p_profissional_id: credProf,
        p_conta_id: contaId,
        p_valor: v,
        ...(credObs.trim() ? { p_observacao: credObs.trim() } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Crédito do profissional abatido na conta.");
      setCreditoAberta(false);
      void queryClient.invalidateQueries({ queryKey: ["contas-receber"] });
      void queryClient.invalidateQueries({ queryKey: ["creditos-profissionais"] });
      void queryClient.invalidateQueries({ queryKey: ["premiacoes"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Contas a receber"
        description="Parcelas dos pedidos e cobranças avulsas, com baixa no caixa."
        actions={
          <div className="flex flex-wrap gap-2">
            <RecorrenciasFinanceiras tipo="receber" />
            {podeBaixar && <BoletosCnab />}
            {creditoTotal > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  const primeira = abertas[0];
                  if (!primeira) {
                    toast.error("Nenhuma conta em aberto para abater.");
                    return;
                  }
                  abrirCredito(primeira, Number(primeira.valor) - Number(primeira.valor_recebido));
                }}
              >
                <BadgePercent className="size-4" /> Usar crédito do profissional
              </Button>
            )}
            <Button onClick={() => setNovaAberta(true)}>
              <Plus className="size-4" /> Nova conta
            </Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Em aberto" value={brl(saldoAberto)} icon={Wallet} />
        <StatCard
          label="Vencidas"
          value={brl(vencidas.reduce((s, c) => s + Number(c.valor) - Number(c.valor_recebido), 0))}
          hint={`${vencidas.length} conta(s)`}
          tone="danger"
          icon={AlertTriangle}
        />
        <StatCard
          label="Vence hoje"
          value={brl(venceHoje.reduce((s, c) => s + Number(c.valor) - Number(c.valor_recebido), 0))}
          hint={`${venceHoje.length} conta(s)`}
          tone="warning"
        />
        <StatCard label="Recebido no mês" value={brl(recebidoMes)} tone="success" />
      </div>

      <AgingReceber
        hoje={hojeISO()}
        titulos={contas.map((c) => ({
          situacao: c.situacao,
          vencimento: c.vencimento,
          saldo: Number(c.valor) - Number(c.valor_recebido),
        }))}
      />

      {(vencidas.length > 0 || venceHoje.length > 0 || proximos7.length > 0) && (
        <div className="panel mb-4 flex flex-wrap items-center gap-3 border-l-4 border-l-warning p-4">
          <AlertTriangle className="size-4 text-warning-foreground" />
          <p className="text-sm">
            {vencidas.length > 0 && <strong>{vencidas.length} conta(s) vencida(s). </strong>}
            {venceHoje.length > 0 && <>{venceHoje.length} vence(m) hoje. </>}
            {proximos7.length > 0 && <>{proximos7.length} vence(m) nos próximos 7 dias.</>}
          </p>
        </div>
      )}

      <div className="panel mb-4 flex flex-wrap items-center gap-3 p-3">
        <Tabs
          value={filtro}
          onValueChange={(v) => {
            setFiltro(v);
            setSelecionados([]);
          }}
        >
          <TabsList className="flex-wrap">
            <TabsTrigger value="todas">Todas</TabsTrigger>
            <TabsTrigger value="vencidas">Vencidas</TabsTrigger>
            {situacoesConta.map((s) => (
              <TabsTrigger key={s.value} value={s.value}>
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por cliente, número ou descrição"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setSelecionados([]);
            }}
          />
        </div>
      </div>

      {podeBaixar && selecionados.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 border-y border-border py-3">
          <span className="text-sm">{selecionados.length} título(s) selecionado(s)</span>
          <Button
            onClick={() =>
              setLote(
                lista
                  .filter(
                    (c) =>
                      selecionados.includes(c.id) && ["aberto", "parcial"].includes(c.situacao),
                  )
                  .map((c) => ({
                    id: c.id,
                    numero: c.numero,
                    descricao: c.descricao,
                    saldo: Number(c.valor) - Number(c.valor_recebido),
                  })),
              )
            }
          >
            Receber em lote
          </Button>
          <Button variant="ghost" onClick={() => setSelecionados([])}>
            Limpar seleção
          </Button>
        </div>
      )}
      {lote && (
        <BaixaTituloDialog
          tipo="receber"
          lote={lote}
          onFechar={() => {
            setLote(null);
            setSelecionados([]);
          }}
        />
      )}

      {isLoading ? (
        <div className="panel p-6 text-sm text-muted-foreground">Carregando…</div>
      ) : lista.length === 0 ? (
        <EmptyState
          title="Nenhuma conta encontrada."
          description="Gere as parcelas de um pedido ou crie uma cobrança avulsa."
          action={
            <Button onClick={() => setNovaAberta(true)}>
              <Plus className="size-4" /> Nova conta
            </Button>
          }
        />
      ) : (
        <div className="panel overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {podeBaixar && (
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Selecionar títulos visíveis"
                      checked={
                        lista.some((c) => ["aberto", "parcial"].includes(c.situacao)) &&
                        lista
                          .filter((c) => ["aberto", "parcial"].includes(c.situacao))
                          .every((c) => selecionados.includes(c.id))
                      }
                      onCheckedChange={(v) =>
                        setSelecionados(
                          v
                            ? lista
                                .filter((c) => ["aberto", "parcial"].includes(c.situacao))
                                .slice(0, 100)
                                .map((c) => c.id)
                            : [],
                        )
                      }
                    />
                  </TableHead>
                )}
                <TableHead>Nº</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Forma</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((c) => {
                const saldo = Number(c.valor) - Number(c.valor_recebido);
                return (
                  <TableRow key={c.id}>
                    {podeBaixar && (
                      <TableCell>
                        <Checkbox
                          aria-label={`Selecionar título ${c.numero}`}
                          disabled={
                            !["aberto", "parcial"].includes(c.situacao) ||
                            (selecionados.length >= 100 && !selecionados.includes(c.id))
                          }
                          checked={selecionados.includes(c.id)}
                          onCheckedChange={(v) =>
                            setSelecionados((ids) =>
                              v ? [...ids, c.id] : ids.filter((id) => id !== c.id),
                            )
                          }
                        />
                      </TableCell>
                    )}
                    <TableCell className="text-numeric">{c.numero}</TableCell>
                    <TableCell>{(c.clientes as { nome: string } | null)?.nome ?? "—"}</TableCell>
                    <TableCell className="text-sm">
                      {c.descricao}
                      {c.recorrencia_id && (
                        <Badge variant="outline" className="ml-2">
                          Mensal
                        </Badge>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {(c.financeiro_categorias as { nome: string } | null)?.nome
                          ? `${(c.financeiro_categorias as { nome: string }).nome} · `
                          : ""}
                        Parcela {c.parcela}/{c.parcelas}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">{dateBR(c.vencimento)}</TableCell>
                    <TableCell className="text-sm">{labelForma(c.forma_pagamento)}</TableCell>
                    <TableCell className="text-right text-numeric">
                      {brl(Number(c.valor))}
                    </TableCell>
                    <TableCell className="text-right text-numeric">{brl(saldo)}</TableCell>
                    <TableCell>
                      <Badge className={corConta(c.situacao, c.vencimento)}>
                        {labelConta(c.situacao, c.vencimento)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {["aberto", "parcial"].includes(c.situacao) && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setContaId(c.id);
                              setSaldoConta(saldo);
                              setBaixaAberta(true);
                            }}
                          >
                            Receber
                          </Button>
                          {creditoTotal > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => abrirCredito(c, saldo)}
                            >
                              Usar crédito
                            </Button>
                          )}
                          {(() => {
                            const cli = c.clientes as {
                              nome: string;
                              telefone: string | null;
                            } | null;
                            const fone = telefoneWhatsApp(cli?.telefone);
                            if (!fone) return null;
                            const texto = mensagemCobranca({
                              cliente: cli?.nome ?? "",
                              valor: brl(saldo),
                              vencimento: dateBR(c.vencimento),
                              descricao: c.descricao,
                              dias: diasAtraso(c.vencimento, hojeISO()),
                            });
                            return (
                              <Button variant="ghost" size="sm" asChild>
                                <a
                                  href={linkWhatsApp(fone, texto)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <MessageCircle className="size-4" /> Cobrar
                                </a>
                              </Button>
                            );
                          })()}
                          <Button variant="ghost" size="sm" onClick={() => cancelar.mutate(c.id)}>
                            Cancelar
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setHistorico({
                            id: c.id,
                            numero: c.numero,
                            descricao: c.descricao,
                            valor: Number(c.valor),
                            quitado: Number(c.valor_recebido),
                            vencimento: c.vencimento,
                            pessoa: (c.clientes as { nome: string } | null)?.nome ?? "Cliente",
                            parcela: c.parcela,
                            parcelas: c.parcelas,
                          })
                        }
                      >
                        Histórico
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setTrocaCategoria({
                            id: c.id,
                            numero: c.numero,
                            categoria_id: c.categoria_id,
                          })
                        }
                      >
                        Categoria
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {baixaAberta && (
        <BaixaTituloDialog
          tipo="receber"
          titulo={{
            id: contaId,
            saldo: saldoConta,
            forma: contas.find((c) => c.id === contaId)?.forma_pagamento ?? "pix",
          }}
          onFechar={() => setBaixaAberta(false)}
        />
      )}

      <Dialog open={novaAberta} onOpenChange={setNovaAberta}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova conta a receber</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label>Cliente</Label>
              <Select value={clienteId} onValueChange={setClienteId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar cliente" />
                </SelectTrigger>
                <SelectContent>
                  {clientes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Descrição</Label>
              <Input value={descricao} onChange={(e) => setDescricao(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label>Valor total</Label>
                <Input value={valor} onChange={(e) => setValor(e.target.value)} />
              </div>
              <div>
                <Label>1º vencimento</Label>
                <Input type="date" value={venc} onChange={(e) => setVenc(e.target.value)} />
              </div>
              <div>
                <Label>Parcelas</Label>
                <Input
                  inputMode="numeric"
                  value={parcelas}
                  onChange={(e) => setParcelas(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Categoria</Label>
              <SeletorCategoria tipo="receita" valor={categoriaId} onChange={setCategoriaId} />
            </div>
            <div>
              <Label>Forma de pagamento</Label>
              <Select value={forma} onValueChange={setForma}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {formasPagamento.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNovaAberta(false)}>
              Cancelar
            </Button>
            <Button onClick={() => criar.mutate()} disabled={criar.isPending}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={creditoAberta} onOpenChange={setCreditoAberta}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Usar crédito do profissional</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label>Profissional</Label>
              <Select value={credProf} onValueChange={setCredProf}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolher profissional" />
                </SelectTrigger>
                <SelectContent>
                  {creditos.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome} — {brl(p.saldo)} de crédito
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Conta a receber</Label>
              <Select value={contaId} onValueChange={setContaId}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolher conta" />
                </SelectTrigger>
                <SelectContent>
                  {abertas.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      nº {c.numero} ·{" "}
                      {(c.clientes as { nome: string } | null)?.nome ?? "Sem cliente"} · saldo{" "}
                      {brl(Number(c.valor) - Number(c.valor_recebido))} · vence{" "}
                      {dateBR(c.vencimento)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Valor a abater</Label>
              <div className="flex gap-2">
                <Input value={credValor} onChange={(e) => setCredValor(e.target.value)} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setCredValor(Math.min(saldoCredProf, saldoContaCredito).toFixed(2))
                  }
                >
                  Usar o máximo
                </Button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Crédito disponível: {brl(saldoCredProf)} · saldo da conta: {brl(saldoContaCredito)}
              </p>
            </div>
            <div>
              <Label>Observação</Label>
              <Textarea value={credObs} onChange={(e) => setCredObs(e.target.value)} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreditoAberta(false)}>
              Cancelar
            </Button>
            <Button onClick={() => usarCredito.mutate()} disabled={usarCredito.isPending}>
              Abater na conta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlterarCategoriaTitulo
        tipo="receita"
        titulo={trocaCategoria}
        onOpenChange={(aberto) => !aberto && setTrocaCategoria(null)}
      />
      <HistoricoTitulo
        tipo="receber"
        titulo={historico}
        onOpenChange={(aberto) => {
          if (!aberto) setHistorico(null);
        }}
      />
    </div>
  );
}
