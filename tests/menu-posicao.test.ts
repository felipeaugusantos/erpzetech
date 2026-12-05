import assert from "node:assert/strict";
import test from "node:test";
import { posicaoMenuEmpresa } from "../src/lib/menu-posicao.ts";

test("empresa escolhe menu superior ou lateral independentemente das outras", () => {
  assert.equal(posicaoMenuEmpresa({ posicao_menu: "superior" }), "superior");
  assert.equal(posicaoMenuEmpresa({ posicao_menu: "lateral" }), "lateral");
});

test("sem escolha válida a empresa conserva o menu lateral", () => {
  for (const empresa of [null, undefined, {}, { posicao_menu: null }, { posicao_menu: "outro" }]) {
    assert.equal(posicaoMenuEmpresa(empresa), "lateral");
  }
});
