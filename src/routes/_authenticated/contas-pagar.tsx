import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Plus, Search, Wallet } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/contas-pagar")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Contas a pagar — ERP Ze Tech" },
      {
        name: "description",
        content: "Pagamentos a fornecedores e despesas, com vencimentos e baixas.",
      },
      { property: "og:title", content: "Contas a pagar — ERP Ze Tech" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:description", content: "Controle do que a loja tem para pagar." },
    ],
  }),
  component: ContasPagar,
});

function ContasPagar() {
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

  const [fornecedorId, setFornecedorId] = useState("");
  const [descricao, setDescricao] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [trocaCategoria, setTrocaCategoria] = useState<TituloCategoria | null>(null);
  const [valor, setValor] = useState("");
  const [venc, setVenc] = useState(somaDias(hojeISO(), 30));
  const [parcelas, setParcelas] = useState("1");
  const [forma, setForma] = useState("boleto");
  const [historico, setHistorico] = useState<TituloHistorico | null>(null);

  const { data: contas = [], isLoading } = useQuery({
    queryKey: ["contas-pagar"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contas_pagar")
        .select(
          "*, fornecedores(razao_social, nome_fantasia), compras(numero, origem), financeiro_categorias(nome)",
        )
        .order("vencimento");
      if (error) throw error;
      return data;
    },
  });

  const { data: fornecedores = [] } = useQuery({
    queryKey: ["fornecedores-lista"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("fornecedores")
        .select("id, razao_social")
        .eq("ativo", true)
        .order("razao_social");
      if (error) throw error;
      return data;
    },
  });

  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return contas.filter((c) => {
      if (filtro === "vencidas" && !estaVencida(c.situacao, c.vencimento)) return false;
      if (filtro !== "todas" && filtro !== "vencidas" && c.situacao !== filtro) return false;
      if (!t) return true;
      const forn = (c.fornecedores as { razao_social: string } | null)?.razao_social ?? "";
      return `${c.numero} ${forn} ${c.descricao}`.toLowerCase().includes(t);
    });
  }, [contas, filtro, busca]);

  const abertas = contas.filter((c) => ["aberto", "parcial"].includes(c.situacao));
  const saldoAberto = abertas.reduce((s, c) => s + (Number(c.valor) - Number(c.valor_pago)), 0);
  const vencidas = abertas.filter((c) => estaVencida(c.situacao, c.vencimento));
  const venceHoje = abertas.filter((c) => c.vencimento === hojeISO());
  const proximos7 = abertas.filter(
    (c) => c.vencimento > hojeISO() && c.vencimento <= somaDias(hojeISO(), 7),
  );
  const pagoMes = contas.reduce(
    (s, c) =>
      (c.updated_at ?? "").slice(0, 7) === new Date().toISOString().slice(0, 7)
        ? s + Number(c.valor_pago)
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
      const { error } = await supabase.rpc("conta_pagar_parcelar", {
        p_descricao: descricao.trim(),
        p_valor: v,
        p_parcelas: n,
        p_primeiro_vencimento: venc,
        p_forma: forma as never,
        ...(fornecedorId ? { p_fornecedor_id: fornecedorId } : {}),
        ...(categoriaId ? { p_categoria_id: categoriaId } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Conta a pagar criada.");
      setNovaAberta(false);
      setDescricao("");
      setValor("");
      setParcelas("1");
      setCategoriaId("");
      void queryClient.invalidateQueries({ queryKey: ["contas-pagar"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancelar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("contas_pagar")
        .update({ situacao: "cancelado", motivo_cancelamento: "Cancelada pelo usuário" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Conta cancelada.");
      void queryClient.invalidateQueries({ queryKey: ["contas-pagar"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Contas a pagar"
        description="Compras recebidas, despesas fixas e pagamentos a fornecedores."
        actions={
          <div className="flex flex-wrap gap-2">
            <RecorrenciasFinanceiras tipo="pagar" />
            <Button asChild variant="outline">
              <Link to="/giro-estoque">Giro e sugestão de compra</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/nfe-entrada">Importar XML da NF-e</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/compras">Pedidos de compra</Link>
            </Button>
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
          value={brl(vencidas.reduce((s, c) => s + Number(c.valor) - Number(c.valor_pago), 0))}
          hint={`${vencidas.length} conta(s)`}
          tone="danger"
          icon={AlertTriangle}
        />
        <StatCard
          label="Vence hoje"
          value={brl(venceHoje.reduce((s, c) => s + Number(c.valor) - Number(c.valor_pago), 0))}
          hint={`${venceHoje.length} conta(s)`}
          tone="warning"
        />
        <StatCard label="Pago no mês" value={brl(pagoMes)} tone="success" />
      </div>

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
            placeholder="Buscar por fornecedor, número ou descrição"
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
                    saldo: Number(c.valor) - Number(c.valor_pago),
                  })),
              )
            }
          >
            Pagar em lote
          </Button>
          <Button variant="ghost" onClick={() => setSelecionados([])}>
            Limpar seleção
          </Button>
        </div>
      )}
      {lote && (
        <BaixaTituloDialog
          tipo="pagar"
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
          description="As compras recebidas geram contas automaticamente. Você também pode lançar despesas."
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
                <TableHead>Fornecedor</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Origem</TableHead>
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
                const saldo = Number(c.valor) - Number(c.valor_pago);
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
                    <TableCell>
                      {(c.fornecedores as { razao_social: string } | null)?.razao_social ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {c.descricao}
                      {c.recorrencia_id && (
                        <Badge variant="outline" className="ml-2">
                          Mensal
                        </Badge>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {((c.financeiro_categorias as { nome: string } | null)?.nome ?? c.categoria)
                          ? `${(c.financeiro_categorias as { nome: string } | null)?.nome ?? c.categoria} · `
                          : ""}
                        Parcela {c.parcela}/{c.parcelas}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      {(() => {
                        const compra = c.compras as {
                          numero: number | null;
                          origem: string | null;
                        } | null;
                        if (!compra)
                          return <span className="text-muted-foreground">Lançamento manual</span>;
                        const porXml = compra.origem === "xml_nfe";
                        return (
                          <>
                            <Badge variant={porXml ? "default" : "secondary"}>
                              {porXml ? "XML da NF-e" : "Compra"}
                            </Badge>
                            <p className="mt-1 text-muted-foreground">
                              Compra nº {compra.numero ?? "—"}
                            </p>
                          </>
                        );
                      })()}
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
                            Pagar
                          </Button>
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
                            quitado: Number(c.valor_pago),
                            vencimento: c.vencimento,
                            pessoa:
                              (c.fornecedores as { razao_social: string } | null)?.razao_social ??
                              "Fornecedor",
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
          tipo="pagar"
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
            <DialogTitle>Nova conta a pagar</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label>Fornecedor</Label>
              <Select value={fornecedorId} onValueChange={setFornecedorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar fornecedor" />
                </SelectTrigger>
                <SelectContent>
                  {fornecedores.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.razao_social}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Descrição</Label>
                <Input value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              </div>
              <div>
                <Label>Categoria</Label>
                <SeletorCategoria tipo="despesa" valor={categoriaId} onChange={setCategoriaId} />
              </div>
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

      <AlterarCategoriaTitulo
        tipo="despesa"
        titulo={trocaCategoria}
        onOpenChange={(aberto) => !aberto && setTrocaCategoria(null)}
      />
      <HistoricoTitulo
        tipo="pagar"
        titulo={historico}
        onOpenChange={(aberto) => {
          if (!aberto) setHistorico(null);
        }}
      />
    </div>
  );
}
