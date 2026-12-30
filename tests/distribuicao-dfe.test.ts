import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";

import { lerRetDist, montarConsChave, montarDistNsu } from "../src/lib/distribuicao-dfe.ts";

const chave = "35261211222333000181550010000000101000000017";
const NS = 'xmlns="http://www.portalfiscal.inf.br/nfe"';

const resumo = `<resNFe ${NS} versao="1.01"><chNFe>${chave}</chNFe><CNPJ>11222333000181</CNPJ><xNome>A &amp; B Ltda</xNome><IE>1</IE><dhEmi>2026-12-28T10:00:00-03:00</dhEmi><tpNF>1</tpNF><vNF>980.00</vNF><dhRecbto>2026-12-28T10:01:00-03:00</dhRecbto><nProt>135000000000001</nProt><cSitNFe>1</cSitNFe></resNFe>`;
const completa = `<nfeProc ${NS} versao="4.00"><NFe><infNFe Id="NFe${chave}" versao="4.00"><ide><dhEmi>2026-12-27T09:00:00-03:00</dhEmi></ide><emit><CNPJ>11222333000181</CNPJ><xNome>Fornecedor São João</xNome></emit><total><ICMSTot><vNF>250.00</vNF></ICMSTot></total></infNFe></NFe><protNFe><infProt><nProt>1</nProt></infProt></protNFe></nfeProc>`;
const evento = (tp: string) =>
  `<resEvento ${NS} versao="1.01"><cOrgao>91</cOrgao><CNPJ>11222333000181</CNPJ><chNFe>${chave}</chNFe><dhEvento>2026-12-28T11:00:00-03:00</dhEvento><tpEvento>${tp}</tpEvento><nSeqEvento>1</nSeqEvento><xEvento>Cancelamento</xEvento></resEvento>`;
const procEvento = `<procEventoNFe ${NS} versao="1.00"><evento><infEvento Id="ID110111${chave}01"><chNFe>${chave}</chNFe><tpEvento>110111</tpEvento></infEvento></evento></procEventoNFe>`;

const docZip = (nsu: number, schema: string, xml: string) =>
  `<docZip NSU="${String(nsu).padStart(15, "0")}" schema="${schema}">${gzipSync(xml).toString("base64")}</docZip>`;
const resposta = (cStat: string, docs = "", ult = "000000000000006", max = "000000000000009") =>
  `<soap:Envelope><soap:Body><nfeDistDFeInteresseResult><retDistDFeInt ${NS} versao="1.01"><tpAmb>1</tpAmb><verAplic>1</verAplic><cStat>${cStat}</cStat><xMotivo>Motivo ${cStat}</xMotivo><dhResp>2026-12-29T10:00:00-03:00</dhResp><ultNSU>${ult}</ultNSU><maxNSU>${max}</maxNSU>${docs ? `<loteDistDFeInt>${docs}</loteDistDFeInt>` : ""}</retDistDFeInt></nfeDistDFeInteresseResult></soap:Body></soap:Envelope>`;

test("pedido por último NSU, com 15 dígitos e na ordem do esquema", () => {
  const p = { ambiente: "producao" as const, cUF: "35", cnpj: "11222333000181", ultNsu: "7" };
  assert.equal(
    montarDistNsu(p),
    `<distDFeInt ${NS} versao="1.01"><tpAmb>1</tpAmb><cUFAutor>35</cUFAutor><CNPJ>11222333000181</CNPJ><distNSU><ultNSU>000000000000007</ultNSU></distNSU></distDFeInt>`,
  );
  assert.match(montarDistNsu({ ...p, ambiente: "homologacao" }), /<tpAmb>2<\/tpAmb>/);
  for (const ruim of [{ cnpj: "123" }, { cUF: "SP" }, { ultNsu: "1<x>" }])
    assert.throws(() => montarDistNsu({ ...p, ...ruim }));
});

test("lê resumo, nota completa e cancelamento; os demais eventos ficam de fora", async () => {
  const r = await lerRetDist(
    resposta(
      "138",
      docZip(1, "resNFe_v1.01.xsd", resumo) +
        docZip(2, "procNFe_v4.00.xsd", completa) +
        docZip(3, "resEvento_v1.01.xsd", evento("110111")) +
        docZip(4, "procEventoNFe_v1.00.xsd", procEvento) +
        docZip(5, "resEvento_v1.01.xsd", evento("210210")),
    ),
  );
  assert.equal(r.cStat, "138");
  assert.equal(r.ultNsu, "000000000000006");
  assert.equal(r.maxNsu, "000000000000009");
  assert.deepEqual(r.documentos[0], {
    nsu: "000000000000001",
    tipo: "resumo",
    chave,
    emitente: "A & B Ltda",
    emitenteCnpj: "11222333000181",
    emissao: "2026-12-28T10:00:00-03:00",
    valor: 980,
    xml: null,
  });
  assert.deepEqual(r.documentos[1], {
    nsu: "000000000000002",
    tipo: "completa",
    chave,
    emitente: "Fornecedor São João",
    emitenteCnpj: "11222333000181",
    emissao: "2026-12-27T09:00:00-03:00",
    valor: 250,
    xml: completa,
  });
  assert.deepEqual(
    r.documentos.slice(2).map((d) => [d.nsu.slice(-1), d.tipo, d.chave]),
    [
      ["3", "cancelamento", chave],
      ["4", "cancelamento", chave],
    ],
  );
});

test("sem documento (137) e consumo indevido (656) não têm lote", async () => {
  const vazio = await lerRetDist(resposta("137"));
  assert.deepEqual([vazio.cStat, vazio.documentos], ["137", []]);
  const bloqueio = await lerRetDist(resposta("656", "", "000000000000042"));
  assert.deepEqual([bloqueio.motivo, bloqueio.ultNsu], ["Motivo 656", "000000000000042"]);
});

test("resposta sem retDistDFeInt ou com documento ilegível é erro, para o NSU não avançar", async () => {
  await assert.rejects(() => lerRetDist("<html>erro</html>"), /resposta/i);
  const ruim = `<docZip NSU="000000000000001" schema="resNFe_v1.01.xsd">AAAA</docZip>`;
  await assert.rejects(() => lerRetDist(resposta("138", ruim)));
});

test("nota completa com aspas simples no Id (ou só a chave no protocolo) não é descartada", async () => {
  for (const xml of [
    completa.replace(`Id="NFe${chave}"`, `Id='NFe${chave}'`),
    completa
      .replace(` Id="NFe${chave}"`, "")
      .replace("<infProt>", `<infProt><chNFe>${chave}</chNFe>`),
  ]) {
    const r = await lerRetDist(resposta("138", docZip(2, "procNFe_v4.00.xsd", xml)));
    assert.equal(r.documentos[0]?.chave, chave);
  }
});

test("documento conhecido sem chave é erro: o NSU não passa por cima dele", async () => {
  for (const [schema, xml] of [
    ["procNFe_v4.00.xsd", "<nfeProc/>"],
    ["resNFe_v1.01.xsd", "<resNFe/>"],
    ["resEvento_v1.01.xsd", "<resEvento><tpEvento>110111</tpEvento></resEvento>"],
  ]) {
    await assert.rejects(
      () => lerRetDist(resposta("138", docZip(7, schema!, xml!))),
      /000000000000007/,
    );
  }
});

test("resumo de nota cancelada (cSitNFe 3) já vem marcado", async () => {
  const xml = resumo.replace("<cSitNFe>1</cSitNFe>", "<cSitNFe>3</cSitNFe>");
  const r = await lerRetDist(resposta("138", docZip(8, "resNFe_v1.01.xsd", xml)));
  assert.equal(r.documentos[0]?.cancelada, true);
});

test("pedido pela chave, só para NF-e (modelo 55)", () => {
  const p = { ambiente: "producao" as const, cUF: "35", cnpj: "11222333000181", chave };
  assert.equal(
    montarConsChave(p),
    `<distDFeInt ${NS} versao="1.01"><tpAmb>1</tpAmb><cUFAutor>35</cUFAutor><CNPJ>11222333000181</CNPJ><consChNFe><chNFe>${chave}</chNFe></consChNFe></distDFeInt>`,
  );
  const nfce = chave.slice(0, 20) + "65" + chave.slice(22);
  for (const ruim of ["123", `${chave}<x>`, nfce])
    assert.throws(() => montarConsChave({ ...p, chave: ruim }), /chave/i);
});
