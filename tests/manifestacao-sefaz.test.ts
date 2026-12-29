import assert from "node:assert/strict";
import { test } from "node:test";
import forge from "node-forge";

import { lerRetEnvEvento, montarEventoManifestacao } from "../src/lib/manifestacao-sefaz.ts";
import { abrirPfx } from "../src/lib/nfe-assinatura.ts";

const par = forge.pki.rsa.generateKeyPair({ bits: 2048 });
function emitenteDeTeste() {
  const cert = forge.pki.createCertificate();
  cert.publicKey = par.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date(Date.now() - 86_400_000);
  cert.validity.notAfter = new Date(Date.now() + 86_400_000);
  const attrs = [{ name: "commonName", value: "EMPRESA TESTE:11222333000181" }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(par.privateKey, forge.md.sha256.create());
  const asn1 = forge.pkcs12.toPkcs12Asn1(par.privateKey, [cert], "s", { algorithm: "3des" });
  return abrirPfx(forge.util.encode64(forge.asn1.toDer(asn1).getBytes()), "s");
}
const emitente = emitenteDeTeste();

const chave = "35261211222333000181550010000000101000000017";
const NS = "http://www.portalfiscal.inf.br/nfe";
const DS = "http://www.w3.org/2000/09/xmldsig#";
const pedido = {
  ambiente: "producao" as const,
  cnpj: "11222333000181",
  chave,
  tipo: "210210" as const,
  justificativa: null,
  agora: new Date("2026-12-29T15:00:00.000Z"),
  emitente,
};
const nomes = (xml: string) => [...xml.matchAll(/<(\w+)[\s>]/g)].map((m) => m[1]);
const trecho = (xml: string, tag: string) =>
  new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`).exec(xml)![0];

test("evento de ciência: ordem do esquema, Id, órgão 91 e horário de Brasília", () => {
  const xml = montarEventoManifestacao(pedido);
  assert.match(
    xml,
    new RegExp(`^<envEvento xmlns="${NS}" versao="1.00"><idLote>\\d{1,15}</idLote>`),
  );
  assert.deepEqual(nomes(trecho(xml, "infEvento")), [
    "infEvento",
    "cOrgao",
    "tpAmb",
    "CNPJ",
    "chNFe",
    "dhEvento",
    "tpEvento",
    "nSeqEvento",
    "verEvento",
    "detEvento",
    "descEvento",
  ]);
  assert.match(xml, new RegExp(`<infEvento Id="ID210210${chave}01">`));
  assert.match(xml, /<cOrgao>91<\/cOrgao><tpAmb>1<\/tpAmb>/);
  assert.match(xml, /<dhEvento>2026-12-29T12:00:00-03:00<\/dhEvento>/);
  assert.match(
    xml,
    /<detEvento versao="1.00"><descEvento>Ciencia da Operacao<\/descEvento><\/detEvento>/,
  );
  assert.match(
    montarEventoManifestacao({ ...pedido, ambiente: "homologacao", tipo: "210200" }),
    /<tpAmb>2<\/tpAmb>[\s\S]*<descEvento>Confirmacao da Operacao<\/descEvento>/,
  );
});

test("justificativa vai só em desconhecimento e não realizada, escapada", () => {
  const justificativa = 'Mercadoria não pedida & recusada <na entrega> "hoje"';
  for (const [tipo, desc] of [
    ["210220", "Desconhecimento da Operacao"],
    ["210240", "Operacao nao Realizada"],
  ] as const) {
    const xml = montarEventoManifestacao({ ...pedido, tipo, justificativa });
    assert.match(
      xml,
      new RegExp(
        `<descEvento>${desc}</descEvento><xJust>Mercadoria não pedida &amp; recusada &lt;na entrega&gt; "hoje"</xJust>`,
      ),
    );
  }
  assert.doesNotMatch(montarEventoManifestacao({ ...pedido, justificativa }), /xJust/);
});

test("caractere que a Sefaz não aceita (travessão, emoji) é recusado antes de enviar", () => {
  for (const ruim of ["Não pedida — recusada na entrega", "Recusada na entrega de hoje 😀"]) {
    assert.throws(
      () => montarEventoManifestacao({ ...pedido, tipo: "210240", justificativa: ruim }),
      /caractere/,
    );
  }
});

test("a assinatura do infEvento confere (digest e SignedInfo), com acento e &", () => {
  const xml = montarEventoManifestacao({
    ...pedido,
    tipo: "210240",
    justificativa: "Devolução & recusa no portão",
  });
  const sha1 = (s: string) =>
    forge.md.sha1.create().update(forge.util.encodeUtf8(s)).digest().getBytes();
  const canonico = trecho(xml, "infEvento").replace("<infEvento ", `<infEvento xmlns="${NS}" `);
  assert.match(xml, new RegExp(`<Reference URI="#ID210240${chave}01">`));
  assert.equal(
    /<DigestValue>([^<]+)<\/DigestValue>/.exec(xml)![1],
    forge.util.encode64(sha1(canonico)),
  );
  const info = trecho(xml, "SignedInfo").replace("<SignedInfo>", `<SignedInfo xmlns="${DS}">`);
  const md = forge.md.sha1.create().update(info, "utf8");
  const valor = forge.util.decode64(/<SignatureValue>([^<]+)</.exec(xml)![1]!);
  assert.ok(par.publicKey.verify(md.digest().getBytes(), valor));
  assert.match(xml, /<\/infEvento><Signature [\s\S]*<\/Signature><\/evento><\/envEvento>$/);
});

const ret = (lote: string, evento: string | null) =>
  `<soap:Body><nfeResultMsg><retEnvEvento xmlns="${NS}" versao="1.00"><idLote>1</idLote><tpAmb>1</tpAmb><verAplic>AN</verAplic><cOrgao>91</cOrgao><cStat>${lote}</cStat><xMotivo>lote ${lote}</xMotivo>` +
  (evento
    ? `<retEvento versao="1.00"><infEvento><tpAmb>1</tpAmb><verAplic>AN</verAplic><cOrgao>91</cOrgao><cStat>${evento}</cStat><xMotivo>evento ${evento}</xMotivo><nProt>891260000000001</nProt></infEvento></retEvento>`
    : "") +
  `</retEnvEvento></nfeResultMsg></soap:Body>`;

test("lê a resposta: registrado (135, 136, 573) e rejeitado pelo evento ou pelo lote", () => {
  for (const c of ["135", "136", "573"]) {
    assert.deepEqual(lerRetEnvEvento(ret("128", c)), {
      status: "registrado",
      cStat: c,
      mensagem: `evento ${c}`,
      protocolo: "891260000000001",
    });
  }
  assert.deepEqual(
    [lerRetEnvEvento(ret("128", "596")).status, lerRetEnvEvento(ret("128", "596")).mensagem],
    ["rejeitado", "evento 596"],
  );
  assert.deepEqual(lerRetEnvEvento(ret("215", null)), {
    status: "rejeitado",
    cStat: "215",
    mensagem: "lote 215",
    protocolo: null,
  });
  assert.throws(() => lerRetEnvEvento("<html>erro</html>"), /resposta/i);
});
