import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { emailInterno, erroDoUsuario, normalizarUsuario } from "@/lib/usuario-login";
import {
  criarContaDeContador,
  ehContaDeContador,
  USUARIO_REPETIDO,
  type DadosContador,
} from "@/lib/contador-conta";

/** Perfis operacionais disponíveis para os operadores da loja. */
export const PERFIS = [
  "administrador",
  "gestor",
  "vendedor",
  "caixa",
  "estoquista",
  "comprador",
  "financeiro",
  "logistica",
  "motorista",
  "garcom",
  "cozinha",
  "profissional",
  "veterinario",
  "producao",
] as const;

export type Perfil = (typeof PERFIS)[number];

type CriarEntrada = {
  nome: string;
  /** Nome de acesso, único dentro da empresa. */
  usuario: string;
  /** E-mail de contato (opcional; pode se repetir entre usuários). */
  email?: string | null;
  senha: string;
  telefone?: string | null;
  codigo?: string | null;
  filialId?: string | null;
  perfis: string[];
};

type AtualizarEntrada = {
  userId: string;
  nome?: string;
  usuario?: string;
  email?: string | null;
  telefone?: string | null;
  codigo?: string | null;
  filialId?: string | null;
  ativo?: boolean;
  perfis?: string[];
};

type SenhaEntrada = { userId: string; senha: string };

/** E-mail de contato: opcional, só confere o formato. */
function validaContato(email: unknown): string | null {
  const v = String(email ?? "")
    .trim()
    .toLowerCase();
  if (!v) return null;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) throw new Error("E-mail de contato inválido");
  return v;
}

function validaUsuario(bruto: unknown): string {
  const usuario = normalizarUsuario(String(bruto ?? ""));
  const erro = erroDoUsuario(usuario);
  if (erro) throw new Error(erro);
  return usuario;
}

function ehUsuarioRepetido(erro: unknown): boolean {
  const e = erro as { code?: string; message?: string } | null;
  return e?.code === "23505" && /usuario/i.test(e.message ?? "");
}

function validaPerfis(perfis: unknown): Perfil[] {
  const lista = Array.isArray(perfis) ? perfis.map(String) : [];
  const validos = lista.filter((p): p is Perfil => (PERFIS as readonly string[]).includes(p));
  if (validos.length === 0) throw new Error("Escolha pelo menos um perfil de acesso");
  return [...new Set(validos)];
}

/** Confirma que quem chama é administrador e devolve o tenant/empresa dele. */
async function contextoAdmin(supabase: {
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- query builder do Supabase
  from: (t: string) => any;
  auth: { getUser: () => Promise<{ data: { user: { id: string } | null } }> };
}) {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error("Sessão expirada");

  const admin = await supabase.rpc("has_role", { _user_id: user.user.id, _role: "administrador" });
  if (admin.error) throw admin.error;
  if (!admin.data) throw new Error("Somente o administrador da empresa pode gerenciar usuários");

  const perfil = await supabase
    .from("profiles")
    .select("tenant_id, empresa_id, filial_id")
    .eq("id", user.user.id)
    .maybeSingle();
  if (perfil.error) throw perfil.error;
  if (!perfil.data?.tenant_id) throw new Error("Perfil sem empresa vinculada");

  return {
    userId: user.user.id,
    tenantId: perfil.data.tenant_id as string,
    empresaId: (perfil.data.empresa_id as string | null) ?? null,
    filialId: (perfil.data.filial_id as string | null) ?? null,
  };
}

/** Confirma que a filial escolhida é da mesma empresa do administrador. */
async function validaFilial(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- cliente do Supabase com RLS
  supabase: any,
  ctx: { tenantId: string; empresaId: string | null },
  filialId: string | null | undefined,
) {
  if (!filialId) return;
  const { data, error } = await supabase
    .from("filiais")
    .select("id, tenant_id, empresa_id")
    .eq("id", filialId)
    .maybeSingle();
  if (error) throw error;
  if (
    !data ||
    data.tenant_id !== ctx.tenantId ||
    (ctx.empresaId && data.empresa_id !== ctx.empresaId)
  ) {
    throw new Error("A filial escolhida não pertence à sua empresa");
  }
}

/** Cria o login de um operador dentro da empresa do administrador. */
export const criarUsuario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: CriarEntrada) => {
    const nome = String(input.nome ?? "").trim();
    const senha = String(input.senha ?? "");
    if (nome.length < 3) throw new Error("Informe o nome do operador");
    const usuario = validaUsuario(input.usuario);
    const email = validaContato(input.email);
    if (senha.length < 8) throw new Error("A senha deve ter pelo menos 8 caracteres");
    return {
      nome,
      usuario,
      email,
      senha,
      telefone: input.telefone?.trim() || null,
      codigo: input.codigo?.trim() || null,
      filialId: input.filialId || null,
      perfis: validaPerfis(input.perfis),
    };
  })
  .handler(async ({ data, context }) => {
    const ctx = await contextoAdmin(context.supabase as never);
    await validaFilial(context.supabase, ctx, data.filialId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const repetido = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("tenant_id", ctx.tenantId)
      .eq("usuario", data.usuario)
      .maybeSingle();
    if (repetido.error) throw repetido.error;
    if (repetido.data) throw new Error(USUARIO_REPETIDO);

    // o login técnico é um endereço interno único por empresa e usuário; o e-mail de contato fica só no perfil e pode se repetir
    const criado = await supabaseAdmin.auth.admin.createUser({
      email: emailInterno(data.usuario, ctx.tenantId),
      password: data.senha,
      email_confirm: true,
      user_metadata: { nome: data.nome },
    });
    if (criado.error || !criado.data.user) {
      throw new Error(criado.error?.message ?? "Não foi possível criar o usuário");
    }
    const novoId = criado.data.user.id;

    // Se qualquer etapa falhar, apaga o login recém-criado para não deixar conta órfã.
    try {
      const perfil = await supabaseAdmin.from("profiles").upsert({
        id: novoId,
        nome: data.nome,
        usuario: data.usuario,
        email: data.email,
        telefone: data.telefone,
        codigo: data.codigo,
        tenant_id: ctx.tenantId,
        empresa_id: ctx.empresaId,
        filial_id: data.filialId ?? ctx.filialId,
        ativo: true,
      });
      if (perfil.error) throw perfil.error;

      const limpeza = await supabaseAdmin.from("user_roles").delete().eq("user_id", novoId);
      if (limpeza.error) throw limpeza.error;

      const papeis = await supabaseAdmin
        .from("user_roles")
        // garcom e cozinha entram nos tipos gerados quando o Lovable os atualizar depois da migration
        .insert(
          data.perfis.map((role) => ({ user_id: novoId, role, tenant_id: ctx.tenantId })) as never,
        );
      if (papeis.error) throw papeis.error;
    } catch (erro) {
      await supabaseAdmin.auth.admin.deleteUser(novoId).catch(() => undefined);
      throw ehUsuarioRepetido(erro) ? new Error(USUARIO_REPETIDO) : erro;
    }

    return { ok: true, id: novoId, usuario: data.usuario };
  });

/** Cria a conta própria do contador, já restrita e ligada a uma empresa. */
export const criarContador = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: DadosContador) => {
    const nome = String(input.nome ?? "").trim();
    const senha = String(input.senha ?? "");
    if (nome.length < 3) throw new Error("Informe o nome do operador");
    const usuario = validaUsuario(input.usuario);
    const email = validaContato(input.email);
    if (senha.length < 8) throw new Error("A senha deve ter pelo menos 8 caracteres");
    if (!input.empresaId) throw new Error("Escolha a empresa");
    return {
      nome,
      usuario,
      email,
      senha,
      empresaId: String(input.empresaId),
      editaTributos: input.editaTributos === true,
    };
  })
  .handler(async ({ data, context }) => {
    const ctx = await contextoAdmin(context.supabase as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id } = await criarContaDeContador(
      { admin: supabaseAdmin, usuario: context.supabase, tenantId: ctx.tenantId },
      data,
    );
    return { ok: true, id, usuario: data.usuario };
  });

/** Atualiza dados, situação e perfis de um operador da mesma empresa. */
export const atualizarUsuario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: AtualizarEntrada) => {
    if (!input.userId) throw new Error("Usuário não informado");
    return {
      userId: input.userId,
      nome: input.nome?.trim() || undefined,
      usuario: input.usuario === undefined ? undefined : validaUsuario(input.usuario),
      email: input.email === undefined ? undefined : validaContato(input.email),
      telefone: input.telefone === undefined ? undefined : input.telefone?.trim() || null,
      codigo: input.codigo === undefined ? undefined : input.codigo?.trim() || null,
      filialId: input.filialId === undefined ? undefined : input.filialId || null,
      ativo: input.ativo,
      // conferidos no handler, que precisa saber antes se a conta é de contador
      perfis: input.perfis,
    };
  })
  .handler(async ({ data, context }) => {
    const ctx = await contextoAdmin(context.supabase as never);
    if (data.filialId) await validaFilial(context.supabase, ctx, data.filialId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const alvo = await supabaseAdmin
      .from("profiles")
      .select("id, tenant_id")
      .eq("id", data.userId)
      .maybeSingle();
    if (alvo.error) throw alvo.error;
    if (!alvo.data || alvo.data.tenant_id !== ctx.tenantId) {
      throw new Error("Usuário não pertence à sua empresa");
    }
    if (data.userId === ctx.userId && data.ativo === false) {
      throw new Error("Você não pode desativar o seu próprio acesso");
    }
    // confere tudo antes de gravar qualquer coisa
    const atuais = await supabaseAdmin.from("user_roles").select("role").eq("user_id", data.userId);
    if (atuais.error) throw atuais.error;
    const contador = ehContaDeContador(
      (atuais.data ?? []).map((r) => r.role as string),
      data.perfis,
    );
    const perfis = contador || data.perfis === undefined ? undefined : validaPerfis(data.perfis);
    if (perfis && data.userId === ctx.userId && !perfis.includes("administrador")) {
      throw new Error("Você não pode remover o seu próprio perfil de administrador");
    }

    const patch: {
      nome?: string;
      usuario?: string;
      email?: string | null;
      telefone?: string | null;
      codigo?: string | null;
      filial_id?: string | null;
      ativo?: boolean;
    } = {};
    if (data.nome !== undefined) patch.nome = data.nome;
    if (data.usuario !== undefined) patch.usuario = data.usuario;
    if (data.email !== undefined) patch.email = data.email;
    if (data.telefone !== undefined) patch.telefone = data.telefone;
    if (data.codigo !== undefined) patch.codigo = data.codigo;
    if (data.filialId !== undefined) patch.filial_id = data.filialId;
    if (data.ativo !== undefined) patch.ativo = data.ativo;

    if (Object.keys(patch).length > 0) {
      const upd = await supabaseAdmin.from("profiles").update(patch).eq("id", data.userId);
      if (upd.error) throw ehUsuarioRepetido(upd.error) ? new Error(USUARIO_REPETIDO) : upd.error;
    }

    if (perfis) {
      // troca todos os papéis numa transação só: nunca deixa o usuário sem papel
      const papeis = await context.supabase.rpc(
        "usuario_definir_papeis" as never,
        {
          p_user_id: data.userId,
          p_papeis: perfis,
        } as never,
      );
      if (papeis.error) throw papeis.error;
    }

    return { ok: true };
  });

/** Define uma nova senha provisória para o operador. */
export const redefinirSenhaUsuario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: SenhaEntrada) => {
    if (!input.userId) throw new Error("Usuário não informado");
    const senha = String(input.senha ?? "");
    if (senha.length < 8) throw new Error("A senha deve ter pelo menos 8 caracteres");
    return { userId: input.userId, senha };
  })
  .handler(async ({ data, context }) => {
    const ctx = await contextoAdmin(context.supabase as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const alvo = await supabaseAdmin
      .from("profiles")
      .select("id, tenant_id")
      .eq("id", data.userId)
      .maybeSingle();
    if (alvo.error) throw alvo.error;
    if (!alvo.data || alvo.data.tenant_id !== ctx.tenantId) {
      throw new Error("Usuário não pertence à sua empresa");
    }

    const upd = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      password: data.senha,
    });
    if (upd.error) throw upd.error;
    return { ok: true };
  });
