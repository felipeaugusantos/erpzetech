import { test } from "node:test";
import assert from "node:assert/strict";
import { camadaDoProduto } from "../src/lib/manufatura.ts";
import { custoExtraDoPrato } from "../src/lib/ficha-tecnica.ts";

const produzidos = new Set(["bolo", "massa"]);
const insumos = new Set(["farinha", "massa"]);

test("produto com lista de materiais é produto pronto", () => {
  assert.equal(camadaDoProduto("bolo", produzidos, insumos), "produto_pronto");
});
test("produto que só é insumo é matéria-prima", () => {
  assert.equal(camadaDoProduto("farinha", produzidos, insumos), "materia_prima");
});
test("intermediário produzido conta como produto pronto", () => {
  assert.equal(camadaDoProduto("massa", produzidos, insumos), "produto_pronto");
});
test("produto fora das listas fica fora do painel", () => {
  assert.equal(camadaDoProduto("caneta", produzidos, insumos), null);
});
test("custo extra do prato soma embalagem, gás e mão de obra com centavos", () => {
  assert.equal(
    custoExtraDoPrato({ custo_embalagem: 1.1, custo_gas: 0.35, custo_mao_obra: 2 }),
    3.45,
  );
  assert.equal(custoExtraDoPrato({}), 0);
});
