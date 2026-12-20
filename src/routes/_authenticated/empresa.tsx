import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Search } from "lucide-react";
import { toast } from "sonner";

import { consultarCnpj } from "@/lib/cnpj.functions";

import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ramosModulo, ramosOutros } from "@/lib/ramo";
import {
  ROTULO_MODULO,
  exemplosCnae,
  moduloLiberadoEmpresa,
  semCnpj,
  type ModuloCnae,
} from "@/lib/cnae";
import { COR_PADRAO, LogoEmpresaUpload, aplicarCorEmpresa } from "@/components/app/MarcaEmpresa";
import { normalizarSlug } from "@/lib/link-acesso";
import { ZerarDadosEmpresa } from "@/components/app/ZerarDadosEmpresa";

export const Route = createFileRoute("/_authenticated/empresa")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Cadastro da empresa — EZRA ERP" },
      {
        name: "description",
        content: "Dados cadastrais, endereço e regime tributário da empresa no EZRA ERP.",
      },
      { property: "og:title", content: "Cadastro da empresa — EZRA ERP" },
      { property: "og:description", content: "Informe CNPJ, inscrições e regime tributário." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Empresa,
});

/** Regimes tributários aceitos na emissão fiscal. */
const regimes = [
  { value: "simples", label: "Simples Nacional" },
  { value: "simples_excesso", label: "Simples Nacional — excesso de sublimite" },
  { value: "presumido", label: "Lucro Presumido" },
  { value: "real", label: "Lucro Real" },
  { value: "mei", label: "MEI" },
] as const;

const vazio = {
  razao_social: "",
  nome_fantasia: "",
  cnpj: "",
  inscricao_estadual: "",
  inscricao_municipal: "",
  cnae: "",
  cnae_secundarios: "",
  regime_tributario: "simples",
  ramo_atividade: "construcao",
  telefone: "",
  email: "",
  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",
  codigo_municipio: "",
};

/** Sugestões de cor para a marca da loja. */
const coresSugeridas = ["#008037", "#0f62fe", "#b42318", "#7a5af8", "#ef6c00", "#0f172a"];

function Empresa() {
  const qc = useQueryClient();
  const { data: session } = useSessionData();
  const isAdmin = session?.roles.includes("administrador") ?? false;
  const [form, setForm] = useState(vazio);
  const [personaliza, setPersonaliza] = useState(false);
  const [showAoVivo, setShowAoVivo] = useState(false);
  const [slug, setSlug] = useState("");
  const [modulos, setModulos] = useState<string[]>([]);
  /** Identidade visual da loja: logo e cor principal do sistema. */
  const [marca, setMarca] = useState<{ logo: string | null; cor: string }>({
    logo: null,
    cor: COR_PADRAO,
  });

  /** Busca o CNPJ na base pública da Receita e preenche o cadastro sozinho. */
  const buscarCnpjFn = useServerFn(consultarCnpj);
  const buscarCnpj = useMutation({
    mutationFn: async () => await buscarCnpjFn({ data: { cnpj: form.cnpj } }),
    onSuccess: (d) => {
      setForm((atual) => ({
        ...atual,
        razao_social: d.razao_social || atual.razao_social,
        nome_fantasia: d.nome_fantasia || atual.nome_fantasia,
        cnae: d.cnae || atual.cnae,
        cnae_secundarios: d.cnae_secundarios || atual.cnae_secundarios,
        telefone: d.telefone || atual.telefone,
        email: d.email || atual.email,
        cep: d.cep || atual.cep,
        endereco: d.endereco || atual.endereco,
        numero: d.numero || atual.numero,
        complemento: d.complemento || atual.complemento,
        bairro: d.bairro || atual.bairro,
        cidade: d.cidade || atual.cidade,
        estado: d.estado || atual.estado,
        codigo_municipio: d.codigo_municipio || atual.codigo_municipio,
      }));
      toast.success(`Dados encontrados: ${d.razao_social}`, {
        description: [d.cnae_descricao, d.situacao].filter(Boolean).join(" · "),
      });
    },
    onError: (e: Error) =>
      toast.error("Não foi possível consultar o CNPJ", { description: e.message }),
  });

  // primeiro acesso: o link combinado pela equipe Ze Tech já vem preenchido
  const { data: linkSugerido } = useQuery({
    queryKey: ["assinante-link-sugerido"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("assinante_link_sugerido");
      if (error) throw error;
      return data;
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["empresa-cadastro"],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresas").select("*").limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!data) return;
    setForm({
      razao_social: data.razao_social ?? "",
      nome_fantasia: data.nome_fantasia ?? "",
      cnpj: data.cnpj ?? "",
      inscricao_estadual: data.inscricao_estadual ?? "",
      inscricao_municipal: data.inscricao_municipal ?? "",
      cnae: data.cnae ?? "",
      cnae_secundarios: data.cnae_secundarios ?? "",
      regime_tributario: data.regime_tributario ?? "simples",
      ramo_atividade: data.ramo_atividade ?? "construcao",
      telefone: data.telefone ?? "",
      email: data.email ?? "",
      cep: data.cep ?? "",
      endereco: data.endereco ?? "",
      numero: data.numero ?? "",
      complemento: data.complemento ?? "",
      bairro: data.bairro ?? "",
      cidade: data.cidade ?? "",
      estado: data.estado ?? "",
      codigo_municipio: data.codigo_municipio ?? "",
    });
    setMarca({ logo: data.logo_path ?? null, cor: data.cor_primaria ?? COR_PADRAO });
    setPersonaliza(data.faz_personalizacao ?? false);
    setModulos(data.modulos_sem_cnpj ?? []);
    setShowAoVivo(data.show_ao_vivo ?? false);
    setSlug((data as { slug?: string | null }).slug ?? "");
  }, [data]);

  useEffect(() => {
    if (!isLoading && !data && linkSugerido) setSlug((atual) => atual || linkSugerido);
  }, [isLoading, data, linkSugerido]);

  const salvar = useMutation({
    mutationFn: async () => {
      if (!form.razao_social.trim()) throw new Error("Informe a razão social");
      if (!session?.profile?.tenant_id) throw new Error("Perfil sem empresa vinculada");

      // empresa, vínculo do administrador (primeiro cadastro) e regime fiscal numa transação só:
      // se algo falhar, nada fica gravado pela metade
      const { error } = await supabase.rpc("empresa_salvar", {
        p_dados: { ...form, logo_path: marca.logo, cor_primaria: marca.cor },
      });
      if (error) throw error;
      const { error: errPers } = await supabase
        .from("empresas")
        .update({ faz_personalizacao: personaliza, modulos_sem_cnpj: modulos })
        .eq("tenant_id", session.profile.tenant_id);
      if (errPers) throw errPers;
      const slugFinal = slug.replace(/^-+|-+$/g, "") || null;
      if (slugFinal !== ((data as { slug?: string | null } | null)?.slug ?? null)) {
        const { error: errSlug } = await supabase
          .from("empresas")
          .update({ slug: slugFinal })
          .eq("tenant_id", session.profile.tenant_id);
        if (errSlug) {
          if (errSlug.code === "23505") throw new Error("Esse link já é usado por outra empresa.");
          throw errSlug;
        }
      }
      // coluna à parte: só grava quando mudou, para o cadastro não depender dela
      if (showAoVivo !== (data?.show_ao_vivo ?? false)) {
        const { error: errShow } = await supabase
          .from("empresas")
          .update({ show_ao_vivo: showAoVivo })
          .eq("tenant_id", session.profile.tenant_id);
        if (errShow) throw errShow;
      }
    },
    onSuccess: () => {
      toast.success(data ? "Dados da empresa salvos" : "Empresa cadastrada");
      // A nova cor passa a valer na hora, sem precisar recarregar.
      aplicarCorEmpresa(marca.cor);
      qc.invalidateQueries({ queryKey: ["empresa-cadastro"] });
      qc.invalidateQueries({ queryKey: ["configuracoes"] });
      qc.invalidateQueries({ queryKey: ["session-data"] });
      qc.invalidateQueries({ queryKey: ["empresa-show-ao-vivo"] });
    },
    onError: (e: Error) => toast.error("Erro ao salvar", { description: e.message }),
  });

  const campo = (
    id: keyof typeof vazio,
    label: string,
    extra?: { maxLength?: number; upper?: boolean; mascara?: "telefone" | "cep" },
  ) => (
    <div>
      <Label htmlFor={`emp-${id}`}>{label}</Label>
      <Input
        id={`emp-${id}`}
        {...(extra?.mascara ? { mascara: extra.mascara } : {})}
        value={form[id]}
        maxLength={extra?.maxLength}
        disabled={!isAdmin}
        onChange={(e) =>
          setForm({ ...form, [id]: extra?.upper ? e.target.value.toUpperCase() : e.target.value })
        }
      />
    </div>
  );

  return (
    <>
      <PageHeader
        title="Cadastro da empresa"
        description="Dados cadastrais, endereço e regime tributário usados em documentos e notas fiscais."
      />

      {!isAdmin && (
        <p className="mb-3 text-sm text-muted-foreground">
          Somente o administrador da empresa pode alterar estes dados.
        </p>
      )}

      {isLoading ? (
        <div className="panel h-72 animate-pulse" />
      ) : (
        <div className="panel max-w-4xl p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-md bg-secondary">
              <Building2 className="size-4" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold">
                {data ? "Dados da empresa" : "Primeiro acesso — cadastre sua empresa"}
              </p>
              <p className="text-xs text-muted-foreground">
                Esses dados aparecem em orçamentos, pedidos, cupons e notas fiscais.
              </p>
            </div>
          </div>

          <div className="rounded-md border border-border p-3">
            <Label htmlFor="emp-slug">Link de acesso da equipe</Label>
            <div className="mt-1 flex items-center gap-1 text-sm">
              <span className="text-muted-foreground">
                {typeof window !== "undefined" ? window.location.host : "erpzetech.lovable.app"}/
              </span>
              <Input
                id="emp-slug"
                className="max-w-xs"
                value={slug}
                disabled={!isAdmin}
                placeholder="nome-da-empresa"
                onChange={(e) => setSlug(normalizarSlug(e.target.value))}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Tela de login com a logo, o nome e a cor da empresa. Use letras minúsculas, números e
              hífen.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {campo("razao_social", "Razão social")}
            {campo("nome_fantasia", "Nome fantasia")}
            <div>
              <Label htmlFor="emp-cnpj">CNPJ</Label>
              <div className="flex gap-2">
                <Input
                  mascara="cnpj"
                  id="emp-cnpj"
                  value={form.cnpj}
                  disabled={!isAdmin}
                  placeholder="00.000.000/0000-00"
                  onChange={(e) => setForm({ ...form, cnpj: e.target.value })}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={!isAdmin || buscarCnpj.isPending}
                  onClick={() => buscarCnpj.mutate()}
                >
                  <Search className="size-4" />
                  {buscarCnpj.isPending ? "Buscando…" : "Buscar"}
                </Button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Digite o CNPJ e clique em Buscar: nome, atividades (CNAE) e endereço vêm
                preenchidos.
              </p>
            </div>
            {campo("inscricao_estadual", "Inscrição estadual")}
            {campo("inscricao_municipal", "Inscrição municipal")}
            {campo("cnae", "CNAE principal")}

            <div>
              <Label htmlFor="emp-regime">Regime tributário</Label>
              <Select
                value={form.regime_tributario}
                disabled={!isAdmin}
                onValueChange={(v) => setForm({ ...form, regime_tributario: v })}
              >
                <SelectTrigger id="emp-regime" aria-label="Regime tributário">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {regimes.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">
                Define o CRT e a tributação usada na emissão das notas.
              </p>
            </div>

            <div>
              <Label htmlFor="emp-ramo">Módulo do sistema</Label>
              <Select
                value={form.ramo_atividade}
                disabled={!isAdmin}
                onValueChange={(v) => setForm({ ...form, ramo_atividade: v })}
              >
                <SelectTrigger id="emp-ramo" aria-label="Módulo do sistema">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Módulos</SelectLabel>
                    {ramosModulo.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Outros ramos</SelectLabel>
                    {ramosOutros.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">
                O módulo define os campos do cadastro de produto da empresa.
              </p>
            </div>

            <div className="flex items-start gap-3 rounded-md border p-3 sm:col-span-2 lg:col-span-3">
              <Switch
                id="emp-personalizacao"
                checked={personaliza}
                disabled={!isAdmin}
                onCheckedChange={setPersonaliza}
              />
              <div>
                <Label htmlFor="emp-personalizacao">A empresa faz personalização</Label>
                <p className="text-xs text-muted-foreground">
                  Ative se vocês personalizam produtos sob encomenda (ex.: chinelos, camisetas,
                  brindes): arte, aprovação do cliente e etapas de produção.
                </p>
              </div>
            </div>

            {moduloLiberadoEmpresa({ ...form, modulos_sem_cnpj: modulos }, "restaurante") && (
              <div className="flex items-start gap-3 rounded-md border p-3 sm:col-span-2 lg:col-span-3">
                <Switch
                  id="emp-show-ao-vivo"
                  checked={showAoVivo}
                  disabled={!isAdmin}
                  onCheckedChange={setShowAoVivo}
                />
                <div>
                  <Label htmlFor="emp-show-ao-vivo">O estabelecimento tem show ao vivo</Label>
                  <p className="text-xs text-muted-foreground">
                    Ative para cobrar couvert artístico: o campo de couvert por pessoa aparece ao
                    abrir a comanda e entra na conta.
                  </p>
                </div>
              </div>
            )}

            {campo("telefone", "Telefone", { mascara: "telefone" })}
            {campo("email", "E-mail")}
            {campo("cep", "CEP", { mascara: "cep" })}
            {campo("endereco", "Endereço")}
            {campo("numero", "Número")}
            {campo("complemento", "Complemento")}
            {campo("bairro", "Bairro")}
            {campo("cidade", "Cidade")}
            {campo("estado", "Estado", { maxLength: 2, upper: true })}
            {campo("codigo_municipio", "Código IBGE do município")}
          </div>

          <div className="mt-6 border-t border-border pt-5">
            {semCnpj(form) && (
              <fieldset className="mb-5">
                <legend className="font-display text-sm font-semibold">Módulos sem CNPJ</legend>
                <Button asChild variant="link" className="px-0">
                  <Link to="/modulos-sem-cnpj">Ver módulos e opções no menu</Link>
                </Button>
                <p className="mt-1 text-xs text-muted-foreground">
                  Selecione as atividades do negócio. Não é necessário informar CNAE; as permissões
                  de cada usuário continuam valendo.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {(Object.keys(ROTULO_MODULO) as ModuloCnae[]).map((m) => (
                    <div key={m} className="flex items-center gap-2">
                      <Checkbox
                        id={`modulo-${m}`}
                        checked={modulos.includes(m)}
                        disabled={!isAdmin}
                        onCheckedChange={(checked) =>
                          setModulos((atual) =>
                            checked === true
                              ? [...new Set([...atual, m])]
                              : atual.filter((v) => v !== m),
                          )
                        }
                      />
                      <Label htmlFor={`modulo-${m}`}>{ROTULO_MODULO[m]}</Label>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Clínica veterinária também libera os cadastros do Pet shop. Esta seleção não
                  habilita emissão fiscal. Ao cadastrar CNPJ, a liberação volta a seguir o ramo e os
                  CNAEs.
                </p>
              </fieldset>
            )}
            <p className="font-display text-sm font-semibold">Atividades (CNAE)</p>
            <p className="mb-3 text-xs text-muted-foreground">
              O CNAE principal e os secundários liberam os módulos de Assistência técnica e Locação
              de equipamentos. Separe os secundários por vírgula.
            </p>
            <div>
              <Label htmlFor="emp-cnae-sec">CNAEs secundários</Label>
              <Input
                id="emp-cnae-sec"
                value={form.cnae_secundarios}
                disabled={!isAdmin}
                placeholder="Ex.: 9511-8/00, 7732-2/01"
                onChange={(e) => setForm({ ...form, cnae_secundarios: e.target.value })}
              />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(
                ["assistencia", "locacao", "petshop", "clinica", "lavarapido", "hotelaria"] as const
              ).map((m) => {
                const liberado = moduloLiberadoEmpresa({ ...form, modulos_sem_cnpj: modulos }, m);
                return (
                  <div key={m} className="rounded-md border border-border p-3">
                    <p className="text-sm font-semibold">
                      {ROTULO_MODULO[m]}{" "}
                      <span className={liberado ? "text-primary" : "text-muted-foreground"}>
                        · {liberado ? "liberado" : "bloqueado"}
                      </span>
                    </p>
                    <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                      {exemplosCnae(m).map((ex) => (
                        <li key={ex}>• {ex}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <p className="font-display text-sm font-semibold">Identidade da loja</p>
            <p className="mb-3 text-xs text-muted-foreground">
              A logo e a cor escolhidas aparecem já na abertura do sistema, no menu e nos
              documentos.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-2 block">Logo da empresa</Label>
                <LogoEmpresaUpload
                  caminho={marca.logo}
                  tenantId={session?.profile?.tenant_id}
                  podeEditar={isAdmin}
                  onChange={(logo) => setMarca((m) => ({ ...m, logo }))}
                />
              </div>

              <div>
                <Label htmlFor="emp-cor" className="mb-2 block">
                  Cor principal
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    id="emp-cor"
                    type="color"
                    aria-label="Cor principal"
                    value={marca.cor}
                    disabled={!isAdmin}
                    onChange={(e) => setMarca((m) => ({ ...m, cor: e.target.value }))}
                    className="size-10 cursor-pointer rounded-md border border-border bg-transparent p-1"
                  />
                  <Input
                    value={marca.cor}
                    disabled={!isAdmin}
                    maxLength={7}
                    onChange={(e) => setMarca((m) => ({ ...m, cor: e.target.value }))}
                    className="w-32 font-mono"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={!isAdmin}
                    onClick={() => setMarca((m) => ({ ...m, cor: COR_PADRAO }))}
                  >
                    Padrão
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {coresSugeridas.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Usar a cor ${c}`}
                      disabled={!isAdmin}
                      onClick={() => setMarca((m) => ({ ...m, cor: c }))}
                      className="size-7 rounded-full border-2 border-border"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Use o código da cor da sua marca (ex.: #008037).
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <Button
              onClick={() => salvar.mutate()}
              disabled={!isAdmin || salvar.isPending || !form.razao_social.trim()}
            >
              {data ? "Salvar empresa" : "Cadastrar empresa"}
            </Button>
          </div>
          {isAdmin && data && <ZerarDadosEmpresa />}
        </div>
      )}
    </>
  );
}
