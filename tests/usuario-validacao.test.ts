import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { errosDoFormulario, erroDaSenha } from "../src/lib/usuario-validacao.ts";

const valido = {
  nome: "Ana Souza",
  usuario: "ana.souza",
  email: "",
  senha: "12345678",
  perfis: ["vendedor"],
};

describe("validação do formulário de usuário", () => {
  it("cadastro completo não tem erros, e o e-mail é opcional", () => {
    assert.deepEqual(errosDoFormulario(valido, { novo: true }), {});
  });

  it("cadastro vazio aponta cada campo obrigatório", () => {
    const erros = errosDoFormulario(
      { nome: " ", usuario: "", email: "", senha: "", perfis: [] },
      { novo: true },
    );
    assert.deepEqual(Object.keys(erros), ["nome", "usuario", "senha", "perfis"]);
  });

  it("segue as regras do servidor: nome curto, usuário com espaço, e-mail torto, senha curta", () => {
    const erros = errosDoFormulario(
      { ...valido, nome: "Al", usuario: "ana souza", email: "ana@", senha: "1234567" },
      { novo: true },
    );
    assert.deepEqual(Object.keys(erros), ["nome", "usuario", "email", "senha"]);
  });

  it("na edição não há senha, e um nome curto já gravado continua aceito", () => {
    assert.deepEqual(errosDoFormulario({ ...valido, nome: "Al", senha: "" }, { novo: false }), {});
    assert.ok(errosDoFormulario({ ...valido, nome: "" }, { novo: false }).nome);
  });

  it("senha de redefinição tem o mesmo mínimo", () => {
    assert.ok(erroDaSenha("1234567"));
    assert.equal(erroDaSenha("12345678"), undefined);
  });
});
