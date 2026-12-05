import assert from "node:assert/strict";
import test from "node:test";
import { acoesPermitidas, chaveFavoritos, favoritosPermitidos } from "../src/lib/atalhos-menu.ts";

test("favoritos nunca tornam acessível uma tela ausente do menu", () => {
  assert.deepEqual(
    favoritosPermitidos(
      ["/produtos", "/usuarios", "/produtos"],
      [{ to: "/produtos", label: "Produtos" }],
    ),
    ["/produtos"],
  );
  assert.deepEqual(favoritosPermitidos("inválido", []), []);
});
test("favoritos são separados por usuário e empresa", () => {
  assert.notEqual(chaveFavoritos("a", "loja"), chaveFavoritos("b", "loja"));
  assert.notEqual(chaveFavoritos("a", "loja"), chaveFavoritos("a", "outra"));
});
test("ações respeitam menu e perfil de cadastro de pet", () => {
  const telas = [
    { to: "/pets", label: "Pets" },
    { to: "/produtos", label: "Produtos" },
  ];
  assert.deepEqual(acoesPermitidas(telas, ["veterinario"]), ["/produtos"]);
  assert.deepEqual(acoesPermitidas(telas, ["administrador"]), ["/produtos", "/pets"]);
  assert.deepEqual(acoesPermitidas([], ["administrador"]), []);
});
