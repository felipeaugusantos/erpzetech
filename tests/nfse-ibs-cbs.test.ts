import assert from "node:assert/strict";
import { test } from "node:test";
import { competenciaNfse, ibsCbsDaNfse, regimeDaNota } from "../src/lib/nfse-ibs-cbs.ts";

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

// Comunicado conjunto RFB/CGIBS de 23/12/2026: a partir de 01/01/2027 os documentos destacam as
// alíquotas reais (CBS 10,4% e IBS 0,1%), como teste até 28/02/2027.
test("competência de 2027 sai com as alíquotas de 2027, sem se estender a 2028", () => {
  for (const competencia of ["2027-01-01", "2027-03-01", "2027-12-31"]) {
    const r = ibsCbsDaNfse({ competencia, baseCalculo: 1000 });
    assert.ok(r.exigido && r.ok, competencia);
    if (!r.exigido || !r.ok) return;
    assert.deepEqual(
      [r.resultado.pIBSUF, r.resultado.pIBSMun, r.resultado.pCBS, r.resultado.vCBS],
      [0.05, 0.05, 10.4, 104],
      competencia,
    );
  }
  const depois = ibsCbsDaNfse({ competencia: "2028-01-01", baseCalculo: 1000 });
  assert.ok(depois.exigido && !depois.ok);
});

// Comunicado conjunto RFB/CGIBS de 23/12/2026: Simples sem regime regular não destaca até 28/02/2027.
test("Simples e MEI não levam o grupo IBS/CBS do regime normal", () => {
  for (const regime of ["simples", "simples_excesso", "mei"])
    for (const competencia of ["2026-12-01", "2027-01-01", "2027-02-28"])
      assert.deepEqual(
        ibsCbsDaNfse({ competencia, baseCalculo: 1000, regime }),
        { exigido: false },
        `${regime} ${competencia}`,
      );
});

test("Simples a partir de 01/03/2027 recebe aviso, porque o grupo próprio ainda não é gerado", () => {
  const r = ibsCbsDaNfse({ competencia: "2027-03-01", baseCalculo: 1000, regime: "simples" });
  assert.ok(r.exigido && !r.ok);
  if (r.exigido && !r.ok) assert.match(r.aviso, /Simples.*gTribSN/);
});

test("regime normal continua com o grupo", () => {
  const r = ibsCbsDaNfse({ competencia: "2027-01-01", baseCalculo: 1000, regime: "presumido" });
  assert.ok(r.exigido && r.ok);
});

test("o regime é o da loja da nota; sem configuração da loja, o padrão da empresa", () => {
  const cfg = (empresa_id: string | null, filial_id: string | null, regime_tributario: string) => ({
    empresa_id,
    filial_id,
    regime_tributario,
  });
  const configs = [
    cfg("a", "outra-loja", "simples"),
    cfg(null, null, "mei"),
    cfg("a", null, "presumido"),
    cfg("a", "loja", "real"),
  ];
  const nota = (empresa_id: string | null, filial_id: string | null) => ({ empresa_id, filial_id });
  assert.equal(regimeDaNota(configs, nota("a", "loja")), "real");
  assert.equal(regimeDaNota(configs, nota("a", "outra-loja")), "simples");
  assert.equal(regimeDaNota(configs, nota("a", "sem-config")), "presumido");
  assert.equal(regimeDaNota(configs, nota("a", null)), "presumido");
  assert.equal(regimeDaNota(configs, nota("b", null)), "mei");
  assert.equal(regimeDaNota([cfg("a", "outra-loja", "simples")], nota("a", "loja")), null);
});
