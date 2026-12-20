import assert from "node:assert/strict";
import { test } from "node:test";
import { barrasCode128C, chaveFormatada, lerNfeProc } from "../src/lib/danfe.ts";

const CHAVE = "35261213322613000197550010000002441627227680";
const XML = `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${CHAVE}" versao="4.00"><ide><natOp>Venda de ativo &amp; outros</natOp><serie>1</serie><nNF>244</nNF><dhEmi>2026-12-19T22:04:43-03:00</dhEmi><tpNF>1</tpNF><tpAmb>2</tpAmb></ide><emit><CNPJ>13322613000197</CNPJ><xNome>EMITENTE TESTE</xNome><enderEmit><xLgr>Rua A</xLgr><nro>1</nro><xBairro>Centro</xBairro><xMun>RIBEIRAO PRETO</xMun><UF>SP</UF><CEP>14051100</CEP></enderEmit><IE>582535200117</IE></emit><dest><CNPJ>27103347000116</CNPJ><xNome>CLIENTE</xNome><enderDest><xLgr>Av B</xLgr><nro>2</nro><xMun>Ribeirão Preto</xMun><UF>SP</UF><CEP>14021610</CEP></enderDest><IE>137134386117</IE></dest><det nItem="1"><prod><cProd>P1</cProd><xProd>Veículo</xProd><NCM>87032100</NCM><CFOP>5551</CFOP><uCom>UN</uCom><qCom>1</qCom><vUnCom>30000.00</vUnCom><vProd>30000.00</vProd></prod><imposto><ICMS><ICMSSN900><orig>0</orig><CSOSN>900</CSOSN><vBC>30000.00</vBC><pICMS>18.00</pICMS><vICMS>5400.00</vICMS></ICMSSN900></ICMS><PIS><PISOutr><CST>99</CST><vBC>1.00</vBC></PISOutr></PIS></imposto></det><total><ICMSTot><vBC>30000.00</vBC><vICMS>5400.00</vICMS><vProd>30000.00</vProd><vNF>30000.00</vNF></ICMSTot></total><transp><modFrete>9</modFrete></transp></infNFe></NFe><protNFe versao="4.00"><infProt><chNFe>${CHAVE}</chNFe><dhRecbto>2026-12-19T22:04:46-03:00</dhRecbto><nProt>135260011722492</nProt><cStat>100</cStat></infProt></protNFe></nfeProc>`;

test("o DANFE mostra o que está no XML autorizado, não o cadastro", () => {
  const d = lerNfeProc(XML);
  assert.equal(d.chave, CHAVE);
  assert.equal(d.protocolo, "135260011722492");
  assert.equal(d.natureza, "Venda de ativo & outros");
  assert.equal(d.homologacao, true);
  assert.equal(d.emitente.ie, "582535200117");
  assert.equal(d.destinatario.documento, "27103347000116");
  assert.equal(d.itens.length, 1);
  assert.deepEqual(
    [d.itens[0]!.cfop, d.itens[0]!.cst, d.itens[0]!.baseIcms, d.itens[0]!.valorIcms],
    ["5551", "0900", "30000.00", "5400.00"],
  );
  assert.equal(d.totais.vNF, "30000.00");
});

test("XML sem protocolo da Sefaz não vira DANFE", () => {
  assert.throws(() => lerNfeProc(XML.replace(/<protNFe[\s\S]*<\/protNFe>/, "")), /protocolo/);
});

test("código de barras da chave: Code 128 C com início, dígito verificador e parada", () => {
  const barras = barrasCode128C(CHAVE);
  // 22 pares + início + verificador (11 módulos cada) + parada (13 módulos)
  assert.equal(barras.length, 24 * 11 + 13);
  assert.ok(barras.startsWith("11010011100")); // início C
  assert.ok(barras.endsWith("1100011101011")); // parada
  // "00" é o símbolo 0; com um único par o verificador é (105 + 0*1) % 103 = 2
  assert.equal(
    barrasCode128C("00"),
    "11010011100" + "11011001100" + "11001100110" + "1100011101011",
  );
  assert.throws(() => barrasCode128C("123"));
  assert.equal(chaveFormatada("12345678"), "1234 5678");
});

const GRUPO_RTC = `<IBSCBS><CST>200</CST><cClassTrib>200001</cClassTrib><gIBSCBS><vBC>24599.00</vBC><gIBSUF><pIBSUF>0.1000</pIBSUF><gRed><pRedAliq>60.00</pRedAliq><pAliqEfet>0.0400</pAliqEfet></gRed><vIBSUF>9.84</vIBSUF></gIBSUF><gIBSMun><pIBSMun>0.0000</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>9.84</vIBS><gCBS><pCBS>0.9000</pCBS><gRed><pAliqEfet>0.3600</pAliqEfet></gRed><vCBS>88.56</vCBS></gCBS></gIBSCBS></IBSCBS><IS><CSTIS>000</CSTIS><vBCIS>30000.00</vBCIS><pIS>1.00</pIS><pISEspec>0.50</pISEspec><uTrib>UN</uTrib><qTrib>1.0000</qTrib><vIS>300.50</vIS></IS>`;
const TOTAL_RTC = `<IBSCBSTot><vBCIBSCBS>24599.00</vBCIBSCBS><gIBS><gIBSUF><vIBSUF>9.84</vIBSUF></gIBSUF><gIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>9.84</vIBS></gIBS><gCBS><vCBS>88.56</vCBS></gCBS><gMono><vIBSMono>12.34</vIBSMono><vCBSMono>56.78</vCBSMono><vIBSMonoReten>1.23</vIBSMonoReten><vCBSMonoReten>5.67</vCBSMonoReten></gMono></IBSCBSTot><ISTot><vIS>300.50</vIS></ISTot><vNFTot>30398.90</vNFTot>`;
export const XML_REFORMA_TESTE = XML.replace("</emit>", "<CRT>3</CRT></emit>")
  .replace("</imposto>", `${GRUPO_RTC}</imposto>`)
  .replace("</total>", `${TOTAL_RTC}</total>`);

test("DANFE preserva ausência de IBS/CBS/IS e não inventa valores", () => {
  const d = lerNfeProc(XML);
  assert.equal(d.itens[0]!.reforma, null);
  assert.deepEqual(d.reforma, []);
  assert.equal(d.totalComTributos, "");
});

test("DANFE lê CBS, IBS UF/município, IS, CRT e classificação do grupo correto", () => {
  const d = lerNfeProc(XML_REFORMA_TESTE);
  assert.equal(d.emitente.crt, "3");
  assert.equal(d.totalComTributos, "30398.90");
  const r = d.itens[0]!.reforma!;
  assert.deepEqual(
    [r.cst, r.classificacao, r.base, r.valorUf, r.valorMunicipio, r.valorCbs, r.baseIs, r.valorIs],
    ["200", "200001", "24599.00", "9.84", "0.00", "88.56", "30000.00", "300.50"],
  );
  assert.equal(d.itens[0]!.baseIcms, "30000.00");
  assert.equal(d.reforma.find((c) => c.rotulo === "CBS")!.valor, "88.56");
  assert.equal(d.reforma.find((c) => c.rotulo === "IMPOSTO SELETIVO")!.valor, "300.50");
  assert.equal(d.reforma.find((c) => c.rotulo === "IBS MONO RETENÇÃO")!.valor, "1.23");
});

test("DANFE mostra alíquota efetiva com redução, incluindo zero, e vigente sem redução", () => {
  const r = lerNfeProc(XML_REFORMA_TESTE).itens[0]!.reforma!;
  assert.deepEqual(
    [r.aliquotaUf, r.aliquotaMunicipio, r.aliquotaCbs],
    ["0.0400", "0.0000", "0.3600"],
  );
  assert.equal(
    lerNfeProc(
      XML_REFORMA_TESTE.replace("<pAliqEfet>0.0400</pAliqEfet>", "<pAliqEfet>0.0000</pAliqEfet>"),
    ).itens[0]!.reforma!.aliquotaUf,
    "0.0000",
  );
});

test("DANFE distingue IS por unidade e IBS/CBS monofásicos de percentuais", () => {
  const mono = `<gIBSCBSMono><gMonoPadrao><qBCMono>2.0000</qBCMono><adRemIBS>1.2345</adRemIBS><adRemCBS>2.3456</adRemCBS><vIBSMono>2.47</vIBSMono><vCBSMono>4.69</vCBSMono></gMonoPadrao></gIBSCBSMono>`;
  const x = XML_REFORMA_TESTE.replace(/<gIBSCBS>[\s\S]*?<\/gIBSCBS>/, mono);
  const r = lerNfeProc(x).itens[0]!.reforma!;
  assert.equal(r.aliquotaCbs, "");
  assert.equal(r.base, "");
  assert.equal(r.especificos.find((c) => c.rotulo === "IBS mono: R$/un")!.valor, "1.2345");
  assert.equal(
    r.especificos.find((c) => c.rotulo === "IS: alíquota específica por unidade")!.valor,
    "0.50",
  );
  assert.equal(r.especificos.find((c) => c.rotulo === "IS: unidade tributável")!.valor, "UN");
});
