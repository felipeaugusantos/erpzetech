/* eslint-disable @typescript-eslint/no-explicit-any -- cliente Supabase sem tipos */
// Quem pode ver e operar as notas recebidas: usado pelo caminho do emissor e pelo direto na Sefaz.
import { exigirPapelFiscal } from "./nfe-escopo.ts";

export async function exigirPapel(
  supabase: any,
  userId: string,
  papeis: readonly string[],
  msg: string,
) {
  const respostas = await Promise.all(
    papeis.map((r) => supabase.rpc("has_role", { _user_id: userId, _role: r })),
  );
  if (!respostas.some((r: any) => r.data === true)) throw new Error(msg);
}

/** Empresas (CNPJ) que a pessoa pode operar: a do perfil, ou todas da conta quando o perfil não tem uma. */
export async function empresasDaPessoa(supabase: any, userId: string) {
  const escopo = await exigirPapelFiscal(supabase, userId);
  let q = supabase
    .from("empresas")
    .select("id, cnpj, razao_social, nome_fantasia, estado")
    .eq("tenant_id", escopo.tenantId);
  if (escopo.empresaId) q = q.eq("id", escopo.empresaId);
  const { data, error } = await q;
  if (error) throw error;
  const empresas = ((data ?? []) as any[]).filter((e) => e.cnpj);
  return { tenantId: escopo.tenantId, empresas };
}

/** A equipe ligou a consulta direta na Sefaz para esta empresa? */
export async function usaConsultaDireta(
  supabase: any,
  tenantId: string,
  empresaId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("fiscal_config")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("empresa_id", empresaId)
    .eq("distribuicao", "sefaz")
    .limit(1);
  // 42703: a coluna ainda não existe (migração não aplicada); a tela segue pelo emissor, como antes
  if (error && error.code !== "42703") throw error;
  return (data ?? []).length > 0;
}
