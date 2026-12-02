import assert from "node:assert/strict";
import { test } from "node:test";
import { erroDaRaca, podeCadastrarRaca, racasSelecionaveis } from "../src/lib/pet-racas.ts";
import { itemPetVisivel } from "../src/lib/ramo-clinica.ts";

test("a seleção do cão usa apenas raças ativas da espécie selecionada", () => {
  const racas = [
    { id: "1", nome: "Poodle", especie: "cao", ativo: true },
    { id: "2", nome: "Siamês", especie: "gato", ativo: true },
    { id: "3", nome: "Boxer", especie: "cao", ativo: false },
  ];
  assert.deepEqual(
    racasSelecionaveis(racas, "cao").map((r) => r.nome),
    ["Poodle"],
  );
  assert.deepEqual(
    racasSelecionaveis(racas).map((r) => r.nome),
    ["Poodle", "Siamês"],
  );
});
test("quem cadastra animais ou preços pode cadastrar raça sem sair do formulário", () => {
  for (const role of ["administrador", "gestor", "vendedor", "caixa", "veterinario"])
    assert.equal(podeCadastrarRaca([role]), true);
  for (const role of ["garcom", "cozinha", "motorista", "contador", "profissional"])
    assert.equal(podeCadastrarRaca([role]), false);
});
test("raças aceitam as espécies do cadastro de animais e recusam nome vazio", () => {
  assert.equal(erroDaRaca(" Poodle ", "cao"), null);
  assert.equal(erroDaRaca("Siamês", "gato"), null);
  assert.equal(erroDaRaca("Coelho anão", "outro"), null);
  assert.ok(erroDaRaca(" ", "cao"));
  assert.ok(erroDaRaca("Poodle", "inexistente"));
});
test("cadastro de raças disponível para clínica sem pet shop e para pet shop", () => {
  assert.equal(itemPetVisivel("/pet-racas", false), true);
  assert.equal(itemPetVisivel("/pet-racas", true), true);
});
