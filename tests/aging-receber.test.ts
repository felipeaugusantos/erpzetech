import { test } from "node:test";
import assert from "node:assert/strict";
import {
  diasAtraso,
  faixaDoAtraso,
  montarAging,
  telefoneWhatsApp,
  mensagemCobranca,
} from "../src/lib/aging-receber.ts";

test("faixas de atraso", () => {
  assert.equal(diasAtraso("2026-11-30", "2026-12-07"), 7);
  assert.equal(faixaDoAtraso(0), "a_vencer");
  assert.equal(faixaDoAtraso(30), "1_30");
  assert.equal(faixaDoAtraso(31), "31_60");
  assert.equal(faixaDoAtraso(90), "61_90");
  assert.equal(faixaDoAtraso(91), "90_mais");
});

test("aging soma só saldo de títulos abertos", () => {
  const r = montarAging(
    [
      { situacao: "aberto", vencimento: "2026-12-01", saldo: 100 },
      { situacao: "parcial", vencimento: "2026-12-02", saldo: 50.5 },
      { situacao: "pago", vencimento: "2026-12-01", saldo: 0 },
      { situacao: "cancelado", vencimento: "2026-01-01", saldo: 999 },
      { situacao: "aberto", vencimento: "2026-08-01", saldo: 10 },
    ],
    "2026-12-07",
  );
  assert.deepEqual(r["1_30"], { total: 150.5, qtd: 2 });
  assert.deepEqual(r["90_mais"], { total: 10, qtd: 1 });
  assert.equal(r["31_60"].qtd, 0);
});

test("telefone para WhatsApp", () => {
  assert.equal(telefoneWhatsApp("(16) 98854-7561"), "5516988547561");
  assert.equal(telefoneWhatsApp("5516988547561"), "5516988547561");
  assert.equal(telefoneWhatsApp("123"), null);
  assert.equal(telefoneWhatsApp(null), null);
});

test("mensagem cita atraso", () => {
  assert.match(
    mensagemCobranca({
      cliente: "Ana Souza",
      valor: "R$ 10,00",
      vencimento: "01/12/2026",
      descricao: "Venda",
      dias: 1,
    }),
    /Olá, Ana!.*1 dia em atraso/,
  );
});
