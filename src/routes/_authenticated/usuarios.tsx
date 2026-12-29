import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, KeyRound, Pencil, Plus, ShieldCheck } from "lucide-react";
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
        content: "Usuários da empresa, perfis de acesso e permissões por módulo.",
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
      const [perfilsRes, rolesRes, permsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, nome, usuario, codigo, email, telefone, ativo, filial_id")
          .order("nome"),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("role_permissoes").select("*").order("modulo"),
      ]);
      lancarSeFalhou(perfilsRes, rolesRes, permsRes);
      return {
        usuarios: perfilsRes.data ?? [],
        roles: rolesRes.data ?? [],
        permissoes: permsRes.data ?? [],
      };
    },
  });

  const alterarPermissao = useMutation({
    mutationFn: async ({
      id,
      campo,
      valor,
    }: {
      id: string;
      campo: "pode_ver" | "pode_criar" | "pode_editar" | "pode_excluir";
      valor: boolean;
    }) => {
      const patch: {
        pode_ver?: boolean;
        pode_criar?: boolean;
        pode_editar?: boolean;
        pode_excluir?: boolean;
      } = { [campo]: valor };
      const { error } = await supabase.from("role_permissoes").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Permissão atualizada");
      qc.invalidateQueries({ queryKey: ["usuarios"] });
    },
    onError: (e: Error) => toast.error("Erro", { description: e.message }),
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

  const alternarPerfil = (lista: string[], perfil: string) =>
    lista.includes(perfil) ? lista.filter((p) => p !== perfil) : [...lista, perfil];

  const modulos = [...new Set((data?.permissoes ?? []).map((p) => p.modulo))];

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
        description="Nove perfis operacionais com permissões configuráveis por módulo."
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
          <TabsTrigger value="permissoes">Permissões</TabsTrigger>
          {isAdmin && <TabsTrigger value="contador">Contador</TabsTrigger>}
        </TabsList>

        <TabsContent value="usuarios" className="mt-4">
          {isAdmin && (
            <div className="mb-3 flex justify-end">
              <Button onClick={() => setOpenNovo(true)}>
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
                              onClick={() =>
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
                                })
                              }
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

        <TabsContent value="permissoes" className="mt-4">
          {!isAdmin && (
            <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4" /> Somente administradores podem alterar permissões.
            </p>
          )}
          <div className="space-y-4">
            {!data &&
              (isError ? (
                <ErroAoCarregar aoTentar={() => void refetch()} />
              ) : (
                <div className="panel h-52 animate-pulse" />
              ))}
            {(data ? perfis : []).map((perfil) => (
              <div key={perfil} className="panel overflow-x-auto">
                <div className="border-b border-border px-4 py-3">
                  <p className="font-display text-sm font-semibold capitalize">{perfil}</p>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Módulo</TableHead>
                      <TableHead className="text-center">Ver</TableHead>
                      <TableHead className="text-center">Criar</TableHead>
                      <TableHead className="text-center">Editar</TableHead>
                      <TableHead className="text-center">Excluir</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {modulos.map((modulo) => {
                      const p = (data?.permissoes ?? []).find(
                        (x) => x.role === perfil && x.modulo === modulo,
                      );
                      if (!p) return null;
                      return (
                        <TableRow key={`${perfil}-${modulo}`}>
                          <TableCell className="capitalize">{modulo}</TableCell>
                          {(["pode_ver", "pode_criar", "pode_editar", "pode_excluir"] as const).map(
                            (campo) => (
                              <TableCell key={campo} className="text-center">
                                <Checkbox
                                  checked={p[campo]}
                                  disabled={!isAdmin || alterarPermissao.isPending}
                                  onCheckedChange={(v) =>
                                    alterarPermissao.mutate({ id: p.id, campo, valor: Boolean(v) })
                                  }
                                />
                              </TableCell>
                            ),
                          )}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={openNovo} onOpenChange={setOpenNovo}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Novo usuário</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="n-nome">Nome</Label>
              <Input
                id="n-nome"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="n-usuario">Usuário de acesso</Label>
              <Input
                id="n-usuario"
                autoComplete="off"
                value={form.usuario}
                placeholder="ex.: bruna.silva"
                onChange={(e) => setForm({ ...form, usuario: e.target.value })}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Letras minúsculas, números, ponto, hífen ou sublinhado. É com ele que a pessoa
                entra.
              </p>
            </div>
            <div>
              <Label htmlFor="n-email">E-mail de contato (opcional)</Label>
              <Input
                id="n-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Pode ser o mesmo de outros usuários.
              </p>
            </div>
            <div>
              <Label htmlFor="n-senha">Senha provisória</Label>
              <Input
                id="n-senha"
                value={form.senha}
                placeholder="mínimo 8 caracteres"
                onChange={(e) => setForm({ ...form, senha: e.target.value })}
              />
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
              <Label>Perfis de acesso</Label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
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
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => criar.mutate()} disabled={criar.isPending}>
              Cadastrar usuário
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editando} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar usuário</DialogTitle>
          </DialogHeader>
          {editando && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="e-nome">Nome</Label>
                <Input
                  id="e-nome"
                  value={editando.nome}
                  onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="e-usuario">Usuário de acesso</Label>
                <Input
                  id="e-usuario"
                  autoComplete="off"
                  value={editando.usuario}
                  onChange={(e) => setEditando({ ...editando, usuario: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="e-email">E-mail de contato</Label>
                <Input
                  id="e-email"
                  type="email"
                  value={editando.email}
                  onChange={(e) => setEditando({ ...editando, email: e.target.value })}
                />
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
                <Label>Perfis de acesso</Label>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {perfis.map((p) => (
                    <label key={p} className="flex items-center gap-2 text-sm capitalize">
                      <Checkbox
                        checked={editando.perfis.includes(p)}
                        onCheckedChange={() =>
                          setEditando({ ...editando, perfis: alternarPerfil(editando.perfis, p) })
                        }
                      />
                      {p}
                    </label>
                  ))}
                </div>
              </div>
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
          <DialogFooter>
            <Button onClick={() => salvarEdicao.mutate()} disabled={salvarEdicao.isPending}>
              Salvar alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!senhaAlvo} onOpenChange={(v) => !v && setSenhaAlvo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redefinir senha de {senhaAlvo?.nome}</DialogTitle>
          </DialogHeader>
          <div>
            <Label htmlFor="s-nova">Nova senha</Label>
            <Input
              id="s-nova"
              value={novaSenha}
              placeholder="mínimo 8 caracteres"
              onChange={(e) => setNovaSenha(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              onClick={() => trocarSenha.mutate()}
              disabled={novaSenha.length < 8 || trocarSenha.isPending}
            >
              Redefinir senha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
