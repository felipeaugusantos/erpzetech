import assert from "node:assert/strict";
import { test } from "node:test";
import { acbrToken } from "../src/lib/acbr.server.ts";

test("autenticação fiscal solicita distribuição NF-e sem perder empresa e emissão", async () => {
  const clientId = process.env["ACBR_CLIENT_ID"];
  const clientSecret = process.env["ACBR_CLIENT_SECRET"];
  process.env["ACBR_CLIENT_ID"] = "cliente-teste";
  process.env["ACBR_CLIENT_SECRET"] = "segredo-teste";
  const originalFetch = globalThis.fetch;
  let scope: string | null = null;
  globalThis.fetch = async (_input, init) => {
    assert.ok(typeof init?.body === "string");
    scope = new URLSearchParams(init.body).get("scope");
    return new Response(JSON.stringify({ access_token: "token-teste", expires_in: 300 }));
  };
  try {
    assert.equal(await acbrToken(), "token-teste");
    assert.equal(scope, "empresa nfe distribuicao-nfe");
  } finally {
    globalThis.fetch = originalFetch;
    if (clientId === undefined) delete process.env["ACBR_CLIENT_ID"];
    else process.env["ACBR_CLIENT_ID"] = clientId;
    if (clientSecret === undefined) delete process.env["ACBR_CLIENT_SECRET"];
    else process.env["ACBR_CLIENT_SECRET"] = clientSecret;
  }
});
