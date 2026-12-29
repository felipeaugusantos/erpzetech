import assert from "node:assert/strict";
import { test } from "node:test";

import { enviarManifestacao } from "../src/lib/manifestacao-envio.ts";
import type { ResultadoEvento } from "../src/lib/manifestacao-sefaz.ts";

const ok: ResultadoEvento = {
  status: "registrado",
  cStat: "135",
  mensagem: "Evento registrado",
  protocolo: "8912",
};

function cenario(extra: Partial<Parameters<typeof enviarManifestacao>[0]> = {}) {
  const passos: string[] = [];
  const concluidos: unknown[] = [];
  const d = {
    nota: async () => ({ cancelada: false }),
    registrar: async () => (passos.push("registrar"), "linha-1"),
    enviar: async () => (passos.push("enviar"), ok),
    concluir: async (id: string, patch: unknown) => {
      passos.push("concluir");
      concluidos.push([id, patch]);
    },
    ...extra,
  };
  return { d, passos, concluidos };
}

test("chave que não é das notas recebidas, ou cancelada, não é enviada", async () => {
  for (const nota of [async () => null, async () => ({ cancelada: true })]) {
    const c = cenario({ nota });
    await assert.rejects(() => enviarManifestacao(c.d), /notas recebidas|cancelada/);
    assert.deepEqual(c.passos, []);
  }
});

test("registra antes de enviar e conclui com o resultado", async () => {
  const c = cenario();
  const r = await enviarManifestacao(c.d);
  assert.deepEqual(c.passos, ["registrar", "enviar", "concluir"]);
  assert.deepEqual(c.concluidos, [
    ["linha-1", { status: "registrado", protocolo: "8912", mensagem: "Evento registrado" }],
  ]);
  assert.equal(r.status, "registrado");
  assert.equal(r.registroLocalFalhou, null);
});

test("rejeição grava rejeitado com o motivo", async () => {
  const c = cenario({
    enviar: async () => ({
      status: "rejeitado",
      cStat: "596",
      mensagem: "fora do prazo",
      protocolo: null,
    }),
  });
  assert.equal((await enviarManifestacao(c.d)).status, "rejeitado");
  assert.deepEqual(c.concluidos, [
    ["linha-1", { status: "rejeitado", protocolo: null, mensagem: "fora do prazo" }],
  ]);
});

test("sem resposta fica pendente e o erro chega à pessoa; sem registro não envia", async () => {
  const semResposta = cenario({
    enviar: async () => {
      throw new Error("sem resposta");
    },
  });
  await assert.rejects(() => enviarManifestacao(semResposta.d), /sem resposta/);
  assert.deepEqual(semResposta.concluidos, []);
  const semRegistro = cenario({
    registrar: async () => {
      throw new Error("banco fora");
    },
  });
  await assert.rejects(() => enviarManifestacao(semRegistro.d), /banco fora/);
  assert.deepEqual(semRegistro.passos, []);
});

test("falha ao gravar o resultado avisa sem esconder que a Sefaz recebeu", async () => {
  const c = cenario({
    concluir: async () => {
      throw new Error("banco fora");
    },
  });
  const r = await enviarManifestacao(c.d);
  assert.equal(r.status, "registrado");
  assert.equal(r.registroLocalFalhou, "banco fora");
});
