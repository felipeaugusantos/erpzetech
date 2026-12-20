import assert from "node:assert/strict";
import test from "node:test";
import {
  situacaoLembrete,
  confirmacaoLembrete,
  periodoLembretes,
} from "../src/lib/lembretes-historico.ts";

test("enviados incluem aceitos, entregues e lidos, sem afirmar entrega do aceito", () => {
  for (const status of ["enviada", "entregue", "lida"])
    assert.equal(situacaoLembrete(status), "enviado");
  assert.notEqual(confirmacaoLembrete("enviada"), confirmacaoLembrete("entregue"));
});
test("não entregue corresponde a falha registrada, não à ausência de confirmação", () => {
  assert.equal(situacaoLembrete("falhou"), "nao_entregue");
  assert.notEqual(situacaoLembrete("enviada"), "nao_entregue");
});
test("cancelados continuam separados de pendentes", () => {
  assert.equal(situacaoLembrete("cancelada"), "cancelado");
  assert.equal(situacaoLembrete("na_fila"), "pendente");
  assert.equal(situacaoLembrete("enviando"), "pendente");
  assert.equal(situacaoLembrete("outro"), "desconhecido");
});
test("período de 30/11 cobre o dia inteiro de Brasília", () => {
  const periodo = periodoLembretes("2026-11-30", "2026-11-30");
  assert.equal(new Date(periodo.inicio ?? "").toISOString(), "2026-11-30T03:00:00.000Z");
  assert.equal(new Date(periodo.fim ?? "").toISOString(), "2026-12-01T02:59:59.999Z");
});
