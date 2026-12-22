// Regressão fiscal: a NF-e de venda não referencia outra nota. NF-e que referencia NFC-e é rejeitada pela Sefaz
// (NT 2026.002, em produção desde 14/12/2026).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ideReferencias } from "../src/lib/nfe-referencias.ts";

const CHAVE = "35261211222333000181550010000000011000000019";

test("venda normal não referencia nenhuma nota", () => {
  assert.deepEqual(ideReferencias({}), {});
  assert.deepEqual(
    ideReferencias({
      chavesVenda: null,
      chaveCompra: null,
      chaveComplementada: null,
      chaveAjustada: null,
    }),
    {},
  );
});

test("só devolução, complementar e ajuste referenciam, cada um com a sua finalidade", () => {
  const casos = [
    [{ chavesVenda: [CHAVE] }, 4, 0],
    [{ chaveCompra: CHAVE }, 4, 1],
    [{ chaveComplementada: CHAVE }, 2, 1],
    [{ chaveAjustada: CHAVE }, 3, 1],
  ] as const;
  for (const [origem, finNFe, tpNF] of casos) {
    assert.deepEqual(ideReferencias(origem), {
      finNFe,
      tpNF,
      indPres: 0,
      NFref: [{ refNFe: CHAVE }],
    });
  }
});

test("a transmissão só preenche NFref por ideReferencias", () => {
  const fonte = readFileSync(
    new URL("../src/lib/nfe-fiscal.functions.ts", import.meta.url),
    "utf8",
  );
  assert.match(fonte, /\.\.\.ideReferencias\(\{/);
  assert.doesNotMatch(fonte, /NFref/);
});
