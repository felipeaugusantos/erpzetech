import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Boxes,
  CalendarClock,
  ClipboardList,
  PackageX,
  Truck,
  Wallet,
  TrendingDown,
  PackagePlus,
  ShoppingBag,
  PackageCheck,
  Receipt,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { supabase } from "@/integrations/supabase/client";
import { brl, dateBR, num } from "@/lib/format";
import { hojeISO, somaDias } from "@/lib/financeiro";
import { ATALHOS_PERIODO, atalhoAtivo, periodoDoAtalho, usePeriodo } from "@/lib/periodo";
import { cn } from "@/lib/utils";
import { ehEmpresaPet } from "@/lib/ramo-clinica";
import { useModulosCnae } from "@/lib/cnae";
import { useSessionData } from "@/hooks/useSessionData";
import { DashboardPet } from "@/components/app/DashboardPet";
import { PersonalizarDashboardDialog } from "@/components/app/PersonalizarDashboardDialog";
import {
  PAINEL_VENDAS,
  PECAS_DASHBOARD_VENDAS,
  aplicarDashboard,
} from "@/lib/dashboard-personalizado";
import { useDashboardPersonalizado } from "@/lib/dashboard-personalizado-dados";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, StatCard, EmptyState } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardChartTooltip } from "@/components/app/DashboardChartTooltip";
import { serieFaturamento } from "@/lib/dashboard-faturamento";
import { ErroAoCarregar, AvisoDesatualizado } from "@/components/app/ErroDeConsulta";
import { lancarSeFalhou } from "@/lib/erro-de-consulta";

export const Route = createFileRoute("/_authenticated/dashboard")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Dashboard — ERP Ze Tech" },
      {
        name: "description",
        content:
          "Pedidos em andamento, orçamentos expirados, contas a receber e a pagar, alertas de vencimento e estoque.",
      },
      { property: "og:title", content: "Dashboard — ERP Ze Tech" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content: "Visão geral comercial, financeira e de estoque da loja.",
      },
    ],
  }),
  component: DashboardRota,
});

const chartColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const emAndamento = [
  "aguardando_pagamento",
  "aprovado",
  "separacao",
  "separado",
  "conferencia",
  "pronto_entrega",
  "em_rota",
];

/** Clínica veterinária e pet shop têm o próprio painel (agenda e atendimentos); as demais empresas ficam com o dashboard de vendas. */
function DashboardRota() {
  const { data: sessao } = useSessionData();
  const modulos = useModulosCnae();
  const empresa = sessao?.empresa as
    | {
        ramo_atividade?: string | null;
        cnae?: string | null;
        cnpj?: string | null;
        modulos_sem_cnpj?: string[] | null;
        modulos_liberados?: string[] | null;
      }
    | null
    | undefined;
  if (!sessao || modulos.carregando) return <div className="panel h-40 animate-pulse" />;
  if (ehEmpresaPet(empresa)) return <DashboardPet clinica={modulos.clinica} />;
  return <Dashboard />;
}

function Dashboard() {
  const hoje = hojeISO();
  const em7 = somaDias(hoje, 7);
  const { periodo, setDe, setAte, setPeriodo } = usePeriodo();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const [pedidos, orcamentos, receber, pagar, entregas, estoques, produtosCount] =
        await Promise.all([
          supabase
            .from("pedidos")
            .select(
              "id, numero, situacao, total, previsao_entrega, created_at, clientes(nome), pedido_itens(quantidade, custo_unitario, total)",
            ),
          supabase
            .from("orcamentos")
            .select("id, numero, situacao, validade, total, clientes(nome)")
            .is("deleted_at", null),
          supabase
            .from("contas_receber")
            .select(
              "id, numero, descricao, vencimento, valor, valor_recebido, situacao, forma_pagamento, cliente_id, clientes(nome, limite_credito)",
            ),
          supabase
            .from("contas_pagar")
            .select(
              "id, numero, descricao, vencimento, valor, valor_pago, situacao, fornecedores(nome_fantasia, razao_social)",
            ),
          supabase.from("entregas").select("id, situacao, previsao_data"),
          supabase
            .from("estoques")
            .select(
              "quantidade, reservado, produtos(id, descricao, custo, preco_venda, estoque_minimo, unidade, categorias(nome))",
            ),
          supabase.from("produtos").select("id", { count: "exact", head: true }),
        ]);
      lancarSeFalhou(pedidos, orcamentos, receber, pagar, entregas, estoques, produtosCount);
      return {
        pedidos: pedidos.data ?? [],
        orcamentos: orcamentos.data ?? [],
        receber: receber.data ?? [],
        pagar: pagar.data ?? [],
        entregas: entregas.data ?? [],
        estoques: estoques.data ?? [],
        totalProdutos: produtosCount.count ?? 0,
      };
    },
  });

  const {
    data: fiscal,
    isError: erroFiscal,
    refetch: refazerFiscal,
  } = useQuery({
    queryKey: ["dashboard-fiscal"],
    queryFn: async () => {
      const [notas, vinculos, pedidos] = await Promise.all([
        supabase
          .from("nfe")
          .select(
            "id, numero, serie, situacao, ambiente, valor_total, pendencias, mensagem, created_at, transmitida_em, autorizada_em, clientes(nome)",
          )
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("nfe_pedidos").select("pedido_id, nfe_id, nfe(situacao)"),
        supabase
          .from("pedidos")
          .select("id, numero, total, situacao, created_at, clientes(nome)")
          .not("situacao", "in", "(cancelado,rascunho)")
          .order("numero", { ascending: false })
          .limit(100),
      ]);
      lancarSeFalhou(notas, vinculos, pedidos);
      const comNota = new Set(
        (vinculos.data ?? [])
          .filter((v) => (v.nfe as { situacao: string } | null)?.situacao !== "cancelada")
          .map((v) => v.pedido_id),
      );
      return {
        notas: notas.data ?? [],
        semNota: (pedidos.data ?? []).filter((p) => !comNota.has(p.id)),
      };
    },
  });

  // personalização da empresa: administrador e gestor escolhem o que o dashboard mostra (o padrão vale sem configuração)
  const { data: sessaoDashboard } = useSessionData();
  const gestao = (sessaoDashboard?.roles ?? []).some(
    (r) => r === "administrador" || r === "gestor",
  );
  const { data: configDashboard } = useDashboardPersonalizado(PAINEL_VENDAS);
  const [personalizando, setPersonalizando] = useState(false);

  if (isError && !data) return <ErroAoCarregar aoTentar={() => void refetch()} />;

  if (isLoading || !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="panel h-28 animate-pulse" />
        ))}
      </div>
    );
  }

  const noPeriodo = data.pedidos.filter((p) => {
    const d = String(p.created_at).slice(0, 10);
    return p.situacao !== "cancelado" && d >= periodo.de && d <= periodo.ate;
  });
  const itensPeriodo = noPeriodo.flatMap(
    (p) =>
      (p.pedido_itens ?? []) as Array<{
        quantidade: number;
        custo_unitario: number;
        total: number;
      }>,
  );
  const receitaPeriodo = itensPeriodo.reduce((s, i) => s + Number(i.total), 0);
  const custoPeriodo = itensPeriodo.reduce(
    (s, i) => s + Number(i.quantidade) * Number(i.custo_unitario),
    0,
  );
  const lucroPeriodo = receitaPeriodo - custoPeriodo;
  const margemPeriodo = receitaPeriodo > 0 ? (lucroPeriodo / receitaPeriodo) * 100 : 0;
  const faturamentoDiario = serieFaturamento(data.pedidos, periodo);
  const eixoMoeda = (valor: number) =>
    new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(valor);

  const nomeCliente = (x: unknown) => (x as { nome: string } | null)?.nome ?? "—";

  // Comercial
  const pedidosAndamento = data.pedidos.filter((p) => emAndamento.includes(p.situacao));
  const valorAndamento = pedidosAndamento.reduce((s, p) => s + Number(p.total), 0);
  const orcamentosExpirados = data.orcamentos.filter(
    (o) =>
      o.situacao === "expirado" ||
      (["enviado", "em_negociacao"].includes(o.situacao) && o.validade && o.validade < hoje),
  );
  const orcamentosAbertos = data.orcamentos.filter((o) =>
    ["enviado", "em_negociacao"].includes(o.situacao),
  );

  // Financeiro
  const abertoReceber = data.receber.filter((c) => ["aberto", "parcial"].includes(c.situacao));
  const abertoPagar = data.pagar.filter((c) => ["aberto", "parcial"].includes(c.situacao));
  const saldoReceber = abertoReceber.reduce(
    (s, c) => s + Number(c.valor) - Number(c.valor_recebido),
    0,
  );
  const saldoPagar = abertoPagar.reduce((s, c) => s + Number(c.valor) - Number(c.valor_pago), 0);
  const receberVencidas = abertoReceber.filter((c) => c.vencimento < hoje);
  const pagarVencidas = abertoPagar.filter((c) => c.vencimento < hoje);
  const venceHoje = [...abertoReceber, ...abertoPagar].filter((c) => c.vencimento === hoje);
  const prox7 = [...abertoReceber, ...abertoPagar].filter(
    (c) => c.vencimento > hoje && c.vencimento <= em7,
  );

  // Fechamento de clientes (compras marcadas no crediário)
  const crediarioAberto = abertoReceber.filter((c) => c.forma_pagamento === "crediario");
  const porClienteMapa = new Map<
    string,
    {
      nome: string;
      faturado: number;
      recebido: number;
      saldo: number;
      vencido: number;
      vencidoRecebido: number;
      contas: number;
      proximo: string | null;
      limite: number;
    }
  >();
  for (const c of crediarioAberto) {
    const chave = c.cliente_id ?? "sem-cliente";
    const cli = c.clientes as unknown as { nome: string; limite_credito: number | null } | null;
    const linha = porClienteMapa.get(chave) ?? {
      nome: cli?.nome ?? "Sem cliente",
      faturado: 0,
      recebido: 0,
      saldo: 0,
      vencido: 0,
      vencidoRecebido: 0,
      contas: 0,
      proximo: null,
      limite: Number(cli?.limite_credito ?? 0),
    };
    const saldo = Number(c.valor) - Number(c.valor_recebido);
    linha.faturado += Number(c.valor);
    linha.recebido += Number(c.valor_recebido);
    linha.saldo += saldo;
    linha.contas += 1;
    if (c.vencimento < hoje) {
      linha.vencido += saldo;
      linha.vencidoRecebido += Number(c.valor_recebido);
    } else if (!linha.proximo || c.vencimento < linha.proximo) linha.proximo = c.vencimento;
    porClienteMapa.set(chave, linha);
  }
  const fechamentoClientes = [...porClienteMapa.values()].sort((a, b) => b.saldo - a.saldo);
  const totalCrediario = fechamentoClientes.reduce((s, l) => s + l.saldo, 0);
  const vencidoCrediario = fechamentoClientes.reduce((s, l) => s + l.vencido, 0);
  const faturadoCrediario = fechamentoClientes.reduce((s, l) => s + l.faturado, 0);
  const recebidoCrediario = fechamentoClientes.reduce((s, l) => s + l.recebido, 0);
  const vencidoRecebidoCrediario = fechamentoClientes.reduce((s, l) => s + l.vencidoRecebido, 0);
  const clientesVencidos = fechamentoClientes.filter((l) => l.vencido > 0).length;

  // Estoque
  type Prod = {
    id: string;
    descricao: string;
    custo: number;
    preco_venda: number;
    estoque_minimo: number;
    unidade: string;
    categorias: { nome: string } | null;
  };
  const porProduto = new Map<string, { prod: Prod; fisico: number; reservado: number }>();
  for (const e of data.estoques) {
    const p = e.produtos as unknown as Prod | null;
    if (!p) continue;
    const atual = porProduto.get(p.id) ?? { prod: p, fisico: 0, reservado: 0 };
    atual.fisico += Number(e.quantidade);
    atual.reservado += Number(e.reservado);
    porProduto.set(p.id, atual);
  }
  const linhas = [...porProduto.values()];
  const valorCusto = linhas.reduce((s, l) => s + l.fisico * Number(l.prod.custo), 0);
  const semEstoque = linhas.filter((l) => l.fisico - l.reservado <= 0);
  const baixoEstoque = linhas.filter(
    (l) => l.fisico - l.reservado > 0 && l.fisico - l.reservado < Number(l.prod.estoque_minimo),
  );

  const vendasHoje = data.pedidos.filter(
    (p) =>
      String(p.created_at).slice(0, 10) === hoje &&
      p.situacao !== "cancelado" &&
      p.situacao !== "rascunho",
  );

  // Gráficos
  const etapas = emAndamento.map((s) => ({
    nome: s.replace(/_/g, " "),
    valor: pedidosAndamento.filter((p) => p.situacao === s).length,
  }));

  const dias = Array.from({ length: 15 }).map((_, i) => somaDias(hoje, i - 7));
  const serieCaixa = dias.map((d) => ({
    dia: dateBR(d).slice(0, 5),
    receber: abertoReceber
      .filter((c) => c.vencimento === d)
      .reduce((s, c) => s + Number(c.valor) - Number(c.valor_recebido), 0),
    pagar: abertoPagar
      .filter((c) => c.vencimento === d)
      .reduce((s, c) => s + Number(c.valor) - Number(c.valor_pago), 0),
  }));

  const situacoesOrc = [
    "rascunho",
    "enviado",
    "em_negociacao",
    "aprovado",
    "rejeitado",
    "expirado",
  ];
  const orcData = situacoesOrc
    .map((s) => ({
      nome: s.replace(/_/g, " "),
      valor: data.orcamentos.filter((o) => o.situacao === s).length,
    }))
    .filter((x) => x.valor > 0);

  const alertas = [
    ...receberVencidas.map((c) => ({
      id: `r-${c.id}`,
      tipo: "Receber vencido",
      tone: "bg-destructive/15 text-destructive",
      quem: nomeCliente(c.clientes),
      vencimento: c.vencimento,
      valor: Number(c.valor) - Number(c.valor_recebido),
    })),
    ...pagarVencidas.map((c) => ({
      id: `p-${c.id}`,
      tipo: "Pagar vencido",
      tone: "bg-destructive/15 text-destructive",
      quem:
        (c.fornecedores as unknown as { nome_fantasia: string | null; razao_social: string } | null)
          ?.nome_fantasia ??
        (c.fornecedores as unknown as { razao_social: string } | null)?.razao_social ??
        c.descricao,
      vencimento: c.vencimento,
      valor: Number(c.valor) - Number(c.valor_pago),
    })),
  ]
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
    .slice(0, 10);

  const visiveis = aplicarDashboard(PECAS_DASHBOARD_VENDAS, configDashboard);
  const resumo: Record<string, ReactNode> = {
    "painel-do-dia": (
      <PainelDoDia
        vendasHoje={vendasHoje.length}
        totalVendasHoje={vendasHoje.reduce((s, p) => s + Number(p.total), 0)}
        pedidosAndamento={pedidosAndamento.length}
        receberHoje={abertoReceber
          .filter((c) => c.vencimento === hoje)
          .reduce((s, c) => s + Number(c.valor) - Number(c.valor_recebido), 0)}
        pagarHoje={abertoPagar
          .filter((c) => c.vencimento === hoje)
          .reduce((s, c) => s + Number(c.valor) - Number(c.valor_pago), 0)}
        vencidas={receberVencidas.length + pagarVencidas.length}
        semEstoque={semEstoque.length}
        baixoEstoque={baixoEstoque.length}
        totalProdutos={data.totalProdutos}
      />
    ),
  };
  const cartoes: Record<string, ReactNode> = {
    "pedidos-andamento": (
      <StatCard
        label="Pedidos em andamento"
        value={num(pedidosAndamento.length, 0)}
        icon={ClipboardList}
        tone="accent"
        hint={`${brl(valorAndamento)} em carteira`}
      />
    ),
    "orcamentos-expirados": (
      <StatCard
        label="Orçamentos expirados"
        value={num(orcamentosExpirados.length, 0)}
        icon={CalendarClock}
        tone={orcamentosExpirados.length > 0 ? "warning" : "default"}
        hint={`${orcamentosAbertos.length} em negociação`}
      />
    ),
    "a-receber": (
      <StatCard
        label="A receber em aberto"
        value={brl(saldoReceber)}
        icon={Wallet}
        tone="success"
        hint={`${receberVencidas.length} vencidas`}
      />
    ),
    "a-pagar": (
      <StatCard
        label="A pagar em aberto"
        value={brl(saldoPagar)}
        icon={Wallet}
        tone="danger"
        hint={`${pagarVencidas.length} vencidas`}
      />
    ),
    "vence-hoje": (
      <StatCard
        label="Vence hoje"
        value={num(venceHoje.length, 0)}
        icon={AlertTriangle}
        tone={venceHoje.length > 0 ? "warning" : "default"}
        hint="Contas a receber e a pagar"
      />
    ),
    "vence-7-dias": (
      <StatCard
        label="Vence em 7 dias"
        value={num(prox7.length, 0)}
        icon={CalendarClock}
        hint="Planeje o caixa da semana"
      />
    ),
    "entregas-em-rota": (
      <StatCard
        label="Entregas em rota"
        value={num(data.entregas.filter((e) => e.situacao === "em_rota").length, 0)}
        icon={Truck}
        hint={`${data.entregas.filter((e) => e.situacao === "planejada").length} planejadas`}
      />
    ),
    "valor-estoque": (
      <StatCard
        label="Valor do estoque (custo)"
        value={brl(valorCusto)}
        icon={Boxes}
        hint={`${data.totalProdutos} produtos cadastrados`}
      />
    ),
  };
  const paineis: Record<string, { largura: string; conteudo: ReactNode }> = {
    "fechamento-clientes": {
      largura: "lg:col-span-6",
      conteudo: (
        <div className="panel p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold">
                Fechamento de clientes (compras marcadas)
              </h2>
              <p className="text-xs text-muted-foreground">
                Vendas no crediário que ainda não foram acertadas, somadas por cliente.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/extrato-receber">Ver extrato completo</Link>
            </Button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total a acertar"
              value={brl(totalCrediario)}
              icon={Wallet}
              tone="accent"
              hint={`Faturado ${brl(faturadoCrediario)} − recebido ${brl(recebidoCrediario)}`}
            />
            <StatCard
              label="Já recebido"
              value={brl(recebidoCrediario)}
              icon={Wallet}
              tone="success"
              hint={`${fechamentoClientes.length} cliente(s) com faturas abertas`}
            />
            <StatCard
              label="Já vencido"
              value={brl(vencidoCrediario)}
              icon={AlertTriangle}
              tone={vencidoCrediario > 0 ? "danger" : "default"}
              hint={`${clientesVencidos} cliente(s) em atraso${vencidoRecebidoCrediario ? ` · ${brl(vencidoRecebidoCrediario)} já pago` : ""}`}
            />
            <StatCard
              label="A vencer"
              value={brl(totalCrediario - vencidoCrediario)}
              icon={CalendarClock}
              tone="success"
              hint="Próximos fechamentos"
            />
          </div>

          {fechamentoClientes.length === 0 ? (
            <EmptyState
              className="mt-4 border-0 shadow-none"
              title="Nenhum cliente com compras marcadas em aberto."
            />
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-2">Cliente</th>
                    <th className="py-2 pr-2 text-right">Compras</th>
                    <th className="py-2 pr-2">Próximo fechamento</th>
                    <th className="py-2 pr-2 text-right">Faturado</th>
                    <th className="py-2 pr-2 text-right">Já recebido</th>
                    <th className="py-2 pr-2 text-right">Vencido</th>
                    <th className="py-2 pr-2 text-right">Total a acertar</th>
                    <th className="py-2">Limite</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {fechamentoClientes.slice(0, 10).map((l) => {
                    const uso = l.limite > 0 ? (l.saldo / l.limite) * 100 : 0;
                    return (
                      <tr key={l.nome}>
                        <td className="py-2 pr-2 font-medium">{l.nome}</td>
                        <td className="py-2 pr-2 text-right text-numeric">{l.contas}</td>
                        <td className="py-2 pr-2">{l.proximo ? dateBR(l.proximo) : "—"}</td>
                        <td className="py-2 pr-2 text-right text-numeric">{brl(l.faturado)}</td>
                        <td className="py-2 pr-2 text-right text-numeric text-success">
                          {l.recebido ? brl(l.recebido) : "—"}
                        </td>
                        <td className="py-2 pr-2 text-right text-numeric text-destructive">
                          {l.vencido ? brl(l.vencido) : "—"}
                        </td>
                        <td className="py-2 pr-2 text-right text-numeric font-semibold">
                          {brl(l.saldo)}
                        </td>
                        <td className="py-2">
                          {l.limite <= 0 ? (
                            <span className="text-xs text-muted-foreground">Sem limite</span>
                          ) : uso >= 100 ? (
                            <Badge className="bg-destructive/15 text-destructive">
                              Acima do limite
                            </Badge>
                          ) : uso >= 80 ? (
                            <Badge className="bg-warning/15 text-warning">
                              {num(uso, 0)}% do limite
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {num(uso, 0)}% de {brl(l.limite)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ),
    },
    "caixa-projetado": {
      largura: "lg:col-span-4",
      conteudo: (
        <div className="panel p-4">
          <h2 className="font-display text-sm font-semibold">
            Caixa projetado (7 dias para trás e 7 para frente)
          </h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={serieCaixa} accessibilityLayer>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickFormatter={eixoMoeda}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<DashboardChartTooltip moeda />}
                  cursor={{ stroke: "var(--border)", strokeDasharray: "4 4" }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="receber"
                  name="A receber"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="pagar"
                  name="A pagar"
                  stroke="var(--chart-4)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      ),
    },
    "orcamentos-situacao": {
      largura: "lg:col-span-2",
      conteudo: (
        <div className="panel p-4">
          <h2 className="font-display text-sm font-semibold">Orçamentos por situação</h2>
          <div className="mt-4 h-72">
            {orcData.length === 0 ? (
              <EmptyState className="border-0 shadow-none" title="Nenhum orçamento registrado." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={orcData}
                    dataKey="valor"
                    nameKey="nome"
                    innerRadius={45}
                    outerRadius={80}
                  >
                    {orcData.map((_, i) => (
                      <Cell key={i} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Tooltip content={<DashboardChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      ),
    },
    "pedidos-etapa": {
      largura: "lg:col-span-3",
      conteudo: (
        <div className="panel p-4">
          <h2 className="font-display text-sm font-semibold">Pedidos por etapa</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={etapas}
                layout="vertical"
                accessibilityLayer
                barSize={16}
                margin={{ left: 0, right: 18 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  dataKey="nome"
                  type="category"
                  width={130}
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<DashboardChartTooltip />}
                  cursor={{ fill: "var(--secondary)", fillOpacity: 0.6 }}
                />
                <Bar
                  dataKey="valor"
                  name="Pedidos"
                  fill="var(--chart-1)"
                  radius={[0, 8, 8, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ),
    },
    "alertas-vencimento": {
      largura: "lg:col-span-4",
      conteudo: (
        <div className="panel p-4">
          <h2 className="font-display text-sm font-semibold">Alertas de vencimento</h2>
          {alertas.length === 0 ? (
            <EmptyState
              className="mt-4 border-0 shadow-none"
              title="Nenhuma conta vencida."
              description="Tudo em dia no financeiro."
            />
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {alertas.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <Badge className={a.tone}>{a.tipo}</Badge>
                  <span className="min-w-0 flex-1 truncate">{a.quem}</span>
                  <span className="text-xs text-muted-foreground">{dateBR(a.vencimento)}</span>
                  <span className="text-numeric font-semibold">{brl(a.valor)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ),
    },
    "pendencias-fiscais": {
      largura: "lg:col-span-6",
      conteudo: (
        <div className="panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold">Pendências fiscais</h2>
              <p className="text-xs text-muted-foreground">
                Notas emitidas com data de envio e situação, e pedidos que ainda não geraram nota.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/nfe">Notas fiscais</Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to="/balanco-fiscal">Balanço fiscal</Link>
              </Button>
            </div>
          </div>

          {erroFiscal && fiscal && <AvisoDesatualizado aoTentar={() => void refazerFiscal()} />}
          {!fiscal ? (
            erroFiscal ? (
              <ErroAoCarregar
                className="mt-3 border-0 shadow-none"
                aoTentar={() => void refazerFiscal()}
              />
            ) : (
              <div className="mt-3 h-40 animate-pulse rounded-lg bg-secondary" />
            )
          ) : (
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase text-muted-foreground">
                  Notas emitidas
                </h3>
                {(fiscal?.notas ?? []).length === 0 ? (
                  <EmptyState
                    className="mt-3 border-0 shadow-none"
                    title="Nenhuma nota gerada."
                    description="Gere a nota a partir do pedido."
                  />
                ) : (
                  <ul className="mt-2 divide-y divide-border">
                    {(fiscal?.notas ?? []).slice(0, 8).map((n) => {
                      const pend = (n.pendencias ?? []).length;
                      const envio = n.autorizada_em ?? n.transmitida_em;
                      return (
                        <li key={n.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                          <Badge
                            className={
                              n.situacao === "autorizada"
                                ? "bg-success/15 text-success"
                                : n.situacao === "rejeitada" || n.situacao === "cancelada"
                                  ? "bg-destructive/15 text-destructive"
                                  : pend > 0
                                    ? "bg-warning/15 text-warning"
                                    : "bg-primary/15 text-primary"
                            }
                          >
                            {n.situacao}
                          </Badge>
                          <span className="min-w-0 flex-1 truncate">
                            {n.numero ? `nº ${String(n.numero).padStart(4, "0")}` : "sem número"} ·{" "}
                            {nomeCliente(n.clientes)}
                            {pend > 0 && (
                              <span className="block text-xs text-warning">
                                {pend} pendência(s): {(n.pendencias ?? []).slice(0, 2).join(" · ")}
                              </span>
                            )}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {envio
                              ? `enviada ${dateBR(String(envio).slice(0, 10))}`
                              : "não enviada"}
                          </span>
                          <span className="text-numeric font-semibold">
                            {brl(Number(n.valor_total))}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase text-muted-foreground">
                  Pedidos sem nota fiscal
                </h3>
                {(fiscal?.semNota ?? []).length === 0 ? (
                  <EmptyState
                    className="mt-3 border-0 shadow-none"
                    title="Todos os pedidos têm nota."
                    description="Nenhuma pendência por pedido."
                  />
                ) : (
                  <ul className="mt-2 divide-y divide-border">
                    {(fiscal?.semNota ?? []).slice(0, 8).map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                        <Badge className="bg-warning/15 text-warning">sem nota</Badge>
                        <Link
                          to="/pedidos/$id"
                          params={{ id: p.id }}
                          className="min-w-0 flex-1 truncate hover:underline"
                        >
                          Pedido nº {String(p.numero).padStart(4, "0")} · {nomeCliente(p.clientes)}
                        </Link>
                        <span className="text-xs text-muted-foreground">
                          {dateBR(String(p.created_at).slice(0, 10))}
                        </span>
                        <span className="text-numeric font-semibold">{brl(Number(p.total))}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      ),
    },
    "orcamentos-vencidos": {
      largura: "lg:col-span-3",
      conteudo: (
        <div className="panel p-4">
          <h2 className="font-display text-sm font-semibold">Orçamentos vencidos sem resposta</h2>
          {orcamentosExpirados.length === 0 ? (
            <EmptyState
              className="mt-4 border-0 shadow-none"
              title="Nenhum orçamento expirado."
              description="Todos dentro da validade."
            />
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {orcamentosExpirados.slice(0, 8).map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <span className="text-numeric text-xs text-muted-foreground">
                    #{String(o.numero).padStart(4, "0")}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{nomeCliente(o.clientes)}</span>
                  <span className="text-xs text-muted-foreground">
                    validade {o.validade ? dateBR(o.validade) : "—"}
                  </span>
                  <span className="text-numeric font-semibold">{brl(Number(o.total))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ),
    },
    "atencao-estoque": {
      largura: "lg:col-span-3",
      conteudo: (
        <div className="panel p-4">
          <h2 className="font-display text-sm font-semibold">Atenção no estoque</h2>
          <div className="mt-2 flex gap-2">
            <Badge className="bg-destructive/15 text-destructive">
              <PackageX className="mr-1 size-3" /> {semEstoque.length} sem estoque
            </Badge>
            <Badge className="bg-warning/20 text-warning-foreground">
              <TrendingDown className="mr-1 size-3" /> {baixoEstoque.length} abaixo do mínimo
            </Badge>
          </div>
          {semEstoque.length + baixoEstoque.length === 0 ? (
            <EmptyState className="mt-4 border-0 shadow-none" title="Estoque saudável." />
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {[...semEstoque, ...baixoEstoque].slice(0, 8).map((l) => {
                const disponivel = l.fisico - l.reservado;
                return (
                  <li key={l.prod.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{l.prod.descricao}</span>
                    <span className="text-numeric text-xs text-muted-foreground">
                      disponível {num(disponivel)} {l.prod.unidade} · mínimo{" "}
                      {num(l.prod.estoque_minimo)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ),
    },
  };
  const resumoVisiveis = visiveis.filter((p) => p.secao === "resumo" && resumo[p.id]);
  const cartoesVisiveis = visiveis.filter((p) => p.secao === "indicadores" && cartoes[p.id]);
  const paineisVisiveis = visiveis.filter((p) => p.secao === "paineis" && paineis[p.id]);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Pedidos em andamento, orçamentos, contas a receber e a pagar, alertas de vencimento e saúde do estoque."
        actions={
          <div className="flex gap-2">
            {gestao && (
              <Button variant="outline" size="sm" onClick={() => setPersonalizando(true)}>
                <SlidersHorizontal className="size-4" /> Personalizar
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link to="/pedidos">Pedidos</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/fluxo-caixa">Fluxo de caixa</Link>
            </Button>
          </div>
        }
      />

      {isError && <AvisoDesatualizado aoTentar={() => void refetch()} />}

      {resumoVisiveis.map((p) => (
        <div key={p.id}>{resumo[p.id]}</div>
      ))}

      <div className="panel mb-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-sm font-semibold">Período de referência</h2>
          <div
            role="group"
            aria-label="Atalhos de período"
            className="inline-flex flex-wrap gap-1 rounded-lg bg-secondary p-1"
          >
            {ATALHOS_PERIODO.map((a) => {
              const ativo = atalhoAtivo(periodo) === a.id;
              return (
                <Button
                  key={a.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={ativo}
                  onClick={() => setPeriodo(periodoDoAtalho(a.id))}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    ativo
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-background hover:text-foreground",
                  )}
                >
                  {a.rotulo}
                </Button>
              );
            })}
            <span
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium",
                atalhoAtivo(periodo) === null
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              Personalizado
            </span>
          </div>
        </div>
        <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
          <div>
            <Label htmlFor="dashboard-de">De</Label>
            <Input
              id="dashboard-de"
              type="date"
              value={periodo.de}
              onChange={(e) => setDe(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="dashboard-ate">Até</Label>
            <Input
              id="dashboard-ate"
              type="date"
              value={periodo.ate}
              onChange={(e) => setAte(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-5 border-t border-border pt-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-sm font-semibold">Faturamento por período</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {dateBR(periodo.de)} — {dateBR(periodo.ate)}
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-numeric">
                {brl(receitaPeriodo)}
              </p>
            </div>
            <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Custo</dt>
                <dd className="mt-1 text-numeric font-semibold">{brl(custoPeriodo)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Lucro · {num(margemPeriodo, 1)}%</dt>
                <dd
                  className={cn(
                    "mt-1 text-numeric font-semibold",
                    lucroPeriodo >= 0 ? "text-success" : "text-destructive",
                  )}
                >
                  {brl(lucroPeriodo)}
                </dd>
              </div>
            </dl>
          </div>
          <div
            className="mt-4 h-64 min-w-0"
            role="region"
            aria-label="Gráfico de faturamento diário"
          >
            {faturamentoDiario.length === 0 ? (
              <EmptyState className="border-0 shadow-none" title="Selecione um período válido." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={faturamentoDiario}
                  accessibilityLayer
                  margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
                >
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="data"
                    tickFormatter={(d: string) => dateBR(d).slice(0, 5)}
                    minTickGap={32}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={eixoMoeda}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    content={<DashboardChartTooltip moeda />}
                    labelFormatter={(d) => dateBR(String(d))}
                    cursor={{ stroke: "var(--border)", strokeDasharray: "4 4" }}
                  />
                  <Line
                    type="linear"
                    dataKey="faturamento"
                    name="Faturamento"
                    stroke="var(--chart-1)"
                    strokeWidth={3}
                    dot={
                      faturamentoDiario.length <= 7
                        ? { r: 3, fill: "var(--chart-1)", stroke: "var(--card)", strokeWidth: 2 }
                        : false
                    }
                    activeDot={{ r: 6, stroke: "var(--card)", strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {resumoVisiveis.length + cartoesVisiveis.length + paineisVisiveis.length === 0 && (
        <EmptyState
          title="Nenhum cartão ou painel ligado"
          description={
            gestao
              ? "Use o botão Personalizar para escolher o que o dashboard mostra."
              : "A administração da empresa escolheu não mostrar nada aqui."
          }
        />
      )}

      {cartoesVisiveis.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cartoesVisiveis.map((p) => (
            <div key={p.id} className="contents">
              {cartoes[p.id]}
            </div>
          ))}
        </div>
      )}

      {paineisVisiveis.length > 0 && (
        <div className="mt-6 grid gap-4 lg:grid-cols-6">
          {paineisVisiveis.map((p) => (
            <div key={p.id} className={`${paineis[p.id]?.largura ?? ""} [&>.panel]:h-full`}>
              {paineis[p.id]?.conteudo}
            </div>
          ))}
        </div>
      )}

      {gestao && (
        <PersonalizarDashboardDialog
          aberto={personalizando}
          aoMudar={setPersonalizando}
          disponiveis={PECAS_DASHBOARD_VENDAS}
          config={configDashboard ?? null}
          painel={PAINEL_VENDAS}
        />
      )}
    </>
  );
}

type AcaoCartao = { label: string; to: string };

function CartaoIndicador({
  titulo,
  icon: Icon,
  tom,
  principal,
  legenda,
  linhas,
  acoes,
}: {
  titulo: string;
  icon: typeof Wallet;
  tom: "jade" | "petroleo" | "menta";
  principal: string;
  legenda: string;
  linhas: Array<{ label: string; valor: string }>;
  acoes: AcaoCartao[];
}) {
  const cores = {
    jade: "bg-jade text-jade-foreground",
    petroleo: "bg-petroleo text-petroleo-foreground",
    menta: "bg-menta text-menta-foreground border border-border",
  }[tom];
  const botao =
    tom === "petroleo"
      ? "bg-petroleo-foreground/10 text-petroleo-foreground hover:bg-petroleo-foreground/20"
      : "bg-jade-foreground/10 text-jade-foreground hover:bg-jade-foreground/15";
  return (
    <section className={`flex flex-col rounded-2xl p-5 shadow-panel ${cores}`}>
      <div className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-full bg-current/10">
          <Icon className="size-4" />
        </span>
        <h2 className="font-display text-base font-semibold">{titulo}</h2>
        <span className="ml-auto text-[11px] font-medium uppercase tracking-wider opacity-70">
          Hoje
        </span>
      </div>
      <p className="mt-4 font-display text-3xl font-bold tabular-nums">{principal}</p>
      <p className="text-sm opacity-80">{legenda}</p>
      <dl className="mt-4 space-y-1.5 text-sm">
        {linhas.map((l) => (
          <div
            key={l.label}
            className="flex justify-between gap-3 border-t border-current/15 pt-1.5"
          >
            <dt className="opacity-80">{l.label}</dt>
            <dd className="font-semibold tabular-nums">{l.valor}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {acoes.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${botao}`}
          >
            {a.label} <ArrowRight className="size-3" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function PainelDoDia(p: {
  vendasHoje: number;
  totalVendasHoje: number;
  pedidosAndamento: number;
  receberHoje: number;
  pagarHoje: number;
  vencidas: number;
  semEstoque: number;
  baixoEstoque: number;
  totalProdutos: number;
}) {
  const rapidas = [
    { label: "Adicionar produto", to: "/produtos", icon: PackagePlus },
    { label: "Realizar venda", to: "/pdv", icon: ShoppingBag },
    { label: "Repor estoque", to: "/sugestao-compra", icon: PackageCheck },
    { label: "Pagar conta", to: "/contas-pagar", icon: Receipt },
  ];
  return (
    <div className="mb-6 space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {rapidas.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 text-sm font-semibold shadow-panel transition-colors hover:border-primary hover:bg-menta"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-jade text-jade-foreground">
              <a.icon className="size-4" />
            </span>
            {a.label}
          </Link>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <CartaoIndicador
          titulo="Vendas"
          icon={ShoppingBag}
          tom="jade"
          principal={brl(p.totalVendasHoje)}
          legenda={`${p.vendasHoje} ${p.vendasHoje === 1 ? "pedido" : "pedidos"} hoje`}
          linhas={[{ label: "Pedidos em andamento", valor: num(p.pedidosAndamento, 0) }]}
          acoes={[
            { label: "Pedidos", to: "/pedidos" },
            { label: "Orçamentos", to: "/orcamentos" },
          ]}
        />
        <CartaoIndicador
          titulo="Financeiro"
          icon={Wallet}
          tom="petroleo"
          principal={brl(p.receberHoje - p.pagarHoje)}
          legenda="Saldo previsto para hoje"
          linhas={[
            { label: "A receber hoje", valor: brl(p.receberHoje) },
            { label: "A pagar hoje", valor: brl(p.pagarHoje) },
            { label: "Contas vencidas", valor: num(p.vencidas, 0) },
          ]}
          acoes={[
            { label: "Fluxo de caixa", to: "/fluxo-caixa" },
            { label: "A receber", to: "/contas-receber" },
            { label: "A pagar", to: "/contas-pagar" },
          ]}
        />
        <CartaoIndicador
          titulo="Estoque"
          icon={Boxes}
          tom="menta"
          principal={num(p.semEstoque + p.baixoEstoque, 0)}
          legenda="Produtos pedindo reposição"
          linhas={[
            { label: "Sem saldo", valor: num(p.semEstoque, 0) },
            { label: "Abaixo do mínimo", valor: num(p.baixoEstoque, 0) },
            { label: "Produtos cadastrados", valor: num(p.totalProdutos, 0) },
          ]}
          acoes={[
            { label: "Estoque", to: "/estoque" },
            { label: "Sugestão de reposição", to: "/sugestao-compra" },
          ]}
        />
      </div>
    </div>
  );
}
