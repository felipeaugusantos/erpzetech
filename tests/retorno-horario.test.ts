import assert from "node:assert/strict";
import test from "node:test";
import { instanteLembreteRetorno } from "../src/lib/retorno-horario.ts";
import { inicioProximaConsulta } from "../src/lib/proxima-consulta.ts";

const inicio = inicioProximaConsulta("2026-12-07", "10:00") ?? "";
test("retorno de segunda às 10h: aviso às 8h com duas horas de antecedência", () => {
  assert.equal(instanteLembreteRetorno(inicio, 120), "2026-12-07T11:00:00.000Z");
});
test("retorno às 10h: aviso às 8h30 com uma hora e meia de antecedência", () => {
  assert.equal(instanteLembreteRetorno(inicio, 90), "2026-12-07T11:30:00.000Z");
});
test("retorno às 10h: aviso às 9h com uma hora de antecedência", () => {
  assert.equal(instanteLembreteRetorno(inicio, 60), "2026-12-07T12:00:00.000Z");
});
test("aviso desligado ou antecedência inválida não produz envio", () => {
  assert.equal(instanteLembreteRetorno(inicio, 0), null);
  assert.equal(instanteLembreteRetorno(inicio, 30), null);
  assert.equal(instanteLembreteRetorno("inválido", 120), null);
});
