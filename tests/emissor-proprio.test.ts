import assert from "node:assert/strict";

type Retorno = { moeda?: never } & Record<string, unknown>;
import { test } from "node:test";
import {
  emissor,
  emissorArquivo,
  emissorProprioAtivo,
  motorDaNota,
} from "../src/lib/acbr.server.ts";

function comAmbiente(vars: Record<string, string | undefined>, corpo: () => Promise<void> | void) {
  const antes: Record<string, string | undefined> = {};
  for (const k of Object.keys(vars)) antes[k] = process.env[k];
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return Promise.resolve(corpo()).finally(() => {
    for (const [k, v] of Object.entries(antes)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
}

test("emissor próprio fica desligado sem URL e token, e só vale nos ambientes liberados", async () => {
  await comAmbiente(
    { EMISSOR_URL: undefined, EMISSOR_TOKEN: undefined, EMISSOR_AMBIENTES: undefined },
    () => {
      assert.equal(emissorProprioAtivo("homologacao"), false);
    },
  );
  await comAmbiente(
    { EMISSOR_URL: "http://x", EMISSOR_TOKEN: "t", EMISSOR_AMBIENTES: undefined },
    () => {
      assert.equal(emissorProprioAtivo("homologacao"), true);
      assert.equal(emissorProprioAtivo("producao"), false); // produção só quando for liberada de propósito
    },
  );
  await comAmbiente(
    { EMISSOR_URL: "http://x", EMISSOR_TOKEN: "t", EMISSOR_AMBIENTES: "homologacao, producao" },
    () => {
      assert.equal(emissorProprioAtivo("producao"), true);
    },
  );
});

test("nota já emitida segue no motor que a emitiu, mesmo com a configuração mudada", async () => {
  await comAmbiente(
    { EMISSOR_URL: "http://x", EMISSOR_TOKEN: "t", EMISSOR_AMBIENTES: "homologacao" },
    () => {
      assert.equal(motorDaNota("homologacao", "acbr").name, "acbr");
      assert.equal(motorDaNota("homologacao", "emissor").name, "emissor");
      assert.equal(motorDaNota("homologacao", null).name, "emissor");
      assert.equal(motorDaNota("producao", null).name, "acbr");
    },
  );
});

test("chamada ao emissor leva o token, o ambiente e devolve o erro legível", async () => {
  await comAmbiente(
    { EMISSOR_URL: "https://emissor.exemplo/", EMISSOR_TOKEN: "segredo" },
    async () => {
      const original = globalThis.fetch;
      let pedido: { url: string; auth: string; corpo: Retorno } | null = null;
      globalThis.fetch = (async (
        url: string,
        init: { headers: Record<string, string>; body?: string },
      ) => {
        pedido = {
          url: String(url),
          auth: init.headers["Authorization"] ?? "",
          corpo: init.body ? JSON.parse(init.body) : {},
        };
        return new Response(JSON.stringify({ error: { message: "Rejeição 539: duplicidade" } }), {
          status: 422,
        });
      }) as typeof fetch;
      try {
        await assert.rejects(
          emissor("homologacao", "/nfe", { method: "POST", body: { infNFe: {} } }),
          /Rejeição 539: duplicidade/,
        );
        assert.equal(pedido!.url, "https://emissor.exemplo/nfe?ambiente=homologacao");
        assert.equal(pedido!.auth, "Bearer segredo");
        assert.equal(pedido!.corpo["ambiente"], "homologacao");
      } finally {
        globalThis.fetch = original;
      }
    },
  );
});

test("arquivo do emissor (DANFE/XML): devolve os bytes, ou null quando ele não tem", async () => {
  await comAmbiente(
    { EMISSOR_URL: "https://emissor.exemplo", EMISSOR_TOKEN: "segredo" },
    async () => {
      const original = globalThis.fetch;
      let url = "";
      globalThis.fetch = (async (u: string) => {
        url = String(u);
        return url.includes("/pdf")
          ? new Response(new Uint8Array([37, 80, 68, 70]))
          : new Response("{}", { status: 404 });
      }) as typeof fetch;
      try {
        const pdf = await emissorArquivo("homologacao", "/nfe/CHAVE/pdf");
        assert.deepEqual(Array.from(pdf ?? []), [37, 80, 68, 70]);
        assert.equal(url, "https://emissor.exemplo/nfe/CHAVE/pdf?ambiente=homologacao");
        assert.equal(await emissorArquivo("homologacao", "/nfe/CHAVE/xml"), null);
      } finally {
        globalThis.fetch = original;
      }
    },
  );
});
