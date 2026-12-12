import assert from "node:assert/strict";
import { test } from "node:test";
import {
  receitaControlada,
  viasDoDocumento,
  faltaControleReceita,
  numeroDoDocumento,
} from "../src/lib/documentos-clinica.ts";

test("controlados geram duas vias, receita comum apenas uma", () => {
  assert.deepEqual(viasDoDocumento({ controlado: true }), [1, 2]);
  assert.deepEqual(viasDoDocumento({ itens: [{ controlado: true }] }), [1, 2]);
  assert.deepEqual(viasDoDocumento({ controlado: false }), [1]);
});
test("indicação de controlado é explícita, nunca inferida pelo medicamento", () => {
  assert.equal(receitaControlada({ itens: [{ controlado: false }] }), false);
  assert.equal(receitaControlada({ controlado: true }), true);
  assert.equal(receitaControlada({}), false);
});
test("controlado requer registro MAPA do veterinário", () => {
  assert.deepEqual(faltaControleReceita("", [], "", ""), ["o registro MAPA do veterinário"]);
  assert.deepEqual(faltaControleReceita("MAPA-123", [], "", ""), []);
});
test("quantidade é obrigatória para cada medicamento do controlado", () => {
  assert.deepEqual(
    faltaControleReceita("123", [{ medicamento: "Teste", posologia: "Teste" }], "", ""),
    ["a quantidade de cada medicamento"],
  );
  assert.deepEqual(
    faltaControleReceita(
      "123",
      [{ medicamento: "Teste", posologia: "Teste", quantidade: "1 frasco (um frasco)" }],
      "",
      "",
    ),
    [],
  );
});
test("referência de notificação exige número e órgão juntos sem gerar número oficial", () => {
  assert.deepEqual(faltaControleReceita("123", [], "ABC-42", ""), [
    "número e órgão da notificação juntos",
  ]);
  assert.deepEqual(faltaControleReceita("123", [], "", "MAPA/SIPEAGRO"), [
    "número e órgão da notificação juntos",
  ]);
  assert.deepEqual(faltaControleReceita("123", [], "ABC-42", "MAPA/SIPEAGRO"), []);
  assert.equal(numeroDoDocumento({ numero: 1, ano: 2026 }), "00001/2026");
});
