import { test } from "node:test";
import assert from "node:assert/strict";
import { descricaoPagamento } from "../src/lib/nfe-pagamento.ts";

test("meio 99 (outros) sempre leva descrição, senão a Sefaz rejeita (441)", () => {
  assert.equal(descricaoPagamento("99", null), "Outros");
  assert.equal(descricaoPagamento("99", "vale_presente"), "vale presente");
});

test("os demais meios não levam descrição", () => {
  assert.equal(descricaoPagamento("17", "pix"), undefined);
  assert.equal(descricaoPagamento("01", "dinheiro"), undefined);
});
