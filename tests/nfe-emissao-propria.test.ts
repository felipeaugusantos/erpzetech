import assert from "node:assert/strict";
import { test } from "node:test";
import {
  conferirLiberacao,
  enderecoDoEmitente,
  interpretarConsulta,
  interpretarEnvio,
  montarNfeProc,
} from "../src/lib/nfe-emissao-propria.server.ts";

const CHAVE = "35261211222333000181550010000001231000012345";

const envio = (lote: string, prot = "") =>
  `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body><nfeResultMsg>` +
  `<retEnviNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>2</tpAmb><verAplic>SP_NFE_PL_009_V4</verAplic>${lote}${prot}</retEnviNFe>` +
  `</nfeResultMsg></soap:Body></soap:Envelope>`;
const protocolo = (cStat: string, motivo: string, nProt = "135260000000001") =>
  `<protNFe versao="4.00"><infProt><tpAmb>2</tpAmb><verAplic>SP</verAplic><chNFe>${CHAVE}</chNFe><dhRecbto>2026-12-19T12:00:00-03:00</dhRecbto>` +
  `${cStat === "100" ? `<nProt>${nProt}</nProt>` : ""}<digVal>abc=</digVal><cStat>${cStat}</cStat><xMotivo>${motivo}</xMotivo></infProt></protNFe>`;

test("envio autorizado devolve protocolo e guarda o protNFe", () => {
  const r = interpretarEnvio(
    envio(
      "<cStat>104</cStat><xMotivo>Lote processado</xMotivo>",
      protocolo("100", "Autorizado o uso da NF-e"),
    ),
    CHAVE,
  );
  assert.equal(r.status, "autorizado");
  assert.equal(r.cStat, "100");
  assert.equal(r.chave, CHAVE);
  assert.equal(r.id, CHAVE);
  assert.equal(r.autorizacao.numero_protocolo, "135260000000001");
  assert.equal(r.autorizacao.motivo_status, "Autorizado o uso da NF-e");
  assert.match(r.xml_protocolo ?? "", /^<protNFe versao="4\.00"><infProt>/);
});

test("rejeição, denegação e lote em processamento não viram autorizada", () => {
  const rej = interpretarEnvio(
    envio("<cStat>104</cStat>", protocolo("539", "Rejeicao: Duplicidade de NF-e")),
    CHAVE,
  );
  assert.equal(rej.status, "rejeitado");
  assert.equal(rej.autorizacao.numero_protocolo, null);
  assert.equal(
    interpretarEnvio(envio("<cStat>104</cStat>", protocolo("302", "Uso Denegado")), CHAVE).status,
    "denegado",
  );
  // erro de schema: o lote nem chega a ter protocolo
  const schema = interpretarEnvio(
    envio("<cStat>225</cStat><xMotivo>Rejeicao: Falha no Schema XML</xMotivo>"),
    CHAVE,
  );
  assert.equal(schema.status, "rejeitado");
  assert.match(schema.autorizacao.motivo_status ?? "", /Schema/);
  assert.equal(
    interpretarEnvio(envio("<cStat>105</cStat><xMotivo>Lote em processamento</xMotivo>"), CHAVE)
      .status,
    "processando",
  );
  // resposta que não é da Sefaz (falha do portal) nunca vira autorizada
  assert.equal(interpretarEnvio("<html>erro</html>", CHAVE).status, "rejeitado");
});

test("consulta por chave: autorizada, cancelada, não consta", () => {
  const ret = (cStat: string, motivo: string, extra = "") =>
    `<retConsSitNFe versao="4.00"><tpAmb>2</tpAmb><cStat>${cStat}</cStat><xMotivo>${motivo}</xMotivo><chNFe>${CHAVE}</chNFe>${extra}</retConsSitNFe>`;
  const ok = interpretarConsulta(
    ret("100", "Autorizado o uso da NF-e", protocolo("100", "Autorizado o uso da NF-e")),
    CHAVE,
  );
  assert.equal(ok.status, "autorizado");
  assert.equal(ok.autorizacao.numero_protocolo, "135260000000001");
  assert.ok(ok.xml_protocolo);
  // 100 sem protNFe não basta para dizer que autorizou
  assert.notEqual(interpretarConsulta(ret("100", "x"), CHAVE).status, "autorizado");
  assert.equal(
    interpretarConsulta(ret("101", "Cancelamento de NF-e homologado"), CHAVE).status,
    "cancelado",
  );
  assert.equal(
    interpretarConsulta(ret("217", "Rejeicao: NF-e nao consta na base de dados da SEFAZ"), CHAVE)
      .status,
    "processando",
  );
});

test("endereço do emitente vem do cadastro e falta de dado vira erro claro", () => {
  const empresa = {
    nome_fantasia: "Loja",
    endereco: "Rua A",
    numero: "",
    bairro: "Centro",
    cidade: "Sao Paulo",
    estado: "sp",
    cep: "01001-000",
    telefone: "(11) 3333-4444",
  };
  const e = enderecoDoEmitente(empresa, "3550308");
  assert.equal(e.nro, "S/N");
  assert.equal(e.UF, "SP");
  assert.equal(e.CEP, "01001000");
  assert.equal(e.fone, "1133334444");
  assert.throws(
    () => enderecoDoEmitente({ ...empresa, bairro: "", cep: "1" }, "3550308"),
    /faltando: bairro, CEP/,
  );
});

test("produção e contingência ficam bloqueadas no emissor próprio", () => {
  const ant = process.env["EMISSOR_PROPRIO_PRODUCAO"];
  try {
    delete process.env["EMISSOR_PROPRIO_PRODUCAO"];
    assert.throws(() => conferirLiberacao("producao", 1), /só para homologação/);
    assert.doesNotThrow(() => conferirLiberacao("homologacao", 1));
    assert.throws(() => conferirLiberacao("homologacao", 6), /SVC/);
    process.env["EMISSOR_PROPRIO_PRODUCAO"] = "1";
    assert.doesNotThrow(() => conferirLiberacao("producao", 1));
  } finally {
    if (ant === undefined) delete process.env["EMISSOR_PROPRIO_PRODUCAO"];
    else process.env["EMISSOR_PROPRIO_PRODUCAO"] = ant;
  }
});

test("nfeProc junta a NF-e assinada ao protocolo e tira o xmlns repetido", () => {
  const proc = montarNfeProc(
    '<NFe xmlns="http://www.portalfiscal.inf.br/nfe"><infNFe/></NFe>',
    protocolo("100", "ok"),
  );
  assert.match(
    proc,
    /^<\?xml version="1\.0" encoding="UTF-8"\?><nfeProc xmlns="http:\/\/www\.portalfiscal\.inf\.br\/nfe" versao="4\.00"><NFe><infNFe\/><\/NFe><protNFe/,
  );
});
