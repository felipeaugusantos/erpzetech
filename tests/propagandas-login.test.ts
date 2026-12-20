import assert from "node:assert/strict";
import { test } from "node:test";
import {
  primeiroDiaDoMes,
  propagandasNoAr,
  situacaoDaPropaganda,
  taxaDeCliques,
} from "../src/lib/propagandas-login.ts";

test("anúncio só fica no ar entre a data de início e a de fim, contando as duas", () => {
  const p = { ativo: true, inicio: "2026-12-10", fim: "2026-12-20" };
  assert.equal(situacaoDaPropaganda(p, "2026-12-09"), "agendada");
  assert.equal(situacaoDaPropaganda(p, "2026-12-10"), "no_ar");
  assert.equal(situacaoDaPropaganda(p, "2026-12-20"), "no_ar");
  assert.equal(situacaoDaPropaganda(p, "2026-12-21"), "encerrada");
});

test("sem data de fim o anúncio continua no ar; desligado nunca aparece", () => {
  assert.equal(
    situacaoDaPropaganda({ ativo: true, inicio: "2026-01-01", fim: null }, "2030-01-01"),
    "no_ar",
  );
  assert.equal(
    situacaoDaPropaganda({ ativo: false, inicio: "2026-01-01", fim: null }, "2026-06-01"),
    "desligada",
  );
});

test("rodízio traz só os anúncios no ar, na ordem cadastrada", () => {
  const base = { ativo: true, inicio: "2026-12-01", fim: null, created_at: "2026-12-01T10:00:00Z" };
  const lista = [
    { ...base, id: "c", ordem: 3 },
    { ...base, id: "a", ordem: 1 },
    { ...base, id: "fora", ordem: 0, fim: "2026-12-05" },
    { ...base, id: "b", ordem: 1, created_at: "2026-12-02T10:00:00Z" },
    { ...base, id: "off", ordem: 0, ativo: false },
  ];
  assert.deepEqual(
    propagandasNoAr(lista, "2026-12-17").map((p) => p.id),
    ["a", "b", "c"],
  );
});

test("taxa de cliques é cliques a cada 100 exibições; sem exibição não há taxa", () => {
  assert.equal(taxaDeCliques(200, 5), 2.5);
  assert.equal(taxaDeCliques(3, 1), 33.3);
  assert.equal(taxaDeCliques(0, 0), null);
});

test("o período padrão da contagem começa no primeiro dia do mês", () => {
  assert.equal(primeiroDiaDoMes("2026-12-19"), "2026-12-01");
});
