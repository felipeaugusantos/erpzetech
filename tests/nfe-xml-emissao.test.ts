import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import forge from "node-forge";
import {
  calcularItemIbsCbs,
  grupoIbsCbsDoItem,
  grupoTotalIbsCbs,
  totaisIbsCbs,
  TRIBUTACAO_INTEGRAL,
} from "../src/lib/ibs-cbs.ts";
import { abrirPfx, assinarInfNfe } from "../src/lib/nfe-assinatura.ts";
import { ideDevolucao } from "../src/lib/nfe-devolucao.ts";
import { montarNfeProc } from "../src/lib/nfe-emissao-propria.server.ts";
import {
  chaveDeAcesso,
  dataHoraNfe,
  digitoVerificador,
  loteEnviNfe,
  montarInfNfe,
  nfeComAssinatura,
  type DadosEmitente,
  type Obj,
} from "../src/lib/nfe-xml-emissao.ts";
import { grupoPisCofins } from "../src/lib/pis-cofins.ts";

const EMITENTE: DadosEmitente = {
  xFant: "Loja Teste",
  xLgr: "Rua das Flores",
  nro: "100",
  xBairro: "Centro",
  cMun: "3550308",
  xMun: "Sao Paulo",
  UF: "SP",
  CEP: "01001000",
  fone: "1133334444",
};

function certificadoDeTeste() {
  const par = forge.pki.rsa.generateKeyPair({ bits: 2048 });
  const cert = forge.pki.createCertificate();
  cert.publicKey = par.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date(Date.now() - 86_400_000);
  cert.validity.notAfter = new Date(Date.now() + 86_400_000);
  const attrs = [{ name: "commonName", value: "EMPRESA TESTE LTDA:11222333000181" }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(par.privateKey, forge.md.sha256.create());
  const asn1 = forge.pkcs12.toPkcs12Asn1(par.privateKey, [cert], "senha123", { algorithm: "3des" });
  return forge.util.encode64(forge.asn1.toDer(asn1).getBytes());
}

/** Objeto no mesmo formato que `transmitirNfe` monta para o emissor atual (ordem dos campos como no sistema). */
function notaDoSistema(extra: { devolucao?: boolean } = {}): Obj {
  const r = calcularItemIbsCbs({
    cst: TRIBUTACAO_INTEGRAL.cst,
    cClassTrib: TRIBUTACAO_INTEGRAL.cClassTrib,
    baseCalculo: 100,
    ano: 2026,
  });
  const pis = grupoPisCofins("PIS", { cst: "01", base: 100, aliquota: 0.65 });
  const cofins = grupoPisCofins("COFINS", { cst: "01", base: 100, aliquota: 3 });
  return {
    versao: "4.00",
    ide: {
      cUF: 35,
      natOp: "Venda de mercadoria",
      mod: 55,
      serie: 1,
      nNF: 123,
      dhEmi: "2026-12-19T15:30:45.123-00:00",
      tpNF: 1,
      idDest: 1,
      cMunFG: "3550308",
      tpImp: 1,
      tpEmis: 1,
      tpAmb: 2,
      finNFe: 1,
      indFinal: 1,
      indPres: 1,
      procEmi: 0,
      verProc: "ERP Ze Tech 1.0",
      ...(extra.devolucao ? ideDevolucao(["35261211222333000181550010000000011000000019"]) : {}),
    },
    emit: { CNPJ: "11222333000181", xNome: "EMPRESA TESTE LTDA", IE: "111111111111", CRT: 3 },
    dest: {
      CPF: "12345678909",
      xNome: "NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL",
      enderDest: {
        xLgr: "Rua B",
        nro: "S/N",
        xBairro: "Centro",
        cMun: "3550308",
        xMun: "Sao Paulo",
        UF: "SP",
        CEP: "01001000",
      },
      indIEDest: 9,
      email: "",
    },
    det: [
      {
        nItem: 1,
        prod: {
          cProd: "A1",
          cEAN: "SEM GTIN",
          xProd: "Produto & teste <1>",
          NCM: "22021000",
          CFOP: "5102",
          uCom: "UN",
          qCom: 2,
          vUnCom: 50,
          vProd: 100,
          cEANTrib: "SEM GTIN",
          uTrib: "UN",
          qTrib: 2,
          vUnTrib: 50,
          indTot: 1,
        },
        imposto: {
          ICMS: { ICMS00: { orig: 0, CST: "00", modBC: 3, vBC: 100, pICMS: 18, vICMS: 18 } },
          PIS: pis.grupo,
          COFINS: cofins.grupo,
          IBSCBS: grupoIbsCbsDoItem(r),
        },
      },
    ],
    total: {
      ICMSTot: {
        vBC: 100,
        vICMS: 18,
        vICMSDeson: 0,
        vFCP: 0,
        vBCST: 0,
        vST: 0,
        vFCPST: 0,
        vFCPSTRet: 0,
        vFCPUFDest: 0,
        vICMSUFDest: 0,
        vICMSUFRemet: 0,
        vProd: 100,
        vFrete: 0,
        vSeg: 0,
        vDesc: 0,
        vII: 0,
        vIPI: 0,
        vIPIDevol: 0,
        vPIS: 0.65,
        vCOFINS: 3,
        vOutro: 0,
        vNF: 100,
      },
      IBSCBSTot: grupoTotalIbsCbs(totaisIbsCbs([r])),
    },
    transp: { modFrete: 9 },
    pag: { detPag: [{ indPag: 0, tPag: "01", vPag: 100 }] },
    infAdic: { infCpl: "Pedido  1\n com  espaços" },
  } as Obj;
}

test("dígito verificador da chave (módulo 11) confere com o cálculo conhecido", () => {
  // 43 dígitos de exemplo; o DV é calculado à mão: soma ponderada 2..9 da direita para a esquerda.
  const base = "3526121122233300018155001000000012100000123";
  let soma = 0;
  [...base].reverse().forEach((d, i) => (soma += Number(d) * ((i % 8) + 2)));
  const esperado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  assert.equal(digitoVerificador(base), esperado);
  assert.throws(() => digitoVerificador("123"), /inválida/);
});

test("chave de acesso: 44 dígitos, AAMM da emissão e número preenchido", () => {
  const chave = chaveDeAcesso({
    cUF: 35,
    dhEmi: "2026-12-19T12:00:00-03:00",
    cnpj: "11.222.333/0001-81",
    mod: 55,
    serie: 1,
    nNF: 123,
    tpEmis: 1,
    cNF: "00001234",
  });
  assert.equal(chave.length, 44);
  assert.equal(chave.slice(0, 2), "35");
  assert.equal(chave.slice(2, 6), "2612");
  assert.equal(chave.slice(6, 20), "11222333000181");
  assert.equal(chave.slice(20, 22), "55");
  assert.equal(chave.slice(22, 25), "001");
  assert.equal(chave.slice(25, 34), "000000123");
  assert.equal(chave.slice(34, 35), "1");
  assert.equal(chave.slice(35, 43), "00001234");
});

test("data e hora seguem o fuso da UF e não levam milissegundos", () => {
  assert.equal(dataHoraNfe("2026-12-19T15:30:45.123Z", "SP"), "2026-12-19T12:30:45-03:00");
  assert.equal(dataHoraNfe("2026-12-19T15:30:45.123Z", "AM"), "2026-12-19T11:30:45-04:00");
  assert.equal(dataHoraNfe("2026-01-01T01:00:00Z", "SP"), "2025-12-31T22:00:00-03:00");
});

test("campos saem na ordem do schema e com o formato certo, sem elementos vazios", () => {
  const n = montarInfNfe(notaDoSistema(), EMITENTE, { cNF: "00001234" });
  const x = n.infNFe;
  assert.match(x, /^<infNFe Id="NFe\d{44}" versao="4\.00">/);
  assert.equal(n.chave.length, 44);
  // ide em ordem do schema, com cNF e cDV acrescentados
  assert.match(
    x,
    /<ide><cUF>35<\/cUF><cNF>00001234<\/cNF><natOp>.*<\/natOp><mod>55<\/mod><serie>1<\/serie><nNF>123<\/nNF><dhEmi>2026-12-19T12:30:45-03:00<\/dhEmi><tpNF>1<\/tpNF><idDest>1<\/idDest><cMunFG>3550308<\/cMunFG><tpImp>1<\/tpImp><tpEmis>1<\/tpEmis><cDV>\d<\/cDV><tpAmb>2<\/tpAmb>/,
  );
  assert.match(x, /<procEmi>0<\/procEmi>/);
  // emit com endereço, na ordem
  assert.match(
    x,
    /<emit><CNPJ>11222333000181<\/CNPJ><xNome>[^<]*<\/xNome><xFant>Loja Teste<\/xFant><enderEmit><xLgr>Rua das Flores<\/xLgr>.*<cPais>1058<\/cPais><xPais>BRASIL<\/xPais><fone>1133334444<\/fone><\/enderEmit><IE>111111111111<\/IE><CRT>3<\/CRT><\/emit>/,
  );
  // det com nItem como atributo; escape de & e <; quantidades e valores
  assert.match(x, /<det nItem="1"><prod>/);
  assert.match(x, /<xProd>Produto &amp; teste &lt;1&gt;<\/xProd>/);
  assert.match(x, /<qCom>2<\/qCom>/);
  assert.match(x, /<vUnCom>50\.00<\/vUnCom>/);
  assert.match(x, /<pICMS>18\.00<\/pICMS>/);
  // ICMSTot na ordem do schema (vFCPUFDest antes de vFCP, vNF no fim)
  assert.match(
    x,
    /<ICMSTot><vBC>100\.00<\/vBC><vICMS>18\.00<\/vICMS><vICMSDeson>0\.00<\/vICMSDeson><vFCPUFDest>0\.00<\/vFCPUFDest><vICMSUFDest>0\.00<\/vICMSUFDest><vICMSUFRemet>0\.00<\/vICMSUFRemet><vFCP>0\.00<\/vFCP>/,
  );
  assert.match(x, /<vOutro>0\.00<\/vOutro><vNF>100\.00<\/vNF><\/ICMSTot>/);
  // texto livre com espaços e quebras normalizados; e-mail vazio omitido
  assert.match(x, /<infCpl>Pedido 1 com espaços<\/infCpl>/);
  assert.doesNotMatch(x, /<email>/);
  assert.doesNotMatch(x, /<([A-Za-z]+)><\/\1>|<[A-Za-z]+\/>/);
  assert.doesNotMatch(x, />\s+</);
});

test("campo fora do leiaute é recusado em vez de enviado errado", () => {
  const nota = notaDoSistema();
  (nota["ide"] as Obj)["campoInventado"] = 1;
  assert.throws(() => montarInfNfe(nota, EMITENTE), /campoInventado não existe em infNFe\/ide/);
});

test("venda normal sai sem NFref", () => {
  const n = montarInfNfe(notaDoSistema(), EMITENTE, { cNF: "00001234" });
  assert.match(n.infNFe, /<finNFe>1<\/finNFe>/);
  assert.doesNotMatch(n.infNFe, /<NFref>|<refNFe>/);
});

test("devolução leva NFref com a chave referenciada", () => {
  const n = montarInfNfe(notaDoSistema({ devolucao: true }), EMITENTE, { cNF: "00001234" });
  assert.match(n.infNFe, /<finNFe>4<\/finNFe><indFinal>1<\/indFinal><indPres>0<\/indPres>/);
  assert.match(
    n.infNFe,
    /<NFref><refNFe>35261211222333000181550010000000011000000019<\/refNFe><\/NFref>/,
  );
});

test("assinatura confere (digest e RSA) e o lote envolve a nota", () => {
  const emitente = abrirPfx(certificadoDeTeste(), "senha123");
  const n = montarInfNfe(notaDoSistema(), EMITENTE, { cNF: "00001234" });
  const sig = assinarInfNfe(n.infNFe, emitente);
  const nfe = nfeComAssinatura(n.infNFe, sig);
  const lote = loteEnviNfe(nfe, 7);

  const canonico = n.infNFe.replace(
    "<infNFe ",
    '<infNFe xmlns="http://www.portalfiscal.inf.br/nfe" ',
  );
  const digest = forge.util.encode64(
    forge.md.sha1.create().update(forge.util.encodeUtf8(canonico)).digest().getBytes(),
  );
  assert.match(sig, new RegExp(`<DigestValue>${digest.replace(/[+/=]/g, "\\$&")}</DigestValue>`));
  const signedInfo = /<SignedInfo>(.*?)<\/SignedInfo>/.exec(sig)?.[1] ?? "";
  const valor = /<SignatureValue>(.*?)<\/SignatureValue>/.exec(sig)?.[1] ?? "";
  const cert = forge.pki.certificateFromAsn1(
    forge.asn1.fromDer(
      forge.util.decode64(/<X509Certificate>(.*?)<\/X509Certificate>/.exec(sig)?.[1] ?? ""),
    ),
  );
  const md = forge.md.sha1.create();
  md.update(
    `<SignedInfo xmlns="http://www.w3.org/2000/09/xmldsig#">${signedInfo}</SignedInfo>`,
    "utf8",
  );
  assert.equal(
    (cert.publicKey as forge.pki.rsa.PublicKey).verify(
      md.digest().getBytes(),
      forge.util.decode64(valor),
    ),
    true,
  );
  assert.match(
    lote,
    /^<enviNFe xmlns="http:\/\/www\.portalfiscal\.inf\.br\/nfe" versao="4\.00"><idLote>7<\/idLote><indSinc>1<\/indSinc><NFe /,
  );
  assert.throws(
    () => abrirPfx(certificadoDeTeste(), "errada"),
    (e: Error) => !/errada/.test(e.message),
  );
});

// Validação contra o XSD oficial: só roda quando NFE_XSD_DIR aponta para a pasta dos schemas (não ficam no projeto).
const XSD = process.env["NFE_XSD_DIR"];
const temXmllint =
  spawnSync("xmllint", ["--version"]).status === 0 ||
  spawnSync("xmllint", ["--version"]).error === undefined;
test(
  "lote assinado valida contra o schema oficial enviNFe 4.00",
  { skip: !XSD || !existsSync(XSD) || !temXmllint },
  () => {
    const emitente = abrirPfx(certificadoDeTeste(), "senha123");
    for (const devolucao of [false, true]) {
      const n = montarInfNfe(notaDoSistema({ devolucao }), EMITENTE, { cNF: "00001234" });
      const lote = loteEnviNfe(nfeComAssinatura(n.infNFe, assinarInfNfe(n.infNFe, emitente)), 1);
      const dir = mkdtempSync(join(tmpdir(), "nfe-"));
      try {
        const arq = join(dir, "lote.xml");
        writeFileSync(arq, `<?xml version="1.0" encoding="UTF-8"?>${lote}`);
        const r = spawnSync(
          "xmllint",
          ["--noout", "--schema", join(XSD ?? "", "enviNFe_v4.00.xsd"), arq],
          { encoding: "utf8" },
        );
        assert.equal(r.status, 0, r.stderr);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  },
);

test(
  "nfeProc (nota autorizada + protocolo) valida contra o schema oficial procNFe 4.00",
  { skip: !XSD || !existsSync(XSD) || !temXmllint },
  () => {
    const emitente = abrirPfx(certificadoDeTeste(), "senha123");
    const n = montarInfNfe(notaDoSistema(), EMITENTE, { cNF: "00001234" });
    const nfe = nfeComAssinatura(n.infNFe, assinarInfNfe(n.infNFe, emitente));
    const prot =
      `<protNFe versao="4.00"><infProt><tpAmb>2</tpAmb><verAplic>SP_NFE_PL_009_V4</verAplic><chNFe>${n.chave}</chNFe>` +
      `<dhRecbto>2026-12-19T12:31:00-03:00</dhRecbto><nProt>135260000000001</nProt><digVal>AAAAAAAAAAAAAAAAAAAAAAAAAAA=</digVal>` +
      `<cStat>100</cStat><xMotivo>Autorizado o uso da NF-e</xMotivo></infProt></protNFe>`;
    const dir = mkdtempSync(join(tmpdir(), "nfe-"));
    try {
      const arq = join(dir, "proc.xml");
      writeFileSync(arq, montarNfeProc(nfe, prot));
      const r = spawnSync(
        "xmllint",
        ["--noout", "--schema", join(XSD ?? "", "procNFe_v4.00.xsd"), arq],
        {
          encoding: "utf8",
        },
      );
      assert.equal(r.status, 0, r.stderr);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test(
  "todas as variações que o sistema monta (ICMS, PIS/COFINS, DIFAL, complementar, responsável técnico) validam no schema",
  { skip: !XSD || !existsSync(XSD) || !temXmllint },
  () => {
    const emitente = abrirPfx(certificadoDeTeste(), "senha123");
    const icms: Record<string, Obj> = {
      SN101: { ICMSSN101: { orig: 0, CSOSN: "101", pCredSN: 0, vCredICMSSN: 0 } },
      SN102: { ICMSSN102: { orig: 0, CSOSN: "102" } },
      SN103: { ICMSSN103: { orig: 0, CSOSN: "103" } },
      SN300: { ICMSSN300: { orig: 0, CSOSN: "300" } },
      SN400: { ICMSSN400: { orig: 0, CSOSN: "400" } },
      SN500: { ICMSSN500: { orig: 0, CSOSN: "500", vBCSTRet: 100, pST: 18, vICMSSTRet: 18 } },
      SN900: { ICMSSN900: { orig: 0, CSOSN: "900", modBC: 3, vBC: 100, pICMS: 18, vICMS: 18 } },
      C00: { ICMS00: { orig: 0, CST: "00", modBC: 3, vBC: 100, pICMS: 18, vICMS: 18 } },
      C40: { ICMS40: { orig: 0, CST: "40" } },
      C41: { ICMS41: { orig: 0, CST: "41" } },
      C50: { ICMS50: { orig: 0, CST: "50" } },
      C51: { ICMS51: { orig: 0, CST: "51" } },
      C60: { ICMS60: { orig: 0, CST: "60", vBCSTRet: 100, pST: 18, vICMSSTRet: 18 } },
    };
    const pisCofins = [
      ["01", 100, 0.65],
      ["49", 100, 1.65],
      ["07", 0, 0],
    ] as const;
    const casos: [string, (n: Obj) => void][] = [];
    for (const [nome, grupo] of Object.entries(icms)) {
      casos.push([
        `ICMS ${nome}`,
        (n) => ((((n["det"] as Obj[])[0] as Obj)["imposto"] as Obj)["ICMS"] = grupo),
      ]);
    }
    for (const [cst, base, aliq] of pisCofins) {
      casos.push([
        `PIS/COFINS ${cst}`,
        (n) => {
          const imp = ((n["det"] as Obj[])[0] as Obj)["imposto"] as Obj;
          imp["PIS"] = grupoPisCofins("PIS", { cst, base, aliquota: aliq }).grupo as Obj;
          imp["COFINS"] = grupoPisCofins("COFINS", { cst, base, aliquota: aliq }).grupo as Obj;
        },
      ]);
    }
    casos.push([
      "DIFAL interestadual",
      (n) => {
        (n["ide"] as Obj)["idDest"] = 2;
        const imp = ((n["det"] as Obj[])[0] as Obj)["imposto"] as Obj;
        imp["ICMSUFDest"] = {
          vBCUFDest: 100,
          vBCFCPUFDest: 100,
          pFCPUFDest: 2,
          pICMSUFDest: 18,
          pICMSInter: 12,
          pICMSInterPart: 100,
          vFCPUFDest: 2,
          vICMSUFDest: 6,
          vICMSUFRemet: 0,
        };
        imp["vTotTrib"] = 12.34;
      },
    ]);
    casos.push([
      "complementar (item só de valor, uma nota referenciada)",
      (n) => {
        Object.assign(n["ide"] as Obj, {
          finNFe: 2,
          tpNF: 1,
          indPres: 0,
          NFref: [{ refNFe: "35261211222333000181550010000000011000000019" }],
        });
        Object.assign(((n["det"] as Obj[])[0] as Obj)["prod"] as Obj, {
          qCom: 0,
          vUnCom: 0,
          qTrib: 0,
          vUnTrib: 0,
          vProd: 25.5,
        });
      },
    ]);
    casos.push([
      "responsável técnico e informações adicionais",
      (n) => {
        n["infRespTec"] = {
          CNPJ: "11222333000181",
          xContato: "Suporte",
          email: "a@b.com",
          fone: "1133334444",
        };
      },
    ]);

    const dir = mkdtempSync(join(tmpdir(), "nfe-"));
    try {
      for (const [nome, ajusta] of casos) {
        const nota = notaDoSistema();
        ajusta(nota);
        const n = montarInfNfe(nota, EMITENTE, { cNF: "00001234" });
        const lote = loteEnviNfe(nfeComAssinatura(n.infNFe, assinarInfNfe(n.infNFe, emitente)), 1);
        const arq = join(dir, "v.xml");
        writeFileSync(arq, `<?xml version="1.0" encoding="UTF-8"?>${lote}`);
        const r = spawnSync(
          "xmllint",
          ["--noout", "--schema", join(XSD ?? "", "enviNFe_v4.00.xsd"), arq],
          {
            encoding: "utf8",
          },
        );
        assert.equal(r.status, 0, `${nome}: ${r.stderr}`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
