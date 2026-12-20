import { VacinasPaciente } from "@/components/app/VacinasPaciente";
import { CorrecaoDoAdendo } from "@/components/app/CorrecaoDoAdendo";
import { EditarAdendo } from "@/components/app/EditarAdendo";
import { AnexosClinicos } from "@/components/app/AnexosClinicos";
import { ImportarExamesPetPdf } from "@/components/app/ImportarExamesPetPdf";
import { AvisoExamesConsulta } from "@/components/app/AvisoExamesConsulta";
import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FilePlus2,
  ArrowLeft,
  FlaskConical,
  PawPrint,
  Printer,
  Search,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  UserPlus,
  Paperclip,
} from "lucide-react";
import { toast } from "sonner";

import { IniciarAtendimentoDialog } from "@/components/app/IniciarAtendimentoDialog";
import { AlterarDataConsulta } from "@/components/app/AlterarDataConsulta";
import { CorrigirAtendimento } from "@/components/app/CorrigirAtendimento";
import { ProximaConsulta } from "@/components/app/ProximaConsulta";
import { AlertasConsultaPaciente } from "@/components/app/AlertaConsulta";
import { NovoPacienteDialog } from "@/components/app/NovoPacienteDialog";
import { ModuloBloqueado } from "@/components/app/ModuloCnae";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { PacientesProntuario } from "@/components/app/PacientesProntuario";
import { ObitoPaciente } from "@/components/app/ObitoPaciente";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useModulosCnae } from "@/lib/cnae";
import { DocumentosClinicos } from "@/components/app/DocumentosClinicos";
import { ExamesAgendadosPaciente } from "@/components/app/ExamesAgendadosPaciente";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExamesProntuario } from "@/components/app/ExamesProntuario";
import { usePreferenciasClinica } from "@/components/app/ConfigImportacaoExame";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronDown, ChevronRight, MessageCircle } from "lucide-react";
import { ListaFavoritosBulario } from "@/components/app/FavoritosBulario";
import { ResumoIaClinica } from "@/components/app/ResumoIaClinica";
import {
  evolucaoDoPeso,
  dataClinica,
  evolucaoDosSinais,
  type AtendimentoClinico,
  type PetClinico,
} from "@/lib/clinica";
import { dateBR, dateTimeBR, num } from "@/lib/format";
import { atendimentoAbertoDoPaciente } from "@/lib/iniciar-atendimento";
import { ESPECIES, PELAGENS, PORTES, idadeDoPet, rotulo } from "@/lib/pet";

export const Route = createFileRoute("/_authenticated/clinica-prontuario")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>) => ({
    pet: typeof search["pet"] === "string" ? (search["pet"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Prontuário veterinário — ERP Ze Tech" },
      {
        name: "description",
        content: "Ficha do paciente e histórico de atendimentos da clínica.",
      },
      { property: "og:title", content: "Prontuário veterinário — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Ficha do paciente e histórico de atendimentos da clínica.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProntuarioModulo,
});

type Paciente = { id: string; nome: string; especie: string; raca: string | null; tutor: string };
type Ficha = {
  pet: PetClinico & {
    id: string;
    observacoes: string | null;
    obito?: boolean;
    obito_em?: string | null;
  };
  tutor: string;
  atendimentos: AtendimentoClinico[];
};

function ProntuarioModulo() {
  const modulos = useModulosCnae();
  if (modulos.carregando) return <div className="panel h-40 animate-pulse" />;
  if (!modulos.clinica) return <ModuloBloqueado modulo="clinica" />;
  return <Prontuario />;
}

function Prontuario() {
  const { pet } = Route.useSearch();
  const navegar = useNavigate();
  const [busca, setBusca] = useState("");
  const [termo, setTermo] = useState("");
  const [cadastrando, setCadastrando] = useState(false);
  const qc = useQueryClient();

  const achados = useQuery({
    queryKey: ["clinica-pacientes", termo],
    enabled: termo.trim().length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_pacientes", { p_busca: termo });
      if (error) throw error;
      return (data ?? []) as unknown as Paciente[];
    },
  });

  return (
    <div>
      <PageHeader
        title="Prontuário"
        description="Ficha e histórico do paciente. Só o veterinário vê o texto clínico; cada abertura de ficha fica registrada."
        actions={
          <>
            {pet && (
              <Button
                variant="outline"
                onClick={() => {
                  setTermo("");
                  setBusca("");
                  void navegar({ to: "/clinica-prontuario", search: { pet: undefined } });
                }}
              >
                <ArrowLeft className="size-4" /> Voltar
              </Button>
            )}
            <Button variant="outline" onClick={() => setCadastrando(true)}>
              <UserPlus className="size-4" /> Cadastrar paciente
            </Button>
          </>
        }
      />
      {cadastrando && (
        <NovoPacienteDialog
          aoFechar={() => setCadastrando(false)}
          aoCadastrar={(petId) => {
            setCadastrando(false);
            void qc.invalidateQueries({ queryKey: ["clinica-pacientes"] });
            void navegar({ to: "/clinica-prontuario", search: { pet: petId } });
          }}
        />
      )}

      <form
        className="mb-4 grid max-w-xl grid-cols-[minmax(0,1fr)_auto] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTermo(busca.trim());
        }}
      >
        <Input
          aria-label="Buscar paciente"
          placeholder="Nome do pet ou do tutor"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <Button type="submit" variant="outline" disabled={busca.trim().length < 2}>
          <Search className="size-4" /> Buscar
        </Button>
      </form>

      {termo && (
        <div className="mb-6">
          {achados.isLoading ? (
            <div className="panel h-16 animate-pulse" />
          ) : achados.error ? (
            <p className="text-sm text-destructive">{(achados.error as Error).message}</p>
          ) : (achados.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum paciente encontrado.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {achados.data?.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="panel p-3 text-left hover:bg-muted"
                  onClick={() => navegar({ to: "/clinica-prontuario", search: { pet: p.id } })}
                >
                  <span className="block break-words font-medium">{p.nome}</span>
                  <span className="block break-words text-sm">
                    Tutor(a): <span className="font-medium">{p.tutor || "—"}</span>
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {rotulo(ESPECIES, p.especie)}
                    {p.raca ? ` · ${p.raca}` : ""}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {pet ? (
        <>
          <Button
            className="mb-4"
            variant="outline"
            onClick={() => {
              setTermo("");
              setBusca("");
              void navegar({ to: "/clinica-prontuario", search: { pet: undefined } });
            }}
          >
            <PawPrint className="size-4" /> Todos os pacientes atendidos
          </Button>
          <FichaDoPaciente key={pet} petId={pet} />
        </>
      ) : (
        !termo && (
          <PacientesProntuario
            aoAbrir={(id) => void navegar({ to: "/clinica-prontuario", search: { pet: id } })}
          />
        )
      )}
    </div>
  );
}

function FichaDoPaciente({ petId }: { petId: string }) {
  const qc = useQueryClient();
  const [alergias, setAlergias] = useState<string | null>(null);
  const [adendo, setAdendo] = useState<{ id: string; texto: string } | null>(null);
  const [iniciando, setIniciando] = useState(false);
  const [pedidoSolicitacao, setPedidoSolicitacao] = useState(0);
  const navegar = useNavigate();
  const { data: preferencias } = usePreferenciasClinica();
  const oculta = (s: string) => preferencias?.secoes_ocultas.includes(s as never) ?? false;
  const [expandidos, setExpandidos] = useState<Set<string>>(new Set());
  const [consultaExames, setConsultaExames] = useState<{
    id: string;
    dia: string;
    consultasNoDia: number;
  } | null>(null);
  const [todosExames, setTodosExames] = useState(false);
  const [anexandoConsulta, setAnexandoConsulta] = useState<AtendimentoClinico | null>(null);
  const contato = useQuery({
    queryKey: ["clinica-contato-tutor", petId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pets")
        .select("cliente:clientes(whatsapp, telefone)")
        .eq("id", petId)
        .maybeSingle();
      if (error) throw error;
      const c = data?.cliente as { whatsapp: string | null; telefone: string | null } | null;
      return c?.whatsapp || c?.telefone || null;
    },
  });

  const meuVeterinario = useQuery({
    queryKey: ["clinica-meu-veterinario"],
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_meu_veterinario");
      if (error) throw error;
      return data as string;
    },
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["clinica-historico", petId],
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_historico", { p_pet_id: petId });
      if (error) throw error;
      return data as unknown as Ficha;
    },
  });

  const salvarAlergias = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("clinica_pet_alergias", {
        p_pet_id: petId,
        p_alergias: alergias ?? "",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Alergia atualizada");
      setAlergias(null);
      void qc.invalidateQueries({ queryKey: ["clinica-historico", petId] });
    },
    onError: (e: Error) => toast.error("Não foi possível salvar", { description: e.message }),
  });

  const criarAdendo = useMutation({
    mutationFn: async () => {
      if (!adendo) return;
      const { error } = await supabase.rpc("clinica_adendo_criar", {
        p_atendimento_id: adendo.id,
        p_texto: adendo.texto,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Adendo registrado");
      setAdendo(null);
      void qc.invalidateQueries({ queryKey: ["clinica-historico", petId] });
    },
    onError: (e: Error) => toast.error("Não foi possível registrar", { description: e.message }),
  });

  if (isLoading) return <div className="panel h-40 animate-pulse" />;
  if (error || !data)
    return (
      <EmptyState
        title="Não foi possível abrir a ficha"
        description={(error as Error | null)?.message ?? "Paciente não encontrado."}
      />
    );

  const p = data.pet;
  const evolucao = evolucaoDoPeso(data.atendimentos);
  const sinais = evolucaoDosSinais(data.atendimentos);
  const pesoAtual = evolucao.at(-1);
  const pesoAnterior = evolucao.at(-2);
  const variacao =
    pesoAtual && pesoAnterior ? Math.round((pesoAtual.peso - pesoAnterior.peso) * 100) / 100 : null;
  // continuar só vale para o atendimento aberto por este veterinário; o de outro não abre nem edita por aqui
  const aberto = atendimentoAbertoDoPaciente(
    data.atendimentos.filter(
      (a) => meuVeterinario.data && a.veterinario.id === meuVeterinario.data,
    ),
  );
  const abertoDeOutro =
    !aberto &&
    data.atendimentos.some(
      (a) => a.situacao === "aberto" && a.veterinario.id !== meuVeterinario.data,
    );

  return (
    <div className="grid gap-4">
      <AlertasConsultaPaciente petId={petId} />
      <div className="min-w-0 overflow-hidden border-y border-border">
        {p.obito && (
          <div
            role="status"
            className="flex flex-wrap items-center gap-2 bg-pet-obito px-4 py-2 text-sm font-semibold text-pet-obito-foreground"
          >
            Em memória
            {p.obito_em && <span>· Óbito em {p.obito_em.split("-").reverse().join("/")}</span>}
            <span className="font-normal opacity-80">· Histórico preservado para consulta</span>
          </div>
        )}
        {p.alergias && (
          <div
            role="alert"
            className="flex items-center gap-2 bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground"
          >
            <TriangleAlert className="size-4 shrink-0" /> Alergia: {p.alergias}
          </div>
        )}
        <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-4 sm:flex sm:flex-wrap sm:gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PawPrint className="size-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="grid min-w-0 gap-1 sm:flex sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-2">
              <h2 className="break-words font-display text-xl font-semibold">{p.nome}</h2>
              <span className="break-words text-sm text-muted-foreground">
                Tutor(a) {data.tutor}
                {contato.data && (
                  <a
                    className="ml-2 inline-flex items-center gap-1 font-medium text-primary underline-offset-2 hover:underline"
                    href={`https://wa.me/${contato.data.replace(/\D/g, "").replace(/^(?!55)(\d{10,11})$/, "55$1")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle className="size-4" /> {contato.data}
                  </a>
                )}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge variant="secondary">{rotulo(ESPECIES, p.especie)}</Badge>
              {p.raca && <Badge variant="secondary">{p.raca}</Badge>}
              {p.nascimento && <Badge variant="secondary">{idadeDoPet(p.nascimento)}</Badge>}
              {p.porte && (
                <Badge variant="outline">Porte {rotulo(PORTES, p.porte).toLowerCase()}</Badge>
              )}
              {p.pelagem && (
                <Badge variant="outline">Pelo {rotulo(PELAGENS, p.pelagem).toLowerCase()}</Badge>
              )}
              {p.castrado !== null && (
                <Badge variant="outline">{p.castrado ? "Castrado" : "Não castrado"}</Badge>
              )}
            </div>
          </div>
          {pesoAtual && (
            <div className="col-span-2 min-w-0 border-t border-border pt-3 text-left sm:border-t-0 sm:pt-0 sm:text-right">
              <p className="text-xs text-muted-foreground">Último peso</p>
              <p className="font-display text-lg font-semibold">{num(pesoAtual.peso, 2)} kg</p>
              {variacao !== null && variacao !== 0 && (
                <p
                  className={`flex items-center gap-1 text-sm sm:justify-end ${variacao > 0 ? "text-primary" : "text-destructive"}`}
                >
                  {variacao > 0 ? (
                    <TrendingUp className="size-3" />
                  ) : (
                    <TrendingDown className="size-3" />
                  )}
                  {variacao > 0 ? "+" : ""}
                  {num(variacao, 2)} kg desde a consulta anterior
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-2 border-t border-border py-3 [&_a]:min-h-11 [&_button]:min-h-11 sm:flex sm:flex-wrap">
          {aberto ? (
            <Button asChild size="sm">
              <Link to="/clinica-atendimento" search={{ agendamento: aberto.agendamento_id }}>
                <Stethoscope /> Continuar atendimento
              </Link>
            </Button>
          ) : p.obito ? (
            <p className="flex items-center text-sm text-muted-foreground">
              Paciente em memória · novos atendimentos bloqueados
            </p>
          ) : (
            <Button size="sm" onClick={() => setIniciando(true)}>
              <Stethoscope /> Iniciar atendimento
            </Button>
          )}
          {preferencias?.proxima_consulta !== false && (
            <ProximaConsulta petId={petId} petNome={p.nome} />
          )}
          <Button asChild size="sm" variant="outline">
            <Link
              to="/clinica-exames"
              search={{ pet: petId, exame: undefined, atendimento: undefined }}
            >
              <FlaskConical /> Exames
            </Link>
          </Button>
          <Button size="sm" variant="outline" onClick={() => setPedidoSolicitacao((n) => n + 1)}>
            <FilePlus2 /> Solicitar exames
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/clinica-laudos" search={{ pet: petId }}>
              <FlaskConical />
              Laudos e evolução
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/clinica-ficha" search={{ pet: petId }}>
              <Printer /> Imprimir ficha
            </Link>
          </Button>
          <ObitoPaciente petId={petId} petNome={p.nome} obito={Boolean(p.obito)} />
        </div>
        {abertoDeOutro && (
          <p className="px-4 pt-2 text-xs text-muted-foreground">
            Há atendimento aberto por outro(a) veterinário(a); só quem o abriu continua nele.
          </p>
        )}
        {iniciando && (
          <IniciarAtendimentoDialog
            petId={petId}
            petNome={p.nome}
            aoFechar={() => setIniciando(false)}
            aoIniciar={(agendamento) => {
              setIniciando(false);
              void qc.invalidateQueries({ queryKey: ["clinica-historico", petId] });
              void navegar({ to: "/clinica-atendimento", search: { agendamento } });
            }}
          />
        )}

        <div className="min-w-0 py-4">
          <Label htmlFor="f-alergia">Alergias</Label>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input
              id="f-alergia"
              value={alergias ?? p.alergias ?? ""}
              onChange={(e) => setAlergias(e.target.value)}
              placeholder="Nenhuma informada"
            />
            <Button
              variant="outline"
              disabled={alergias === null || salvarAlergias.isPending}
              onClick={() => salvarAlergias.mutate()}
            >
              Salvar
            </Button>
          </div>
          {p.alergias && (
            <p className="mt-1 text-xs text-muted-foreground">
              Esta alergia aparece na agenda de banho e tosa.
            </p>
          )}
          {evolucao.length > 1 && (
            <p className="mt-3 text-sm text-muted-foreground">
              Peso nas consultas: {evolucao.map((e) => `${num(e.peso, 1)} kg`).join(" → ")}
            </p>
          )}
        </div>
      </div>

      <section
        aria-label="Cartão vacinal do paciente"
        className="min-w-0 border-b border-border py-4"
      >
        <VacinasPaciente key={petId} pet={petId} embutido />
      </section>

      {sinais.length > 0 && !oculta("sinais") && (
        <section
          className="min-w-0 border-b border-border py-4"
          aria-label="Sinais vitais nas consultas"
        >
          <h3 className="mb-2 font-display text-sm font-semibold">
            Sinais vitais nas consultas (mais recente primeiro)
          </h3>
          <ul className="grid gap-3 sm:hidden">
            {sinais.map((v, index) => (
              <li
                key={`${v.em}-${index}`}
                className="min-w-0 rounded-md border border-border bg-card p-4"
              >
                <time dateTime={v.em} className="font-semibold tabular-nums text-primary">
                  {v.em.length === 10 ? dateBR(v.em) : dateTimeBR(v.em)}
                </time>
                <div className="mt-2 flex flex-wrap gap-2">
                  {data.atendimentos
                    .filter(
                      (a) => a.id === v.atendimento_id && a.veterinario.id === meuVeterinario.data,
                    )
                    .map((a) => (
                      <span key={a.id} className="flex flex-wrap gap-2">
                        <AlterarDataConsulta atendimento={a} petId={petId} />
                        {a.situacao === "fechado" && (
                          <CorrigirAtendimento atendimento={a} petId={petId} />
                        )}
                      </span>
                    ))}
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Peso</dt>
                    <dd className="mt-1 font-medium">
                      {v.peso_kg !== null ? `${num(v.peso_kg, 2)} kg` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Temperatura</dt>
                    <dd className="mt-1 font-medium">
                      {v.temperatura_c !== null ? `${num(v.temperatura_c, 1)} °C` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Freq. cardíaca</dt>
                    <dd className="mt-1 font-medium">
                      {v.freq_cardiaca !== null ? `${v.freq_cardiaca} bpm` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Freq. respiratória</dt>
                    <dd className="mt-1 font-medium">
                      {v.freq_respiratoria !== null ? `${v.freq_respiratoria} mpm` : "—"}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="py-1 pr-3 font-medium">Consulta</th>
                  <th className="py-1 pr-3 font-medium">Peso</th>
                  <th className="py-1 pr-3 font-medium">Temperatura</th>
                  <th className="py-1 pr-3 font-medium">Freq. cardíaca</th>
                  <th className="py-1 font-medium">Freq. respiratória</th>
                </tr>
              </thead>
              <tbody>
                {sinais.map((v, index) => (
                  <tr key={`${v.em}-${index}`} className="border-t border-border">
                    <td className="py-1 pr-3">
                      {v.em.length === 10 ? dateBR(v.em) : dateTimeBR(v.em)}
                      <div className="mt-1 flex flex-wrap gap-1">
                        {data.atendimentos
                          .filter(
                            (a) =>
                              a.id === v.atendimento_id && a.veterinario.id === meuVeterinario.data,
                          )
                          .map((a) => (
                            <span key={a.id} className="flex flex-wrap gap-2">
                              <AlterarDataConsulta atendimento={a} petId={petId} />
                              {a.situacao === "fechado" && (
                                <CorrigirAtendimento atendimento={a} petId={petId} />
                              )}
                            </span>
                          ))}
                      </div>
                    </td>
                    <td className="py-1 pr-3">
                      {v.peso_kg !== null ? `${num(v.peso_kg, 2)} kg` : "—"}
                    </td>
                    <td className="py-1 pr-3">
                      {v.temperatura_c !== null ? `${num(v.temperatura_c, 1)} °C` : "—"}
                    </td>
                    <td className="py-1 pr-3">
                      {v.freq_cardiaca !== null ? `${v.freq_cardiaca} bpm` : "—"}
                    </td>
                    <td className="py-1">
                      {v.freq_respiratoria !== null ? `${v.freq_respiratoria} mpm` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {!oculta("documentos") && (
        <DocumentosClinicos
          petId={petId}
          pet={{ nome: p.nome, especie: p.especie, raca: p.raca }}
          tutor={data.tutor}
          pedidoSolicitacao={pedidoSolicitacao}
        />
      )}

      {!oculta("exames_agendados") && <ExamesAgendadosPaciente petId={petId} />}

      {!oculta("resumo_ia") && (
        <ResumoIaClinica petId={petId} souVeterinario={!!meuVeterinario.data} />
      )}

      {!oculta("favoritos") && <ListaFavoritosBulario titulo="Remédios favoritos da clínica" />}

      <Dialog open={!!consultaExames} onOpenChange={(aberto) => !aberto && setConsultaExames(null)}>
        <DialogContent className="max-h-[90dvh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Exames de {p.nome}</DialogTitle>
          </DialogHeader>
          {consultaExames && (
            <Tabs
              value={todosExames ? "todas" : "consulta"}
              onValueChange={(v) => setTodosExames(v === "todas")}
              className="min-w-0"
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="consulta">
                  Desta consulta ({dateBR(consultaExames.dia)})
                </TabsTrigger>
                <TabsTrigger value="todas">Todas as datas e comparar</TabsTrigger>
              </TabsList>
              <TabsContent value="consulta">
                <ExamesProntuario petId={petId} consulta={consultaExames} />
              </TabsContent>
              <TabsContent value="todas">
                <ExamesProntuario petId={petId} somenteLeitura />
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!anexandoConsulta}
        onOpenChange={(aberto) => !aberto && setAnexandoConsulta(null)}
      >
        <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Anexar arquivo à consulta de{" "}
              {anexandoConsulta
                ? dateBR(
                    anexandoConsulta.data_atendimento ?? dataClinica(anexandoConsulta.aberto_em),
                  )
                : ""}
            </DialogTitle>
          </DialogHeader>
          {anexandoConsulta && (
            <AnexosClinicos
              categoriaInicial="laboratorial"
              key={anexandoConsulta.id}
              atendimentoId={anexandoConsulta.id}
              semMoldura
            />
          )}
        </DialogContent>
      </Dialog>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-semibold">Consultas do paciente</h3>
        {data.atendimentos.length > 0 && (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setExpandidos(new Set(data.atendimentos.map((a) => a.id)))}
            >
              Expandir todas
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setExpandidos(new Set())}>
              Recolher todas
            </Button>
          </div>
        )}
      </div>
      {data.atendimentos.length === 0 ? (
        <EmptyState
          title="Sem atendimentos"
          description="O primeiro aparece aqui depois da consulta."
        />
      ) : (
        <ol className="grid min-w-0 gap-4 sm:relative sm:ml-3 sm:border-l-2 sm:border-border sm:pl-6">
          {data.atendimentos.map((a) => (
            <li key={a.id} className="relative min-w-0">
              <span
                aria-hidden
                className={`absolute -left-[33px] top-4 hidden size-4 rounded-full border-2 border-background sm:block ${a.situacao === "fechado" ? "bg-muted-foreground" : "bg-primary"}`}
              />
              <article className="min-w-0 rounded-md border border-border bg-card p-4 text-base leading-relaxed sm:text-sm">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 border-b border-border pb-3">
                  <Button
                    variant="ghost"
                    type="button"
                    aria-expanded={expandidos.has(a.id)}
                    className="flex items-center gap-1 text-left font-semibold tabular-nums text-primary"
                    onClick={() =>
                      setExpandidos((atual) => {
                        const novo = new Set(atual);
                        if (novo.has(a.id)) novo.delete(a.id);
                        else novo.add(a.id);
                        return novo;
                      })
                    }
                  >
                    {!expandidos.has(a.id) ? (
                      <ChevronRight className="size-4" />
                    ) : (
                      <ChevronDown className="size-4" />
                    )}
                    <time dateTime={a.data_atendimento ?? a.aberto_em}>
                      {dateBR(a.data_atendimento ?? dataClinica(a.aberto_em))}
                    </time>
                  </Button>
                  <span className="col-span-2 row-start-2 break-words text-sm text-muted-foreground">
                    {a.veterinario.nome} · CRMV {a.veterinario.crmv}/{a.veterinario.crmv_uf}
                  </span>
                  <Badge variant={a.situacao === "fechado" ? "secondary" : "default"}>
                    {a.situacao === "fechado" ? "Fechado" : "Em atendimento"}
                  </Badge>
                  <div className="col-span-2">
                    <AvisoExamesConsulta
                      atendimentoId={a.id}
                      petId={petId}
                      dia={a.data_atendimento ?? dataClinica(a.aberto_em)}
                      consultasNoDia={
                        data.atendimentos.filter(
                          (consulta) =>
                            (consulta.data_atendimento ?? dataClinica(consulta.aberto_em)) ===
                            (a.data_atendimento ?? dataClinica(a.aberto_em)),
                        ).length
                      }
                    />
                  </div>
                </div>
                {expandidos.has(a.id) && (
                  <>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const dia = a.data_atendimento ?? dataClinica(a.aberto_em);
                          setTodosExames(false);
                          setConsultaExames({
                            id: a.id,
                            dia,
                            consultasNoDia: data.atendimentos.filter(
                              (consulta) =>
                                (consulta.data_atendimento ?? dataClinica(consulta.aberto_em)) ===
                                dia,
                            ).length,
                          });
                        }}
                      >
                        <FlaskConical /> Exames
                      </Button>
                      {a.veterinario.id === meuVeterinario.data && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setAnexandoConsulta(a)}
                          >
                            <Paperclip /> Anexar arquivo
                          </Button>
                          <ImportarExamesPetPdf
                            pet={p}
                            pequeno
                            rotuloBotao="Importar resultados"
                            atendimentoId={a.id}
                            dataPadrao={a.data_atendimento ?? dataClinica(a.aberto_em)}
                            onImportado={() => {
                              void qc.invalidateQueries({
                                queryKey: ["clinica-exames-pet", petId],
                              });
                              void qc.invalidateQueries({ queryKey: ["clinica-historico", petId] });
                            }}
                          />
                          <AlterarDataConsulta atendimento={a} petId={petId} />
                          {a.situacao === "fechado" && (
                            <CorrigirAtendimento atendimento={a} petId={petId} />
                          )}
                        </>
                      )}
                      {a.situacao === "aberto" && a.veterinario.id === meuVeterinario.data && (
                        <>
                          <Button asChild size="sm">
                            <Link
                              to="/clinica-atendimento"
                              search={{ agendamento: a.agendamento_id }}
                            >
                              <Stethoscope /> Continuar atendimento
                            </Link>
                          </Button>
                        </>
                      )}
                    </div>
                    <dl className="mt-4 grid gap-4">
                      <Linha
                        rotulo="Peso nesta consulta"
                        valor={
                          a.peso_kg !== null
                            ? `${String(a.peso_kg).replace(".", ",")} kg`
                            : "Não cadastrado"
                        }
                      />
                      <Linha rotulo="Queixa" valor={a.queixa} />
                      <Linha rotulo="Anamnese" valor={a.anamnese} />
                      <Linha
                        rotulo="Sinais"
                        valor={[
                          a.peso_kg ? `${num(Number(a.peso_kg), 2)} kg` : null,
                          a.temperatura_c ? `${num(Number(a.temperatura_c), 1)} °C` : null,
                          a.freq_cardiaca ? `${a.freq_cardiaca} bpm` : null,
                          a.freq_respiratoria ? `${a.freq_respiratoria} mpm` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      />
                      <Linha rotulo="Exame físico" valor={a.exame_fisico} />
                      <Linha rotulo="Diagnóstico" valor={a.diagnostico} />
                      <Linha rotulo="Conduta" valor={a.conduta} />
                      <Linha rotulo="Retorno" valor={a.retorno_em ? dateBR(a.retorno_em) : null} />
                      <Linha rotulo="Observações" valor={a.observacoes} />
                    </dl>

                    {a.adendos.map((d) => (
                      <div
                        key={d.id}
                        className="mt-3 rounded-md border-l-4 border-primary bg-muted/50 p-3"
                      >
                        <p className="whitespace-pre-wrap break-words">{d.texto}</p>
                        <CorrecaoDoAdendo adendo={d} />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Adendo de {d.veterinario} (CRMV {d.crmv}/{d.crmv_uf}) em{" "}
                          {dateTimeBR(d.created_at)}
                        </p>
                        <EditarAdendo
                          adendo={d}
                          tipo="consulta"
                          fechado={a.situacao === "fechado"}
                        />
                      </div>
                    ))}

                    {a.situacao === "fechado" &&
                      (adendo?.id === a.id ? (
                        <div className="mt-3 grid gap-2">
                          <Textarea
                            aria-label="Texto do adendo"
                            rows={3}
                            value={adendo.texto}
                            onChange={(e) => setAdendo({ id: a.id, texto: e.target.value })}
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => criarAdendo.mutate()}
                              disabled={criarAdendo.isPending || !adendo.texto.trim()}
                            >
                              Registrar adendo
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setAdendo(null)}>
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-4 min-h-11 w-full sm:w-auto"
                          onClick={() => setAdendo({ id: a.id, texto: "" })}
                        >
                          Adicionar adendo
                        </Button>
                      ))}
                  </>
                )}
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Linha({ rotulo: r, valor }: { rotulo: string; valor: string | null | undefined }) {
  if (!valor) return null;
  return (
    <div className="grid min-w-0 gap-1 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <dt className="text-sm font-medium text-muted-foreground">{r}</dt>
      <dd className="min-w-0 whitespace-pre-wrap break-words leading-relaxed">{valor}</dd>
    </div>
  );
}
