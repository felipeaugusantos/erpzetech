import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calcularLote,
  vencimentoRecorrente,
  validarDocumentoFinanceiro,
} from "../src/lib/financeiro-fase2.ts";
const titulos = [
  { id: "a", saldo: 100, descricao: "Despesa", numero: 1 },
  { id: "b", saldo: 200, descricao: "Compra", numero: 2 },
];
const ajustes = {
  a: { principal: "100", juros: "2", multa: "3", desconto: "10" },
  b: { principal: "200", juros: "0", multa: "0", desconto: "0" },
};
test("baixa em lote preserva principal e soma líquido por título", () => {
  const r = calcularLote(titulos, ajustes);
  assert.equal(r.total, 295);
  assert.equal(r.itens[0]?.principal, 100);
  assert.equal(r.itens[0]?.liquido, 95);
});
test("não aceita títulos repetidos no lote", () => {
  const primeiro = titulos[0];
  assert.ok(primeiro);
  assert.throws(() => calcularLote([primeiro, primeiro], ajustes));
});
test("recusa o lote se um principal ultrapassar o saldo", () =>
  assert.throws(() =>
    calcularLote(titulos, { ...ajustes, b: { ...ajustes.b, principal: "201" } }),
  ));
test("recorrência mensal preserva dia 31 após fevereiro", () => {
  assert.equal(vencimentoRecorrente("2027-01-31", 2), "2027-02-28");
  assert.equal(vencimentoRecorrente("2027-01-31", 3), "2027-03-31");
});
test("recorrência contempla fevereiro bissexto", () =>
  assert.equal(vencimentoRecorrente("2028-01-31", 2), "2028-02-29"));
test("comprovante aceita PDF e imagens, mas não conteúdo ativo", () => {
  validarDocumentoFinanceiro({ size: 200, type: "application/pdf" });
  assert.throws(() => validarDocumentoFinanceiro({ size: 200, type: "text/html" }));
});
test("documentos respeitam limite de 10 MB e recusam vazio", () => {
  validarDocumentoFinanceiro({ size: 10 * 1024 * 1024, type: "image/png" });
  assert.throws(() =>
    validarDocumentoFinanceiro({ size: 10 * 1024 * 1024 + 1, type: "image/png" }),
  );
  assert.throws(() => validarDocumentoFinanceiro({ size: 0, type: "application/pdf" }));
});
