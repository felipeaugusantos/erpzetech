import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chavesDoAmbiente,
  cifrar,
  cifrarCertificado,
  CofreNaoConfigurado,
  decifrar,
  decifrarCertificado,
  type Chaves,
} from "../src/lib/certificado-cofre.server.ts";

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");
const chave = (n: number) => new Uint8Array(32).fill(n);
const K1: Chaves = { atual: 1, chaves: { 1: chave(1) } };
const T = "11111111-1111-4111-8111-111111111111";
const C = "22222222-2222-4222-8222-222222222222";
const PFX = Buffer.from("conteudo-do-pfx-qualquer").toString("base64");
const SENHA = "senha-do-certificado";

test("cifra e abre o certificado sem deixar texto aberto no que vai ao banco", async () => {
  const c = await cifrarCertificado(
    { tenantId: T, fiscalConfigId: C, pfxBase64: PFX, senha: SENHA },
    K1,
  );
  assert.equal(c.chave_versao, 1);
  for (const v of [c.pfx_cifrado, c.senha_cifrada]) {
    assert.match(v, /^v1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/);
    assert.ok(!v.includes(PFX) && !v.includes(SENHA));
  }
  const aberto = await decifrarCertificado({ tenantId: T, fiscalConfigId: C, ...c }, K1);
  assert.deepEqual(aberto, { pfxBase64: PFX, senha: SENHA });
});

test("o mesmo valor cifrado duas vezes dá resultados diferentes (IV aleatório)", async () => {
  const e = { tenantId: T, fiscalConfigId: C, campo: "senha" as const };
  assert.notEqual(await cifrar("x", e, K1), await cifrar("x", e, K1));
});

test("linha copiada para outra empresa, ou campo trocado, não abre", async () => {
  const c = await cifrarCertificado(
    { tenantId: T, fiscalConfigId: C, pfxBase64: PFX, senha: SENHA },
    K1,
  );
  const outra = "33333333-3333-4333-8333-333333333333";
  await assert.rejects(
    decifrarCertificado({ tenantId: outra, fiscalConfigId: C, ...c }, K1),
    /abrir o certificado/,
  );
  await assert.rejects(
    decifrarCertificado({ tenantId: T, fiscalConfigId: outra, ...c }, K1),
    /abrir o certificado/,
  );
  await assert.rejects(
    decifrarCertificado(
      {
        tenantId: T,
        fiscalConfigId: C,
        pfx_cifrado: c.senha_cifrada,
        senha_cifrada: c.pfx_cifrado,
      },
      K1,
    ),
    /abrir o certificado/,
  );
});

test("dado adulterado ou chave errada falha sem detalhe", async () => {
  const e = { tenantId: T, fiscalConfigId: C, campo: "pfx" as const };
  const v = await cifrar("segredo", e, K1);
  const partes = v.split(".");
  const ct = Buffer.from(partes[2]!, "base64");
  ct[0] = (ct[0] ?? 0) ^ 1;
  await assert.rejects(
    decifrar(`${partes[0]}.${partes[1]}.${ct.toString("base64")}`, e, K1),
    /abrir o certificado/,
  );
  await assert.rejects(
    decifrar(v, e, { atual: 1, chaves: { 1: chave(9) } }),
    /abrir o certificado/,
  );
  await assert.rejects(decifrar("lixo", e, K1), /abrir o certificado/);
});

test("rotação: valor gravado com a chave 1 continua abrindo depois que a chave 2 vira a atual", async () => {
  const e = { tenantId: T, fiscalConfigId: C, campo: "pfx" as const };
  const antigo = await cifrar("segredo", e, K1);
  const K2: Chaves = { atual: 2, chaves: { 1: chave(1), 2: chave(2) } };
  assert.equal(await decifrar(antigo, e, K2), "segredo");
  assert.match(await cifrar("segredo", e, K2), /^v2\./);
  // sem a chave antiga no ambiente, o valor antigo não abre
  await assert.rejects(
    decifrar(antigo, e, { atual: 2, chaves: { 2: chave(2) } }),
    /abrir o certificado/,
  );
});

test("chaves do ambiente: exige 32 bytes e nunca cai em texto aberto", () => {
  assert.throws(() => chavesDoAmbiente({}), CofreNaoConfigurado);
  assert.throws(
    () => chavesDoAmbiente({ CERTIFICADO_CHAVE_V1: b64(new Uint8Array(16)) }),
    /32 bytes/,
  );
  const k = chavesDoAmbiente({
    CERTIFICADO_CHAVE_V1: b64(chave(1)),
    CERTIFICADO_CHAVE_V2: b64(chave(2)),
    CERTIFICADO_CHAVE_ATUAL: "2",
  });
  assert.equal(k.atual, 2);
  assert.deepEqual(Object.keys(k.chaves).sort(), ["1", "2"]);
  assert.throws(
    () => chavesDoAmbiente({ CERTIFICADO_CHAVE_V1: b64(chave(1)), CERTIFICADO_CHAVE_ATUAL: "3" }),
    CofreNaoConfigurado,
  );
});
