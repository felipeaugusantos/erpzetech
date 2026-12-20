import { test } from "node:test";
import assert from "node:assert/strict";
import { duracao, lerPainel, limitesDoPeriodo, resumoDoPainel } from "../src/lib/nfe-painel.ts";

test("resumo do painel separa as situações e mede a taxa só sobre o que a Receita respondeu", () => {
  const p = lerPainel({
    situacoes: [
      { situacao: "autorizada", qtd: 3, valor: 300 },
      { situacao: "rejeitada", qtd: 1, valor: 50 },
      { situacao: "transmitida", qtd: 2, valor: 20 },
      { situacao: "pronta", qtd: 1, valor: 10 },
      { situacao: "rascunho", qtd: 4, valor: 40 },
      { situacao: "cancelada", qtd: 1, valor: 0 },
    ],
    segundos_autorizacao: 7,
  });
  const r = resumoDoPainel(p);
  assert.equal(r.total, 12);
  assert.equal(r.autorizadas, 3);
  assert.equal(r.valorAutorizado, 300);
  assert.equal(r.aguardando, 2);
  assert.equal(r.aTransmitir, 5);
  assert.equal(r.canceladas, 1);
  assert.equal(r.taxaAutorizacao, 75);
  assert.equal(p.segundosAutorizacao, 7);
});

test("sem resposta da Receita não há taxa, e resposta vazia do banco não quebra", () => {
  const r = resumoDoPainel(lerPainel(null));
  assert.equal(r.total, 0);
  assert.equal(r.taxaAutorizacao, null);
  assert.equal(lerPainel({}).segundosAutorizacao, null);
});

test("tempo médio e limites do período em horário de Brasília", () => {
  assert.equal(duracao(null), "—");
  assert.equal(duracao(8), "8 s");
  assert.equal(duracao(125), "2 min 05 s");
  assert.equal(duracao(4320), "1 h 12 min");
  assert.deepEqual(limitesDoPeriodo("2026-12-01", "2026-12-31"), {
    inicio: "2026-12-01T00:00:00-03:00",
    fim: "2027-01-01T00:00:00-03:00",
  });
});
