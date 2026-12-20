import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ClipboardList, FileText, Printer, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ModuloBloqueado } from "@/components/app/ModuloCnae";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { MiniGraficoExame } from "@/components/app/MiniGraficoExame";
import { AnexosClinicos } from "@/components/app/AnexosClinicos";
import { ExcluirExame } from "@/components/app/ExcluirExame";
import { CompararExames } from "@/components/app/CompararExames";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useModulosCnae } from "@/lib/cnae";
import {
  SITUACOES_EXAME,
  formatarNumero,
  rotuloFaixa,
  valorDoResultado,
  type ExameClinico,
  type ResumoExame,
} from "@/lib/exames";
import { evolucaoDosLaudos, historicoParaImpressao } from "@/lib/laudos-pet";
import { ESPECIES, rotulo } from "@/lib/pet";
import { dateBR, dateTimeBR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/clinica-laudos")({
  staticData: { sitemap: false },
  validateSearch: (
    search: Record<string, unknown>,
  ): { pet: string | undefined; comparar?: boolean } => ({
    pet: typeof search["pet"] === "string" ? search["pet"] : undefined,
    ...(search["comparar"] === true || search["comparar"] === "true" ? { comparar: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Laudos e evolução do pet — ERP Ze Tech" },
      {
        name: "description",
        content: "Laudos do paciente, valores anteriores e evolução dos resultados veterinários.",
      },
      { property: "og:title", content: "Laudos e evolução do pet — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Histórico de laudos e minigráficos dos resultados do paciente.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Tela,
});

type Lista = {
  pet: { nome: string; especie: string; raca: string | null };
  tutor: string;
  exames: ResumoExame[];
};
function Tela() {
  const { pet } = Route.useSearch();
  const navegar = useNavigate();
  const [busca, setBusca] = useState("");
  const [termo, setTermo] = useState("");
  const pacientes = useQuery({
    queryKey: ["clinica-pacientes", termo],
    enabled: termo.trim().length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_pacientes", { p_busca: termo });
      if (error) throw error;
      return data as unknown as { id: string; nome: string; especie: string; tutor: string }[];
    },
  });
  const modulos = useModulosCnae();
  if (modulos.carregando) return <div className="panel h-40 animate-pulse" />;
  if (!modulos.clinica) return <ModuloBloqueado modulo="clinica" />;
  return (
    <div className="min-w-0">
      {!pet && <PageHeader title="Laudos por paciente" />}
      <form
        className="mb-4 flex max-w-xl gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTermo(busca.trim());
        }}
      >
        <Input
          aria-label="Buscar paciente"
          placeholder="Nome do paciente ou tutor"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <Button type="submit" variant="outline" disabled={busca.trim().length < 2}>
          Buscar
        </Button>
      </form>
      {pacientes.isFetching && (
        <p className="mb-4 text-sm text-muted-foreground">Buscando pacientes…</p>
      )}
      {pacientes.error && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {pacientes.error.message}
        </p>
      )}
      {termo && pacientes.data?.length === 0 && <EmptyState title="Nenhum paciente encontrado" />}
      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {pacientes.data?.map((p) => (
          <Button
            key={p.id}
            variant="outline"
            className="h-auto justify-start whitespace-normal py-3 text-left"
            onClick={() => {
              void navegar({ to: "/clinica-laudos", search: { pet: p.id } });
              setTermo("");
              setBusca("");
            }}
          >
            <span className="min-w-0">
              <span className="block break-words font-semibold">{p.nome}</span>
              <span className="block break-words text-xs text-muted-foreground">
                {rotulo(ESPECIES, p.especie)} · Tutor(a): {p.tutor}
              </span>
            </span>
          </Button>
        ))}
      </div>
      {pet ? (
        <Laudos key={pet} petId={pet} />
      ) : (
        !termo && <EmptyState title="Escolha um paciente" />
      )}
    </div>
  );
}

function Laudos({ petId }: { petId: string }) {
  const { comparar } = Route.useSearch();
  const [busca, setBusca] = useState("");
  const [imprimindo, setImprimindo] = useState(false);
  const [emissao, setEmissao] = useState("");
  const lista = useQuery({
    queryKey: ["clinica-exames-pet", petId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_exames_do_pet", { p_pet_id: petId });
      if (error) throw error;
      return data as unknown as Lista;
    },
  });
  const detalhes = useQueries({
    queries: (lista.data?.exames ?? []).map((e) => ({
      queryKey: ["clinica-exame", e.id],
      queryFn: async () => {
        const { data, error } = await supabase.rpc("clinica_exame_get", { p_id: e.id });
        if (error) throw error;
        return data as unknown as ExameClinico;
      },
    })),
  });
  const exames = historicoParaImpressao(detalhes.flatMap((d) => (d.data ? [d.data] : [])));
  const grupos = evolucaoDosLaudos(exames).filter((g) =>
    g.nome.toLowerCase().includes(busca.trim().toLowerCase()),
  );
  const falha = lista.error ?? detalhes.find((d) => d.error)?.error;
  const carregando = lista.isPending || detalhes.some((d) => d.isPending);
  return (
    <div className="min-w-0">
      <PageHeader title={lista.data ? `Laudos — ${lista.data.pet.nome}` : "Laudos do paciente"} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <p className="text-sm text-muted-foreground">
          {lista.data && (
            <>
              {rotulo(ESPECIES, lista.data.pet.especie)}
              {lista.data.pet.raca ? ` · ${lista.data.pet.raca}` : ""} · Tutor(a):{" "}
              {lista.data.tutor}
            </>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={carregando || !!falha || !exames.length}
            onClick={() => {
              setEmissao(new Date().toISOString());
              setImprimindo(true);
            }}
          >
            <Printer className="size-4" />
            Imprimir histórico
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/clinica-prontuario" search={{ pet: petId }}>
              <ArrowLeft className="size-4" />
              Prontuário
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link
              to="/clinica-exames"
              search={{ pet: petId, exame: undefined, atendimento: undefined }}
            >
              <ClipboardList className="size-4" />
              Exames
            </Link>
          </Button>
        </div>
      </div>
      {falha ? (
        <div className="grid gap-2">
          <p className="text-sm text-destructive">{falha.message}</p>
          <Button
            variant="outline"
            onClick={() => {
              void lista.refetch();
              detalhes.forEach((d) => {
                void d.refetch();
              });
            }}
          >
            Tentar novamente
          </Button>
        </div>
      ) : carregando ? (
        <div className="h-40 animate-pulse bg-muted" aria-label="Carregando laudos" />
      ) : (
        <Tabs defaultValue={comparar ? "comparar" : "laudos"}>
          <TabsList className="h-auto flex-wrap justify-start gap-1">
            <TabsTrigger value="laudos">
              <FileText className="size-4" />
              Todos os laudos ({exames.length})
            </TabsTrigger>
            <TabsTrigger value="consultas">
              <FileText className="size-4" />
              Anexos das consultas
            </TabsTrigger>
            <TabsTrigger value="evolucao">
              <TrendingUp className="size-4" />
              Evolução
            </TabsTrigger>
            <TabsTrigger value="comparar">
              <FileText className="size-4" /> Comparar datas
            </TabsTrigger>
          </TabsList>
          <TabsContent value="comparar" className="mt-4">
            <CompararExames key={petId} petId={petId} exames={exames} />
          </TabsContent>
          <TabsContent value="laudos" className="mt-4 grid gap-3">
            {!exames.length && <EmptyState title="Nenhum laudo registrado" />}
            {exames.map((e) => (
              <details key={e.id} className="min-w-0 border-b pb-3">
                <summary className="cursor-pointer py-3">
                  <span className="font-semibold">{e.nome}</span>
                  <span className="ml-2 text-sm text-muted-foreground">
                    {dateBR(e.data_coleta)}
                    {e.laboratorio ? ` · ${e.laboratorio}` : ""}
                  </span>
                  <Badge
                    className="ml-2"
                    variant={e.situacao === "fechado" ? "default" : "outline"}
                  >
                    {rotulo(SITUACOES_EXAME, e.situacao)}
                  </Badge>
                </summary>
                <div className="grid gap-3">
                  <p className="text-sm text-muted-foreground">
                    {e.veterinario.nome} · CRMV {e.veterinario.crmv}-{e.veterinario.crmv_uf}
                  </p>
                  <p className="text-sm">
                    Coleta: {dateBR(e.data_coleta)} · Consulta:{" "}
                    {e.data_consulta ? dateBR(e.data_consulta) : "Sem consulta vinculada"} · Laudo
                    validado: {e.fechado_em ? dateTimeBR(e.fechado_em) : "Ainda não validado"}
                  </p>
                  <p className="text-sm">
                    Emissão do laudo original:{" "}
                    {e.data_emissao ? dateBR(e.data_emissao) : "Não informada"}
                  </p>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Campo</TableHead>
                          <TableHead>Resultado</TableHead>
                          <TableHead>Referência</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {e.resultados.map((r) => (
                          <TableRow key={r.id}>
                            <TableCell>{r.nome}</TableCell>
                            <TableCell className="whitespace-nowrap">
                              {valorDoResultado(r)} {r.unidade}
                            </TableCell>
                            <TableCell>
                              {rotuloFaixa({ minimo: r.faixa_min, maximo: r.faixa_max })}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {e.observacoes && <p className="whitespace-pre-wrap text-sm">{e.observacoes}</p>}
                  {e.adendos.map((a) => (
                    <div key={a.id} className="border-l-2 pl-3 text-sm">
                      <p className="font-medium">Adendo · {a.veterinario}</p>
                      <p className="whitespace-pre-wrap">{a.texto}</p>
                    </div>
                  ))}
                  <AnexosClinicos exameId={e.id} podeEnviar={false} />
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link
                        to="/clinica-exames"
                        search={{ pet: petId, exame: e.id, atendimento: undefined }}
                      >
                        Abrir laudo
                      </Link>
                    </Button>
                    <ExcluirExame exame={e} />
                  </div>
                </div>
              </details>
            ))}
          </TabsContent>
          <TabsContent value="consultas" className="mt-4">
            <AnexosDasConsultas petId={petId} />
          </TabsContent>
          <TabsContent value="evolucao" className="mt-4">
            <Input
              aria-label="Buscar resultado"
              placeholder="Buscar campo do exame"
              className="mb-4 max-w-md"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            {!grupos.length && (
              <EmptyState title={busca ? "Nenhum campo encontrado" : "Sem resultados fechados"} />
            )}
            <div className="grid gap-x-8 gap-y-6 xl:grid-cols-2">
              {grupos.map((g) => (
                <section
                  key={JSON.stringify([g.nome, g.unidade])}
                  className="min-w-0 border-b pb-4"
                >
                  <h2 className="mb-2 font-semibold">
                    {g.nome}
                    {g.unidade ? ` (${g.unidade})` : ""}
                  </h2>
                  {g.pontos.length >= 2 && (
                    <MiniGraficoExame
                      nome={g.nome}
                      unidade={g.unidade}
                      pontos={g.pontos.slice(-4)}
                    />
                  )}
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Coleta</TableHead>
                          <TableHead>Resultado</TableHead>
                          <TableHead>Referência</TableHead>
                          <TableHead>Laudo</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...g.pontos].reverse().map((p) => (
                          <TableRow key={p.exame_id}>
                            <TableCell className="whitespace-nowrap">
                              {dateBR(p.data_coleta)}
                            </TableCell>
                            <TableCell className="font-medium">
                              {formatarNumero(p.valor, p.casas)}
                            </TableCell>
                            <TableCell>
                              {rotuloFaixa({ minimo: p.faixa_min, maximo: p.faixa_max })}
                            </TableCell>
                            <TableCell>
                              <Link
                                className="text-primary underline"
                                to="/clinica-exames"
                                search={{ pet: petId, exame: p.exame_id, atendimento: undefined }}
                              >
                                {p.exame}
                              </Link>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </section>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      )}
      <Dialog open={imprimindo} onOpenChange={setImprimindo}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto print:translate-none">
          <DialogHeader className="print:hidden">
            <DialogTitle>Histórico de laudos</DialogTitle>
          </DialogHeader>
          <div className="print:hidden">
            <Button onClick={() => window.print()}>
              <Printer className="size-4" />
              Imprimir
            </Button>
          </div>
          <article id="documento-impresso" className="grid gap-5 p-4">
            <header className="border-b pb-3">
              <h1 className="text-xl font-semibold">
                Histórico de laudos — {lista.data?.pet.nome}
              </h1>
              <p className="text-sm">
                {rotulo(ESPECIES, lista.data?.pet.especie ?? "")} · Tutor(a): {lista.data?.tutor}
              </p>
              <p className="text-sm">Emissão desta impressão: {dateTimeBR(emissao)}</p>
            </header>
            {exames.map((e) => (
              <section key={e.id} className="border-b pb-4">
                <h2 className="font-semibold">
                  {e.nome} · {dateBR(e.data_coleta)}
                </h2>
                <p className="text-sm">
                  Emissão do laudo original:{" "}
                  {e.data_emissao ? dateBR(e.data_emissao) : "Não informada"}
                </p>
                <p className="text-sm">
                  Coleta: {dateBR(e.data_coleta)} · Consulta:{" "}
                  {e.data_consulta ? dateBR(e.data_consulta) : "Sem consulta vinculada"} · Laudo
                  validado: {e.fechado_em ? dateTimeBR(e.fechado_em) : "Ainda não validado"}
                </p>
                <p className="mb-2 text-sm">
                  {rotulo(SITUACOES_EXAME, e.situacao)}
                  {e.situacao === "aberto" ? " — Rascunho, não validado" : ""} · {e.laboratorio} ·{" "}
                  {e.veterinario.nome} · CRMV {e.veterinario.crmv}/{e.veterinario.crmv_uf}
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Campo</TableHead>
                      <TableHead>Resultado</TableHead>
                      <TableHead>Referência</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {e.resultados.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>{r.nome}</TableCell>
                        <TableCell>
                          {valorDoResultado(r)} {r.unidade}
                        </TableCell>
                        <TableCell>
                          {rotuloFaixa({ minimo: r.faixa_min, maximo: r.faixa_max })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {e.observacoes && (
                  <p className="mt-2 whitespace-pre-wrap text-sm">{e.observacoes}</p>
                )}
                {e.adendos.map((a) => (
                  <p key={a.id} className="mt-2 whitespace-pre-wrap text-sm">
                    Adendo · {a.veterinario}: {a.texto}
                  </p>
                ))}
              </section>
            ))}
            {evolucaoDosLaudos(exames)
              .filter((g) => g.pontos.length >= 2)
              .map((g) => (
                <section key={JSON.stringify([g.nome, g.unidade])} className="break-inside-avoid">
                  <h2 className="font-semibold">Evolução — {g.nome}</h2>
                  <MiniGraficoExame nome={g.nome} unidade={g.unidade} pontos={g.pontos.slice(-4)} />
                </section>
              ))}
          </article>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type ConsultaResumo = { id: string; aberto_em: string; data_atendimento?: string };

/** Arquivos enviados por "Anexar arquivo" ficam na consulta (não viram laudo com valores); aqui eles aparecem juntos. */
function AnexosDasConsultas({ petId }: { petId: string }) {
  const hist = useQuery({
    queryKey: ["clinica-historico", petId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_historico", { p_pet_id: petId });
      if (error) throw error;
      return data as unknown as { atendimentos: ConsultaResumo[] };
    },
  });
  const consultas = hist.data?.atendimentos ?? [];
  const anexos = useQueries({
    queries: consultas.map((c) => ({
      queryKey: ["clinica-anexos", c.id],
      queryFn: async () => {
        const { data, error } = await supabase.rpc("clinica_anexos", { p_atendimento_id: c.id });
        if (error) throw error;
        return (data ?? []) as unknown as { situacao: string }[];
      },
    })),
  });
  if (hist.error) return <p className="text-sm text-destructive">{hist.error.message}</p>;
  if (hist.isPending || anexos.some((a) => a.isPending))
    return <div className="h-24 animate-pulse bg-muted" aria-label="Carregando anexos" />;
  const comAnexo = consultas.filter((_, i) => (anexos[i]?.data ?? []).length > 0);
  if (!comAnexo.length) return <EmptyState title="Nenhum arquivo anexado às consultas" />;
  return (
    <div className="grid gap-4">
      {comAnexo.map((c) => (
        <div key={c.id} className="grid gap-2">
          <p className="text-sm font-semibold">
            Consulta de {dateBR(c.data_atendimento ?? c.aberto_em)}
          </p>
          <AnexosClinicos atendimentoId={c.id} podeEnviar={false} />
        </div>
      ))}
    </div>
  );
}
