import assert from "node:assert/strict";
import { test } from "node:test";

import { enviarSefaz } from "../src/lib/sefaz-relay.server.ts";

const pedido = {
  uf: "AN",
  ambiente: "homologacao" as const,
  servico: "evento" as const,
  xml: "<x/>",
  pfxBase64: "p",
  senha: "s",
};

async function falha(status: number | null) {
  const original = globalThis.fetch;
  process.env["SEFAZ_RELAY_URL"] = "https://relay.teste";
  process.env["SEFAZ_RELAY_TOKEN"] = "t";
  globalThis.fetch = (async () => {
    if (status === null) throw new Error("rede");
    return new Response(JSON.stringify({ erro: "recusado" }), { status });
  }) as typeof fetch;
  try {
    await enviarSefaz(pedido);
    assert.fail("deveria falhar");
  } catch (e) {
    return (e as { naoEnviado?: boolean }).naoEnviado === true;
  } finally {
    globalThis.fetch = original;
    delete process.env["SEFAZ_RELAY_URL"];
    delete process.env["SEFAZ_RELAY_TOKEN"];
  }
}

test("só as recusas do próprio serviço garantem que nada foi à Sefaz", async () => {
  for (const s of [400, 401, 404, 413, 422, 429]) assert.equal(await falha(s), true, String(s));
  for (const s of [500, 502, 504, null]) assert.equal(await falha(s), false, String(s));
  await assert.rejects(
    () => enviarSefaz(pedido),
    (e: { naoEnviado?: boolean }) => e.naoEnviado === true,
  );
});
