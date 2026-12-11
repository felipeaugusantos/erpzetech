import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularFormacao, formacaoVazia, normalizarFormacao } from "../src/lib/formacao-preco.ts";

const perto = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("descontos de compra são em cascata", () => {
  const f = formacaoVazia(100);
  f.descontos = [10, 10, 0, 0, 0, 0];
  perto(calcularFormacao(f).compraLiquida, 81);
});
test("custo tira créditos e soma IPI, frete e ST", () => {
  const f = formacaoVazia(100);
  f.icmsEntrada = 18;
  f.ipi = 5;
  f.frete = 2;
  f.freteValor = 3;
  f.st = 10;
  perto(calcularFormacao(f).custo, 102);
});
test("custo real soma boca de caixa e despesas sobre o custo", () => {
  const f = formacaoVazia(100);
  f.bocaCaixa = 2;
  f.despesas = 10;
  perto(calcularFormacao(f).custoReal, 112);
});
test("tabela aplica margem sobre o custo real e impostos sobre o preço", () => {
  const f = formacaoVazia(100);
  f.tabelas = [{ nome: "V", margem: 50, cbs: 10.4, ibs: 0.1, is: 0 }];
  const t = calcularFormacao(f).tabelas[0]!;
  perto(t.preco, 150);
  perto(t.valorCbs, 15.6);
  perto(t.comImpostos, 165.75);
});
test("não arredonda decimais", () => {
  const f = formacaoVazia(10.333);
  perto(calcularFormacao(f).custoReal, 10.333);
});
test("dados inválidos voltam ao padrão e limitam 7 tabelas", () => {
  const p = formacaoVazia(5);
  assert.equal(normalizarFormacao(null, p).precoCompra, 5);
  const r = normalizarFormacao({ precoCompra: "x", tabelas: Array(9).fill({ margem: 1 }) }, p);
  assert.equal(r.precoCompra, 5);
  assert.equal(r.tabelas.length, 7);
  assert.equal(r.tabelas[0]!.nome, "Tabela 1");
});
