import assert from "node:assert/strict";
import test from "node:test";
import {
  exigirOperadorShopee,
  liberacaoShopeeSchema,
  podeGerenciarShopee,
  preferenciasShopeeSchema,
  shopeeLiberada,
} from "../src/lib/shopee.ts";
import { ehEmpresaPet, ehEmpresaSoClinica } from "../src/lib/ramo-clinica.ts";

test("Shopee é adicional explícito, não incluído nos módulos atuais", () => {
  assert.equal(shopeeLiberada(["clinica", "petshop", "obras", "manufatura"]), false);
  assert.equal(shopeeLiberada(["shopee"]), true);
});
test("ausência e revogação da liberação bloqueiam o adicional", () => {
  assert.equal(shopeeLiberada(undefined), false);
  assert.equal(shopeeLiberada(null), false);
  assert.equal(shopeeLiberada([]), false);
});
test("só administrador e gestor gerenciam a Shopee da empresa", () => {
  assert.equal(podeGerenciarShopee(["administrador"]), true);
  assert.equal(podeGerenciarShopee(["gestor"]), true);
  for (const role of ["vendedor", "caixa", "veterinario", "contador", "comprador"])
    assert.equal(podeGerenciarShopee([role]), false);
});
test("liberação pela equipe exige verificação positiva e sem erro", () => {
  assert.doesNotThrow(() => exigirOperadorShopee(true, null));
  for (const resultado of [false, null, undefined, "true"])
    assert.throws(() => exigirOperadorShopee(resultado, null));
  assert.throws(() => exigirOperadorShopee(true, new Error("falhou")));
});
test("preferências não aceitam conexão, preço nem empresa escolhida pelo cliente", () => {
  assert.equal(preferenciasShopeeSchema.safeParse({ estoque: true, pedidos: false }).success, true);
  assert.equal(
    preferenciasShopeeSchema.safeParse({ estoque: true, pedidos: false, conectado: true }).success,
    false,
  );
  assert.equal(
    preferenciasShopeeSchema.safeParse({ estoque: true, pedidos: false, valor: 99 }).success,
    false,
  );
  assert.equal(
    preferenciasShopeeSchema.safeParse({
      estoque: true,
      pedidos: false,
      empresaId: "11111111-1111-1111-1111-111111111111",
    }).success,
    false,
  );
});
test("liberação valida empresa e escolha booleana", () => {
  assert.equal(
    liberacaoShopeeSchema.safeParse({
      empresaId: "11111111-1111-1111-1111-111111111111",
      liberado: true,
    }).success,
    true,
  );
  assert.equal(
    liberacaoShopeeSchema.safeParse({ empresaId: "invalido", liberado: true }).success,
    false,
  );
  assert.equal(
    liberacaoShopeeSchema.safeParse({
      empresaId: "11111111-1111-1111-1111-111111111111",
      liberado: "sim",
    }).success,
    false,
  );
});
test("contratar Shopee não muda o painel pet nem o contrato só clínica", () => {
  const empresa = {
    ramo_atividade: "clinica",
    modulos_liberados: ["clinica", "sem_petshop", "shopee"],
  };
  assert.equal(ehEmpresaSoClinica(empresa), true);
  assert.equal(ehEmpresaPet(empresa), true);
  assert.equal(ehEmpresaPet({ modulos_liberados: ["petshop", "shopee"] }), true);
});
