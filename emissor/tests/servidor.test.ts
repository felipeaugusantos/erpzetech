import assert from "node:assert/strict";

type Retorno = Record<string, unknown> & {
  status?: string;
  chave: string;
  id?: string;
  autorizacao: Record<string, unknown>;
};
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CofreCertificados } from "../src/cofre.ts";
import { gerarPfx } from "./pfx.ts";
import { MotorSimulado } from "../src/motor-simulado.ts";
import { criarServidor } from "../src/servidor.ts";
import { payloadAmostra } from "./amostra.ts";

const motor = new MotorSimulado();
const guardados: string[] = [];
const eventos = new Map<string, unknown>();
const baseCofre = mkdtempSync(join(tmpdir(), "emissor-srv-cofre-"));
const cofre = new CofreCertificados({
  pasta: join(baseCofre, "cofre"),
  pastaTemporaria: join(baseCofre, "tmp"),
  chaveHex: "c".repeat(64),
});
const servidor = criarServidor({
  cofre,
  motor,
  token: "segredo-de-teste",
  ambientesPermitidos: ["homologacao"],
  guardar: (chave, tipo) => guardados.push(`${chave}-${tipo}`),
  guardarEvento: (id, resultado) => eventos.set(id, resultado),
  lerEvento: (id) => eventos.get(id) ?? null,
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

test("carta de correção: valida texto e sequência e devolve o formato de evento", async () => {
  const e = (await (
    await fetch(`${base}/nfe`, {
      method: "POST",
      headers: cab,
      body: JSON.stringify(payloadAmostra()),
    })
  ).json()) as Retorno;
  const chave = String(e.chave);
  const curta = await fetch(`${base}/nfe/${chave}/carta-correcao`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify({ correcao: "curta" }),
  });
  assert.equal(curta.status, 400);
  const seq = await fetch(`${base}/nfe/${chave}/carta-correcao`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify({ correcao: "Correção do endereço de entrega", sequencia: 21 }),
  });
  assert.equal(seq.status, 400);
  const ok = await fetch(`${base}/nfe/${chave}/carta-correcao`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify({ correcao: "Correção do endereço de entrega", sequencia: 2 }),
  });
  const j = (await ok.json()) as Retorno;
  assert.equal(j.status, "registrado");
  assert.equal(j["numero_protocolo"], "135000000000003");
  assert.ok(motor.chamadas.some((c) => c.startsWith(`cce:${chave}:2:`)));
});

test("inutilização: id estável, resultado guardado e consultável", async () => {
  const corpo = {
    cnpj: "11222333000181",
    ano: 2026,
    serie: 1,
    numero_inicial: 10,
    numero_final: 12,
    uf: "SP",
    justificativa: "Numeração pulada por falha de sistema",
  };
  const r = (await (
    await fetch(`${base}/nfe/inutilizacoes`, {
      method: "POST",
      headers: cab,
      body: JSON.stringify(corpo),
    })
  ).json()) as Retorno;
  assert.equal(r.status, "registrado");
  assert.equal(r.id, "INUT" + "11222333000181" + "26" + "001" + "000000010" + "000000012");
  const lido = await fetch(`${base}/nfe/inutilizacoes/${r.id}`, { headers: cab });
  assert.equal(lido.status, 200);
  assert.equal(((await lido.json()) as Retorno).status, "registrado");
  const invalida = await fetch(`${base}/nfe/inutilizacoes`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify({ ...corpo, numero_final: 5 }),
  });
  assert.equal(invalida.status, 400);
});

test("XML autorizado e DANFE saem só de nota autorizada, e o XML é guardado na emissão", async () => {
  const e = (await (
    await fetch(`${base}/nfe`, {
      method: "POST",
      headers: cab,
      body: JSON.stringify(payloadAmostra()),
    })
  ).json()) as Retorno;
  assert.ok(guardados.includes(`${e.chave}-procNFe.xml`));
  const xml = await fetch(`${base}/nfe/${e.chave}/xml`, { headers: cab });
  assert.equal(xml.headers.get("content-type"), "application/xml; charset=utf-8");
  assert.match(await xml.text(), /nfeProc/);
  const pdf = await fetch(`${base}/nfe/${e.chave}/pdf`, { headers: cab });
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  assert.match(Buffer.from(await pdf.arrayBuffer()).toString(), /^%PDF/);
});

test(
  "certificado: instala, consulta e remove; senha errada recusa sem vazar",
  { skip: gerarPfx("x") === null && "openssl ausente" },
  async () => {
    const pfx = gerarPfx("senha-do-teste") as Buffer;
    const rota = `${base}/empresas/11222333000181/certificado`;
    assert.deepEqual(await (await fetch(rota, { headers: cab })).json(), { instalado: false });
    const ruim = await fetch(rota, {
      method: "PUT",
      headers: cab,
      body: JSON.stringify({ certificado: pfx.toString("base64"), password: "errada-secreta" }),
    });
    assert.equal(ruim.status, 422);
    const textoRuim = await ruim.text();
    assert.equal(textoRuim.includes("errada-secreta"), false);
    const ok = await fetch(rota, {
      method: "PUT",
      headers: cab,
      body: JSON.stringify({ certificado: pfx.toString("base64"), password: "senha-do-teste" }),
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(await (await fetch(rota, { headers: cab })).json(), { instalado: true });
    assert.equal(
      (await fetch(rota, { method: "PUT", headers: cab, body: JSON.stringify({}) })).status,
      400,
    );
    assert.equal((await fetch(rota, { method: "DELETE" })).status, 401);
    assert.deepEqual(await (await fetch(rota, { method: "DELETE", headers: cab })).json(), {
      removido: true,
    });
  },
);
