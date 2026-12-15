import assert from "node:assert/strict";
import { test } from "node:test";
import { ieDoEmitente, mensagemDeErro } from "../src/lib/acbr.server.ts";

test("inscrição estadual do emitente vai só com números ou ISENTO", () => {
  assert.equal(ieDoEmitente("Isento"), "ISENTO");
  assert.equal(ieDoEmitente(" ISENTA "), "ISENTO");
  assert.equal(ieDoEmitente("123.456.789.110"), "123456789110");
  assert.equal(ieDoEmitente(""), null);
  assert.equal(ieDoEmitente(null), null);
  assert.equal(ieDoEmitente("não tem"), null);
});

test("recusa do emissor mostra o campo recusado, não só o código 400", () => {
  const resposta = {
    error: {
      code: "ValidationFailed",
      message: "Validation failed: O campo 'infNFe.emit.IE' não corresponde ao formato esperado",
      errors: [
        {
          code: "InvalidFormat",
          message: "O campo 'infNFe.emit.IE' não corresponde ao formato esperado",
        },
      ],
    },
  };
  assert.equal(
    mensagemDeErro(resposta, 400),
    "O campo 'infNFe.emit.IE' não corresponde ao formato esperado",
  );
  assert.equal(mensagemDeErro({}, 400), "O emissor fiscal recusou a requisição (400).");
  assert.equal(mensagemDeErro({ mensagem: "Falhou" }, 500), "Falhou");
});
