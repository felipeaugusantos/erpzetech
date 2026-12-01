import { test } from "node:test";
import assert from "node:assert/strict";
import { saldoAcerto } from "../src/lib/entregadores.ts";

test("loja paga diária + corridas quando o entregador não recebeu dinheiro", () => {
  assert.equal(saldoAcerto({ total_a_pagar: 60 + 3 * 5, dinheiro_recebido: 0 }), 75);
});

test("entregador devolve ao caixa quando recebeu mais dinheiro do que tem a receber", () => {
  assert.equal(saldoAcerto({ total_a_pagar: 75, dinheiro_recebido: 120.5 }), -45.5);
});

test("preserva centavos", () => {
  assert.equal(saldoAcerto({ total_a_pagar: 10.1, dinheiro_recebido: 0.2 }), 9.9);
});
