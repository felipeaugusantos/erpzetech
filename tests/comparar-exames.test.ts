import assert from "node:assert/strict";
import { test } from "node:test";
import { compararExames, datasDosExames } from "../src/lib/comparar-exames.ts";
import { valorDoResultado, type ExameClinico, type ResultadoExame } from "../src/lib/exames.ts";
const campo = {
  nome: "ALT",
  grupo: null,
  unidade: "U/L",
  forma: "numero",
  valor_num: 26.9,
  casas: 0,
} as ResultadoExame;
const exame = (id: string, dia: string, resultados = [campo]) =>
  ({
    id,
    nome: "Bioquímica",
    tipo: "laboratorial",
    situacao: "fechado",
    data_coleta: dia,
    resultados,
  }) as ExameClinico;
test("compara dia 18 e dia 30 preservando 26,9 sem arredondar", () => {
  const exames = [
    exame("18", "2026-11-18"),
    exame("30", "2026-11-30", [{ ...campo, valor_num: 30.5 }]),
  ];
  assert.deepEqual(datasDosExames(exames), ["2026-11-18", "2026-11-30"]);
  const [linha] = compararExames(exames, "2026-11-18", "2026-11-30");
  const a = linha?.esquerda[0]?.resultado;
  const b = linha?.direita[0]?.resultado;
  assert.ok(a && b);
  assert.equal(valorDoResultado(a), "26,9");
  assert.equal(valorDoResultado(b), "30,5");
});
test("não mistura unidades e conserva campos ausentes", () => {
  const linhas = compararExames(
    [exame("a", "2026-11-18"), exame("b", "2026-11-30", [{ ...campo, unidade: "mg/dL" }])],
    "2026-11-18",
    "2026-11-30",
  );
  assert.equal(linhas.length, 2);
  assert.ok(linhas.every((l) => l.esquerda.length + l.direita.length === 1));
});
test("mantém resultados repetidos sem escolher um e exclui cancelados", () => {
  const exames = [
    exame("a", "2026-11-18"),
    exame("b", "2026-11-18"),
    { ...exame("c", "2026-11-30"), situacao: "cancelado" as const },
  ];
  assert.deepEqual(datasDosExames(exames), ["2026-11-18"]);
  const [linha] = compararExames(exames, "2026-11-18", "2026-11-30");
  assert.deepEqual(
    linha?.esquerda.map((v) => v.exameId),
    ["a", "b"],
  );
  assert.deepEqual(linha?.direita, []);
});
