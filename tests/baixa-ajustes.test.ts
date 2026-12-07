import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularBaixa, centavosBaixa, formaBancaria } from "../src/lib/baixa-ajustes.ts";
const base = { principal: "100", juros: "0", multa: "0", desconto: "0" };
test("juros aumentam o líquido sem aumentar o principal quitado", () => {
  assert.deepEqual(calcularBaixa({ ...base, juros: "2,35" }, 100), {
    principal: 100,
    juros: 2.35,
    multa: 0,
    desconto: 0,
    liquido: 102.35,
  });
});
test("multa aumenta o líquido", () =>
  assert.equal(calcularBaixa({ ...base, multa: "3" }, 100).liquido, 103));
test("desconto reduz o dinheiro movimentado, mas quita o principal", () => {
  const r = calcularBaixa({ ...base, desconto: "10" }, 100);
  assert.equal(r.principal, 100);
  assert.equal(r.liquido, 90);
});
test("baixa parcial mantém limite no principal e aceita encargos", () => {
  assert.equal(calcularBaixa({ ...base, principal: "50", juros: "5" }, 100).liquido, 55);
  assert.throws(() => calcularBaixa(base, 99));
});
test("conciliação exige valor líquido igual à linha, entrada ou saída", () => {
  assert.equal(
    calcularBaixa({ ...base, juros: "2", multa: "3", desconto: "10" }, 100, -95).liquido,
    95,
  );
  assert.throws(() => calcularBaixa(base, 100, 99));
});
test("recusa desconto maior que principal, líquido zero e valores negativos", () => {
  assert.throws(() => calcularBaixa({ ...base, desconto: "101" }, 100));
  assert.throws(() => calcularBaixa({ ...base, desconto: "100" }, 100));
  assert.throws(() => centavosBaixa("-1"));
});
test("cálculo em centavos preserva 0,10 + 0,20", () =>
  assert.equal(calcularBaixa({ ...base, principal: "0,10", juros: "0,20" }, 1).liquido, 0.3));
test("não aceita excesso de decimais nem números malformados", () => {
  for (const t of ["1.234", "abc", "NaN", "Infinity", "1,2,3"])
    assert.throws(() => centavosBaixa(t));
});
test("somente formas bancárias geram seleção de conta", () => {
  assert.equal(formaBancaria("pix"), true);
  assert.equal(formaBancaria("dinheiro"), false);
  assert.equal(formaBancaria("crediario"), false);
});
