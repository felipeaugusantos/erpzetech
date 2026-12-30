import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  erroDoRecebimento,
  erroDoSinal,
  recebidoNoCaixa,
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

describe("pedido não é cobrado duas vezes", () => {
  it("recebimento à vista sem parcela conta como recebido e sai do valor a parcelar", () => {
    const caixa = recebidoNoCaixa([{ tipo: "recebimento", valor: 40 }]);
    const r = resumoFinanceiroPedido(
      105,
      [{ valor: 30, valor_recebido: 30, situacao: "pago", sinal: true }],
      caixa,
    );
    assert.equal(r.recebido, 70);
    assert.equal(r.aParcelar, 35);
    assert.equal(r.saldo, 35);
  });

  it("venda de balcão paga no caixa não deixa nada a cobrar", () => {
    const r = resumoFinanceiroPedido(105, [], recebidoNoCaixa([{ tipo: "venda", valor: 105 }]));
    assert.equal(r.aParcelar, 0);
    assert.equal(r.saldo, 0);
  });

  it("saída do caixa (cancelamento) devolve o saldo do pedido", () => {
    const caixa = recebidoNoCaixa([
      { tipo: "venda", valor: 105 },
      { tipo: "saida", valor: 105 },
    ]);
    assert.equal(caixa, 0);
    assert.equal(resumoFinanceiroPedido(105, [], caixa).saldo, 105);
  });

  it("com parcelas geradas, só o que está em aberto nelas pode ser recebido", () => {
    const r = resumoFinanceiroPedido(105, [
      { valor: 30, valor_recebido: 30, situacao: "pago", sinal: true },
      { valor: 37.5, valor_recebido: 37.5, situacao: "pago" },
      { valor: 37.5, valor_recebido: 10, situacao: "parcial" },
      { valor: 50, valor_recebido: 0, situacao: "cancelado" },
    ]);
    assert.equal(r.saldo, 27.5);
  });

  it("recebimento à vista acima do que falta é recusado; a prazo não depende do valor", () => {
    assert.match(erroDoRecebimento("80,00", 75, "dinheiro", 1) ?? "", /passa do que falta/);
    assert.equal(erroDoRecebimento("75,00", 75, "pix", 1), null);
    assert.match(erroDoRecebimento("10", 0, "pix", 1) ?? "", /todo recebido/);
    assert.equal(erroDoRecebimento("105", 75, "boleto", 3), null);
    assert.match(erroDoRecebimento("", 75, "pix", 1) ?? "", /Informe o valor/);
  });
});
