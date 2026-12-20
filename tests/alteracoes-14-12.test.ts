import assert from "node:assert/strict";
import { test } from "node:test";
import {
  numeroDoDocumento,
  viasDoDocumento,
  destinoVia,
  enderecoDoTutor,
  receitaControlada,
} from "../src/lib/documentos-clinica.ts";

const tutor = {
  endereco: "Rua das Flores",
  numero: "120",
  complemento: "Casa 2",
  bairro: "Centro",
  cidade: "Ribeirão Preto",
  estado: "SP",
  cep: "14000000",
} as never;

test("receita traz endereço completo do tutor", () => {
  const e = enderecoDoTutor(tutor);
  for (const parte of [
    "Rua das Flores, 120",
    "Casa 2",
    "Centro",
    "Ribeirão Preto/SP",
    "CEP 14000000",
  ])
    assert.ok(e.includes(parte), parte);
});
test("numeração anual começa em 00001 e acompanha o ano", () => {
  assert.equal(numeroDoDocumento({ numero: 1, ano: 2026 }), "00001/2026");
  assert.equal(numeroDoDocumento({ numero: 38, ano: 2026 }), "00038/2026");
  assert.equal(numeroDoDocumento({ numero: 1, ano: 2027 }), "00001/2027");
});
test("controlada tem 2 vias, magistral 3, comum 1", () => {
  assert.deepEqual(viasDoDocumento({ controlado: true }), [1, 2]);
  assert.deepEqual(
    viasDoDocumento({ controlado: true, modalidade_receita: "magistral" }),
    [1, 2, 3],
  );
  assert.deepEqual(viasDoDocumento({ controlado: false }), [1]);
  assert.equal(receitaControlada({}), false);
});
test("vias magistrais têm destino de cada via", () => {
  const m = { modalidade_receita: "magistral" };
  assert.equal(destinoVia(m, 1), "Proprietário do animal");
  assert.equal(destinoVia(m, 2), "Estabelecimento manipulador");
  assert.match(destinoVia(m, 3), /2 anos/);
});
