import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  erroDoSinal,
  resumoFinanceiroPedido,
  valorDigitado,
  valorDoAtalhoSinal,
} from "../src/lib/pedido-sinal.ts";

describe("sinal do pedido", () => {
  it("o sinal recebido reduz o saldo e o valor a parcelar", () => {
    const r = resumoFinanceiroPedido(1000, [
      { valor: 300, valor_recebido: 300, situacao: "pago", sinal: true },
    ]);
    assert.equal(r.sinalRecebido, 300);
    assert.equal(r.saldo, 700);
    assert.equal(r.aParcelar, 700);
    assert.equal(r.temParcelas, false);
  });

  it("sinal cancelado não conta", () => {
    const r = resumoFinanceiroPedido(1000, [
      { valor: 300, valor_recebido: 0, situacao: "cancelado", sinal: true },
    ]);
    assert.equal(r.sinal, 0);
    assert.equal(r.saldo, 1000);
    assert.equal(r.aParcelar, 1000);
  });

  it("parcelas geradas depois do sinal somam com ele o total do pedido", () => {
    const r = resumoFinanceiroPedido(1000, [
      { valor: 300, valor_recebido: 300, situacao: "pago", sinal: true },
      { valor: 350, valor_recebido: 350, situacao: "pago", sinal: false },
      { valor: 350, valor_recebido: 0, situacao: "aberto" },
    ]);
    assert.equal(r.recebido, 650);
    assert.equal(r.saldo, 350);
    assert.equal(r.temParcelas, true);
  });

  it("atalho de 50% respeita o que ainda cabe de sinal", () => {
    assert.equal(valorDoAtalhoSinal(1000, 50, 1000), 500);
    assert.equal(valorDoAtalhoSinal(1000, 50, 200), 200);
    assert.equal(valorDoAtalhoSinal(99.99, 30, 99.99), 30);
  });

  it("recusa sinal acima do saldo, zerado ou a prazo", () => {
    assert.equal(erroDoSinal("300,00", 700, "pix"), null);
    assert.match(erroDoSinal("700,01", 700, "pix") ?? "", /não pode passar/);
    assert.match(erroDoSinal("0", 700, "pix") ?? "", /Informe o valor/);
    assert.match(erroDoSinal("100", 700, "boleto") ?? "", /à vista/);
    assert.equal(valorDigitado("1.500,50"), 1500.5);
  });
});
