import assert from "node:assert/strict";
import { test } from "node:test";
import forge from "node-forge";

import { RAIZES_CONFIAVEIS } from "../src/lib/assinatura-raizes.ts";
import { conferirAssinaturaPdf } from "../src/lib/pdf-assinatura.ts";

const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const corpo = "%PDF-1.7\n" + "1 0 obj << /Type /Page >> endobj\n".repeat(60);

function certificado(
  nome: string,
  chaves: forge.pki.rsa.KeyPair,
  emissor: { cert: forge.pki.Certificate; chave: forge.pki.rsa.PrivateKey } | null,
  ca: boolean,
) {
  const cert = forge.pki.createCertificate();
  cert.publicKey = chaves.publicKey;
  cert.serialNumber = ca ? "01" : "02";
  cert.validity.notBefore = new Date("2026-01-01T00:00:00Z");
  cert.validity.notAfter = new Date("2027-01-01T00:00:00Z");
  const sujeito = [{ name: "commonName", value: nome }];
  cert.setSubject(sujeito);
  cert.setIssuer(emissor ? emissor.cert.subject.attributes : sujeito);
  cert.setExtensions([
    { name: "basicConstraints", cA: ca, critical: true },
    { name: "keyUsage", keyCertSign: ca, digitalSignature: !ca, critical: true },
  ]);
  cert.sign(emissor ? emissor.chave : chaves.privateKey, forge.md.sha256.create());
  return cert;
}

const chavesRaiz = forge.pki.rsa.generateKeyPair(2048);
const chavesVet = forge.pki.rsa.generateKeyPair(2048);
const raiz = certificado("Raiz de teste", chavesRaiz, null, true);
const vet = certificado(
  "Veterinária de teste",
  chavesVet,
  { cert: raiz, chave: chavesRaiz.privateKey },
  false,
);
const RAIZ_TESTE = [forge.pki.certificateToPem(raiz)];
const QUANDO = new Date("2026-06-01T12:00:00Z");

/** Monta um PDF mínimo com uma assinatura PAdES de verdade (PKCS#7 destacado) feita com a chave dada. */
function pdfAssinado(
  chave: forge.pki.rsa.PrivateKey,
  cert: forge.pki.Certificate,
  cadeia = [raiz],
) {
  const ESPACO = 12000;
  const inicio = `${corpo}9 0 obj << /Type /Sig /Filter /Adobe.PPKLite /SubFilter /adbe.pkcs7.detached /ByteRange [`;
  const fim = "\n>> endobj\n%%EOF\n";
  const faixa = (b: number, c: number, d: number) =>
    `0 ${b} ${c} ${d}`.padEnd(40, " ") + "] /Contents ";
  const b = inicio.length + faixa(0, 0, 0).length;
  const c = b + ESPACO + 2;
  const antes = inicio + faixa(b, c, fim.length);
  assert.equal(antes.length, b);
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(antes + fim);
  p7.addCertificate(cert);
  for (const c2 of cadeia) p7.addCertificate(c2);
  p7.addSigner({
    key: chave,
    certificate: cert,
    digestAlgorithm: forge.pki.oids["sha256"]!,
    authenticatedAttributes: [
      { type: forge.pki.oids["contentType"]!, value: forge.pki.oids["data"]! },
      { type: forge.pki.oids["messageDigest"]! },
      { type: forge.pki.oids["signingTime"]!, value: QUANDO as unknown as string },
    ],
  });
  p7.sign({ detached: true });
  const hex = forge.util.bytesToHex(forge.asn1.toDer(p7.toAsn1()).getBytes());
  assert.ok(hex.length <= ESPACO);
  return antes + "<" + hex.padEnd(ESPACO, "0") + ">" + fim;
}

const bom = pdfAssinado(chavesVet.privateKey, vet);
const opcoes = { raizes: RAIZ_TESTE, agora: QUANDO };

test("PDF sem assinatura digital é recusado", async () => {
  assert.deepEqual(await conferirAssinaturaPdf(bytes(corpo)), {
    assinado: false,
    motivo: "sem_assinatura",
  });
  assert.equal((await conferirAssinaturaPdf(bytes("não é pdf".repeat(300)))).assinado, false);
});

test("marcas de assinatura sem assinatura de verdade são recusadas", async () => {
  // era o que a conferência antiga aceitava: só o formato do campo de assinatura
  const falso =
    corpo +
    "<< /Type /Sig /Filter /Adobe.PPKLite /SubFilter /ETSI.CAdES.detached " +
    "/ByteRange [0 1200 9400 300] /Contents <" +
    "3082AB".repeat(400) +
    "> >>";
  assert.equal((await conferirAssinaturaPdf(bytes(falso))).assinado, false);
  // mesmo com a faixa cobrindo o arquivo inteiro, conteúdo inventado não passa
  const inicio = corpo + "<< /Type /Sig /ByteRange [0 ";
  const hex = "3082AB".repeat(400);
  const meio = (b: number) =>
    `${String(b).padStart(6, "0")} ${String(b + hex.length + 2).padStart(6, "0")} 6] /Contents `;
  const b = inicio.length + meio(0).length;
  const inteiro = inicio + meio(b) + "<" + hex + ">" + " >>\n\n\n";
  assert.equal((await conferirAssinaturaPdf(bytes(inteiro))).assinado, false);
});

test("assinatura válida de cadeia confiável é aceita, com o nome de quem assinou", async () => {
  assert.deepEqual(await conferirAssinaturaPdf(bytes(bom), opcoes), {
    assinado: true,
    assinante: "Veterinária de teste",
    emissor: "Raiz de teste",
  });
});

test("assinatura feita com certificado próprio (fora do gov.br e da ICP-Brasil) é recusada", async () => {
  // a mesma assinatura, correta na conta, mas conferida contra as raízes oficiais
  assert.deepEqual(await conferirAssinaturaPdf(bytes(bom), { agora: QUANDO }), {
    assinado: false,
    motivo: "nao_confiavel",
  });
  // certificado que só diz ser de uma raiz confiável, assinado por outra chave
  const impostor = certificado(
    "Veterinária de teste",
    chavesVet,
    { cert: raiz, chave: chavesVet.privateKey },
    false,
  );
  const r = await conferirAssinaturaPdf(bytes(pdfAssinado(chavesVet.privateKey, impostor)), opcoes);
  assert.deepEqual(r, { assinado: false, motivo: "nao_confiavel" });
});

test("arquivo alterado depois de assinado é recusado", async () => {
  const trocado = bom.replace("/Type /Page", "/Type /Pagf");
  assert.deepEqual(await conferirAssinaturaPdf(bytes(trocado), opcoes), {
    assinado: false,
    motivo: "alterado",
  });
  // conteúdo acrescentado depois da assinatura não foi assinado
  const acrescido = bom + "10 0 obj << /Outra (receita) >> endobj\n";
  assert.deepEqual(await conferirAssinaturaPdf(bytes(acrescido), opcoes), {
    assinado: false,
    motivo: "alterado",
  });
});

test("certificado fora da validade na hora da assinatura é recusado", async () => {
  const r = await conferirAssinaturaPdf(bytes(bom), {
    raizes: RAIZ_TESTE,
    agora: new Date("2030-01-01T00:00:00Z"),
  });
  assert.equal(r.assinado, true); // vale a hora em que foi assinado, não a de hoje
  const cedo = await conferirAssinaturaPdf(bytes(bom), {
    raizes: RAIZ_TESTE,
    agora: new Date("2026-05-01T00:00:00Z"),
  });
  assert.deepEqual(cedo, { assinado: false, motivo: "nao_confiavel" }); // hora de assinatura no futuro
});

test("as raízes oficiais carregam: ICP-Brasil e Governo Federal (gov.br)", () => {
  const nomes = RAIZES_CONFIAVEIS.map(
    (pem) => forge.pki.certificateFromPem(pem).subject.getField("CN")?.value as string,
  );
  assert.equal(nomes.length, 5);
  assert.ok(nomes.includes("Autoridade Certificadora Raiz Brasileira v5"));
  assert.ok(nomes.includes("Autoridade Certificadora Raiz do Governo Federal do Brasil v1"));
  for (const pem of RAIZES_CONFIAVEIS) {
    const c = forge.pki.certificateFromPem(pem);
    assert.ok(c.verify(c), "raiz assinada por ela mesma");
  }
});
