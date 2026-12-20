import assert from "node:assert/strict";
import { test } from "node:test";
import { calcularHmac } from "../src/lib/webhook.ts";
import {
  criarEstado,
  lerEstado,
  lerPushPedido,
  pedidoPago,
  pushValido,
} from "../src/lib/shopee-api.ts";

test("aceita só push assinado com url|corpo", async () => {
  const corpo = '{"code":3}';
  const url = "https://x/api/public/webhooks/shopee";
  const assinatura = await calcularHmac("chave", `${url}|${corpo}`);
  assert.equal(await pushValido("chave", url, corpo, assinatura), true);
  assert.equal(await pushValido("chave", url, corpo + " ", assinatura), false);
  assert.equal(await pushValido("outra", url, corpo, assinatura), false);
});
test("só pedido pago vira venda", () => {
  assert.equal(pedidoPago("READY_TO_SHIP"), true);
  assert.equal(pedidoPago("UNPAID"), false);
  assert.equal(pedidoPago("CANCELLED"), false);
});
test("lê push de pedido e recusa outros", () => {
  assert.deepEqual(
    lerPushPedido({
      code: 3,
      shop_id: 10,
      data: { ordersn: "2411ABC123", status: "READY_TO_SHIP", update_time: 1 },
    }),
    { shopId: 10, orderSn: "2411ABC123", status: "READY_TO_SHIP", atualizado: 1 },
  );
  assert.equal(lerPushPedido({ code: 4, shop_id: 10, data: {} }), null);
});
test("estado do OAuth expira e não aceita adulteração", async () => {
  const e = await criarEstado("k", "emp", "usr", 0);
  assert.deepEqual(await lerEstado("k", e, 0), { empresaId: "emp", usuarioId: "usr" });
  assert.equal(await lerEstado("k", e.replace("emp", "out"), 0), null);
  assert.equal(await lerEstado("k", e, 16 * 60 * 1000), null);
});
