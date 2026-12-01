import assert from "node:assert/strict";
import { test } from "node:test";
import forge from "node-forge";
import { conferirCertificado } from "../src/lib/certificado-digital.server.ts";
import { validarArquivoCertificado } from "../src/lib/certificado-digital.ts";

const cnpj = "12345678000190";
function gerar(opcoes: { vencido?: boolean; semChave?: boolean } = {}) {
  const keys = forge.pki.rsa.generateKeyPair(1024);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date("2025-01-01T00:00:00Z");
  cert.validity.notAfter = new Date(
    opcoes.vencido ? "2025-12-31T00:00:00Z" : "2027-12-31T00:00:00Z",
  );
  cert.setSubject([{ name: "commonName", value: "Empresa de teste" }]);
  cert.setIssuer(cert.subject.attributes);
  const a = forge.asn1;
  const other = a.create(a.Class.CONTEXT_SPECIFIC, 0, true, [
    a.create(a.Class.UNIVERSAL, a.Type.OID, false, a.oidToDer("2.16.76.1.3.3").getBytes()),
    a.create(a.Class.CONTEXT_SPECIFIC, 0, true, [
      a.create(a.Class.UNIVERSAL, a.Type.UTF8, false, cnpj),
    ]),
  ]);
  cert.setExtensions([
    {
      id: "2.5.29.17",
      value: a.toDer(a.create(a.Class.UNIVERSAL, a.Type.SEQUENCE, true, [other])).getBytes(),
    },
  ]);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  const pfx = forge.pkcs12.toPkcs12Asn1(opcoes.semChave ? null : keys.privateKey, [cert], "teste", {
    algorithm: "3des",
  });
  return forge.util.encode64(a.toDer(pfx).getBytes());
}

test("A1 lê titular e validade, com chave privada do mesmo certificado", () => {
  assert.deepEqual(
    conferirCertificado("empresa.pfx", gerar(), "teste", cnpj, new Date("2026-12-01")),
    { titular: "Empresa de teste", validade: "2027-12-31" },
  );
});
test("senha incorreta é recusada sem revelar dados", () => {
  assert.throws(
    () => conferirCertificado("empresa.pfx", gerar(), "incorreta", cnpj),
    /Confira o arquivo e a senha/,
  );
});
test("certificado de outra empresa não pode substituir o da emitente", () => {
  assert.throws(
    () => conferirCertificado("empresa.pfx", gerar(), "teste", "99999999000199"),
    /CNPJ/,
  );
});
test("certificado vencido é recusado", () => {
  assert.throws(
    () =>
      conferirCertificado(
        "empresa.p12",
        gerar({ vencido: true }),
        "teste",
        cnpj,
        new Date("2026-12-01"),
      ),
    /vencido/,
  );
});
test("arquivo sem chave privada é recusado", () => {
  assert.throws(
    () => conferirCertificado("empresa.pfx", gerar({ semChave: true }), "teste", cnpj),
    /chave privada/,
  );
});
test("importação aceita apenas PFX/P12 até 1 MB", () => {
  assert.doesNotThrow(() => validarArquivoCertificado("arquivo.P12", 1024 * 1024));
  assert.throws(() => validarArquivoCertificado("arquivo.pdf", 100), /A1/);
  assert.throws(() => validarArquivoCertificado("arquivo.pfx", 1024 * 1024 + 1), /1 MB/);
  assert.throws(() => validarArquivoCertificado("arquivo.pfx", 0), /vazio/);
});
