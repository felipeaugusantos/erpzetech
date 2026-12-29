import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, KeyRound, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { initials } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/app/PageHeader";
import { ContadorAcessos } from "@/components/app/ContadorAcessos";
import { CampoCodigoVendedor } from "@/components/app/CampoCodigoVendedor";
import { ErroAoCarregar, AvisoDesatualizado } from "@/components/app/ErroDeConsulta";
import { lancarSeFalhou } from "@/lib/erro-de-consulta";
import {
  PERFIS,
  atualizarUsuario,
  criarUsuario,
  redefinirSenhaUsuario,
} from "@/lib/usuario-admin.functions";
import { telefoneParaSalvar } from "@/lib/usuario-edicao";
import { podeAbrirUsuarios } from "@/lib/acesso-usuarios";
import { erroDaSenha, errosDoFormulario, type ErrosUsuario } from "@/lib/usuario-validacao";
import { aria } from "@/lib/aria-campo";
import { ErroDoCampo, Obrigatorio } from "@/components/app/ErroDoCampo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/usuarios")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Usuários e perfis — EZRA ERP" },
      {
        name: "description",
        content: "Usuários da empresa e perfis de acesso.",
      },
      { property: "og:title", content: "Usuários e perfis — EZRA ERP" },
      { property: "og:description", content: "Controle de acesso da equipe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Usuarios,
});

const perfis = [...PERFIS];

const formVazio = {
  nome: "",
  usuario: "",
  email: "",
  senha: "",
  telefone: "",
  codigo: "",
  filialId: "",
  perfis: ["vendedor"] as string[],
};

function Usuarios() {
  const qc = useQueryClient();
  const { data: session } = useSessionData();
  const isAdmin = session?.roles.includes("administrador") ?? false;
  const podeAbrir = podeAbrirUsuarios(session?.roles);

  const { data, isError, refetch } = useQuery({
    queryKey: ["usuarios"],
    enabled: podeAbrir,
    queryFn: async () => {
      const [perfilsRes, rolesRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, nome, usuario, codigo, email, telefone, ativo, filial_id")
          .order("nome"),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      lancarSeFalhou(perfilsRes, rolesRes);
      return {
        usuarios: perfilsRes.data ?? [],
        roles: rolesRes.data ?? [],
      };
    },
  });

  /** Código do vendedor usado no orçamento e no pedido. */
  const salvarCodigo = useMutation({
    mutationFn: async ({ id, codigo }: { id: string; codigo: string }) => {
      const { error } = await supabase
        .from("profiles")
        .update({ codigo: codigo.trim() || null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Código salvo");
      qc.invalidateQueries({ queryKey: ["usuarios"] });
    },
    onError: (e: Error) => toast.error("Erro ao salvar código", { description: e.message }),
  });

  const fnCriar = useServerFn(criarUsuario);
  const fnAtualizar = useServerFn(atualizarUsuario);
  const fnSenha = useServerFn(redefinirSenhaUsuario);

  const [openNovo, setOpenNovo] = useState(false);
  const [form, setForm] = useState(formVazio);
  const [editando, setEditando] = useState<{
    id: string;
    nome: string;
    usuario: string;
    email: string;
    telefone: string;
    /** Como veio do banco, para só enviar o telefone quando mudar. */
    telefoneCarregado: string;
    codigo: string;
    filialId: string;
    ativo: boolean;
    perfis: string[];
  } | null>(null);
  const [senhaAlvo, setSenhaAlvo] = useState<{ id: string; nome: string } | null>(null);
  const [novaSenha, setNovaSenha] = useState("");

  // os avisos nos campos só aparecem depois da primeira tentativa de envio
  const [tentouNovo, setTentouNovo] = useState(false);
  const [tentouEdicao, setTentouEdicao] = useState(false);
  const [tentouSenha, setTentouSenha] = useState(false);
  const errosNovo: ErrosUsuario = tentouNovo ? errosDoFormulario(form, { novo: true }) : {};
  const errosEdicao: ErrosUsuario =
    tentouEdicao && editando ? errosDoFormulario(editando, { novo: false }) : {};
  const erroSenha = tentouSenha ? erroDaSenha(novaSenha) : undefined;

  const recarregar = () => {
    qc.invalidateQueries({ queryKey: ["usuarios"] });
    qc.invalidateQueries({ queryKey: ["session-data"] });
  };

  const criar = useMutation({
    mutationFn: async () =>
      fnCriar({
        data: {
          nome: form.nome,
          usuario: form.usuario,
          email: form.email,
          senha: form.senha,
          telefone: form.telefone,
          codigo: form.codigo,
          filialId: form.filialId || null,
          perfis: form.perfis,
        },
      }),
    onSuccess: () => {
      toast.success("Operador cadastrado", {
        description: "Ele já pode entrar com o usuário e a senha informados.",
      });
      setOpenNovo(false);
      setForm(formVazio);
      recarregar();
    },
    onError: (e: Error) => toast.error("Erro ao cadastrar", { description: e.message }),
  });

  const salvarEdicao = useMutation({
    mutationFn: async () => {
      const telefone = telefoneParaSalvar(editando!.telefone, editando!.telefoneCarregado);
      return fnAtualizar({
        data: {
          userId: editando!.id,
          nome: editando!.nome,
          usuario: editando!.usuario,
          email: editando!.email,
          ...(telefone === undefined ? {} : { telefone }),
          codigo: editando!.codigo,
          filialId: editando!.filialId || null,
          ativo: editando!.ativo,
          perfis: editando!.perfis,
        },
      });
    },
    onSuccess: () => {
      toast.success("Usuário atualizado");
      setEditando(null);
      recarregar();
    },
    onError: (e: Error) => toast.error("Erro ao salvar", { description: e.message }),
  });

  const trocarSenha = useMutation({
    mutationFn: async () => fnSenha({ data: { userId: senhaAlvo!.id, senha: novaSenha } }),
    onSuccess: () => {
      toast.success("Senha redefinida");
      setSenhaAlvo(null);
      setNovaSenha("");
    },
    onError: (e: Error) => toast.error("Erro ao redefinir", { description: e.message }),
  });

  const focar = (id: string) => {
    if (typeof document !== "undefined") document.getElementById(id)?.focus();
  };

  const enviarNovo = (e: FormEvent) => {
    e.preventDefault();
    if (criar.isPending) return;
    setTentouNovo(true);
    const [primeiro] = Object.keys(errosDoFormulario(form, { novo: true }));
    if (primeiro) return focar(`n-${primeiro}`);
    criar.mutate();
  };

  const enviarEdicao = (e: FormEvent) => {
    e.preventDefault();
    if (!editando || salvarEdicao.isPending) return;
    setTentouEdicao(true);
    const [primeiro] = Object.keys(errosDoFormulario(editando, { novo: false }));
    if (primeiro) return focar(`e-${primeiro}`);
    salvarEdicao.mutate();
  };

  const enviarSenha = (e: FormEvent) => {
    e.preventDefault();
    if (trocarSenha.isPending) return;
    setTentouSenha(true);
    if (erroDaSenha(novaSenha)) return focar("s-nova");
    trocarSenha.mutate();
  };

  const alternarPerfil = (lista: string[], perfil: string) =>
    lista.includes(perfil) ? lista.filter((p) => p !== perfil) : [...lista, perfil];

  if (session && !podeAbrir) {
    return (
      <>
        <PageHeader title="Usuários e perfis" />
        <EmptyState
          title="Acesso restrito"
          description="Somente administrador e gestor consultam os usuários da empresa."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Usuários e perfis"
        description="Cadastre os usuários da empresa e escolha os perfis de acesso de cada um."
      />
      {isAdmin && session?.profile?.tenant_id && (
        <p className="mb-4 break-words text-sm text-muted-foreground">
          Código da empresa para acesso em /auth:{" "}
          <strong className="select-all font-mono">{session.profile.tenant_id}</strong>
        </p>
      )}

      {isError && data && <AvisoDesatualizado aoTentar={() => void refetch()} />}

      <Tabs defaultValue="usuarios">
        <TabsList>
          <TabsTrigger value="usuarios">Usuários</TabsTrigger>
          {isAdmin && <TabsTrigger value="contador">Contador</TabsTrigger>}
        </TabsList>

        <TabsContent value="usuarios" className="mt-4">
          {isAdmin && (
            <div className="mb-3 flex justify-end">
              <Button
                onClick={() => {
                  setTentouNovo(false);
                  criar.reset();
                  setOpenNovo(true);
                }}
              >
                <Plus className="mr-2 size-4" /> Novo usuário
              </Button>
            </div>
          )}
          {!data ? (
            isError ? (
              <ErroAoCarregar aoTentar={() => void refetch()} />
            ) : (
              <div className="panel h-52 animate-pulse" />
            )
          ) : data.usuarios.length === 0 ? (
            <EmptyState title="Nenhum usuário encontrado." />
          ) : (
            <div className="panel overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-56">Usuário</TableHead>
                    <TableHead className="w-24 text-center">Código</TableHead>
                    <TableHead className="min-w-40">Usuário de acesso</TableHead>
                    <TableHead className="min-w-56">E-mail de contato</TableHead>
                    <TableHead className="w-56">Perfis</TableHead>
                    <TableHead className="w-40">Filial</TableHead>
                    <TableHead className="w-28 text-center">Situação</TableHead>
                    <TableHead className="w-28 text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data!.usuarios.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="size-8">
                            <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                              {initials(u.nome)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{u.nome || "Sem nome"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center align-middle">
                        {isAdmin ? (
                          <CampoCodigoVendedor
                            codigo={u.codigo ?? ""}
                            rotulo={`Código de ${u.nome || "usuário"}`}
                            onSalvar={(codigo) => salvarCodigo.mutate({ id: u.id, codigo })}
                          />
                        ) : (
                          <span className="font-mono text-sm">{u.codigo ?? "—"}</span>
                        )}
                      </TableCell>
                      <TableCell className="align-middle font-mono text-sm">
                        {u.usuario ?? "—"}
                      </TableCell>
                      <TableCell className="align-middle text-sm text-muted-foreground">
                        {u.email ?? "—"}
                      </TableCell>
                      <TableCell className="align-middle">
                        <div className="flex flex-wrap gap-1">
                          {data!.roles
                            .filter((r) => r.user_id === u.id)
                            .map((r) => (
                              <Badge key={r.role} variant="secondary" className="capitalize">
                                {r.role}
                              </Badge>
                            ))}
                        </div>
                      </TableCell>
                      <TableCell className="align-middle text-sm">
                        {session?.filiais.find((f) => f.id === u.filial_id)?.nome ?? "—"}
                      </TableCell>
                      <TableCell className="text-center align-middle">
                        {u.ativo ? (
                          <span className="inline-flex items-center gap-1 text-sm text-success">
                            <Check className="size-3.5" /> Ativo
                          </span>
                        ) : (
                          <Badge variant="outline">Inativo</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right align-middle">
                        {isAdmin && (
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Editar ${u.nome || "usuário"}`}
                              onClick={() => {
                                setTentouEdicao(false);
                                salvarEdicao.reset();
                                setEditando({
                                  id: u.id,
                                  nome: u.nome ?? "",
                                  usuario: u.usuario ?? "",
                                  email: u.email ?? "",
                                  telefone: u.telefone ?? "",
                                  telefoneCarregado: u.telefone ?? "",
                                  codigo: u.codigo ?? "",
                                  filialId: u.filial_id ?? "",
                                  ativo: u.ativo ?? true,
                                  perfis: data!.roles
                                    .filter((r) => r.user_id === u.id)
                                    .map((r) => r.role as string),
                                });
                              }}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Redefinir senha de ${u.nome || "usuário"}`}
                              onClick={() => {
                                setSenhaAlvo({ id: u.id, nome: u.nome ?? "" });
                                setNovaSenha("");
                                setTentouSenha(false);
                                trocarSenha.reset();
                              }}
                            >
                              <KeyRound className="size-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            O administrador cadastra os operadores com e-mail e senha provisória, escolhe os perfis
            de acesso e pode ativar, inativar ou trocar a senha quando precisar.
          </p>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="contador" className="mt-4">
            <ContadorAcessos />
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={openNovo} onOpenChange={setOpenNovo}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Novo usuário</DialogTitle>
          </DialogHeader>
          <form className="grid gap-4" noValidate onSubmit={enviarNovo}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="n-nome">
                  Nome
                  <Obrigatorio />
                </Label>
                <Input
                  id="n-nome"
                  {...aria("n-nome", errosNovo.nome, true)}
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                />
                <ErroDoCampo id="n-nome" erro={errosNovo.nome} />
              </div>
              <div>
                <Label htmlFor="n-usuario">
                  Usuário de acesso
                  <Obrigatorio />
                </Label>
                <Input
                  id="n-usuario"
                  {...aria("n-usuario", errosNovo.usuario, true)}
                  autoComplete="off"
                  value={form.usuario}
                  placeholder="ex.: bruna.silva"
                  onChange={(e) => setForm({ ...form, usuario: e.target.value })}
                />
                <ErroDoCampo id="n-usuario" erro={errosNovo.usuario} />
                <p className="mt-1 text-xs text-muted-foreground">
                  Letras minúsculas, números, ponto, hífen ou sublinhado. É com ele que a pessoa
                  entra.
                </p>
              </div>
              <div>
                <Label htmlFor="n-email">E-mail de contato (opcional)</Label>
                <Input
                  id="n-email"
                  {...aria("n-email", errosNovo.email)}
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                <ErroDoCampo id="n-email" erro={errosNovo.email} />
                <p className="mt-1 text-xs text-muted-foreground">
                  Pode ser o mesmo de outros usuários.
                </p>
              </div>
              <div>
                <Label htmlFor="n-senha">
                  Senha provisória
                  <Obrigatorio />
                </Label>
                <Input
                  id="n-senha"
                  {...aria("n-senha", errosNovo.senha, true)}
                  value={form.senha}
                  placeholder="mínimo 8 caracteres"
                  onChange={(e) => setForm({ ...form, senha: e.target.value })}
                />
                <ErroDoCampo id="n-senha" erro={errosNovo.senha} />
              </div>
              <div>
                <Label htmlFor="n-tel">Telefone</Label>
                <Input
                  mascara="telefone"
                  id="n-tel"
                  value={form.telefone}
                  onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="n-cod">Código (vendedor)</Label>
                <Input
                  id="n-cod"
                  value={form.codigo}
                  onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="n-filial">Loja / filial</Label>
                <Select
                  value={form.filialId}
                  onValueChange={(v) => setForm({ ...form, filialId: v })}
                >
                  <SelectTrigger id="n-filial" aria-label="Loja do usuário">
                    <SelectValue placeholder="Selecione a loja" />
                  </SelectTrigger>
                  <SelectContent>
                    {(session?.filiais ?? []).map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label id="n-perfis-rotulo">
                  Perfis de acesso
                  <Obrigatorio />
                </Label>
                <div
                  id="n-perfis"
                  role="group"
                  tabIndex={-1}
                  aria-labelledby="n-perfis-rotulo"
                  {...aria("n-perfis", errosNovo.perfis)}
                  className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
                >
                  {perfis.map((p) => (
                    <label key={p} className="flex items-center gap-2 text-sm capitalize">
                      <Checkbox
                        checked={form.perfis.includes(p)}
                        onCheckedChange={() =>
                          setForm({ ...form, perfis: alternarPerfil(form.perfis, p) })
                        }
                      />
                      {p}
                    </label>
                  ))}
                </div>
                <ErroDoCampo id="n-perfis" erro={errosNovo.perfis} />
              </div>
            </div>
            {criar.error && (
              <p role="alert" className="text-sm text-destructive">
                {criar.error.message}
              </p>
            )}
            <DialogFooter>
              <Button type="submit" disabled={criar.isPending}>
                Cadastrar usuário
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editando} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar usuário</DialogTitle>
          </DialogHeader>
          <form className="grid gap-4" noValidate onSubmit={enviarEdicao}>
            {editando && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="e-nome">
                    Nome
                    <Obrigatorio />
                  </Label>
                  <Input
                    id="e-nome"
                    {...aria("e-nome", errosEdicao.nome, true)}
                    value={editando.nome}
                    onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                  />
                  <ErroDoCampo id="e-nome" erro={errosEdicao.nome} />
                </div>
                <div>
                  <Label htmlFor="e-usuario">
                    Usuário de acesso
                    <Obrigatorio />
                  </Label>
                  <Input
                    id="e-usuario"
                    {...aria("e-usuario", errosEdicao.usuario, true)}
                    autoComplete="off"
                    value={editando.usuario}
                    onChange={(e) => setEditando({ ...editando, usuario: e.target.value })}
                  />
                  <ErroDoCampo id="e-usuario" erro={errosEdicao.usuario} />
                </div>
                <div>
                  <Label htmlFor="e-email">E-mail de contato</Label>
                  <Input
                    id="e-email"
                    {...aria("e-email", errosEdicao.email)}
                    type="email"
                    value={editando.email}
                    onChange={(e) => setEditando({ ...editando, email: e.target.value })}
                  />
                  <ErroDoCampo id="e-email" erro={errosEdicao.email} />
                </div>
                <div>
                  <Label htmlFor="e-tel">Telefone</Label>
                  <Input
                    mascara="telefone"
                    id="e-tel"
                    value={editando.telefone}
                    onChange={(e) => setEditando({ ...editando, telefone: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="e-cod">Código</Label>
                  <Input
                    id="e-cod"
                    value={editando.codigo}
                    onChange={(e) => setEditando({ ...editando, codigo: e.target.value })}
                  />
                </div>
                {editando.perfis.includes("contador") ? (
                  <p className="text-sm text-muted-foreground sm:col-span-2">
                    Conta de contador: não recebe outros perfis nem loja. O acesso é liberado e
                    revogado na aba Contador.
                  </p>
                ) : (
                  <>
                    <div className="sm:col-span-2">
                      <Label htmlFor="e-filial">Loja / filial</Label>
                      <Select
                        value={editando.filialId}
                        onValueChange={(v) => setEditando({ ...editando, filialId: v })}
                      >
                        <SelectTrigger id="e-filial" aria-label="Loja do usuário">
                          <SelectValue placeholder="Selecione a loja" />
                        </SelectTrigger>
                        <SelectContent>
                          {(session?.filiais ?? []).map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                              {f.nome}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <Label id="e-perfis-rotulo">
                        Perfis de acesso
                        <Obrigatorio />
                      </Label>
                      <div
                        id="e-perfis"
                        role="group"
                        tabIndex={-1}
                        aria-labelledby="e-perfis-rotulo"
                        {...aria("e-perfis", errosEdicao.perfis)}
                        className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
                      >
                        {perfis.map((p) => (
                          <label key={p} className="flex items-center gap-2 text-sm capitalize">
                            <Checkbox
                              checked={editando.perfis.includes(p)}
                              onCheckedChange={() =>
                                setEditando({
                                  ...editando,
                                  perfis: alternarPerfil(editando.perfis, p),
                                })
                              }
                            />
                            {p}
                          </label>
                        ))}
                      </div>
                      <ErroDoCampo id="e-perfis" erro={errosEdicao.perfis} />
                    </div>
                  </>
                )}
                <div className="flex items-center gap-3 sm:col-span-2">
                  <Switch
                    id="e-ativo"
                    checked={editando.ativo}
                    onCheckedChange={(v) => setEditando({ ...editando, ativo: v })}
                  />
                  <Label htmlFor="e-ativo">Usuário ativo</Label>
                </div>
              </div>
            )}
            {salvarEdicao.error && (
              <p role="alert" className="text-sm text-destructive">
                {salvarEdicao.error.message}
              </p>
            )}
            <DialogFooter>
              <Button type="submit" disabled={salvarEdicao.isPending}>
                Salvar alterações
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!senhaAlvo} onOpenChange={(v) => !v && setSenhaAlvo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redefinir senha de {senhaAlvo?.nome}</DialogTitle>
          </DialogHeader>
          <form className="grid gap-4" noValidate onSubmit={enviarSenha}>
            <div>
              <Label htmlFor="s-nova">
                Nova senha
                <Obrigatorio />
              </Label>
              <Input
                id="s-nova"
                {...aria("s-nova", erroSenha, true)}
                value={novaSenha}
                placeholder="mínimo 8 caracteres"
                onChange={(e) => setNovaSenha(e.target.value)}
              />
              <ErroDoCampo id="s-nova" erro={erroSenha} />
            </div>
            {trocarSenha.error && (
              <p role="alert" className="text-sm text-destructive">
                {trocarSenha.error.message}
              </p>
            )}
            <DialogFooter>
              <Button type="submit" disabled={trocarSenha.isPending}>
                Redefinir senha
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
