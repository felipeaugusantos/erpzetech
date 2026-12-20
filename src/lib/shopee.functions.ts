import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import {
  exigirOperadorShopee,
  liberacaoShopeeSchema,
  MODULO_SHOPEE,
  podeGerenciarShopee,
  preferenciasShopeeSchema,
  shopeeLiberada,
} from "./shopee";

async function empresaDaGestao(supabase: SupabaseClient<Database>, userId: string) {
  const [perfil, roles] = await Promise.all([
    supabase.from("profiles").select("empresa_id, ativo").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId).limit(50),
  ]);
  if (
    perfil.error ||
    roles.error ||
    !perfil.data?.ativo ||
    !perfil.data.empresa_id ||
    !podeGerenciarShopee((roles.data ?? []).map((r) => r.role))
  )
    throw new Error("Somente administrador ou gestor pode gerenciar a integração Shopee.");
  const empresa = await supabase
    .from("empresas")
    .select("id, nome_fantasia, razao_social, ativo")
    .eq("id", perfil.data.empresa_id)
    .maybeSingle();
  if (empresa.error || !empresa.data?.ativo) throw new Error("Empresa ativa não encontrada.");
  const liberacoes = await supabase
    .from("empresa_modulos_liberados")
    .select("modulo")
    .eq("empresa_id", empresa.data.id)
    .eq("modulo", MODULO_SHOPEE)
    .limit(1);
  if (liberacoes.error) throw new Error("Não foi possível conferir a contratação Shopee.");
  return {
    ...empresa.data,
    liberado: shopeeLiberada((liberacoes.data ?? []).map((r) => r.modulo)),
  };
}

export const lerShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const empresa = await empresaDaGestao(context.supabase, context.userId);
    let preferencias = { estoque: false, pedidos: false };
    if (empresa.liberado) {
      const resultado = await context.supabase
        .from("shopee_preferencias")
        .select("estoque, pedidos")
        .eq("tenant_id", empresa.id)
        .maybeSingle();
      if (resultado.error) throw new Error("Não foi possível carregar as preferências Shopee.");
      preferencias = resultado.data ?? preferencias;
    }
    return {
      empresaId: empresa.id,
      nome: empresa.nome_fantasia || empresa.razao_social,
      liberado: empresa.liberado,
      conectado: false as const,
      preferencias,
    };
  });

export const salvarShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(preferenciasShopeeSchema)
  .handler(async ({ data, context }) => {
    const empresa = await empresaDaGestao(context.supabase, context.userId);
    if (!empresa.liberado) throw new Error("A empresa ainda não contratou o adicional Shopee.");
    const { error } = await context.supabase
      .from("shopee_preferencias")
      .upsert(
        { tenant_id: empresa.id, ...data, updated_at: new Date().toISOString() },
        { onConflict: "tenant_id" },
      );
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
      supabaseAdmin
        .from("empresas")
        .select("id, nome_fantasia, razao_social, cnpj, ativo")
        .order("razao_social")
        .limit(5000),
      supabaseAdmin
        .from("empresa_modulos_liberados")
        .select("empresa_id")
        .eq("modulo", MODULO_SHOPEE)
        .order("empresa_id")
        .limit(5000),
    ]);
    if (empresas.error || liberacoes.error)
      throw new Error("Não foi possível carregar as empresas.");
    const liberadas = new Set((liberacoes.data ?? []).map((r) => r.empresa_id));
    return (empresas.data ?? []).map((e) => ({
      id: e.id,
      nome: e.nome_fantasia || e.razao_social,
      cnpj: e.cnpj,
      ativo: e.ativo,
      liberado: liberadas.has(e.id),
    }));
  });

export const definirLiberacaoShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(liberacaoShopeeSchema)
  .handler(async ({ data, context }) => {
    const operador = await context.supabase.rpc("eh_saas_operador");
    exigirOperadorShopee(operador.data, operador.error);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const empresa = await supabaseAdmin
      .from("empresas")
      .select("id, ativo")
      .eq("id", data.empresaId)
      .maybeSingle();
    if (empresa.error || !empresa.data) throw new Error("Empresa não encontrada.");
    if (data.liberado && !empresa.data.ativo)
      throw new Error("Ative a empresa antes de liberar o adicional.");
    const resultado = data.liberado
      ? await supabaseAdmin
          .from("empresa_modulos_liberados")
          .upsert(
            { empresa_id: data.empresaId, modulo: MODULO_SHOPEE },
            { onConflict: "empresa_id,modulo", ignoreDuplicates: true },
          )
      : await supabaseAdmin
          .from("empresa_modulos_liberados")
          .delete()
          .eq("empresa_id", data.empresaId)
          .eq("modulo", MODULO_SHOPEE);
    if (resultado.error) throw new Error("Não foi possível alterar a liberação Shopee.");
    return { ok: true };
  });

// ---------------------------------------------------------------- Loja, vendas e produtos

const vazio = z.object({}).strict().optional();

async function lojaDaEmpresa(empresaId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("shopee_lojas")
    .select("shop_id, deposito_id, emitir_nfe, ativo")
    .eq("empresa_id", empresaId)
    .eq("ativo", true)
    .maybeSingle();
  return data;
}

async function exigirLiberada(supabase: SupabaseClient<Database>, userId: string) {
  const empresa = await empresaDaGestao(supabase, userId);
  if (!empresa.liberado) throw new Error("A empresa ainda não contratou o adicional Shopee.");
  return empresa;
}

export const lerLojaShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const empresa = await exigirLiberada(context.supabase, context.userId);
    const [loja, depositos] = await Promise.all([
      lojaDaEmpresa(empresa.id),
      context.supabase
        .from("depositos")
        .select("id, nome")
        .eq("ativo", true)
        .order("nome")
        .limit(200),
    ]);
    const configurado = Boolean(
      process.env["SHOPEE_PARTNER_ID"] && process.env["SHOPEE_PARTNER_KEY"],
    );
    return {
      configurado,
      loja: loja
        ? { shopId: loja.shop_id, depositoId: loja.deposito_id, emitirNfe: loja.emitir_nfe }
        : null,
      depositos: depositos.data ?? [],
    };
  });

export const conectarLojaShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const empresa = await exigirLiberada(context.supabase, context.userId);
    const { getRequest } = await import("@tanstack/react-start/server");
    const { credenciaisShopee, linkAutorizacao } = await import("./shopee-api.server");
    const { criarEstado } = await import("./shopee-api");
    const pedida = new URL(getRequest().url).origin;
    const permitidas = [
      "https://erpzetech.lovable.app",
      "https://id-preview--7261ba96-702d-4ece-8839-2f7bf3972a3a.lovable.app",
      ...(process.env["SHOPEE_APP_URL"] ? [process.env["SHOPEE_APP_URL"].replace(/\/+$/, "")] : []),
    ];
    const origem = permitidas.includes(pedida) ? pedida : permitidas[0];
    const estado = await criarEstado(credenciaisShopee().chave, empresa.id, context.userId);
    return {
      url: await linkAutorizacao(
        `${origem}/api/public/shopee/retorno?estado=${encodeURIComponent(estado)}`,
      ),
    };
  });

export const salvarLojaShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ depositoId: z.guid().nullable(), emitirNfe: z.boolean() }).strict())
  .handler(async ({ data, context }) => {
    const empresa = await exigirLiberada(context.supabase, context.userId);
    if (data.depositoId) {
      const d = await context.supabase
        .from("depositos")
        .select("id")
        .eq("id", data.depositoId)
        .maybeSingle();
      if (!d.data) throw new Error("Depósito não encontrado.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("shopee_lojas")
      .update({
        deposito_id: data.depositoId,
        emitir_nfe: data.emitirNfe,
        updated_at: new Date().toISOString(),
      })
      .eq("empresa_id", empresa.id);
    if (error) throw new Error("Não foi possível salvar a loja.");
    return { ok: true };
  });

export const listarVendasShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(vazio)
  .handler(async ({ context }) => {
    const empresa = await exigirLiberada(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("shopee_pedidos")
      .select(
        "id, order_sn, status_shopee, situacao, total, comprador, erro, created_at, updated_at, pedido_id, nfe_id, pedidos(numero), nfe(numero, situacao)",
      )
      .eq("empresa_id", empresa.id)
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) throw new Error("Não foi possível carregar os pedidos Shopee.");
    return (data ?? []).map((r) => ({
      id: r.id,
      orderSn: r.order_sn,
      statusShopee: r.status_shopee,
      situacao: r.situacao,
      total: r.total,
      comprador: r.comprador,
      erro: r.erro,
      recebidoEm: r.created_at,
      atualizadoEm: r.updated_at,
      pedidoId: r.pedido_id,
      pedidoNumero: (r.pedidos as { numero: number | null } | null)?.numero ?? null,
      nfeNumero: (r.nfe as { numero: number | null; situacao: string } | null)?.numero ?? null,
      nfeSituacao: (r.nfe as { numero: number | null; situacao: string } | null)?.situacao ?? null,
    }));
  });

export const reprocessarVendaShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.guid() }).strict())
  .handler(async ({ data, context }) => {
    const empresa = await exigirLiberada(context.supabase, context.userId);
    const r = await context.supabase
      .from("shopee_pedidos")
      .select("shop_id, order_sn, status_shopee, pedido_id")
      .eq("id", data.id)
      .eq("empresa_id", empresa.id)
      .maybeSingle();
    if (!r.data) throw new Error("Pedido não encontrado.");
    if (r.data.pedido_id) throw new Error("Este pedido já gerou venda.");
    const { processarPedidoShopee } = await import("./shopee-api.server");
    await processarPedidoShopee({
      shopId: r.data.shop_id,
      orderSn: r.data.order_sn,
      status: r.data.status_shopee,
    });
    return { ok: true };
  });

export const listarProdutosShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(vazio)
  .handler(async ({ context }) => {
    const empresa = await exigirLiberada(context.supabase, context.userId);
    const loja = await lojaDaEmpresa(empresa.id);
    const [produtos, vinculos] = await Promise.all([
      context.supabase
        .from("produtos")
        .select(
          "id, codigo_interno, descricao, preco_venda, imagem_url, ativo, estoques(quantidade, reservado, deposito_id)",
        )
        .eq("ativo", true)
        .order("descricao")
        .limit(2000),
      context.supabase
        .from("shopee_produtos")
        .select("produto_id, item_id, model_id, preco, ativo, enviado_em, erro")
        .eq("empresa_id", empresa.id)
        .limit(2000),
    ]);
    if (produtos.error || vinculos.error) throw new Error("Não foi possível carregar os produtos.");
    const mapa = new Map((vinculos.data ?? []).map((v) => [v.produto_id, v]));
    return {
      tenantId:
        (
          await context.supabase
            .from("profiles")
            .select("tenant_id")
            .eq("id", context.userId)
            .maybeSingle()
        ).data?.tenant_id ?? null,
      conectada: Boolean(loja),
      produtos: (produtos.data ?? []).map((p) => {
        const est = (p.estoques ?? []) as {
          quantidade: number;
          reservado: number;
          deposito_id: string;
        }[];
        const disponivel = est
          .filter((e) => !loja?.deposito_id || e.deposito_id === loja.deposito_id)
          .reduce((s, e) => s + Number(e.quantidade) - Number(e.reservado), 0);
        const v = mapa.get(p.id);
        return {
          id: p.id,
          codigo: p.codigo_interno,
          descricao: p.descricao,
          precoErp: Number(p.preco_venda),
          imagem: p.imagem_url,
          disponivel,
          vinculo: v
            ? {
                itemId: String(v.item_id),
                modelId: String(v.model_id),
                preco: Number(v.preco),
                ativo: v.ativo,
                enviadoEm: v.enviado_em,
                erro: v.erro,
              }
            : null,
        };
      }),
    };
  });

export const salvarProdutoShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z
      .object({
        produtoId: z.guid(),
        itemId: z.string().regex(/^\d{1,19}$/, "Código do anúncio inválido"),
        modelId: z.string().regex(/^\d{0,19}$/, "Código da variação inválido"),
        preco: z.number().positive().max(1_000_000),
        ativo: z.boolean(),
        imagem: z.string().max(500).nullable(),
      })
      .strict(),
  )
  .handler(async ({ data, context }) => {
    const empresa = await exigirLiberada(context.supabase, context.userId);
    const { error } = await context.supabase.from("shopee_produtos").upsert(
      {
        empresa_id: empresa.id,
        produto_id: data.produtoId,
        item_id: Number(data.itemId),
        model_id: Number(data.modelId || 0),
        preco: data.preco,
        ativo: data.ativo,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "empresa_id,produto_id" },
    );
    if (error)
      throw new Error(
        error.code === "23505"
          ? "Este anúncio já está ligado a outro produto."
          : "Não foi possível salvar o vínculo.",
      );
    const img = await context.supabase
      .from("produtos")
      .update({ imagem_url: data.imagem })
      .eq("id", data.produtoId);
    if (img.error) throw new Error("Vínculo salvo, mas a imagem não foi atualizada.");
    return { ok: true };
  });

export const enviarProdutoParaShopee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ produtoId: z.guid() }).strict())
  .handler(async ({ data, context }) => {
    const empresa = await exigirLiberada(context.supabase, context.userId);
    const loja = await lojaDaEmpresa(empresa.id);
    if (!loja) throw new Error("Conecte a loja Shopee primeiro.");
    const v = await context.supabase
      .from("shopee_produtos")
      .select("item_id, model_id, preco, ativo")
      .eq("empresa_id", empresa.id)
      .eq("produto_id", data.produtoId)
      .maybeSingle();
    if (!v.data) throw new Error("Vincule o produto a um anúncio antes de enviar.");
    const est = await context.supabase
      .from("estoques")
      .select("quantidade, reservado, deposito_id")
      .eq("produto_id", data.produtoId)
      .limit(200);
    const disponivel = (est.data ?? [])
      .filter((e) => !loja.deposito_id || e.deposito_id === loja.deposito_id)
      .reduce((s, e) => s + Number(e.quantidade) - Number(e.reservado), 0);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { enviarProdutoShopee } = await import("./shopee-api.server");
    try {
      await enviarProdutoShopee({
        shopId: loja.shop_id,
        itemId: v.data.item_id,
        modelId: v.data.model_id,
        preco: Number(v.data.preco),
        estoque: v.data.ativo ? disponivel : 0,
      });
      await supabaseAdmin
        .from("shopee_produtos")
        .update({ enviado_em: new Date().toISOString(), erro: null })
        .eq("empresa_id", empresa.id)
        .eq("produto_id", data.produtoId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao enviar.";
      await supabaseAdmin
        .from("shopee_produtos")
        .update({ erro: msg })
        .eq("empresa_id", empresa.id)
        .eq("produto_id", data.produtoId);
      throw new Error(msg);
    }
    return { ok: true, estoque: Math.max(0, Math.floor(disponivel)) };
  });
