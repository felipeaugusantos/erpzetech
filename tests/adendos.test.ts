import assert from "node:assert/strict";
import { test } from "node:test";
import { erroEdicaoAdendo, podeEditarAdendo } from "../src/lib/adendos.ts";

test("somente o veterinário autor pode editar o adendo", () => {
  assert.equal(podeEditarAdendo("vet-a", "vet-a"), true);
  assert.equal(podeEditarAdendo("vet-a", "vet-b"), false);
  assert.equal(podeEditarAdendo(undefined, undefined), false);
});
test("edição recusa texto vazio", () => {
  assert.ok(erroEdicaoAdendo("   ", "consulta"));
  assert.ok(erroEdicaoAdendo("\n", "exame"));
  assert.equal(erroEdicaoAdendo("Texto corrigido", "consulta"), null);
});
test("edição mantém os limites existentes de consulta e exame", () => {
  assert.equal(erroEdicaoAdendo("x".repeat(8000), "consulta"), null);
  assert.ok(erroEdicaoAdendo("x".repeat(8001), "consulta"));
  assert.equal(erroEdicaoAdendo("x".repeat(4000), "exame"), null);
  assert.ok(erroEdicaoAdendo("x".repeat(4001), "exame"));
});
