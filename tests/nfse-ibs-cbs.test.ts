import assert from "node:assert/strict";
import { test } from "node:test";
import { competenciaNfse, ibsCbsDaNfse } from "../src/lib/nfse-ibs-cbs.ts";

test("mesma locação: 30/11 sem grupo, 01/12 com grupo IBS/CBS", () => {
  assert.deepEqual(ibsCbsDaNfse({ competencia: "2026-11-30", baseCalculo: 1000 }), {
    exigido: false,
  });
  const r = ibsCbsDaNfse({ competencia: "2026-12-01", baseCalculo: 1000 });
  assert.ok(r.exigido && r.ok);
  if (!r.exigido || !r.ok) return;
  assert.equal(r.resultado.vIBS, 1);
  assert.equal(r.resultado.vCBS, 9);
});

test("competência usa o dia de Brasília", () => {
  assert.equal(competenciaNfse("2026-12-01T01:00:00Z"), "2026-11-30");
  assert.equal(competenciaNfse("2026-12-01T03:00:00Z"), "2026-12-01");
});

test("classificação não calculável vira aviso, nunca some calada", () => {
  const r = ibsCbsDaNfse({
    competencia: "2026-12-01",
    baseCalculo: 1000,
    cst: "999",
    cClassTrib: "x",
  });
  assert.ok(r.exigido && !r.ok);
});
