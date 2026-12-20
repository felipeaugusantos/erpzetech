import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Percent,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { brl, dateTimeBR, num } from "@/lib/format";
import { ATALHOS_PERIODO, atalhoAtivo, periodoDoAtalho, usePeriodo } from "@/lib/periodo";
import { duracao, lerPainel, limitesDoPeriodo, resumoDoPainel } from "@/lib/nfe-painel";
import { EmptyState, PageHeader, StatCard } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/nfe-painel")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Painel de emissões — ERP Ze Tech" },
      {
        name: "description",
        content:
          "Acompanhe as notas fiscais autorizadas, rejeitadas e aguardando a Receita, com movimento por dia.",
      },
      { property: "og:title", content: "Painel de emissões — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Situação das notas fiscais emitidas no período, atualizada sozinha.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PainelEmissoes,
});

const SITUACOES: Record<string, { label: string; tone: string }> = {
  rascunho: { label: "Rascunho", tone: "bg-muted text-muted-foreground" },
  pronta: { label: "Pronta para transmitir", tone: "bg-mint/15 text-accent-foreground" },
  transmitida: { label: "Aguardando Receita", tone: "bg-primary/15 text-primary" },
  autorizada: { label: "Autorizada", tone: "bg-success/15 text-success" },
  rejeitada: { label: "Rejeitada", tone: "bg-destructive/15 text-destructive" },
  cancelada: { label: "Cancelada", tone: "bg-destructive/10 text-destructive" },
};
const MODELOS: Record<string, string> = { nfe: "NF-e", nfce: "NFC-e", nfse: "NFS-e" };
const COLUNAS =
  "id, numero, serie, modelo, situacao, ambiente, valor_total, mensagem, created_at, clientes(nome)";

type Linha = {
  id: string;
  numero: number | null;
  serie: number | null;
  modelo: string | null;
  situacao: string;
  ambiente: string | null;
  valor_total: number | null;
  mensagem: string | null;
  created_at: string;
  clientes: { nome: string | null } | null;
};

function Selo({ situacao }: { situacao: string }) {
  const s = SITUACOES[situacao] ?? { label: situacao, tone: "bg-muted text-muted-foreground" };
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${s.tone}`}>
      {s.label}
    </span>
  );
}

function PainelEmissoes() {
  const { periodo, setPeriodo, setDe, setAte } = usePeriodo();
  const ativo = atalhoAtivo(periodo);
  const { inicio, fim } = limitesDoPeriodo(periodo.de, periodo.ate);

  const resumoQ = useQuery({
    queryKey: ["nfe-painel", "resumo", periodo.de, periodo.ate],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("nfe_painel_emissoes", {
        p_de: periodo.de,
        p_ate: periodo.ate,
      });
      if (error) throw error;
      return lerPainel(data);
    },
  });

  const atencaoQ = useQuery({
    queryKey: ["nfe-painel", "atencao", periodo.de, periodo.ate],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nfe")
        .select(COLUNAS)
        .in("situacao", ["rejeitada", "transmitida", "pronta"])
        .gte("created_at", inicio)
        .lt("created_at", fim)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(20);
      if (error) throw error;
      return (data ?? []) as Linha[];
    },
  });

  const ultimasQ = useQuery({
    queryKey: ["nfe-painel", "ultimas", periodo.de, periodo.ate],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nfe")
        .select(COLUNAS)
        .gte("created_at", inicio)
        .lt("created_at", fim)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(15);
      if (error) throw error;
      return (data ?? []) as Linha[];
    },
  });

  const painel = resumoQ.data ?? lerPainel(null);
  const r = resumoDoPainel(painel);
  const maiorDia = Math.max(
    1,
    ...painel.dias.map((d) => d.autorizadas + d.rejeitadas + d.canceladas + d.pendentes),
  );
  const emTeste = painel.ambientes.find((a) => a.ambiente === "homologacao")?.qtd ?? 0;
  const atualizar = () => {
    void resumoQ.refetch();
    void atencaoQ.refetch();
    void ultimasQ.refetch();
  };
  const erro = resumoQ.error ?? atencaoQ.error ?? ultimasQ.error;

  return (
    <div>
      <PageHeader
        title="Painel de emissões"
        description="Situação das notas fiscais do período. Atualiza sozinho a cada 30 segundos."
        actions={
          <>
            {resumoQ.dataUpdatedAt > 0 && (
              <span className="text-xs text-muted-foreground">
                Atualizado às {new Date(resumoQ.dataUpdatedAt).toLocaleTimeString("pt-BR")}
              </span>
            )}
            <Button variant="outline" size="sm" onClick={atualizar} disabled={resumoQ.isFetching}>
              <RefreshCw className={`size-4 ${resumoQ.isFetching ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
            <Button asChild size="sm">
              <Link to="/nfe">
                <FileText className="size-4" />
                Notas fiscais
              </Link>
            </Button>
          </>
        }
      />

      <div className="panel mb-5 flex flex-wrap items-end gap-3 p-3">
        <div>
          <Label htmlFor="painel-de">De</Label>
          <Input
            id="painel-de"
            type="date"
            value={periodo.de}
            onChange={(e) => setDe(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="painel-ate">Até</Label>
          <Input
            id="painel-ate"
            type="date"
            value={periodo.ate}
            onChange={(e) => setAte(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ATALHOS_PERIODO.map((a) => (
            <Button
              key={a.id}
              size="sm"
              variant={ativo === a.id ? "default" : "outline"}
              onClick={() => setPeriodo(periodoDoAtalho(a.id))}
            >
              {a.rotulo}
            </Button>
          ))}
        </div>
      </div>

      {erro && (
        <div className="panel mb-5 border-destructive/40 p-4 text-sm text-destructive">
          Não foi possível carregar o painel. Tente atualizar.
        </div>
      )}

      {emTeste > 0 && (
        <div className="panel mb-5 flex items-start gap-2 bg-warning/5 p-3 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-foreground" />
          <p>
            {num(emTeste, 0)}{" "}
            {emTeste === 1 ? "nota do período foi feita" : "notas do período foram feitas"} em
            ambiente de teste (homologação) e não {emTeste === 1 ? "tem" : "têm"} valor fiscal.
          </p>
        </div>
      )}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Autorizadas"
          value={num(r.autorizadas, 0)}
          hint={brl(r.valorAutorizado)}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Aguardando Receita"
          value={num(r.aguardando, 0)}
          hint="Enviadas e ainda sem resposta"
          icon={Clock}
          tone={r.aguardando > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Rejeitadas"
          value={num(r.rejeitadas, 0)}
          hint="Precisam de correção e novo envio"
          icon={XCircle}
          tone={r.rejeitadas > 0 ? "danger" : "default"}
        />
        <StatCard
          label="A transmitir"
          value={num(r.aTransmitir, 0)}
          hint="Rascunhos e prontas para enviar"
          icon={Send}
          tone="accent"
        />
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Taxa de autorização"
          value={r.taxaAutorizacao === null ? "—" : `${num(r.taxaAutorizacao, 1)}%`}
          hint="Autorizadas sobre as respondidas pela Receita"
          icon={Percent}
        />
        <StatCard
          label="Tempo médio até autorizar"
          value={duracao(painel.segundosAutorizacao)}
          hint="Do envio à resposta da Receita"
          icon={Clock}
        />
        <StatCard
          label="Canceladas"
          value={num(r.canceladas, 0)}
          hint={`${num(r.total, 0)} notas no período`}
          icon={XCircle}
        />
        <StatCard
          label="Em contingência"
          value={num(painel.contingencia, 0)}
          hint="Emitidas com a Receita fora do ar"
          icon={AlertTriangle}
          tone={painel.contingencia > 0 ? "warning" : "default"}
        />
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <section className="panel p-4 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold">Movimento por dia</h2>
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="size-2.5 rounded-sm bg-success" /> Autorizadas
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2.5 rounded-sm bg-destructive" /> Rejeitadas
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2.5 rounded-sm bg-primary/40" /> Em andamento
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2.5 rounded-sm bg-muted-foreground/40" /> Canceladas
              </span>
            </div>
          </div>
          {painel.dias.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {resumoQ.isLoading ? "Carregando…" : "Nenhuma nota no período."}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {painel.dias.map((d) => {
                const total = d.autorizadas + d.rejeitadas + d.canceladas + d.pendentes;
                const pct = (q: number) => `${(q / maiorDia) * 100}%`;
                return (
                  <li
                    key={d.dia}
                    className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm"
                  >
                    <span className="text-numeric text-muted-foreground">
                      {d.dia.slice(8, 10)}/{d.dia.slice(5, 7)}
                    </span>
                    <div className="flex h-5 overflow-hidden rounded bg-secondary">
                      <div className="bg-success" style={{ width: pct(d.autorizadas) }} />
                      <div className="bg-destructive" style={{ width: pct(d.rejeitadas) }} />
                      <div className="bg-primary/40" style={{ width: pct(d.pendentes) }} />
                      <div
                        className="bg-muted-foreground/40"
                        style={{ width: pct(d.canceladas) }}
                      />
                    </div>
                    <span className="text-numeric whitespace-nowrap text-right">
                      {num(total, 0)} · {brl(d.valor)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="panel p-4">
          <h2 className="mb-3 font-display text-base font-semibold">Autorizadas por tipo</h2>
          {painel.modelos.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Nenhuma nota autorizada no período.
            </p>
          ) : (
            <ul className="divide-y">
              {painel.modelos.map((m) => (
                <li key={m.modelo} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="font-medium">{MODELOS[m.modelo] ?? m.modelo}</span>
                  <span className="text-numeric text-right">
                    {num(m.qtd, 0)} · {brl(m.valor)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mb-5">
        <h2 className="mb-2 font-display text-base font-semibold">Precisam de atenção</h2>
        {(atencaoQ.data ?? []).length === 0 ? (
          <EmptyState
            title={atencaoQ.isLoading ? "Carregando…" : "Nada pendente."}
            description="Notas rejeitadas, prontas para transmitir ou aguardando a Receita aparecem aqui."
          />
        ) : (
          <TabelaNotas linhas={atencaoQ.data ?? []} comMotivo />
        )}
      </section>

      <section>
        <h2 className="mb-2 font-display text-base font-semibold">Últimas notas</h2>
        {(ultimasQ.data ?? []).length === 0 ? (
          <EmptyState
            title={ultimasQ.isLoading ? "Carregando…" : "Nenhuma nota no período."}
            description="Escolha outro período ou gere uma nota em Notas fiscais."
          />
        ) : (
          <TabelaNotas linhas={ultimasQ.data ?? []} />
        )}
      </section>
    </div>
  );
}

function TabelaNotas({ linhas, comMotivo = false }: { linhas: Linha[]; comMotivo?: boolean }) {
  return (
    <div className="panel overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nota</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Criada em</TableHead>
            <TableHead>Situação</TableHead>
            {comMotivo && <TableHead>Motivo</TableHead>}
            <TableHead className="text-right">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {linhas.map((n) => (
            <TableRow key={n.id}>
              <TableCell className="whitespace-nowrap font-medium">
                {MODELOS[n.modelo ?? "nfe"] ?? "Nota"}{" "}
                {n.numero ? String(n.numero).padStart(6, "0") : "sem número"}
                {n.serie ? ` · série ${n.serie}` : ""}
                {n.ambiente === "homologacao" && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">teste</span>
                )}
              </TableCell>
              <TableCell>{n.clientes?.nome ?? "—"}</TableCell>
              <TableCell className="whitespace-nowrap">{dateTimeBR(n.created_at)}</TableCell>
              <TableCell>
                <Selo situacao={n.situacao} />
              </TableCell>
              {comMotivo && (
                <TableCell className="max-w-md text-sm text-muted-foreground">
                  {n.mensagem ?? "—"}
                </TableCell>
              )}
              <TableCell className="text-right text-numeric">
                {brl(Number(n.valor_total ?? 0))}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
