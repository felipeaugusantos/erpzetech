import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowLeft, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/app/PageHeader";
import { ModuloBloqueado } from "@/components/app/ModuloCnae";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useModulosCnae } from "@/lib/cnae";
import { dateBR, dateTimeBR, timeBR } from "@/lib/format";
import { listarLembretes } from "@/lib/lembretes-historico.functions";
import { confirmacaoLembrete, ROTULOS_LEMBRETE, situacaoLembrete } from "@/lib/lembretes-historico";

const dataBusca = z.union([z.literal(""), z.iso.date()]).catch("");
const busca = z.object({
  inicio: dataBusca,
  fim: dataBusca,
  status: z.enum(["todos", "enviado", "nao_entregue", "cancelado", "pendente"]).catch("todos"),
  pagina: z.coerce.number().int().min(1).max(100000).catch(1),
});
type Busca = z.output<typeof busca>;
const opcoes = (filtros: Busca) =>
  queryOptions({
    queryKey: ["clinica-lembretes", filtros],
    queryFn: () => listarLembretes({ data: filtros }),
    refetchInterval: 30_000,
  });

export const Route = createFileRoute("/_authenticated/clinica-lembretes")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): Busca => busca.parse(search),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(opcoes(deps)),
  head: () => ({
    meta: [
      { title: "Lembretes enviados — ERP Ze Tech" },
      {
        name: "description",
        content:
          "Histórico dos lembretes de vacina e retorno, com data, horário, situação e confirmação de entrega.",
      },
      { property: "og:title", content: "Lembretes enviados — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Acompanhamento dos avisos de WhatsApp da clínica por período e situação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HistoricoModulo,
  pendingComponent: () => <div className="h-40 animate-pulse bg-muted" />,
  errorComponent: () => <ErroHistorico />,
  notFoundComponent: () => <EmptyState title="Histórico não encontrado" />,
});

function ErroHistorico() {
  const router = useRouter();
  return (
    <EmptyState
      title="Não foi possível carregar os lembretes"
      action={<Button onClick={() => void router.invalidate()}>Tentar novamente</Button>}
    />
  );
}

function HistoricoModulo() {
  const modulos = useModulosCnae();
  if (modulos.carregando) return <div className="h-40 animate-pulse bg-muted" />;
  if (!modulos.clinica) return <ModuloBloqueado modulo="clinica" />;
  return <Historico />;
}

function Historico() {
  const filtros = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data, refetch, isFetching, error } = useSuspenseQuery(opcoes(filtros));
  const mudar = (patch: Partial<Busca>) =>
    void navigate({ search: (anterior) => ({ ...anterior, ...patch, pagina: patch.pagina ?? 1 }) });
  const paginas = Math.max(1, Math.ceil(data.total / 30));
  return (
    <div>
      <PageHeader
        title="Lembretes enviados"
        description="Vacinas e retornos · Horários de Brasília"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/clinica-whatsapp">
                <ArrowLeft className="size-4" />
                WhatsApp da clínica
              </Link>
            </Button>
            <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
              <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-4 border-y py-4 lg:grid-cols-4">
        {[
          {
            label: "Enviados",
            valor: data.resumo.enviado,
            detalhe: `${data.resumo.entregue} com entrega confirmada`,
            classe: "text-success",
          },
          {
            label: "Não entregues",
            valor: data.resumo.naoEntregue,
            detalhe: "Falhas registradas",
            classe: "text-destructive",
          },
          {
            label: "Cancelados",
            valor: data.resumo.cancelado,
            detalhe: "Avisos cancelados",
            classe: "text-muted-foreground",
          },
          {
            label: "Pendentes",
            valor: data.resumo.pendente,
            detalhe: "Na fila ou em envio",
            classe: "text-foreground",
          },
        ].map((item) => (
          <div key={item.label}>
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <p className={`text-3xl font-semibold tabular-nums ${item.classe}`}>{item.valor}</p>
            <p className="mt-1 text-xs text-muted-foreground">{item.detalhe}</p>
          </div>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 space-y-1 sm:flex-none">
          <Label htmlFor="lembrete-inicio">Registrados desde</Label>
          <Input
            id="lembrete-inicio"
            type="date"
            value={filtros.inicio}
            max={filtros.fim || undefined}
            onChange={(e) => mudar({ inicio: e.target.value })}
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1 sm:flex-none">
          <Label htmlFor="lembrete-fim">Até</Label>
          <Input
            id="lembrete-fim"
            type="date"
            value={filtros.fim}
            min={filtros.inicio || undefined}
            onChange={(e) => mudar({ fim: e.target.value })}
          />
        </div>
        <div className="w-full space-y-1 sm:w-48">
          <Label htmlFor="lembrete-status">Situação</Label>
          <Select
            value={filtros.status}
            onValueChange={(v) => mudar({ status: busca.shape.status.parse(v) })}
          >
            <SelectTrigger id="lembrete-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas as situações</SelectItem>
              <SelectItem value="enviado">Enviado</SelectItem>
              <SelectItem value="nao_entregue">Não entregue</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
              <SelectItem value="pendente">Pendente</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {(filtros.inicio || filtros.fim || filtros.status !== "todos") && (
          <Button variant="ghost" onClick={() => mudar({ inicio: "", fim: "", status: "todos" })}>
            Limpar filtros
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          A atualização falhou. Os últimos dados carregados continuam abaixo.
        </p>
      )}
      {data.linhas.length === 0 ? (
        <EmptyState title="Nenhum lembrete neste período" />
      ) : (
        <div className="overflow-x-auto rounded border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tutor / pet</TableHead>
                <TableHead>Lembrete</TableHead>
                <TableHead>Registro</TableHead>
                <TableHead>Data de envio</TableHead>
                <TableHead>Horário de envio</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead>Última atualização</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.linhas.map((linha) => {
                const grupo = situacaoLembrete(linha.situacao);
                return (
                  <TableRow key={linha.id}>
                    <TableCell className="min-w-44 max-w-64 whitespace-normal">
                      <p className="break-words font-medium">
                        {linha.variaveis.cliente || "Tutor não informado"}
                      </p>
                      <p className="text-xs text-muted-foreground">{linha.variaveis.pet || "—"}</p>
                    </TableCell>
                    <TableCell className="min-w-36 whitespace-normal">
                      <p>
                        {linha.tipo === "reforco_vacina"
                          ? "Vacina / vermífugo"
                          : "Retorno de consulta"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[linha.variaveis.data, linha.variaveis.hora, linha.variaveis.itens]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {dateTimeBR(linha.created_at)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{dateBR(linha.enviada_em)}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {timeBR(linha.enviada_em)}
                    </TableCell>
                    <TableCell className="min-w-48">
                      <Badge
                        variant={
                          grupo === "nao_entregue"
                            ? "destructive"
                            : grupo === "enviado"
                              ? "default"
                              : "secondary"
                        }
                      >
                        {ROTULOS_LEMBRETE[grupo]}
                      </Badge>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {confirmacaoLembrete(linha.situacao)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {linha.tentativas} tentativa(s)
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {dateTimeBR(linha.updated_at)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {data.total} lembrete(s) · Página {filtros.pagina} de {paginas}
        </p>
        <div className="flex gap-2">
          <Button
            size="icon"
            variant="outline"
            aria-label="Página anterior"
            disabled={filtros.pagina <= 1}
            onClick={() => mudar({ pagina: filtros.pagina - 1 })}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="outline"
            aria-label="Próxima página"
            disabled={filtros.pagina >= paginas}
            onClick={() => mudar({ pagina: filtros.pagina + 1 })}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
