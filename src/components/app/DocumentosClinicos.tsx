import { useEffect, useMemo, useState } from "react";
import { ReceitaAssinada, useReceitasAssinadas } from "@/components/app/ReceitaAssinada";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  FlaskConical,
  Plus,
  Pill,
  Printer,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import { CampoMedicamento } from "@/components/app/CampoMedicamento";
import { LaudoFivFelv } from "@/components/app/LaudoFivFelv";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  CAMPOS_DOCUMENTO,
  MODELOS_INICIAIS,
  TIPOS_DOCUMENTO,
  dataPorExtenso,
  faltaParaEmitir,
  faltaControleReceita,
  faltaMagistral,
  itemReceitaVazio,
  marcadoresPendentes,
  montarTextoDocumento,
  modelosReceitaDaResposta,
  numeroDoDocumento,
  type ItemExame,
  type ItemReceita,
  type ModeloReceita,
  type ModeloDocumento,
  type ResumoDocumento,
  type TipoDocumento,
} from "@/lib/documentos-clinica";
import { dateTimeBR } from "@/lib/format";
import { hojeISO } from "@/lib/financeiro";
import { ESPECIES, rotulo } from "@/lib/pet";

type Contexto = {
  veterinario: {
    id: string;
    nome: string;
    crmv: string;
    crmv_uf: string;
    registro_mapa?: string | null;
  };
  clinica: string | null;
  modelos: (ModeloDocumento & { id: string })[];
};

type ItemReceitaForm = ItemReceita & { controlado: boolean };

const TITULO_PADRAO: Record<TipoDocumento, string> = {
  receita: "Receita",
  atestado: "Atestado",
  termo: "Termo de consentimento",
  solicitacao_exame: "Solicitação de exames",
};

/**
 * Receita, atestado, termo de consentimento e solicitação de exames do paciente. Só o veterinário emite e lê.
 * Documento emitido não se altera: errou, cancela (com motivo) e emite outro. A receita pode receber o PDF assinado fora (gov.br ou certificado).
 */
export function DocumentosClinicos({
  petId,
  atendimentoId,
  pet,
  tutor,
  pedidoSolicitacao = 0,
}: {
  petId: string;
  atendimentoId?: string;
  pet: { nome: string; especie: string; raca: string | null };
  tutor: string;
  /** Cada aumento abre a solicitação de exames (botão "Solicitar exames" fora do quadro). */
  pedidoSolicitacao?: number;
}) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [controleInicial, setControleInicial] = useState(false);
  const [novo, setNovo] = useState<TipoDocumento | null>(null);
  const [laudoTeste, setLaudoTeste] = useState(false);
  useEffect(() => {
    if (pedidoSolicitacao > 0) setNovo("solicitacao_exame");
  }, [pedidoSolicitacao]);
  const [cancelando, setCancelando] = useState<ResumoDocumento | null>(null);
  const [motivo, setMotivo] = useState("");
  const [expandido, setExpandido] = useState(false);
  const [excluindo, setExcluindo] = useState<ResumoDocumento | null>(null);
  const [motivoExclusao, setMotivoExclusao] = useState("");
  const fecharExclusao = () => {
    setExcluindo(null);
    setMotivoExclusao("");
  };
  const excluir = useMutation({
    mutationFn: async () => {
      if (!excluindo) return;
      const { error } = await supabase.rpc("clinica_documento_excluir", {
        p_id: excluindo.id,
        p_motivo: motivoExclusao,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Documento excluído");
      fecharExclusao();
      void qc.invalidateQueries({ queryKey: ["clinica-documentos"] });
    },
    onError: (e: Error) => toast.error("Não foi possível excluir", { description: e.message }),
  });

  const chave = ["clinica-documentos", petId, atendimentoId ?? null];
  const lista = useQuery({
    queryKey: chave,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_documentos_do_pet", {
        p_pet_id: petId,
        ...(atendimentoId ? { p_atendimento_id: atendimentoId } : {}),
      });
      if (error) throw error;
      return (data ?? []) as unknown as ResumoDocumento[];
    },
  });
  const assinadas = useReceitasAssinadas(
    (lista.data ?? []).filter((d) => d.tipo === "receita").map((d) => d.id),
  );

  /** Fechar por qualquer caminho (Voltar, Esc, fora da janela) apaga o motivo: o próximo cancelamento começa em branco. */
  function fecharCancelamento() {
    setCancelando(null);
    setMotivo("");
  }

  const cancelar = useMutation({
    mutationFn: async () => {
      if (!cancelando) return;
      const { error } = await supabase.rpc("clinica_documento_cancelar", {
        p_id: cancelando.id,
        p_motivo: motivo,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Documento cancelado");
      fecharCancelamento();
      void qc.invalidateQueries({ queryKey: ["clinica-documentos"] });
    },
    onError: (e: Error) => toast.error("Não foi possível cancelar", { description: e.message }),
  });

  return (
    <div className="min-w-0 border-b border-border py-4">
      <div className="mb-3 grid min-w-0 gap-3 sm:flex sm:items-center sm:justify-between">
        <Button
          variant="ghost"
          className="min-h-11 justify-start font-display font-semibold"
          aria-expanded={expandido}
          aria-controls={`documentos-historico-${petId}`}
          onClick={() => setExpandido((atual) => !atual)}
        >
          {expandido ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          <FilePlus2 className="size-4" /> Documentos
          <span className="text-xs font-normal text-muted-foreground">
            {expandido ? "Recolher" : "Expandir"}
          </span>
        </Button>
        <div className="grid min-w-0 gap-2 sm:flex sm:flex-wrap">
          <Button
            size="sm"
            variant="outline"
            className="min-h-11"
            onClick={() => {
              setControleInicial(true);
              setNovo("receita");
            }}
          >
            <Pill className="size-4" /> Medicamentos controlados
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="min-h-11"
            onClick={() => setLaudoTeste(true)}
          >
            <FlaskConical className="size-4" /> Laudo FIV / FeLV
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="min-h-11"
            onClick={() => setNovo("solicitacao_exame")}
          >
            <FlaskConical className="size-4" /> Solicitar exames
          </Button>
          <Select
            value=""
            onValueChange={(v) =>
              v === "fiv_felv"
                ? setLaudoTeste(true)
                : (setControleInicial(false), setNovo(v as TipoDocumento))
            }
          >
            <SelectTrigger className="min-h-11 w-full sm:w-56">
              <SelectValue placeholder="Emitir documento…" />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(TIPOS_DOCUMENTO) as TipoDocumento[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {TIPOS_DOCUMENTO[t].rotulo}
                </SelectItem>
              ))}
              <SelectItem value="fiv_felv">Laudo FIV / FeLV</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div id={`documentos-historico-${petId}`} hidden={!expandido}>
        {lista.isLoading ? (
          <div className="h-12 animate-pulse rounded-md bg-muted" />
        ) : lista.error ? (
          <p className="text-sm text-destructive">{(lista.error as Error).message}</p>
        ) : (lista.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum documento emitido.</p>
        ) : (
          <ul className="grid gap-3 text-sm lg:grid-cols-2">
            {(lista.data ?? []).map((d) => (
              <li
                key={d.id}
                className="grid min-w-0 content-start gap-3 rounded-md border border-border bg-card p-4"
              >
                <div className="min-w-0">
                  <p className="break-words text-base font-semibold">{d.titulo}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    nº {numeroDoDocumento(d)} · {TIPOS_DOCUMENTO[d.tipo].rotulo}
                  </p>
                  <time
                    dateTime={d.emitido_em}
                    className="mt-2 block font-semibold tabular-nums text-primary"
                  >
                    {dateTimeBR(d.emitido_em)}
                  </time>
                  <p className="mt-1 break-words text-sm text-muted-foreground">{d.veterinario}</p>
                  {d.situacao === "cancelado" && (
                    <Badge variant="destructive" className="ml-2">
                      Cancelado
                    </Badge>
                  )}
                  {d.tipo === "receita" && (
                    <div className="mt-2">
                      <ReceitaAssinada
                        documento={d}
                        assinada={assinadas.data?.get(d.id)}
                        podeEnviar={!!d.pode_cancelar && d.situacao !== "cancelado"}
                      />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
                  <Button asChild size="sm" variant="outline" className="min-h-11">
                    <Link to="/clinica-documento" search={{ id: d.id }}>
                      <Printer className="size-4" /> Abrir / imprimir
                    </Link>
                  </Button>
                  {d.pode_cancelar && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="min-h-11"
                      onClick={() => setCancelando(d)}
                    >
                      Cancelar
                    </Button>
                  )}
                  {(!d.controlado || d.situacao === "cancelado") && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="min-h-11 text-destructive"
                      aria-label={`Excluir ${d.titulo}`}
                      onClick={() => setExcluindo(d)}
                    >
                      <Trash2 className="size-4" /> Excluir
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {novo && (
        <EmitirDocumento
          tipo={novo}
          controleInicial={controleInicial}
          petId={petId}
          {...(atendimentoId ? { atendimentoId } : {})}
          pet={pet}
          tutor={tutor}
          onFechar={() => {
            setNovo(null);
            setControleInicial(false);
          }}
          onEmitido={(id) => {
            const tipoEmitido = novo;
            setNovo(null);
            setControleInicial(false);
            void qc.invalidateQueries({ queryKey: ["clinica-documentos"] });
            // solicitação de exames vai direto para a impressão da relação
            if (tipoEmitido === "solicitacao_exame" && id)
              void navigate({ to: "/clinica-documento", search: { id } });
          }}
        />
      )}

      {laudoTeste && (
        <LaudoFivFelv
          petId={petId}
          {...(atendimentoId ? { atendimentoId } : {})}
          nome={pet.nome}
          fechar={() => setLaudoTeste(false)}
        />
      )}

      <Dialog
        open={Boolean(excluindo)}
        onOpenChange={(o) => !o && !excluir.isPending && fecharExclusao()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir {excluindo?.titulo}?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            O documento sai do prontuário. Só o veterinário que emitiu pode excluir; uma cópia fica
            guardada na auditoria.
          </p>
          <div>
            <Label htmlFor="doc-motivo-exclusao">Motivo</Label>
            <Input
              id="doc-motivo-exclusao"
              value={motivoExclusao}
              onChange={(e) => setMotivoExclusao(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={fecharExclusao} disabled={excluir.isPending}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              disabled={excluir.isPending || motivoExclusao.trim().length < 5}
              onClick={() => excluir.mutate()}
            >
              Excluir documento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(cancelando)} onOpenChange={(o) => !o && fecharCancelamento()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Cancelar o documento nº {cancelando ? numeroDoDocumento(cancelando) : ""}?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            O documento continua no registro, marcado como cancelado. Para corrigir, emita outro.
          </p>
          <div>
            <Label htmlFor="doc-motivo">Motivo</Label>
            <Input id="doc-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={fecharCancelamento}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              disabled={motivo.trim().length < 5 || cancelar.isPending}
              onClick={() => cancelar.mutate()}
            >
              Cancelar documento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmitirDocumento({
  tipo,
  controleInicial,
  petId,
  atendimentoId,
  pet,
  tutor,
  onFechar,
  onEmitido,
}: {
  tipo: TipoDocumento;
  controleInicial: boolean;
  petId: string;
  atendimentoId?: string;
  pet: { nome: string; especie: string; raca: string | null };
  tutor: string;
  onFechar: () => void;
  onEmitido: (id?: string) => void;
}) {
  const qc = useQueryClient();
  const ctx = useQuery({
    queryKey: ["clinica-documento-contexto"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_documento_contexto");
      if (error) throw error;
      return data as unknown as Contexto;
    },
  });
  const modelosReceita = useQuery({
    queryKey: ["clinica-receita-modelos"],
    enabled: tipo === "receita",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_receita_modelos");
      if (error) throw error;
      return modelosReceitaDaResposta(data);
    },
  });
  const [titulo, setTitulo] = useState(
    controleInicial ? "Receita de Controle Especial" : TITULO_PADRAO[tipo],
  );
  const [texto, setTexto] = useState("");
  const [receita, setReceita] = useState<ItemReceitaForm[]>([
    { ...itemReceitaVazio(), controlado: controleInicial },
  ]);
  const [mapaEditado, setMapaEditado] = useState<string | null>(null);
  const mapa = mapaEditado ?? ctx.data?.veterinario.registro_mapa ?? "";
  const [modalidade, setModalidade] = useState("interno");
  const [prescritor, setPrescritor] = useState({
    endereco: "",
    email: "",
    telefone: "",
    local: "",
  });
  const [notificacao, setNotificacao] = useState("");
  const [orgao, setOrgao] = useState("");
  const salvarMapa = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("clinica_registro_mapa_salvar", { p_registro: mapa });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Registro MAPA salvo no seu cadastro");
      void qc.invalidateQueries({ queryKey: ["clinica-documento-contexto"] });
      void qc.invalidateQueries({ queryKey: ["pet-profissionais"] });
    },
    onError: (e: Error) =>
      toast.error("Não foi possível salvar o MAPA", { description: e.message }),
  });
  const [exames, setExames] = useState<ItemExame[]>([]);
  const modelosExame = useQuery({
    queryKey: ["clinica-exame-modelos-lista"],
    enabled: tipo === "solicitacao_exame",
    refetchOnMount: "always",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_exame_modelos");
      if (error) throw error;
      return ((data ?? []) as unknown as { id: string; nome: string; ativo: boolean }[]).filter(
        (m) => m.ativo,
      );
    },
  });
  function adicionarExame(nome: string) {
    setExames((atual) => {
      if (atual.some((x) => x.exame.trim().toLowerCase() === nome.toLowerCase())) return atual;
      const vazios = atual.filter((x) => x.exame.trim());
      return vazios.length >= 30 ? atual : [...vazios, { exame: nome }];
    });
  }
  const [modeloEscolhido, setModeloEscolhido] = useState("");
  const [modeloReceitaId, setModeloReceitaId] = useState("");

  const modelos = useMemo<ModeloDocumento[]>(() => {
    const dela = (ctx.data?.modelos ?? []).filter((m) => m.tipo === tipo);
    const chaves = new Set(dela.map((m) => m.titulo));
    return [...dela, ...MODELOS_INICIAIS.filter((m) => m.tipo === tipo && !chaves.has(m.titulo))];
  }, [ctx.data, tipo]);

  const vars = {
    tutor,
    pet: pet.nome,
    especie: rotulo(ESPECIES, pet.especie).toLowerCase(),
    raca: pet.raca ?? "sem raça definida",
    data: dataPorExtenso(hojeISO()),
    veterinario: ctx.data?.veterinario.nome ?? "",
    crmv: ctx.data ? `${ctx.data.veterinario.crmv}-${ctx.data.veterinario.crmv_uf}` : "",
    clinica: ctx.data?.clinica ?? "",
  };
  const texto_final = montarTextoDocumento(texto, vars);
  const pendentes = marcadoresPendentes(texto_final);
  const textoLivre = tipo === "atestado" || tipo === "termo";

  const falta = faltaParaEmitir(tipo, {
    titulo,
    corpo: texto_final,
    receita,
    exames,
  });
  const magistral = tipo === "receita" && modalidade === "magistral";
  const controlado = tipo === "receita" && (magistral || receita.some((i) => i.controlado));
  const faltaControle = [
    ...(controlado ? faltaControleReceita(mapa, receita, notificacao, orgao) : []),
    ...(magistral ? faltaMagistral(receita, prescritor) : []),
  ];
  const bloqueado =
    falta.length > 0 || pendentes.length > 0 || faltaControle.length > 0 || Boolean(ctx.error);

  const emitir = useMutation({
    mutationFn: async () => {
      const itens =
        tipo === "receita"
          ? receita
              .filter((i) => i.medicamento.trim() || i.posologia.trim())
              .map((i) => ({
                medicamento: i.medicamento,
                posologia: i.posologia,
                via: i.via ?? "",
                duracao: i.duracao ?? "",
                quantidade: i.quantidade ?? "",
                controlado: magistral || i.controlado,
                ...(magistral
                  ? {
                      forma_farmaceutica: i.forma_farmaceutica ?? "",
                      formulacao: i.formulacao ?? "",
                    }
                  : {}),
              }))
          : tipo === "solicitacao_exame"
            ? exames.filter((e) => e.exame.trim())
            : [];
      const { data, error } = await supabase.rpc("clinica_documento_emitir", {
        p_dados: {
          tipo,
          pet_id: petId,
          ...(atendimentoId ? { atendimento_id: atendimentoId } : {}),
          titulo,
          modalidade_receita: magistral ? "magistral" : "interno",
          ...(magistral ? { prescritor_identificacao: prescritor } : {}),
          corpo: texto_final,
          registro_mapa: mapa.trim() || null,
          ...(controlado
            ? {
                numero_notificacao: notificacao.trim() || null,
                orgao_notificacao: orgao.trim() || null,
              }
            : {}),
          itens,
        },
      });
      if (error) throw error;
      return data as unknown as { id: string };
    },
    onSuccess: (data) => {
      toast.success("Documento emitido");
      onEmitido(data?.id);
    },
    onError: (e: Error) => toast.error("Não foi possível emitir", { description: e.message }),
  });

  const guardarModelo = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("clinica_documento_modelo_salvar", {
        p_tipo: tipo,
        p_titulo: titulo,
        p_corpo: texto,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Modelo guardado para a clínica");
      void qc.invalidateQueries({ queryKey: ["clinica-documento-contexto"] });
    },
    onError: (e: Error) => toast.error("Não foi possível guardar", { description: e.message }),
  });

  const guardarReceitaModelo = useMutation({
    mutationFn: async () => {
      const itens = receita
        .filter((i) => i.medicamento.trim() || i.posologia.trim())
        .map((i) => ({
          medicamento: i.medicamento,
          posologia: i.posologia,
          via: i.via ?? "",
          duracao: i.duracao ?? "",
          quantidade: i.quantidade ?? "",
        }));
      const { error } = await supabase.rpc("clinica_receita_modelo_salvar", {
        p_titulo: titulo,
        p_itens: itens,
        p_orientacoes: texto.trim() || (null as unknown as string),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Modelo de receita guardado");
      void qc.invalidateQueries({ queryKey: ["clinica-receita-modelos"] });
    },
    onError: (e: Error) => toast.error("Não foi possível guardar", { description: e.message }),
  });

  const excluirReceitaModelo = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("clinica_receita_modelo_excluir", { p_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Modelo excluído");
      setModeloReceitaId("");
      void qc.invalidateQueries({ queryKey: ["clinica-receita-modelos"] });
    },
    onError: (e: Error) => toast.error("Não foi possível excluir", { description: e.message }),
  });

  function escolherModeloReceita(id: string) {
    setModeloReceitaId(id);
    const m = (modelosReceita.data ?? []).find((x) => x.id === id);
    if (!m) return;
    setTitulo(m.titulo);
    setTexto(m.orientacoes ?? "");
    setReceita(
      m.itens.length > 0
        ? m.itens.map((i) => ({ ...i, controlado: controleInicial }))
        : [{ ...itemReceitaVazio(), controlado: controleInicial }],
    );
  }

  function escolherModelo(t: string) {
    setModeloEscolhido(t);
    const m = modelos.find((x) => x.titulo === t);
    if (m) {
      setTitulo(m.titulo);
      setTexto(m.corpo);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {TIPOS_DOCUMENTO[tipo].rotulo} — {pet.nome}
          </DialogTitle>
        </DialogHeader>

        {ctx.isLoading ? (
          <div className="h-32 animate-pulse rounded-md bg-muted" />
        ) : ctx.error ? (
          <p className="text-sm text-destructive">{(ctx.error as Error).message}</p>
        ) : (
          <div className="space-y-4">
            <div>
              <Label htmlFor="doc-titulo">Título</Label>
              <Input id="doc-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
            </div>

            {tipo === "receita" && (
              <>
                {(modelosReceita.data ?? []).length > 0 && (
                  <div className="flex items-end gap-2">
                    <div className="grow">
                      <Label>Modelo de receita</Label>
                      <Select value={modeloReceitaId} onValueChange={escolherModeloReceita}>
                        <SelectTrigger>
                          <SelectValue placeholder="Usar um modelo guardado" />
                        </SelectTrigger>
                        <SelectContent>
                          {(modelosReceita.data ?? []).map((m: ModeloReceita) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.titulo}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {modeloReceitaId && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={excluirReceitaModelo.isPending}
                        onClick={() => excluirReceitaModelo.mutate(modeloReceitaId)}
                      >
                        <Trash2 className="size-4" /> Excluir modelo
                      </Button>
                    )}
                  </div>
                )}
                <div>
                  <Label htmlFor="doc-modalidade">Modalidade da receita</Label>
                  <Select value={modalidade} onValueChange={setModalidade}>
                    <SelectTrigger id="doc-modalidade">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="interno">Receita / controle interno</SelectItem>
                      <SelectItem value="magistral">
                        Preparação magistral controlada — 3 vias
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {magistral && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ["endereco", "Endereço do prescritor"],
                        ["email", "E-mail do prescritor"],
                        ["telefone", "Telefone do prescritor"],
                        ["local", "Local da emissão"],
                      ] as const
                    ).map(([campo, rotulo]) => (
                      <div key={campo}>
                        <Label htmlFor={`doc-prescritor-${campo}`}>{rotulo} *</Label>
                        <Input
                          id={`doc-prescritor-${campo}`}
                          maxLength={400}
                          value={prescritor[campo]}
                          onChange={(e) =>
                            setPrescritor({ ...prescritor, [campo]: e.target.value })
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
                <div
                  role="note"
                  className="flex items-start gap-2 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {magistral
                      ? "Preparação magistral: três vias, número composto pelo cadastro MAPA, sequencial e dois dígitos do ano. Imprima, confira, carimbe e assine; conserve a terceira via assinada por pelo menos dois anos. Não é notificação de produto registrado."
                      : "Controle interno, sem assinatura digital. Não substitui a notificação oficial do MAPA ou da Vigilância Sanitária."}
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                  <div>
                    <Label htmlFor="doc-mapa">Seu registro MAPA</Label>
                    <Input
                      id="doc-mapa"
                      maxLength={80}
                      value={mapa}
                      onChange={(e) => setMapaEditado(e.target.value)}
                    />
                  </div>
                  <Button
                    variant="outline"
                    disabled={salvarMapa.isPending || !mapa.trim()}
                    onClick={() => salvarMapa.mutate()}
                  >
                    Salvar meu registro MAPA
                  </Button>
                </div>
                {controlado && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="doc-notificacao">
                        Nº da notificação oficial (se aplicável)
                      </Label>
                      <Input
                        id="doc-notificacao"
                        maxLength={80}
                        value={notificacao}
                        onChange={(e) => setNotificacao(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="doc-orgao">Órgão da notificação</Label>
                      <Select
                        value={orgao || "nenhum"}
                        onValueChange={(v) => setOrgao(v === "nenhum" ? "" : v)}
                      >
                        <SelectTrigger id="doc-orgao">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="nenhum">Não informada</SelectItem>
                          <SelectItem value="MAPA/SIPEAGRO">MAPA/SIPEAGRO</SelectItem>
                          <SelectItem value="Vigilância Sanitária/SNCR">
                            Vigilância Sanitária/SNCR
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
                {receita.map((i, idx) => (
                  <div key={idx} className="space-y-2 rounded-md border border-border p-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <Label>Medicamento *</Label>
                        <CampoMedicamento
                          value={i.medicamento}
                          onChange={(v) =>
                            setReceita(
                              receita.map((x, k) => (k === idx ? { ...x, medicamento: v } : x)),
                            )
                          }
                        />
                      </div>
                      <div>
                        <Label>Posologia *</Label>
                        <Input
                          placeholder="Ex.: 1 comprimido a cada 12 horas"
                          value={i.posologia}
                          onChange={(e) =>
                            setReceita(
                              receita.map((x, k) =>
                                k === idx ? { ...x, posologia: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <div>
                        <Label>Via</Label>
                        <Input
                          placeholder="Oral, tópica…"
                          value={i.via ?? ""}
                          onChange={(e) =>
                            setReceita(
                              receita.map((x, k) =>
                                k === idx ? { ...x, via: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </div>
                      <div>
                        <Label>Duração</Label>
                        <Input
                          placeholder="Ex.: 7 dias"
                          value={i.duracao ?? ""}
                          onChange={(e) =>
                            setReceita(
                              receita.map((x, k) =>
                                k === idx ? { ...x, duracao: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </div>
                      <div>
                        <Label>Quantidade</Label>
                        <Input
                          placeholder={controlado ? "Ex.: 1 caixa (uma caixa)" : "Ex.: 1 caixa"}
                          value={i.quantidade ?? ""}
                          onChange={(e) =>
                            setReceita(
                              receita.map((x, k) =>
                                k === idx ? { ...x, quantidade: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                    {magistral && (
                      <div className="grid gap-2">
                        <Label htmlFor={`doc-forma-${idx}`}>Forma farmacêutica *</Label>
                        <Input
                          id={`doc-forma-${idx}`}
                          maxLength={120}
                          value={i.forma_farmaceutica ?? ""}
                          onChange={(e) =>
                            setReceita(
                              receita.map((x, k) =>
                                k === idx ? { ...x, forma_farmaceutica: e.target.value } : x,
                              ),
                            )
                          }
                        />
                        <Label htmlFor={`doc-formulacao-${idx}`}>
                          Substâncias ativas e concentrações *
                        </Label>
                        <Textarea
                          id={`doc-formulacao-${idx}`}
                          maxLength={2000}
                          value={i.formulacao ?? ""}
                          onChange={(e) =>
                            setReceita(
                              receita.map((x, k) =>
                                k === idx ? { ...x, formulacao: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={i.controlado}
                          onChange={(e) =>
                            setReceita(
                              receita.map((x, k) =>
                                k === idx ? { ...x, controlado: e.target.checked } : x,
                              ),
                            )
                          }
                        />
                        É medicamento de controle especial
                      </label>
                      {receita.length > 1 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setReceita(receita.filter((_, k) => k !== idx))}
                        >
                          <Trash2 className="size-4" /> Tirar
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setReceita([...receita, { ...itemReceitaVazio(), controlado: controleInicial }])
                  }
                >
                  <Plus className="size-4" /> Outro medicamento
                </Button>
                <div>
                  <Label htmlFor="doc-orient">Orientações e informações adicionais</Label>
                  <Textarea
                    id="doc-orient"
                    rows={3}
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                  />
                </div>
                <div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={
                      guardarReceitaModelo.isPending ||
                      titulo.trim().length < 3 ||
                      !receita.some((i) => i.medicamento.trim() && i.posologia.trim())
                    }
                    onClick={() => guardarReceitaModelo.mutate()}
                  >
                    Guardar como modelo da clínica
                  </Button>
                </div>
              </>
            )}

            {tipo === "solicitacao_exame" && (
              <>
                <div className="min-w-0 space-y-1">
                  <Label htmlFor="doc-exame-selecionar">Adicionar exame</Label>
                  <Select
                    value=""
                    onValueChange={(id) => {
                      const modelo = modelosExame.data?.find((m) => m.id === id);
                      if (modelo) adicionarExame(modelo.nome);
                    }}
                    disabled={
                      modelosExame.isPending ||
                      Boolean(modelosExame.error) ||
                      !modelosExame.data?.length ||
                      exames.length >= 30
                    }
                  >
                    <SelectTrigger id="doc-exame-selecionar" className="w-full min-w-0">
                      <SelectValue
                        placeholder={
                          modelosExame.isPending
                            ? "Carregando exames…"
                            : "Selecionar exame da clínica"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {(modelosExame.data ?? []).map((m) => (
                        <SelectItem
                          key={m.id}
                          value={m.id}
                          disabled={exames.some(
                            (e) => e.exame.trim().toLowerCase() === m.nome.toLowerCase(),
                          )}
                        >
                          {m.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {modelosExame.error ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm text-destructive">
                        Não foi possível carregar os exames.
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void modelosExame.refetch()}
                      >
                        Tentar novamente
                      </Button>
                    </div>
                  ) : !modelosExame.isPending && !modelosExame.data?.length ? (
                    <p className="text-sm text-muted-foreground">
                      Nenhum exame ativo cadastrado. Peça à gestão para cadastrar em Modelos de
                      exame.
                    </p>
                  ) : null}
                </div>
                {exames.map((e, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <div className="min-w-0">
                      <Label>Exame</Label>
                      <p className="flex min-h-9 items-center break-words py-1 text-sm font-medium">
                        {e.exame}
                      </p>
                    </div>
                    <div>
                      <Label htmlFor={`doc-exame-obs-${idx}`}>Observação</Label>
                      <Input
                        id={`doc-exame-obs-${idx}`}
                        value={e.observacao ?? ""}
                        onChange={(ev) =>
                          setExames(
                            exames.map((x, k) =>
                              k === idx ? { ...x, observacao: ev.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <Button
                      className="self-end"
                      size="sm"
                      variant="ghost"
                      aria-label={`Remover ${e.exame}`}
                      title={`Remover ${e.exame}`}
                      onClick={() => setExames(exames.filter((_, k) => k !== idx))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
                <div>
                  <Label htmlFor="doc-ind">Indicação clínica</Label>
                  <Textarea
                    id="doc-ind"
                    rows={3}
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                  />
                </div>
              </>
            )}

            {textoLivre && (
              <>
                <div>
                  <Label>Modelo</Label>
                  <Select value={modeloEscolhido} onValueChange={escolherModelo}>
                    <SelectTrigger>
                      <SelectValue placeholder="Escolha um modelo para começar" />
                    </SelectTrigger>
                    <SelectContent>
                      {modelos.map((m) => (
                        <SelectItem key={m.titulo} value={m.titulo}>
                          {m.titulo}
                          {m.id ? " (da clínica)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="doc-texto">Texto (modelo com marcadores)</Label>
                  <Textarea
                    id="doc-texto"
                    rows={8}
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Marcadores: {CAMPOS_DOCUMENTO.map((c) => `{${c}}`).join(", ")}. O texto abaixo é
                    o que sai no documento.
                  </p>
                </div>
                <div>
                  <Label>Como vai sair</Label>
                  <p className="whitespace-pre-wrap rounded-md border border-border bg-muted/40 p-3 text-sm">
                    {texto_final || "—"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={
                      guardarModelo.isPending ||
                      texto.trim().length < 10 ||
                      titulo.trim().length < 3
                    }
                    onClick={() => guardarModelo.mutate()}
                  >
                    Guardar como modelo da clínica
                  </Button>
                </div>
              </>
            )}

            {pendentes.length > 0 && (
              <p className="text-sm text-destructive">
                Troque ou apague: {pendentes.join(", ")} (marcador sem valor).
              </p>
            )}
            {faltaControle.length > 0 && (
              <p className="text-sm text-destructive">Falta: {faltaControle.join(", ")}.</p>
            )}
            {falta.length > 0 && (
              <p className="text-sm text-muted-foreground">Falta: {falta.join(", ")}.</p>
            )}
            <p className="text-xs text-muted-foreground">
              Emitido por {ctx.data?.veterinario.nome} (CRMV {ctx.data?.veterinario.crmv}/
              {ctx.data?.veterinario.crmv_uf}). Depois de emitido, o documento não se altera: só se
              cancela.
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onFechar}>
            Voltar
          </Button>
          <Button
            disabled={bloqueado || emitir.isPending || ctx.isLoading}
            onClick={() => emitir.mutate()}
          >
            Emitir documento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
