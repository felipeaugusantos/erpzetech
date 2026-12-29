import assert from "node:assert/strict";
import { test } from "node:test";

import { usaConsultaDireta } from "../src/lib/nfe-recebidas-escopo.ts";

function cliente(resposta: { data: unknown[] | null; error: { code: string } | null }) {
  const consulta: Record<string, unknown> = {};
  Object.assign(consulta, {
    select: () => consulta,
    eq: () => consulta,
    limit: async () => resposta,
  });
  return { from: () => consulta };
}

test("antes da migração (coluna inexistente) ninguém usa a consulta direta", async () => {
  const semColuna = cliente({ data: null, error: { code: "42703" } });
  assert.equal(await usaConsultaDireta(semColuna, "t", "e"), false);
});

test("só está ligada quando há configuração marcada; outro erro não é engolido", async () => {
  assert.equal(
    await usaConsultaDireta(cliente({ data: [{ id: 1 }], error: null }), "t", "e"),
    true,
  );
  assert.equal(await usaConsultaDireta(cliente({ data: [], error: null }), "t", "e"), false);
  await assert.rejects(() =>
    usaConsultaDireta(cliente({ data: null, error: { code: "57014" } }), "t", "e"),
  );
});
