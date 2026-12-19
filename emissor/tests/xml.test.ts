import assert from "node:assert/strict";
import { test } from "node:test";
import { chaveValida, codigoNumerico, digitoVerificador, montarChave } from "../src/chave.ts";
import { dataHoraNfe, formatarNumero, payloadParaXml } from "../src/xml.ts";
import { payloadAmostra } from "./amostra.ts";

function posicoes(xml: string, tags: string[]): number[] {
  return tags.map((t) => {
    const i = xml.search(new RegExp(`<${t}[ >]`));
    assert.ok(i >= 0, `tag ${t} ausente`);
    return i;
  });
}
function emOrdem(xml: string, tags: string[]) {
  const p = posicoes(xml, tags);
  assert.deepEqual(
    [...p].sort((a, b) => a - b),
    p,
    `fora de ordem: ${tags.join(", ")}`,
  );
}

test("dígito verificador módulo 11 (exemplo do manual: base de 43 dígitos)", () => {
  // pesos 2..9 da direita para a esquerda: soma 1*2+0*3+...; base só de zeros dá DV 0
  assert.equal(digitoVerificador("0".repeat(43)), 0);
  assert.equal(digitoVerificador("0".repeat(42) + "1"), 9); // soma 1*2 = 2 → 11 - 2
  const { chave } = montarChave({
    cUF: 35,
    dataEmissao: new Date("2026-12-19T15:00:00Z"),
    cnpj: "11222333000181",
    mod: 55,
    serie: 1,
    nNF: 123,
    tpEmis: 1,
    cNF: "12345679",
  });
  assert.equal(chave.length, 44);
  assert.ok(chaveValida(chave));
  assert.ok(
    chave.startsWith("352612" + "11222333000181" + "55" + "001" + "000000123" + "1" + "12345679"),
  );
  assert.equal(chaveValida(chave.slice(0, 43) + String((Number(chave[43]) + 1) % 10)), false);
});

test("o código numérico é repetível e nunca igual ao número da nota", () => {
  const a = codigoNumerico("11222333000181", 55, 1, 123);
  assert.equal(a, codigoNumerico("11222333000181", 55, 1, 123));
  assert.notEqual(a, codigoNumerico("11222333000181", 55, 1, 124));
  assert.match(a, /^\d{8}$/);
  assert.notEqual(Number(a), 123);
});

test("data e número no formato do XSD", () => {
  assert.equal(dataHoraNfe(new Date("2026-12-19T15:30:45.123Z")), "2026-12-19T12:30:45-03:00");
  assert.equal(formatarNumero("vProd", 21), "21.00");
  assert.equal(formatarNumero("vUnCom", 10.5), "10.50");
  assert.equal(formatarNumero("vUnCom", 0.123456), "0.123456");
  assert.equal(formatarNumero("qCom", 2), "2");
  assert.equal(formatarNumero("qCom", 1.5), "1.5");
  assert.equal(formatarNumero("pICMS", 18), "18.00");
  assert.equal(formatarNumero("nNF", 123), "123");
});

test("XML da nota: Id, namespace, atributo nItem, escape e sem 'versao' como filho", () => {
  const { xml, chave } = payloadParaXml(payloadAmostra());
  assert.ok(
    xml.startsWith(
      '<?xml version="1.0" encoding="UTF-8"?><NFe xmlns="http://www.portalfiscal.inf.br/nfe">',
    ),
  );
  assert.ok(xml.includes(`<infNFe versao="4.00" Id="NFe${chave}">`));
  assert.ok(!xml.includes("<versao>"));
  assert.ok(xml.includes('<det nItem="1">'));
  assert.ok(xml.includes("PRODUTO &amp; TESTE &lt;1&gt;"));
  assert.ok(xml.includes("<dhEmi>2026-12-19T12:30:45-03:00</dhEmi>"));
  assert.ok(xml.includes(`<cDV>${chave[43]}</cDV>`));
  assert.ok(xml.includes("<vUnCom>10.50</vUnCom>"));
  assert.ok(xml.includes("<qCom>2</qCom>"));
});

test("ordem dos campos segue o XSD (ide, emit, imposto, ICMSTot, infRespTec depois de infAdic)", () => {
  const { xml } = payloadParaXml(payloadAmostra());
  emOrdem(xml, [
    "cUF",
    "cNF",
    "natOp",
    "mod",
    "serie",
    "nNF",
    "dhEmi",
    "tpNF",
    "idDest",
    "cMunFG",
    "tpImp",
    "tpEmis",
    "cDV",
    "tpAmb",
    "finNFe",
    "indFinal",
    "indPres",
    "procEmi",
    "verProc",
  ]);
  emOrdem(xml, ["xNome", "enderEmit", "IE", "CRT"]);
  emOrdem(xml, ["vTotTrib", "ICMS", "PIS", "COFINS"]);
  emOrdem(xml.slice(xml.indexOf("<ICMSTot>")), [
    "vBC",
    "vICMS",
    "vICMSDeson",
    "vFCPUFDest",
    "vFCP",
    "vProd",
    "vNF",
    "vTotTrib",
  ]);
  emOrdem(xml, ["det", "total", "transp", "pag", "infAdic", "infRespTec"]);
});

test("contingência: dhCont e xJust depois de verProc", () => {
  const p = payloadAmostra();
  Object.assign(p.infNFe.ide, {
    tpEmis: 6,
    dhCont: "2026-12-19T15:00:00.000-00:00",
    xJust: "SEFAZ fora do ar para teste",
  });
  const { xml } = payloadParaXml(p);
  emOrdem(xml, ["verProc", "dhCont", "xJust"]);
  assert.ok(xml.includes("<dhCont>2026-12-19T12:00:00-03:00</dhCont>"));
});

test("a mesma nota gera a mesma chave (reenvio não duplica)", () => {
  assert.equal(payloadParaXml(payloadAmostra()).chave, payloadParaXml(payloadAmostra()).chave);
});

test("recusa nota sem endereço do emitente ou com CNPJ ruim", () => {
  const sem = payloadAmostra();
  delete (sem.infNFe.emit as Record<string, unknown>)["enderEmit"];
  assert.throws(() => payloadParaXml(sem), /enderEmit/);
  const ruim = payloadAmostra();
  ruim.infNFe.emit.CNPJ = "123";
  assert.throws(() => payloadParaXml(ruim), /CNPJ/);
});
