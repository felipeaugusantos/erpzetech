import assert from "node:assert/strict";
import { test } from "node:test";
import forge from "node-forge";

import { assinarInfNfe } from "../src/lib/nfe-assinatura.ts";
import { canonizar, conferirAssinaturaNfe } from "../src/lib/nfe-xml-assinatura.ts";

const NS = "http://www.portalfiscal.inf.br/nfe";
const CHAVE = "35261211222333000181550010000000011000000015";

function emitente(cn: string) {
  const chaves = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();
  cert.publicKey = chaves.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date("2026-01-01T00:00:00Z");
  cert.validity.notAfter = new Date("2027-06-01T00:00:00Z");
  const sujeito = [{ name: "commonName", value: cn }];
  cert.setSubject(sujeito);
  cert.setIssuer(sujeito);
  cert.sign(chaves.privateKey, forge.md.sha256.create());
  return {
    chavePrivada: chaves.privateKey,
    certificadoDerBase64: forge.util.encode64(
      forge.asn1.toDer(forge.pki.certificateToAsn1(cert)).getBytes(),
    ),
  };
}

const fornecedor = emitente("FORNECEDOR DE TESTE LTDA:11222333000181");
const outro = emitente("OUTRA EMPRESA SA:99888777000166");

const inf = (emissao = "2026-12-29T10:00:00-03:00") =>
  `<infNFe Id="NFe${CHAVE}" versao="4.00"><ide><serie>1</serie><dhEmi>${emissao}</dhEmi></ide>` +
  `<emit><CNPJ>11222333000262</CNPJ><xNome>Filial &amp; Cia</xNome></emit>` +
  `<det nItem="1"><prod><xProd>Item</xProd><vProd>100.00</vProd></prod></det></infNFe>`;

const nota = (corpo: string, quem = fornecedor) =>
  `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="${NS}" versao="4.00"><NFe xmlns="${NS}">` +
  `${corpo}${assinarInfNfe(corpo, quem)}</NFe><protNFe versao="4.00"><infProt><nProt>1</nProt></infProt></protNFe></nfeProc>`;

test("aceita a nota assinada pelo emitente (a matriz assina pela filial)", () => {
  assert.deepEqual(conferirAssinaturaNfe(nota(inf())), { ok: true });
});

test("aceita o mesmo XML escrito de outra forma (ordem dos atributos, elementos vazios)", () => {
  const reescrito = nota(inf())
    .replace(`<infNFe Id="NFe${CHAVE}" versao="4.00">`, `<infNFe versao='4.00' Id="NFe${CHAVE}">`)
    .replace(/"><\/(CanonicalizationMethod|SignatureMethod|DigestMethod|Transform)>/g, '" />');
  assert.deepEqual(conferirAssinaturaNfe(reescrito), { ok: true });
});

test("recusa valor alterado depois de assinado", () => {
  const r = conferirAssinaturaNfe(nota(inf()).replace("<vProd>100.00</vProd>", "<vProd>1.00</vProd>"));
  assert.equal(r.ok, false);
  assert.match(r.ok ? "" : r.motivo, /alterado/);
});

test("recusa assinatura trocada pela de outro arquivo", () => {
  const boa = nota(inf());
  const outraAssinatura = /<SignatureValue>[^<]+<\/SignatureValue>/.exec(
    nota(inf("2026-12-28T10:00:00-03:00")),
  )?.[0] as string;
  const r = conferirAssinaturaNfe(
    boa.replace(/<SignatureValue>[^<]+<\/SignatureValue>/, outraAssinatura),
  );
  assert.equal(r.ok, false);
});

test("recusa nota assinada com certificado de outro CNPJ", () => {
  const r = conferirAssinaturaNfe(nota(inf(), outro));
  assert.equal(r.ok, false);
  assert.match(r.ok ? "" : r.motivo, /não é do emitente/);
});

test("recusa certificado fora da validade na emissão", () => {
  const r = conferirAssinaturaNfe(nota(inf("2028-01-10T10:00:00-03:00")));
  assert.equal(r.ok, false);
  assert.match(r.ok ? "" : r.motivo, /válido/);
});

test("recusa arquivo sem assinatura, com duas notas ou com DOCTYPE", () => {
  const boa = nota(inf());
  assert.equal(conferirAssinaturaNfe(boa.replace(/<Signature[\s\S]*<\/Signature>/, "")).ok, false);
  assert.equal(conferirAssinaturaNfe(boa.replace("</NFe>", `${inf()}</NFe>`)).ok, false);
  assert.equal(conferirAssinaturaNfe(`<!DOCTYPE x>${boa}`).ok, false);
});

test("forma canônica: namespace herdado, atributos em ordem e elemento vazio aberto", () => {
  assert.equal(
    canonizar(`<a z="1" b='2'><c/><d xmlns="${NS}">x &quot;y&quot; &gt;</d></a>`, NS),
    `<a xmlns="${NS}" b="2" z="1"><c></c><d>x "y" &gt;</d></a>`,
  );
});
