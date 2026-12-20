// Prova de conceito: assinatura XMLDSig da NF-e (modelo 55, v4.00) só com node-forge (JS puro, sem node:crypto).
// Certificado de TESTE autoassinado, empacotado e relido como .pfx, igual ao fluxo do A1 real.
import forge from "node-forge";
import { writeFileSync } from "node:fs";

// ---------- 1. Certificado A1 de teste (.pfx) ----------
const par = forge.pki.rsa.generateKeyPair({ bits: 2048 });
const cert = forge.pki.createCertificate();
cert.publicKey = par.publicKey;
cert.serialNumber = "01";
cert.validity.notBefore = new Date(Date.now() - 86400000);
cert.validity.notAfter = new Date(Date.now() + 365 * 86400000);
const attrs = [{ name: "commonName", value: "EMPRESA TESTE LTDA:11222333000181" }];
cert.setSubject(attrs);
cert.setIssuer(attrs);
cert.sign(par.privateKey, forge.md.sha256.create());
const asn1 = forge.pkcs12.toPkcs12Asn1(par.privateKey, [cert], "senha123", { algorithm: "3des" });
const pfxB64 = forge.util.encode64(forge.asn1.toDer(asn1).getBytes());

// ---------- 2. Relê o .pfx como o sistema faria ----------
const pfx = forge.pkcs12.pkcs12FromAsn1(
  forge.asn1.fromDer(forge.util.decode64(pfxB64)),
  true,
  "senha123",
);
const certBag = pfx.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag][0].cert;
const keyBag = pfx.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[
  forge.pki.oids.pkcs8ShroudedKeyBag
][0].key;

// ---------- 3. XML da nota (esqueleto, sem espaços entre tags como exige a Sefaz) ----------
const chave = "35261211222333000181550010000000011000000019";
const NS = "http://www.portalfiscal.inf.br/nfe";
const infNFe =
  `<infNFe Id="NFe${chave}" versao="4.00">` +
  `<ide><cUF>35</cUF><natOp>Venda</natOp><mod>55</mod><serie>1</serie><nNF>1</nNF></ide>` +
  `<emit><CNPJ>11222333000181</CNPJ><xNome>EMPRESA TESTE LTDA</xNome></emit>` +
  `</infNFe>`;

// C14N 1.0 do infNFe: o elemento herda o xmlns do <NFe>, e a forma canônica o declara nele.
const infNFeC14n = infNFe.replace("<infNFe ", `<infNFe xmlns="${NS}" `);

const sha1B64 = (s) =>
  forge.util.encode64(forge.md.sha1.create().update(forge.util.encodeUtf8(s)).digest().getBytes());
const digest = sha1B64(infNFeC14n);

const DS = "http://www.w3.org/2000/09/xmldsig#";
const signedInfoInner =
  `<CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"></CanonicalizationMethod>` +
  `<SignatureMethod Algorithm="http://www.w3.org/2000/09/xmldsig#rsa-sha1"></SignatureMethod>` +
  `<Reference URI="#NFe${chave}"><Transforms>` +
  `<Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"></Transform>` +
  `<Transform Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"></Transform></Transforms>` +
  `<DigestMethod Algorithm="http://www.w3.org/2000/09/xmldsig#sha1"></DigestMethod>` +
  `<DigestValue>${digest}</DigestValue></Reference>`;
const signedInfoC14n = `<SignedInfo xmlns="${DS}">${signedInfoInner}</SignedInfo>`;

const t0 = performance.now();
const md = forge.md.sha1.create();
md.update(signedInfoC14n, "utf8");
const assinatura = forge.util.encode64(keyBag.sign(md));
const ms = performance.now() - t0;

const x509 = forge.util.encode64(forge.asn1.toDer(forge.pki.certificateToAsn1(certBag)).getBytes());
const signature =
  `<Signature xmlns="${DS}"><SignedInfo>${signedInfoInner}</SignedInfo>` +
  `<SignatureValue>${assinatura}</SignatureValue>` +
  `<KeyInfo><X509Data><X509Certificate>${x509}</X509Certificate></X509Data></KeyInfo></Signature>`;

const xml = `<?xml version="1.0" encoding="UTF-8"?><NFe xmlns="${NS}">${infNFe}${signature}</NFe>`;
writeFileSync("nfe-assinada.xml", xml);
writeFileSync("cert.pem", forge.pki.certificateToPem(certBag));
writeFileSync("signedinfo.c14n", signedInfoC14n);
writeFileSync("infnfe.c14n", infNFeC14n);
writeFileSync("assinatura.bin", Buffer.from(assinatura, "base64"));
console.log(
  `assinatura RSA-SHA1 em ${ms.toFixed(1)} ms; XML ${xml.length} bytes; digest ${digest}`,
);
