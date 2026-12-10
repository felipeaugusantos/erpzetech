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
  somenteLeitura = false,
}: {
  petId: string;
  consulta?: { id: string; dia: string; consultasNoDia: number };
  /** histórico de todas as datas: só consulta, sem excluir (a exclusão fica na consulta do exame) */
  somenteLeitura?: boolean;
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
          {!consulta && (
            <Button asChild size="sm" variant="outline">
              <Link to="/clinica-laudos" search={{ pet: petId, comparar: true }}>
                <CalendarDays className="size-4" /> Comparar datas
              </Link>
            </Button>
          )}
          {!consulta && (
            <Button asChild size="sm" variant="outline">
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
        <ul
          className={`grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-3 ${exames.length > 1 ? "xl:grid-cols-2" : ""}`}
        >
          {exames.map((exame) => {
            const consultaTexto = exame.data_consulta
              ? dateBR(exame.data_consulta)
              : consulta
                ? "Mesmo dia da coleta"
                : "Sem consulta vinculada";
            return (
              <li
                key={exame.id}
                className="grid min-w-0 gap-4 rounded-md border border-border bg-card p-4"
              >
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="break-words text-base font-semibold">{exame.nome}</h4>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(!exame.pdf_importado || exame.situacao !== "aberto") && (
                        <Badge
                          className="whitespace-nowrap"
                          variant={exame.situacao === "fechado" ? "default" : "outline"}
                        >
                          {rotulo(SITUACOES_EXAME, exame.situacao)}
                        </Badge>
                      )}
                      {exame.pdf_importado && (
                        <Badge variant="secondary" className="whitespace-nowrap">
                          PDF importado
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline" className="min-h-10">
                      <Link
                        to="/clinica-exames"
                        search={{ pet: petId, exame: exame.id, atendimento: undefined }}
                      >
                        <FileText className="size-4" />
                        {exame.situacao === "fechado" ? "Ver laudo" : "Ver exame"}
                      </Link>
                    </Button>
                    {!somenteLeitura && (
                      <ExcluirExame
                        exame={exame}
                        {...(consulta ? { dataConsulta: consulta.dia } : {})}
                      />
                    )}
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-md bg-muted/50 p-3 text-sm sm:grid-cols-4">
                  {[
                    ["Coleta", dateBR(exame.data_coleta)],
                    [
                      "Emissão do laudo",
                      exame.data_emissao ? dateBR(exame.data_emissao) : "Não informada",
                    ],
                    ["Consulta", consultaTexto],
                    ["Profissional", exame.veterinario || "—"],
                    ...(exame.laboratorio ? [["Laboratório", exame.laboratorio]] : []),
                  ].map(([rot, val]) => (
                    <div key={rot} className="min-w-0">
                      <dt className="text-xs text-muted-foreground">{rot}</dt>
                      <dd className="break-words font-medium tabular-nums">{val}</dd>
                    </div>
                  ))}
                </dl>
                {exame.pdf_importado && (
                  <div className="min-w-0">
                    <AnexosClinicos exameId={exame.id} podeEnviar={false} semMoldura />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {consulta && (
        <AnexosClinicos
          key={consulta.id}
          atendimentoId={consulta.id}
          podeEnviar={false}
          semMoldura
        />
      )}
    </section>
  );
}
