import assert from "node:assert/strict";
import { test } from "node:test";
import { pdfTemAssinaturaDigital } from "../src/lib/pdf-assinatura.ts";

const bytes = (s: string) => new TextEncoder().encode(s);
const corpo = "%PDF-1.7\n" + "1 0 obj << /Type /Page >> endobj\n".repeat(60);

test("PDF sem assinatura digital é recusado", () => {
  assert.equal(pdfTemAssinaturaDigital(bytes(corpo)), false);
  assert.equal(pdfTemAssinaturaDigital(bytes("não é pdf".repeat(300))), false);
  assert.equal(pdfTemAssinaturaDigital(bytes(corpo + "/SubFilter /adbe.pkcs7.detached")), false);
});

test("PDF com campo de assinatura preenchido é aceito", () => {
  const sig =
    "<< /Type /Sig /Filter /Adobe.PPKLite /SubFilter /ETSI.CAdES.detached " +
    "/ByteRange [0 1200 9400 300] /Contents <" +
    "3082AB".repeat(400) +
    "> >>";
  assert.equal(pdfTemAssinaturaDigital(bytes(corpo + sig)), true);
});
