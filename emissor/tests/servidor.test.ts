import assert from "node:assert/strict";

type Retorno = Record<string, unknown> & {
  status?: string;
  chave: string;
  id?: string;
  autorizacao: Record<string, unknown>;
};
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { MotorSimulado } from "../src/motor-simulado.ts";
import { criarServidor } from "../src/servidor.ts";
import { payloadAmostra } from "./amostra.ts";

const motor = new MotorSimulado();
const guardados: string[] = [];
const servidor = criarServidor({
  motor,
  token: "segredo-de-teste",
  ambientesPermitidos: ["homologacao"],
  guardar: (chave, tipo) => guardados.push(`${chave}-${tipo}`),
});
let base = "";
before(async () => {
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
after(() => servidor.close());

const cab = { Authorization: "Bearer segredo-de-teste", "Content-Type": "application/json" };

test("saúde responde sem token; o resto exige token", async () => {
  assert.equal((await fetch(`${base}/saude`)).status, 200);
  assert.equal((await fetch(`${base}/nfe/sefaz/status`)).status, 401);
  assert.equal(
    (
      await fetch(`${base}/nfe`, {
        method: "POST",
        headers: { Authorization: "Bearer errado" },
        body: "{}",
      })
    ).status,
    401,
  );
});

test("emite em homologação e devolve o formato que o ERP lê", async () => {
  const r = await fetch(`${base}/nfe`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify(payloadAmostra()),
  });
  assert.equal(r.status, 200);
  const j = (await r.json()) as Retorno;
  assert.equal(j.status, "autorizado");
  assert.equal(j.chave.length, 44);
  assert.equal(j.id, j.chave);
  assert.equal(j.autorizacao.numero_protocolo, "135000000000001");
  assert.ok(guardados.includes(`${j.chave}-enviado.xml`));
  const c = await fetch(`${base}/nfe/${j.chave}`, { headers: cab });
  assert.equal(((await c.json()) as Retorno).status, "autorizado");
});

test("rejeição da SEFAZ vira status rejeitado com o motivo", async () => {
  motor.proximoCodigo = 539;
  const r = await fetch(`${base}/nfe`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify(payloadAmostra()),
  });
  const j = (await r.json()) as Retorno;
  motor.proximoCodigo = 100;
  assert.equal(j.status, "rejeitado");
  assert.equal(j.autorizacao.codigo_status, 539);
});

test("produção fica bloqueada enquanto não for liberada", async () => {
  const r = await fetch(`${base}/nfe`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify(payloadAmostra({ ambiente: "producao" })),
  });
  assert.equal(r.status, 403);
  assert.match(JSON.stringify(await r.json()), /não está liberado/);
});

test("cancelamento exige justificativa de 15 caracteres e chave válida", async () => {
  const emitida = (await (
    await fetch(`${base}/nfe`, {
      method: "POST",
      headers: cab,
      body: JSON.stringify(payloadAmostra()),
    })
  ).json()) as Retorno;
  const curto = await fetch(`${base}/nfe/${emitida.chave}/cancelamento`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify({ justificativa: "curto" }),
  });
  assert.equal(curto.status, 400);
  const ok = await fetch(`${base}/nfe/${emitida.chave}/cancelamento`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify({ justificativa: "Erro no preenchimento da nota" }),
  });
  assert.equal(((await ok.json()) as Retorno).status, "cancelado");
  const ruim = await fetch(`${base}/nfe/${"1".repeat(44)}`, { headers: cab });
  assert.equal(ruim.status, 400);
});

test("nota inválida volta como erro legível, sem derrubar o servidor", async () => {
  const sem = payloadAmostra();
  delete (sem.infNFe.emit as Record<string, unknown>)["enderEmit"];
  const r = await fetch(`${base}/nfe`, { method: "POST", headers: cab, body: JSON.stringify(sem) });
  assert.equal(r.status, 422);
  assert.match(JSON.stringify(await r.json()), /enderEmit/);
  assert.equal((await fetch(`${base}/saude`)).status, 200);
});
