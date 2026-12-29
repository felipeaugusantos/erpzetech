import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  contatoAlteradoPeloRemetente,
  MAX_CAMPANHA,
  nomesPets,
  textoCampanha,
  validarCampanha,
} from "../src/lib/campanha-whatsapp.ts";

describe("campanha de WhatsApp", () => {
  it("aceita no máximo 10 tutores por envio", () => {
    assert.equal(MAX_CAMPANHA, 10);
    assert.equal(validarCampanha("Olá, {tutor}!", 10), null);
    assert.match(validarCampanha("Olá, {tutor}!", 11) ?? "", /no máximo 10/);
    assert.match(validarCampanha("Olá, {tutor}!", 0) ?? "", /ao menos um/);
  });
  it("personaliza tutor, pets e clínica", () => {
    assert.equal(
      textoCampanha(
        "Oi {tutor}, {pet} na {clinica}",
        { tutor: "Felipe Santos", pets: ["Thor", "Mel"] },
        "Vet Zé",
      ),
      "Oi Felipe, Thor e Mel na Vet Zé",
    );
    assert.equal(nomesPets([]), "seu pet");
    assert.equal(nomesPets(["A", "B", "C"]), "A, B e C");
  });
});

describe("campanha: telefone do tutor recém-alterado", () => {
  const agora = new Date("2027-01-10T12:00:00Z");
  it("quem trocou o telefone há menos de 24 horas não envia para esse tutor", () => {
    assert.equal(contatoAlteradoPeloRemetente("2027-01-10T09:00:00Z", "eu", "eu", agora), true);
    assert.equal(contatoAlteradoPeloRemetente("2027-01-09T12:00:01Z", "eu", "eu", agora), true);
  });
  it("libera depois de 24 horas, quando outra pessoa trocou ou quando não há registro", () => {
    assert.equal(contatoAlteradoPeloRemetente("2027-01-09T12:00:00Z", "eu", "eu", agora), false);
    assert.equal(contatoAlteradoPeloRemetente("2027-01-10T09:00:00Z", "outra", "eu", agora), false);
    assert.equal(contatoAlteradoPeloRemetente(null, null, "eu", agora), false);
  });
});
