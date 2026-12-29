import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { telefoneParaSalvar } from "../src/lib/usuario-edicao.ts";

describe("telefone na edição de usuário", () => {
  it("sem mexer no campo, não envia o telefone (o gravado fica como está)", () => {
    assert.equal(telefoneParaSalvar("(62) 99999-0000", "(62) 99999-0000"), undefined);
    assert.equal(telefoneParaSalvar("", ""), undefined);
  });

  it("alterado, envia o novo número", () => {
    assert.equal(telefoneParaSalvar("(62) 98888-0000", "(62) 99999-0000"), "(62) 98888-0000");
  });

  it("apagado de propósito, envia vazio", () => {
    assert.equal(telefoneParaSalvar("", "(62) 99999-0000"), "");
  });

  it("a tela carrega o telefone gravado e só envia pela regra acima", () => {
    const tela = readFileSync(
      new URL("../src/routes/_authenticated/usuarios.tsx", import.meta.url),
      "utf8",
    );
    assert.match(tela, /\.select\("[^"]*\btelefone\b[^"]*"\)/);
    assert.match(tela, /telefone: u\.telefone \?\? ""/);
    assert.match(tela, /telefoneParaSalvar\(editando!\.telefone, editando!\.telefoneCarregado\)/);
  });
});
