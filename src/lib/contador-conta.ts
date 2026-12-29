/* eslint-disable @typescript-eslint/no-explicit-any -- clientes Supabase injetados pela função de servidor */
// Conta própria do contador: criação e proteção na edição. Fica à parte das funções de servidor para ser testada.
import { emailInterno } from "./usuario-login.ts";

export const USUARIO_REPETIDO =
  "Já existe um usuário com esse nome de acesso nesta empresa. Escolha outro.";

export type DadosContador = {
  nome: string;
  usuario: string;
  email: string | null;
  senha: string;
  empresaId: string;
  editaTributos: boolean;
};

/**
 * Cria o login e já o liga à empresa. O papel de contador é gravado enquanto o perfil ainda não tem conta
 * (tenant): em nenhum momento o login enxerga dados sem a restrição, mesmo que o processo pare no meio.
 * `admin` usa a chave de serviço; `usuario` é o cliente do administrador, para o banco conferir quem libera.
 */
export async function criarContaDeContador(
  { admin, usuario, tenantId }: { admin: any; usuario: any; tenantId: string },
  dados: DadosContador,
): Promise<{ id: string }> {
  const repetido = await admin
    .from("profiles")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("usuario", dados.usuario)
    .maybeSingle();
  if (repetido.error) throw repetido.error;
  if (repetido.data) throw new Error(USUARIO_REPETIDO);

  const criado = await admin.auth.admin.createUser({
    email: emailInterno(dados.usuario, tenantId),
    password: dados.senha,
    email_confirm: true,
    user_metadata: { nome: dados.nome },
  });
  if (criado.error || !criado.data.user) {
    throw new Error(criado.error?.message ?? "Não foi possível criar o usuário");
  }
  const id: string = criado.data.user.id;

  try {
    const limpeza = await admin.from("user_roles").delete().eq("user_id", id);
    if (limpeza.error) throw limpeza.error;
    const papel = await admin
      .from("user_roles")
      .insert({ user_id: id, role: "contador", tenant_id: tenantId });
    if (papel.error) throw papel.error;

    const perfil = await admin.from("profiles").upsert({
      id,
      nome: dados.nome,
      usuario: dados.usuario,
      email: dados.email,
      tenant_id: tenantId,
      empresa_id: dados.empresaId,
      filial_id: null,
      ativo: true,
    });
    if (perfil.error) throw perfil.error;

    const acesso = await usuario.rpc("contador_conceder", {
      p_user: id,
      p_empresa: dados.empresaId,
      p_edita_tributos: dados.editaTributos,
    });
    if (acesso.error) throw new Error(acesso.error.message);
  } catch (erro) {
    await admin.auth.admin.deleteUser(id).catch(() => undefined);
    throw erro;
  }
  return { id };
}

/**
 * Se o alvo da edição é um contador, recusa qualquer outro perfil (o banco só restringe quem tem o perfil de
 * contador, e trocar os perfis o apagaria). Verdadeiro = não mexer nos perfis.
 */
export function ehContaDeContador(atuais: readonly string[], pedidos: unknown): boolean {
  if (!atuais.includes("contador")) return false;
  if (Array.isArray(pedidos) && pedidos.some((p) => p !== "contador")) {
    throw new Error("A conta do contador não recebe outros perfis. Use uma conta separada.");
  }
  return true;
}
