import { useEffect, useMemo, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, PawPrint, Pencil, Plus, Search, Syringe, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { DadosCadastroTutor } from "@/components/app/DadosCadastroTutor";
import { CompletarTutor } from "@/components/app/CompletarTutor";
import { ClienteCombobox } from "@/components/app/ClienteCombobox";
import { RacaCombobox } from "@/components/app/RacaCombobox";
import {
  dadosTutorParaSalvar,
  dadosTutorVazios,
  erroDoTutorNovo,
  tutoresParecidos,
  type DadosTutor,
} from "@/lib/tutor-novo";
import {
  CamposPersonalizados,
  useCamposPet,
  useValoresCamposPet,
} from "@/components/app/CamposPersonalizados";
import { PesagensPet } from "@/components/app/PesagensPet";
import { ModuloBloqueado } from "@/components/app/ModuloCnae";
import { EmptyState, PageHeader, StatCard } from "@/components/app/PageHeader";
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useSessionData } from "@/hooks/useSessionData";
import { supabase } from "@/integrations/supabase/client";
import { useModulosCnae } from "@/lib/cnae";
import { dateBR } from "@/lib/format";
import {
  ESPECIES,
  PELAGENS,
  PORTES,
  SEXOS,
  idadeDoPet,
  microchipValido,
  normalizarMicrochip,
  rotulo,
} from "@/lib/pet";
import { reduzirFoto } from "@/lib/pet-foto";
import { camposAtivos, erroDosCampos, valoresParaEnvio } from "@/lib/pet-campos";

export const Route = createFileRoute("/_authenticated/pets")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { criar?: boolean } =>
    search["criar"] === true || search["criar"] === "true" ? { criar: true } : {},
  head: () => ({
    meta: [
      { title: "Pets e tutores — ERP Ze Tech" },
      {
        name: "description",
        content: "Cadastro de pets e tutores com CPF ou CNPJ, endereço e dados dos animais.",
      },
      { property: "og:title", content: "Pets e tutores — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Pets e tutores com documentos, endereço e dados dos animais.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PetsModulo,
});

const NENHUM = "__nenhum";

type Form = {
  id?: string;
  cliente_id: string;
  /** tutor novo cadastrado aqui mesmo, sem passar por Clientes */
  tutor_novo: boolean;
  novo_tutor_nome: string;
  novo_tutor_telefone: string;
  novo_tutor_dados: DadosTutor;
  nome: string;
  especie: string;
  raca: string;
  porte: string;
  sexo: string;
  pelagem: string;
  peso_kg: string;
  nascimento: string;
  castrado: boolean;
  alergias: string;
  observacoes: string;
  ativo: boolean;
  obito: boolean;
  microchip: string;
  /** foto atual do pet (miniatura JPEG); só vai ao banco quando fotoMudou */
  foto: string | null;
  fotoMudou: boolean;
};

const vazio: Form = {
  cliente_id: "",
  tutor_novo: false,
  novo_tutor_nome: "",
  novo_tutor_telefone: "",
  novo_tutor_dados: dadosTutorVazios,
  nome: "",
  especie: "cao",
  raca: "",
  porte: "",
  sexo: "",
  pelagem: "",
  peso_kg: "",
  nascimento: "",
  castrado: false,
  alergias: "",
  observacoes: "",
  ativo: true,
  obito: false,
  microchip: "",
  foto: null,
  fotoMudou: false,
};

function PetsModulo() {
  const modulos = useModulosCnae();
  if (modulos.carregando) return <div className="panel h-40 animate-pulse" />;
  if (!modulos.petShopOuClinica) return <ModuloBloqueado modulo="petshop" />;
  return <Pets />;
}

function Pets() {
  const qc = useQueryClient();
  const { clinica } = useModulosCnae();
  const { data: session } = useSessionData();
  const podeEditar = (session?.roles ?? []).some((r) =>
    ["administrador", "gestor", "vendedor", "caixa"].includes(r),
  );
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<Form>(vazio);
  // identificador do tutor novo, gerado aqui: repetir o salvamento (resposta perdida) reaproveita o mesmo e não cria outro tutor
  const tutorNovoId = useRef<string | null>(null);
  const { criar } = Route.useSearch();
  const navigate = Route.useNavigate();
  useEffect(() => {
    if (!criar || !session) return;
    if (podeEditar) {
      setForm(vazio);
      tutorNovoId.current = null;
      setAberto(true);
    }
    void navigate({ search: {}, replace: true });
  }, [criar, session, podeEditar, navigate]);

  const { data, isLoading } = useQuery({
    queryKey: ["pets"],
    queryFn: async () => {
      const [pets, clientes] = await Promise.all([
        supabase
          .from("pets")
          .select(
            "id, tenant_id, cliente_id, nome, especie, raca, porte, sexo, pelagem, peso_kg, nascimento, castrado, alergias, observacoes, ativo, obito, microchip, created_at, updated_at",
          )
          .order("nome"),
        supabase
          .from("clientes")
          .select(
            "id, nome, cpf, cnpj, telefone, whatsapp, cep, endereco, numero, complemento, bairro, cidade, estado",
          )
          .is("deleted_at", null)
          .eq("ativo", true)
          .order("nome")
          .limit(2000),
      ]);
      if (pets.error) throw pets.error;
      if (clientes.error) throw clientes.error;
      return { pets: pets.data ?? [], clientes: clientes.data ?? [] };
    },
  });
  const pets = data?.pets ?? [];
  const clientes = data?.clientes ?? [];
  const tutor = (id: string) => clientes.find((c) => c.id === id);
  // campos personalizados do pet e do tutor (valores guardados à parte; vão ao banco depois do pet)
  const { data: camposPet = [] } = useCamposPet();
  const [valoresPet, setValoresPet] = useState<Record<string, string>>({});
  const [valoresTutor, setValoresTutor] = useState<Record<string, string>>({});
  const guardadosPet = useValoresCamposPet(aberto ? form.id : undefined);
  const guardadosTutor = useValoresCamposPet(
    aberto && !form.tutor_novo && form.cliente_id ? form.cliente_id : undefined,
  );
  useEffect(() => {
    setValoresPet(form.id ? (guardadosPet.data ?? {}) : {});
  }, [form.id, aberto, guardadosPet.data]);
  useEffect(() => {
    setValoresTutor(!form.tutor_novo && form.cliente_id ? (guardadosTutor.data ?? {}) : {});
  }, [form.cliente_id, form.tutor_novo, aberto, guardadosTutor.data]);
  const parecidos = form.tutor_novo
    ? tutoresParecidos(clientes, form.novo_tutor_nome, form.novo_tutor_telefone)
    : [];

  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    if (!t) return pets;
    return pets.filter((p) => {
      const c = tutor(p.cliente_id);
      return [p.nome, p.raca, c?.nome, c?.telefone]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(t));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pets, clientes, busca]);

  const salvar = useMutation({
    mutationFn: async () => {
      if (form.tutor_novo) {
        const erroTutor = erroDoTutorNovo(
          form.novo_tutor_nome,
          form.novo_tutor_telefone,
          clinica,
          form.novo_tutor_dados.whatsapp ?? "",
        );
        if (erroTutor) throw new Error(erroTutor);
      } else if (!form.cliente_id) throw new Error("Escolha o tutor (cliente) do pet.");
      if (!form.nome.trim()) throw new Error("Informe o nome do pet.");
      const peso = form.peso_kg.trim() ? Number(form.peso_kg.replace(",", ".")) : null;
      if (peso !== null && (!Number.isFinite(peso) || peso <= 0))
        throw new Error("Informe um peso válido.");
      if (form.microchip.trim() && !microchipValido(form.microchip))
        throw new Error("O microchip tem de 9 a 15 números.");
      const erroCampos =
        erroDosCampos(camposPet, "pet", valoresPet) ??
        erroDosCampos(camposPet, "tutor", valoresTutor);
      if (erroCampos) throw new Error(erroCampos);
      let clienteId = form.cliente_id;
      if (form.tutor_novo) {
        const fone = form.novo_tutor_telefone.trim();
        tutorNovoId.current ??= crypto.randomUUID();
        const idTutor = tutorNovoId.current;
        const { error: erroTutor } = await supabase.from("clientes").insert({
          id: idTutor,
          tenant_id: session?.profile?.tenant_id as string,
          empresa_id: session?.profile?.empresa_id ?? null,
          filial_id: session?.profile?.filial_id ?? null,
          ...dadosTutorParaSalvar(form.novo_tutor_dados),
          nome: form.novo_tutor_nome.trim(),
          telefone: fone || null,
          whatsapp: form.novo_tutor_dados.whatsapp?.trim() || fone || null,
        });
        // chave repetida: este mesmo tutor já foi criado na tentativa anterior (a resposta se perdeu)
        if (erroTutor && erroTutor.code !== "23505") throw erroTutor;
        clienteId = idTutor;
        // o tutor já existe: se o pet falhar, salvar de novo usa este tutor em vez de criar outro
        setForm((f) => ({ ...f, cliente_id: idTutor, tutor_novo: false }));
        void qc.invalidateQueries({ queryKey: ["clientes"] });
      }
      const { data: petId, error } = await supabase.rpc("pet_salvar_com_obito", {
        p_dados: {
          ...(form.id ? { id: form.id } : {}),
          cliente_id: clienteId,
          nome: form.nome.trim(),
          especie: form.especie,
          raca: form.raca.trim() || null,
          porte: form.porte || null,
          sexo: form.sexo || null,
          pelagem: form.pelagem || null,
          peso_kg: peso,
          nascimento: form.nascimento || null,
          castrado: form.castrado,
          alergias: form.alergias.trim() || null,
          observacoes: form.observacoes.trim() || null,
          ativo: form.ativo,
          obito: form.obito,
          microchip: normalizarMicrochip(form.microchip) || null,
          ...(form.fotoMudou ? { foto: form.foto } : {}),
        },
      });
      if (error) throw error;
      // o pet já existe: se os campos falharem, salvar de novo atualiza este pet em vez de criar outro
      setForm((f) => ({ ...f, id: petId }));
      if (camposAtivos(camposPet, "tutor").length > 0) {
        const { error: e } = await supabase.rpc("pet_campos_valores_salvar", {
          p_entidade: "tutor",
          p_registro_id: clienteId,
          p_valores: valoresParaEnvio(camposPet, "tutor", valoresTutor),
        });
        if (e) throw new Error(`Pet salvo, mas os campos do tutor não: ${e.message}`);
      }
      if (camposAtivos(camposPet, "pet").length > 0) {
        const { error: e } = await supabase.rpc("pet_campos_valores_salvar", {
          p_entidade: "pet",
          p_registro_id: petId,
          p_valores: valoresParaEnvio(camposPet, "pet", valoresPet),
        });
        if (e) throw new Error(`Pet salvo, mas os campos do animal não: ${e.message}`);
      }
      void qc.invalidateQueries({ queryKey: ["pet-campos-valores"] });
    },
    onSuccess: () => {
      toast.success(form.id ? "Pet atualizado." : "Pet cadastrado.");
      tutorNovoId.current = null;
      setAberto(false);
      setForm(vazio);
      void qc.invalidateQueries({ queryKey: ["pets"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const ativos = pets.filter((p) => p.ativo).length;
  const sel = (
    valor: string,
    onChange: (v: string) => void,
    opcoes: typeof PORTES | typeof PELAGENS | typeof SEXOS | typeof ESPECIES,
    nenhum: boolean,
    id: string,
  ) => (
    <Select value={valor || NENHUM} onValueChange={(v) => onChange(v === NENHUM ? "" : v)}>
      <SelectTrigger
        id={id}
        className={!valor && nenhum ? "border-warning bg-warning/10 text-warning" : ""}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {nenhum && <SelectItem value={NENHUM}>Não cadastrado</SelectItem>}
        {opcoes.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div>
      <PageHeader
        title="Pets e tutores"
        description="Cada pet pertence a um tutor (cliente), que pode ser cadastrado aqui mesmo. Porte, raça e pelagem definem o preço dos serviços."
        actions={
          podeEditar ? (
            <Button
              onClick={() => {
                setForm(vazio);
                tutorNovoId.current = null;
                setAberto(true);
              }}
            >
              <Plus className="size-4" /> Novo pet
            </Button>
          ) : undefined
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <StatCard label="Pets ativos" value={String(ativos)} icon={PawPrint} />
        <StatCard label="Inativos" value={String(pets.length - ativos)} tone="warning" />
      </div>

      <div className="relative mb-4 max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Buscar por pet, raça, tutor ou telefone"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="panel h-40 animate-pulse" />
      ) : lista.length === 0 ? (
        <EmptyState
          title={pets.length === 0 ? "Nenhum pet cadastrado" : "Nada encontrado"}
          description={
            pets.length === 0
              ? "Cadastre o primeiro pet escolhendo o tutor."
              : "Tente outro termo de busca."
          }
        />
      ) : (
        <div className="panel overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pet</TableHead>
                <TableHead>Tutor</TableHead>
                <TableHead>Raça</TableHead>
                <TableHead>Porte</TableHead>
                <TableHead>Pelagem</TableHead>
                <TableHead>Idade</TableHead>
                <TableHead>Alergias</TableHead>
                <TableHead className="text-right">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((p) => {
                const c = tutor(p.cliente_id);
                return (
                  <TableRow
                    key={p.id}
                    className={p.obito ? "pet-falecido" : p.ativo ? "" : "opacity-60"}
                  >
                    <TableCell className="font-medium">
                      {p.nome}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {rotulo(ESPECIES, p.especie)}
                      </span>
                      {p.obito && (
                        <Badge
                          variant="outline"
                          className="ml-2 border-pet-obito-foreground text-pet-obito-foreground"
                        >
                          Óbito
                        </Badge>
                      )}
                      {!p.ativo && !p.obito && (
                        <Badge variant="outline" className="ml-2">
                          Inativo
                        </Badge>
                      )}
                      {!p.castrado && !p.obito && (
                        <Badge
                          variant="outline"
                          className="ml-2 border-warning bg-warning/10 text-warning"
                        >
                          Não castrado
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {c?.nome ?? "—"}
                      {c?.telefone && (
                        <span className="block text-xs text-muted-foreground">{c.telefone}</span>
                      )}
                    </TableCell>
                    <TableCell>{p.raca ?? "—"}</TableCell>
                    <TableCell>{rotulo(PORTES, p.porte) || "—"}</TableCell>
                    <TableCell>{rotulo(PELAGENS, p.pelagem) || "—"}</TableCell>
                    <TableCell title={p.nascimento ? dateBR(p.nascimento) : ""}>
                      {idadeDoPet(p.nascimento) || "—"}
                    </TableCell>
                    <TableCell className="max-w-48 truncate">{p.alergias ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      {clinica && (
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          aria-label={`Cartão de vacinação de ${p.nome}`}
                        >
                          <Link to="/clinica-cartao" search={{ pet: p.id }}>
                            <Syringe className="size-4" />
                          </Link>
                        </Button>
                      )}
                      {podeEditar && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Editar ${p.nome}`}
                          onClick={() => {
                            // a foto não vem na lista (pesa); busca só a deste pet
                            void supabase
                              .from("pets")
                              .select("foto")
                              .eq("id", p.id)
                              .maybeSingle()
                              .then(({ data: f }) =>
                                setForm((atual) =>
                                  atual.id === p.id && !atual.fotoMudou
                                    ? { ...atual, foto: f?.foto ?? null }
                                    : atual,
                                ),
                              );
                            setForm({
                              id: p.id,
                              cliente_id: p.cliente_id,
                              tutor_novo: false,
                              novo_tutor_nome: "",
                              novo_tutor_telefone: "",
                              novo_tutor_dados: dadosTutorVazios,
                              nome: p.nome,
                              especie: p.especie,
                              raca: p.raca ?? "",
                              porte: p.porte ?? "",
                              sexo: p.sexo ?? "",
                              pelagem: p.pelagem ?? "",
                              peso_kg: p.peso_kg != null ? String(p.peso_kg) : "",
                              nascimento: p.nascimento ?? "",
                              castrado: Boolean(p.castrado),
                              alergias: p.alergias ?? "",
                              observacoes: p.observacoes ?? "",
                              ativo: p.ativo,
                              obito: p.obito,
                              microchip: p.microchip ?? "",
                              foto: null,
                              fotoMudou: false,
                            });
                            tutorNovoId.current = null;
                            setAberto(true);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={aberto} onOpenChange={(o) => !o && setAberto(false)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar pet" : "Novo pet"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Tutor</Label>
                {!form.id && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-10 gap-2"
                    onClick={() =>
                      setForm({
                        ...form,
                        tutor_novo: !form.tutor_novo,
                        cliente_id: form.tutor_novo ? form.cliente_id : "",
                      })
                    }
                  >
                    <Plus className="size-4" />
                    {form.tutor_novo
                      ? "Escolher tutor já cadastrado"
                      : "Cadastrar tutor junto com o pet"}
                  </Button>
                )}
              </div>
              {form.tutor_novo ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2 border-t pt-3">
                  <div className="sm:col-span-2">
                    <Label htmlFor="tutor-nome" className="text-xs">
                      Nome / razão social do tutor
                    </Label>
                    <Input
                      id="tutor-nome"
                      className="h-11 bg-primary/5 font-semibold"
                      value={form.novo_tutor_nome}
                      maxLength={120}
                      onChange={(e) => setForm({ ...form, novo_tutor_nome: e.target.value })}
                    />
                  </div>
                  {parecidos.length > 0 && (
                    <div className="rounded-md border border-warning/50 bg-warning/10 p-2 text-xs sm:col-span-2">
                      <p className="font-medium">Já existe tutor parecido:</p>
                      <ul className="mt-1 grid gap-1">
                        {parecidos.map((t) => (
                          <li key={t.id} className="flex items-center justify-between gap-2">
                            <span>
                              {t.nome}
                              {t.telefone ? ` · ${t.telefone}` : ""}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  tutor_novo: false,
                                  cliente_id: t.id,
                                  novo_tutor_nome: "",
                                  novo_tutor_telefone: "",
                                })
                              }
                            >
                              Usar este
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <DadosCadastroTutor
                    dados={form.novo_tutor_dados}
                    telefone={form.novo_tutor_telefone}
                    onChange={(dados) => setForm((f) => ({ ...f, novo_tutor_dados: dados }))}
                    onTelefone={(telefone) =>
                      setForm((f) => ({ ...f, novo_tutor_telefone: telefone }))
                    }
                    telefoneObrigatorio={clinica}
                  />
                </div>
              ) : (
                <>
                  <ClienteCombobox
                    clientes={clientes}
                    value={form.cliente_id}
                    onChange={(id) => setForm({ ...form, cliente_id: id })}
                    placeholder="Buscar tutor já cadastrado…"
                  />
                  {form.cliente_id &&
                    (() => {
                      const t = tutor(form.cliente_id);
                      if (!t) return null;
                      return (
                        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                          <p className="break-words text-sm font-semibold text-foreground">
                            Telefone: {t.telefone?.trim() || t.whatsapp?.trim() || "Não informado"}
                          </p>
                          <p>
                            {t.cpf
                              ? `CPF: ${t.cpf}`
                              : t.cnpj
                                ? `CNPJ: ${t.cnpj}`
                                : "CPF / CNPJ não informado"}
                          </p>
                          <p>
                            {[
                              t.endereco,
                              t.numero,
                              t.complemento,
                              t.bairro,
                              t.cidade,
                              t.estado,
                              t.cep,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "Endereço não informado"}
                          </p>
                          {podeEditar && (
                            <CompletarTutor key={t.id} tutor={t} avisaTelefone={clinica} />
                          )}
                          <Button asChild variant="link" size="sm" className="h-auto p-0">
                            <Link to="/clientes" search={{ editar: form.cliente_id }}>
                              Editar cadastro do tutor em Clientes
                            </Link>
                          </Button>
                          {(() => {
                            const doTutor = pets.filter((x) => x.cliente_id === form.cliente_id);
                            return (
                              <div className="mt-2 rounded-md border bg-muted/30 p-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="font-medium text-foreground">
                                    Pets deste tutor ({doTutor.length})
                                  </p>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      tutorNovoId.current = null;
                                      setForm({ ...vazio, cliente_id: form.cliente_id });
                                    }}
                                  >
                                    <Plus className="size-4" /> Cadastrar novo pet
                                  </Button>
                                </div>
                                {doTutor.length === 0 ? (
                                  <p className="mt-1">Nenhum pet cadastrado para este tutor.</p>
                                ) : (
                                  <ul className="mt-1 grid gap-1">
                                    {doTutor.map((x) => (
                                      <li
                                        key={x.id}
                                        className={`flex flex-wrap items-center gap-2 rounded px-1 ${x.obito ? "pet-falecido" : ""} ${x.id === form.id ? "font-semibold text-foreground" : ""}`}
                                      >
                                        <PawPrint className="size-3" />
                                        {x.nome}
                                        <span>
                                          {[rotulo(ESPECIES, x.especie), x.raca]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </span>
                                        {x.obito && <Badge variant="outline">Óbito</Badge>}
                                        {!x.ativo && !x.obito && (
                                          <Badge variant="outline">Inativo</Badge>
                                        )}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })()}
                  {!form.id && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Não achou? Use <strong>Cadastrar tutor junto com o pet</strong>.
                    </p>
                  )}
                </>
              )}
            </div>
            <div>
              <Label htmlFor="pet-nome">Nome do pet</Label>
              <Input
                id="pet-nome"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="pet-especie">Espécie</Label>
              {sel(
                form.especie,
                (v) => setForm({ ...form, especie: v || "cao", raca: "" }),
                ESPECIES,
                false,
                "pet-especie",
              )}
            </div>
            <div>
              <Label htmlFor="pet-raca">Raça</Label>
              <RacaCombobox
                id="pet-raca"
                value={form.raca}
                especie={form.especie}
                onChange={(raca) => setForm((f) => ({ ...f, raca }))}
              />
            </div>
            <div>
              <Label htmlFor="pet-sexo">Sexo</Label>
              {sel(form.sexo, (v) => setForm({ ...form, sexo: v }), SEXOS, true, "pet-sexo")}
            </div>
            <div>
              <Label htmlFor="pet-porte">Porte</Label>
              {sel(form.porte, (v) => setForm({ ...form, porte: v }), PORTES, true, "pet-porte")}
            </div>
            <div>
              <Label htmlFor="pet-pelagem">Pelagem</Label>
              {sel(
                form.pelagem,
                (v) => setForm({ ...form, pelagem: v }),
                PELAGENS,
                true,
                "pet-pelagem",
              )}
            </div>
            <div>
              <Label htmlFor="pet-peso">Peso (kg)</Label>
              <Input
                id="pet-peso"
                inputMode="decimal"
                value={form.peso_kg}
                placeholder="Não cadastrado"
                className={
                  !form.peso_kg ? "border-warning bg-warning/10 placeholder:text-warning" : ""
                }
                onChange={(e) => setForm({ ...form, peso_kg: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="pet-nasc">Nascimento</Label>
              <Input
                id="pet-nasc"
                type="date"
                value={form.nascimento}
                onChange={(e) => setForm({ ...form, nascimento: e.target.value })}
              />
            </div>
            <div
              className={`flex items-center gap-2 rounded-md px-2 py-1 ${
                form.castrado ? "" : "border border-warning bg-warning/10 text-warning"
              }`}
            >
              <Switch
                id="pet-castrado"
                checked={form.castrado}
                onCheckedChange={(v) => setForm({ ...form, castrado: v })}
              />
              <Label htmlFor="pet-castrado">{form.castrado ? "Castrado" : "Não castrado"}</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="pet-ativo"
                checked={form.ativo}
                onCheckedChange={(v) => setForm({ ...form, ativo: v })}
              />
              <Label htmlFor="pet-ativo">Ativo</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="pet-obito"
                checked={form.obito}
                onCheckedChange={(v) => setForm({ ...form, obito: v })}
              />
              <Label htmlFor="pet-obito">Óbito</Label>
            </div>
            <div>
              <Label htmlFor="pet-chip">Microchip</Label>
              <Input
                id="pet-chip"
                inputMode="numeric"
                placeholder="9 a 15 números"
                value={form.microchip}
                onChange={(e) => setForm({ ...form, microchip: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-3">
              {form.foto ? (
                <img
                  src={form.foto}
                  alt={`Foto de ${form.nome || "pet"}`}
                  className="size-16 rounded-md border border-border object-cover"
                />
              ) : (
                <div className="flex size-16 items-center justify-center rounded-md border border-dashed border-border text-muted-foreground">
                  <Camera className="size-5" />
                </div>
              )}
              <div className="flex flex-col gap-1">
                <Label htmlFor="pet-foto" className="cursor-pointer text-sm text-primary underline">
                  {form.foto ? "Trocar foto" : "Adicionar foto"}
                </Label>
                <input
                  id="pet-foto"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const arq = e.target.files?.[0];
                    e.target.value = "";
                    if (!arq) return;
                    reduzirFoto(arq)
                      .then((foto) => setForm((f) => ({ ...f, foto, fotoMudou: true })))
                      .catch((err: Error) => toast.error(err.message));
                  }}
                />
                {form.foto && (
                  <button
                    type="button"
                    className="flex items-center gap-1 text-xs text-muted-foreground underline"
                    onClick={() => setForm({ ...form, foto: null, fotoMudou: true })}
                  >
                    <Trash2 className="size-3" /> Remover
                  </button>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="pet-alergias">Alergias e cuidados</Label>
              <Input
                id="pet-alergias"
                value={form.alergias}
                onChange={(e) => setForm({ ...form, alergias: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="pet-obs">Observações</Label>
              <Textarea
                id="pet-obs"
                value={form.observacoes}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              />
            </div>
            <CamposPersonalizados
              campos={camposPet}
              entidade="pet"
              titulo="Campos do animal"
              valores={valoresPet}
              onChange={(id, v) => setValoresPet((x) => ({ ...x, [id]: v }))}
            />
            <CamposPersonalizados
              campos={camposPet}
              entidade="tutor"
              titulo="Campos do tutor"
              valores={valoresTutor}
              onChange={(id, v) => setValoresTutor((x) => ({ ...x, [id]: v }))}
            />
            {form.id && (
              <PesagensPet
                petId={form.id}
                podeExcluir={(session?.roles ?? []).some((r) =>
                  ["administrador", "gestor"].includes(r),
                )}
                aoMudarPeso={(kg) =>
                  setForm((f) => ({ ...f, peso_kg: kg === null ? "" : String(kg) }))
                }
              />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={() => salvar.mutate()} disabled={salvar.isPending}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
