/**
 * Regras da API Shopee (Open Platform v2) sem dependência do banco, para teste.
 * A chamada real fica em shopee-api.server.ts.
 */
import { calcularHmac, compararSeguro } from "./webhook.ts";

export const SHOPEE_HOST = "https://partner.shopeemobile.com";
export const URL_WEBHOOK_SHOPEE_PADRAO = "https://erpzetech.lovable.app/api/public/webhooks/shopee";

/** Status em que o pedido já está pago e pode virar venda. */
const STATUS_PAGOS = new Set([
  "READY_TO_SHIP",
  "PROCESSED",
  "RETRY_SHIP",
  "SHIPPED",
  "TO_CONFIRM_RECEIVE",
  "COMPLETED",
]);
const STATUS_CANCELADOS = new Set(["CANCELLED", "IN_CANCEL", "TO_RETURN"]);

export function pedidoPago(status: string): boolean {
  return STATUS_PAGOS.has(status);
}
export function pedidoCancelado(status: string): boolean {
  return STATUS_CANCELADOS.has(status);
}

export const ROTULO_STATUS_SHOPEE: Record<string, string> = {
  UNPAID: "Aguardando pagamento",
  READY_TO_SHIP: "Pago · a enviar",
  PROCESSED: "Pago · em preparo",
  RETRY_SHIP: "Reenvio",
  SHIPPED: "Enviado",
  TO_CONFIRM_RECEIVE: "Entregue · aguardando confirmação",
  COMPLETED: "Concluído",
  IN_CANCEL: "Em cancelamento",
  CANCELLED: "Cancelado",
  TO_RETURN: "Devolução",
};

/** Assinatura de chamadas: HMAC-SHA256(partner_key, partner_id + path + timestamp [+ access_token + shop_id]). */
export function assinarChamada(
  chave: string,
  partnerId: string,
  path: string,
  timestamp: number,
  accessToken = "",
  shopId: number | string = "",
): Promise<string> {
  return calcularHmac(chave, `${partnerId}${path}${timestamp}${accessToken}${shopId}`);
}

/** Push da Shopee: cabeçalho Authorization = HMAC-SHA256(partner_key, url + "|" + corpo). */
export async function pushValido(
  chave: string,
  url: string,
  corpo: string,
  autorizacao: string | null,
): Promise<boolean> {
  if (!chave || !autorizacao) return false;
  const esperada = await calcularHmac(chave, `${url}|${corpo}`);
  return compararSeguro(esperada, autorizacao.trim().toLowerCase());
}

export type PushPedido = { shopId: number; orderSn: string; status: string; atualizado: number };

/** Lê o push de status de pedido (code 3). Outros avisos devolvem null. */
export function lerPushPedido(payload: unknown): PushPedido | null {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as { code?: unknown; shop_id?: unknown; data?: Record<string, unknown> };
  if (p.code !== 3 || !p.data) return null;
  const shopId = Number(p.shop_id);
  const orderSn = typeof p.data["ordersn"] === "string" ? p.data["ordersn"] : "";
  const status = typeof p.data["status"] === "string" ? p.data["status"] : "";
  if (
    !Number.isSafeInteger(shopId) ||
    shopId <= 0 ||
    !/^[A-Za-z0-9]{6,40}$/.test(orderSn) ||
    !/^[A-Z_]{3,30}$/.test(status)
  )
    return null;
  return { shopId, orderSn, status, atualizado: Number(p.data["update_time"]) || 0 };
}

/** Estado do OAuth: empresa.usuario.expiração.assinatura — impede que outra empresa receba a loja. */
export async function criarEstado(
  chave: string,
  empresaId: string,
  usuarioId: string,
  agoraMs = Date.now(),
): Promise<string> {
  const exp = Math.floor(agoraMs / 1000) + 15 * 60;
  const base = `${empresaId}.${usuarioId}.${exp}`;
  return `${base}.${await calcularHmac(chave, `estado:${base}`)}`;
}

export async function lerEstado(
  chave: string,
  estado: string,
  agoraMs = Date.now(),
): Promise<{ empresaId: string; usuarioId: string } | null> {
  const partes = estado.split(".");
  if (partes.length !== 4) return null;
  const [empresaId, usuarioId, exp, sig] = partes as [string, string, string, string];
  if (Number(exp) < Math.floor(agoraMs / 1000)) return null;
  const esperada = await calcularHmac(chave, `estado:${empresaId}.${usuarioId}.${exp}`);
  return compararSeguro(esperada, sig) ? { empresaId, usuarioId } : null;
}
