import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, FileText, FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { type ResumoExame, SITUACOES_EXAME } from "@/lib/exames";
import { dateBR } from "@/lib/format";
import { rotulo } from "@/lib/pet";
import { AnexosClinicos } from "@/components/app/AnexosClinicos";
import { ExcluirExame } from "@/components/app/ExcluirExame";
import { examesDaConsulta } from "@/lib/exames-consulta";

export function ExamesProntuario({
  petId,
  consulta,
  aoVerTodos,
}: {
  petId: string;
  consulta?: { id: string; dia: string; consultasNoDia: number };
  aoVerTodos?: () => void;
}) {
  const lista = useQuery({
    queryKey: ["clinica-exames-pet", petId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_exames_do_pet", { p_pet_id: petId });
      if (error) throw error;
      return data as unknown as { exames: ResumoExame[] };
    },
  });
  const todos = lista.data?.exames ?? [];
  const exames = [
    ...(consulta
      ? examesDaConsulta(todos, consulta.id, consulta.dia, consulta.consultasNoDia)
      : todos),
  ].sort(
    (a, b) => b.data_coleta.localeCompare(a.data_coleta) || b.aberto_em.localeCompare(a.aberto_em),
  );

  return (
    <section className="min-w-0 border-y border-border py-5" aria-label="Exames do paciente">
      <div className="mb-4 grid min-w-0 gap-3 sm:flex sm:items-center sm:justify-between">
        <h3 className="flex min-w-0 items-center gap-2 font-display text-base font-semibold">
          <FlaskConical className="size-5 shrink-0 text-primary" />
          {consulta
            ? `Exames da consulta de ${dateBR(consulta.dia)}`
            : "Exames e laudos do paciente"}
          {lista.data && <Badge variant="secondary">{exames.length}</Badge>}
        </h3>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/clinica-laudos" search={{ pet: petId, comparar: true }}>
              <CalendarDays className="size-4" /> Comparar datas
            </Link>
          </Button>
          {consulta && aoVerTodos ? (
            <Button size="sm" variant="outline" onClick={aoVerTodos}>
              <FlaskConical className="size-4" /> Ver todos os exames
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline" className="min-h-11 w-full sm:w-auto">
              <Link to="/clinica-laudos" search={{ pet: petId }}>
                <FileText className="size-4" /> Laudos e evolução
              </Link>
            </Button>
          )}
        </div>
      </div>
      {lista.isPending ? (
        <div className="h-24 animate-pulse bg-muted" aria-label="Carregando exames" />
      ) : lista.error ? (
        <div className="grid justify-items-start gap-2">
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar os exames: {lista.error.message}
          </p>
          <Button size="sm" variant="outline" onClick={() => void lista.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : !exames.length ? (
        <p className="text-sm text-muted-foreground">
          {consulta
            ? "Nenhum exame vinculado a esta consulta."
            : "Nenhum exame registrado para este paciente."}
        </p>
      ) : (
        <ul className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-3 lg:grid-cols-2">
          {exames.map((exame) => (
            <li
              key={exame.id}
              className="grid min-w-0 gap-3 rounded-md border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto]"
            >
              <div className="flex min-w-0 items-center gap-2 border-b border-border pb-3 text-primary sm:col-span-2">
                <CalendarDays className="size-5" />
                <div>
                  <p className="text-xs font-medium">Data da coleta</p>
                  <time
                    dateTime={exame.data_coleta}
                    className="block text-lg font-semibold tabular-nums"
                  >
                    {dateBR(exame.data_coleta)}
                  </time>
                </div>
              </div>
              <div className="min-w-0">
                <h4 className="break-words text-base font-semibold">{exame.nome}</h4>
                {exame.pdf_importado && (
                  <Badge variant="secondary" className="mt-1">
                    PDF importado
                  </Badge>
                )}
                <p className="mt-2 text-sm">
                  Emissão do laudo:{" "}
                  {exame.data_emissao ? dateBR(exame.data_emissao) : "Não informada"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Consulta:{" "}
                  {exame.data_consulta ? dateBR(exame.data_consulta) : "Sem consulta vinculada"}
                </p>
                <Badge
                  className="mt-1"
                  variant={exame.situacao === "fechado" ? "default" : "outline"}
                >
                  {rotulo(SITUACOES_EXAME, exame.situacao)}
                </Badge>
                {exame.laboratorio && (
                  <p className="mt-1 break-words text-sm text-muted-foreground">
                    {exame.laboratorio}
                  </p>
                )}
                <p className="mt-2 break-words text-sm text-muted-foreground">
                  {exame.veterinario}
                </p>
              </div>
              <div className="flex w-full flex-wrap items-end gap-2 self-end sm:w-auto">
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="min-h-11 w-full self-end sm:w-auto"
                >
                  <Link
                    to="/clinica-exames"
                    search={{ pet: petId, exame: exame.id, atendimento: undefined }}
                  >
                    <FileText className="size-4" />
                    {exame.situacao === "fechado" ? "Ver laudo" : "Ver exame"}
                  </Link>
                </Button>
                <ExcluirExame exame={exame} />
              </div>
              {exame.pdf_importado && (
                <div className="min-w-0 sm:col-span-2">
                  <AnexosClinicos exameId={exame.id} podeEnviar={false} semMoldura />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
