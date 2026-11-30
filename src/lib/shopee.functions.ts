import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { exigirOperadorShopee, liberacaoShopeeSchema, MODULO_SHOPEE, podeGerenciarShopee, preferenciasShopeeSchema, shopeeLiberada } from "./shopee";

async function empresaDaGestao(supabase: SupabaseClient<Database>, userId: string) {
  const [perfil, roles] = await Promise.all([
    supabase.from("profiles").select("empresa_id, ativo").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId).limit(50),
  ]);
  if (perfil.error || roles.error || !perfil.data?.ativo || !perfil.data.empresa_id || !podeGerenciarShopee((roles.data ?? []).map((r) => r.role)))
    throw new Error("Somente administrador ou gestor pode gerenciar a integração Shopee.");
  const empresa = await supabase.from("empresas").select("id, nome_fantasia, razao_social, ativo").eq("id", perfil.data.empresa_id).maybeSingle();
  if (empresa.error || !empresa.data?.ativo) throw new Error("Empresa ativa não encontrada.");
  const liberacoes = await supabase.from("empresa_modulos_liberados").select("modulo").eq("empresa_id", empresa.data.id).eq("modulo", MODULO_SHOPEE).limit(1);
  if (liberacoes.error) throw new Error("Não foi possível conferir a contratação Shopee.");
  return { ...empresa.data, liberado: shopeeLiberada((liberacoes.data ?? []).map((r) => r.modulo)) };
}

export const lerShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const empresa = await empresaDaGestao(context.supabase, context.userId);
    let preferencias = { estoque: false, pedidos: false };
    if (empresa.liberado) {
      const resultado = await context.supabase.from("shopee_preferencias").select("estoque, pedidos").eq("tenant_id", empresa.id).maybeSingle();
      if (resultado.error) throw new Error("Não foi possível carregar as preferências Shopee.");
      preferencias = resultado.data ?? preferencias;
    }
    return { empresaId: empresa.id, nome: empresa.nome_fantasia || empresa.razao_social, liberado: empresa.liberado, conectado: false as const, preferencias };
  });

export const salvarShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(preferenciasShopeeSchema)
  .handler(async ({ data, context }) => {
    const empresa = await empresaDaGestao(context.supabase, context.userId);
    if (!empresa.liberado) throw new Error("A empresa ainda não contratou o adicional Shopee.");
    const { error } = await context.supabase.from("shopee_preferencias").upsert({ tenant_id: empresa.id, ...data, updated_at: new Date().toISOString() }, { onConflict: "tenant_id" });
    if (error) throw new Error("Não foi possível salvar as preferências Shopee.");
    return { ok: true };
  });

export const listarLiberacoesShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const operador = await context.supabase.rpc("eh_saas_operador");
    exigirOperadorShopee(operador.data, operador.error);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [empresas, liberacoes] = await Promise.all([
      supabaseAdmin.from("empresas").select("id, nome_fantasia, razao_social, cnpj, ativo").order("razao_social").limit(5000),
      supabaseAdmin.from("empresa_modulos_liberados").select("empresa_id").eq("modulo", MODULO_SHOPEE).order("empresa_id").limit(5000),
    ]);
    if (empresas.error || liberacoes.error) throw new Error("Não foi possível carregar as empresas.");
    const liberadas = new Set((liberacoes.data ?? []).map((r) => r.empresa_id));
    return (empresas.data ?? []).map((e) => ({ id: e.id, nome: e.nome_fantasia || e.razao_social, cnpj: e.cnpj, ativo: e.ativo, liberado: liberadas.has(e.id) }));
  });

export const definirLiberacaoShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(liberacaoShopeeSchema)
  .handler(async ({ data, context }) => {
    const operador = await context.supabase.rpc("eh_saas_operador");
    exigirOperadorShopee(operador.data, operador.error);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const empresa = await supabaseAdmin.from("empresas").select("id, ativo").eq("id", data.empresaId).maybeSingle();
    if (empresa.error || !empresa.data) throw new Error("Empresa não encontrada.");
    if (data.liberado && !empresa.data.ativo) throw new Error("Ative a empresa antes de liberar o adicional.");
    const resultado = data.liberado
      ? await supabaseAdmin.from("empresa_modulos_liberados").upsert({ empresa_id: data.empresaId, modulo: MODULO_SHOPEE }, { onConflict: "empresa_id,modulo", ignoreDuplicates: true })
      : await supabaseAdmin.from("empresa_modulos_liberados").delete().eq("empresa_id", data.empresaId).eq("modulo", MODULO_SHOPEE);
    if (resultado.error) throw new Error("Não foi possível alterar a liberação Shopee.");
    return { ok: true };
  });