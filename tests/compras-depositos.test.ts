import test from "node:test";
import assert from "node:assert/strict";
import { depositoDaCompra, CONSULTAS_APOS_RECEBIMENTO } from "../src/lib/compras-depositos.ts";

const depositos = [
  { id: "fabrica", ativo: true, filial_id: "filial-fabrica" },
  { id: "cozinha", ativo: true, filial_id: "filial-cozinha" },
  { id: "inativo", ativo: false, filial_id: "filial-fabrica" },
];
test("compra da fábrica preserva o depósito e sua filial", () => {
  assert.deepEqual(depositoDaCompra("fabrica", depositos), depositos[0]);
});
test("compra da cozinha preserva o depósito e sua filial", () => {
  assert.deepEqual(depositoDaCompra("cozinha", depositos), depositos[1]);
});
test("destino ausente ou inativo não redireciona entrada a outro depósito", () => {
  for (const id of ["", "outro", "inativo"]) assert.throws(() => depositoDaCompra(id, depositos));
});
test("recebimento atualiza saldo compartilhado, fábrica e cozinha", () => {
  for (const chave of ["estoque", "mf-estoque-fabrica", "restaurante"]) {
    assert.ok(CONSULTAS_APOS_RECEBIMENTO.some((c) => c === chave));
  }
});
