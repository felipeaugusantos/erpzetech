/** Chamadas à Shopee Open Platform e processamento dos pedidos. Só servidor (service role). */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import {
  SHOPEE_HOST,
  assinarChamada,
  pedidoCancelado,
  pedidoPago,
  type PushPedido,
} from "./shopee-api";

export function credenciaisShopee() {
  const partnerId = process.env["SHOPEE_PARTNER_ID"] ?? "";
  const chave = process.env["SHOPEE_PARTNER_KEY"] ?? "";
  if (!partnerId || !chave)
    throw new Error("Aplicativo Shopee ainda não configurado pela Ze Tech.");
  return { partnerId, chave };
}

async function chamarPublico(path: string, corpo: Record<string, unknown>) {
  const { partnerId, chave } = credenciaisShopee();
  const ts = Math.floor(Date.now() / 1000);
  const sign = await assinarChamada(chave, partnerId, path, ts);
  const r = await fetch(
    `${SHOPEE_HOST}${path}?partner_id=${partnerId}&timestamp=${ts}&sign=${sign}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...corpo, partner_id: Number(partnerId) }),
    },
  );
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok || j["error"])
    throw new Error(`Shopee recusou a autorização (${String(j["error"] ?? r.status)}).`);
  return j as { access_token: string; refresh_token: string; expire_in: number };
}

export async function linkAutorizacao(redirect: string) {
  const { partnerId, chave } = credenciaisShopee();
  const path = "/api/v2/shop/auth_partner";
  const ts = Math.floor(Date.now() / 1000);
  const sign = await assinarChamada(chave, partnerId, path, ts);
  return `${SHOPEE_HOST}${path}?partner_id=${partnerId}&timestamp=${ts}&sign=${sign}&redirect=${encodeURIComponent(redirect)}`;
}

async function gravarTokens(
  shopId: number,
  t: { access_token: string; refresh_token: string; expire_in: number },
) {
  const { error } = await supabaseAdmin.from("shopee_tokens").upsert({
    shop_id: shopId,
    access_token: t.access_token,
    refresh_token: t.refresh_token,
    expira_em: new Date(Date.now() + (t.expire_in - 120) * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error("Não foi possível guardar a autorização da loja.");
}

export async function concluirAutorizacao(p: {
  code: string;
  shopId: number;
  empresaId: string;
  usuarioId: string;
}) {
  const t = await chamarPublico("/api/v2/auth/token/get", { code: p.code, shop_id: p.shopId });
  const perfil = await supabaseAdmin
    .from("profiles")
    .select("tenant_id, empresa_id, ativo")
    .eq("id", p.usuarioId)
    .maybeSingle();
  if (!perfil.data?.ativo || perfil.data.empresa_id !== p.empresaId || !perfil.data.tenant_id)
    throw new Error("Usuário sem acesso à empresa.");
  const outra = await supabaseAdmin
    .from("shopee_lojas")
    .select("empresa_id")
    .eq("shop_id", p.shopId)
    .maybeSingle();
  if (outra.data && outra.data.empresa_id !== p.empresaId)
    throw new Error("Esta loja Shopee já está ligada a outra empresa.");
  const { error } = await supabaseAdmin.from("shopee_lojas").upsert(
    {
      empresa_id: p.empresaId,
      tenant_id: perfil.data.tenant_id,
      shop_id: p.shopId,
      usuario_id: p.usuarioId,
      ativo: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "shop_id" },
  );
  if (error) throw new Error("Não foi possível ligar a loja.");
  await gravarTokens(p.shopId, t);
}

async function tokenDaLoja(shopId: number): Promise<string> {
  const { data } = await supabaseAdmin
    .from("shopee_tokens")
    .select("access_token, refresh_token, expira_em")
    .eq("shop_id", shopId)
    .maybeSingle();
  if (!data) throw new Error("Loja Shopee sem autorização. Conecte novamente.");
  if (new Date(data.expira_em).getTime() > Date.now()) return data.access_token;
  const t = await chamarPublico("/api/v2/auth/access_token/get", {
    refresh_token: data.refresh_token,
    shop_id: shopId,
  });
  await gravarTokens(shopId, t);
  return t.access_token;
}

export async function chamarLoja(
  shopId: number,
  path: string,
  opcoes: { query?: Record<string, string>; corpo?: unknown } = {},
) {
  const { partnerId, chave } = credenciaisShopee();
  const token = await tokenDaLoja(shopId);
  const ts = Math.floor(Date.now() / 1000);
  const sign = await assinarChamada(chave, partnerId, path, ts, token, shopId);
  const q = new URLSearchParams({
    partner_id: partnerId,
    timestamp: String(ts),
    sign,
    access_token: token,
    shop_id: String(shopId),
    ...opcoes.query,
  });
  const r = await fetch(
    `${SHOPEE_HOST}${path}?${q}`,
    opcoes.corpo === undefined
      ? {}
      : {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(opcoes.corpo),
        },
  );
  const j = (await r.json().catch(() => ({}))) as {
    error?: string;
    message?: string;
    response?: unknown;
  };
  if (!r.ok || j.error) {
    console.error(`[shopee] ${path}: ${j.error ?? r.status} ${j.message ?? ""}`);
    throw new Error(`A Shopee recusou a operação (${j.error ?? r.status}).`);
  }
  return j.response as Record<string, unknown>;
}

type DetalhePedido = {
  order_sn: string;
  order_status: string;
  total_amount?: number;
  buyer_username?: string;
  item_list?: unknown[];
};

async function detalhePedido(shopId: number, orderSn: string): Promise<DetalhePedido> {
  const r = await chamarLoja(shopId, "/api/v2/order/get_order_detail", {
    query: {
      order_sn_list: orderSn,
      response_optional_fields: "buyer_username,item_list,total_amount",
    },
  });
  const lista = (r["order_list"] as DetalhePedido[] | undefined) ?? [];
  const d = lista.find((o) => o.order_sn === orderSn);
  if (!d) throw new Error("Pedido não encontrado na Shopee.");
  return d;
}

/** Registra o status e, quando pago, gera venda, baixa de estoque e nota. Idempotente pelo número do pedido. */
export async function processarPedidoShopee(
  push: Pick<PushPedido, "shopId" | "orderSn" | "status">,
): Promise<"processado" | "ignorado"> {
  const loja = await supabaseAdmin
    .from("shopee_lojas")
    .select("empresa_id, ativo")
    .eq("shop_id", push.shopId)
    .maybeSingle();
  if (!loja.data?.ativo) return "ignorado";
  const atual = await supabaseAdmin
    .from("shopee_pedidos")
    .select("id, pedido_id, situacao")
    .eq("shop_id", push.shopId)
    .eq("order_sn", push.orderSn)
    .maybeSingle();
  const base = {
    empresa_id: loja.data.empresa_id,
    shop_id: push.shopId,
    order_sn: push.orderSn,
    status_shopee: push.status,
    updated_at: new Date().toISOString(),
  };
  if (atual.data)
    await supabaseAdmin
      .from("shopee_pedidos")
      .update({ status_shopee: push.status, updated_at: base.updated_at })
      .eq("id", atual.data.id);
  else await supabaseAdmin.from("shopee_pedidos").insert(base);

  if (pedidoCancelado(push.status)) {
    await supabaseAdmin
      .from("shopee_pedidos")
      .update(
        atual.data?.pedido_id
          ? { erro: "Cancelado na Shopee: cancele a venda e a nota no ERP, se for o caso." }
          : { situacao: "cancelado" },
      )
      .eq("shop_id", push.shopId)
      .eq("order_sn", push.orderSn);
    return "processado";
  }
  if (!pedidoPago(push.status) || atual.data?.pedido_id) return "processado";

  try {
    const d = await detalhePedido(push.shopId, push.orderSn);
    await supabaseAdmin
      .from("shopee_pedidos")
      .update({
        detalhe: d as unknown as Json,
        total: d.total_amount ?? null,
        comprador: d.buyer_username ?? null,
        situacao: "recebido",
        erro: null,
      })
      .eq("shop_id", push.shopId)
      .eq("order_sn", push.orderSn);
    const { error } = await supabaseAdmin.rpc("shopee_gerar_venda", {
      p_shop_id: push.shopId,
      p_order_sn: push.orderSn,
    });
    if (error) throw new Error(error.message);
  } catch (e) {
    await supabaseAdmin
      .from("shopee_pedidos")
      .update({ situacao: "erro", erro: e instanceof Error ? e.message : String(e) })
      .eq("shop_id", push.shopId)
      .eq("order_sn", push.orderSn);
  }
  return "processado";
}

/** Envia preço e saldo disponível do ERP para o anúncio vinculado. */
export async function enviarProdutoShopee(p: {
  shopId: number;
  itemId: number;
  modelId: number;
  preco: number;
  estoque: number;
}) {
  const modelo = p.modelId > 0 ? { model_id: p.modelId } : {};
  await chamarLoja(p.shopId, "/api/v2/product/update_price", {
    corpo: { item_id: p.itemId, price_list: [{ ...modelo, original_price: p.preco }] },
  });
  await chamarLoja(p.shopId, "/api/v2/product/update_stock", {
    corpo: {
      item_id: p.itemId,
      stock_list: [{ ...modelo, seller_stock: [{ stock: Math.max(0, Math.floor(p.estoque)) }] }],
    },
  });
}
