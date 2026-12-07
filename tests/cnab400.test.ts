import { test } from "node:test";
import assert from "node:assert/strict";
import { gerarRemessa400, lerRetorno400, validarEmpresa400 } from "../src/lib/cnab400.ts";
import { chaveDoRetorno, itemBaixa, seuNumeroDoTitulo } from "../src/lib/cnab240.ts";

const empresa = {
  bancoCodigo: "237",
  agencia: "1234",
  conta: "1234567",
  contaDv: "8",
  convenio: "1234567890",
  carteira: "09",
  especie: "01",
  cnpj: "13322613000197",
  nome: "Empresa de teste",
  nsa: 25,
};
const titulo = {
  id: "a1b2c3d4-e5f6-4711-8899-aabbccddeeff",
  vencimento: "2026-12-20",
  emissao: "2026-12-07",
  valor: 150.5,
  sacado: {
    nome: "João da Silva",
    documento: "12345678909",
    endereco: "Rua Um, 10",
    cep: "14010-000",
  },
};
function remessa(cfg = empresa) {
  return gerarRemessa400(cfg, [titulo], "2026-12-07").trimEnd().split("\r\n");
}
function registros() {
  const [header, detalhe, trailer] = remessa();
  assert.ok(header && detalhe && trailer);
  return { header, detalhe, trailer };
}
function retorno(mov = "06", credito = "211226") {
  const h = Array<string>(400).fill(" "),
    d = [...h],
    tr = [...h];
  const set = (r: string[], pos: number, texto: string) =>
    r.splice(pos - 1, texto.length, ...texto);
  set(h, 1, "02RETORNO01");
  set(h, 27, empresa.convenio.padStart(20, "0"));
  set(h, 77, "237");
  set(h, 395, "000001");
  set(d, 1, "102" + empresa.cnpj);
  set(d, 21, "00090123412345678");
  // 0 + carteira 009 + agência 01234 + conta 1234567 + dígito 8
  set(d, 21, "0" + "009" + "01234" + "1234567" + "8");
  set(d, 38, seuNumeroDoTitulo(titulo.id).padEnd(25, " "));
  set(d, 71, "00000000001P");
  set(d, 109, mov);
  set(d, 111, "201226");
  set(d, 153, "0000000015050");
  set(d, 228, "0000000000000");
  set(d, 241, "0000000000000");
  set(d, 254, "0000000015550");
  set(d, 267, "0000000000500");
  set(d, 296, credito);
  set(d, 319, "0200000000");
  set(d, 395, "000002");
  set(tr, 1, "9201237");
  set(tr, 395, "000003");
  return [h.join(""), d.join(""), tr.join("")].join("\r\n") + "\r\n";
}
test("Bradesco 400: header, detalhe e trailer têm 400 bytes e sequência", () => {
  const { header, detalhe, trailer } = registros();
  for (const r of [header, detalhe, trailer]) assert.equal(Buffer.byteLength(r, "ascii"), 400);
  assert.equal(header.slice(0, 26), "01REMESSA01COBRANCA       ");
  assert.equal(header.slice(26, 46), "00000000001234567890");
  assert.equal(header.slice(76, 79), "237");
  assert.equal(header.slice(94, 100), "071226");
  assert.equal(header.slice(108, 117), "MX0000025");
  assert.equal(detalhe.slice(20, 37), "0" + "009" + "01234" + "1234567" + "8");
  assert.equal(detalhe.slice(37, 62).trim(), seuNumeroDoTitulo(titulo.id));
  assert.equal(detalhe.slice(70, 82), "000000000000");
  assert.equal(detalhe[92], "1");
  assert.equal(detalhe.slice(108, 110), "01");
  assert.equal(detalhe.slice(120, 126), "201226");
  assert.equal(detalhe.slice(126, 139), "0000000015050");
  assert.equal(detalhe.slice(147, 150), "01N");
  assert.equal(detalhe.slice(218, 234), "0100012345678909");
  assert.equal(detalhe.slice(234, 247), "JOAO DA SILVA");
  assert.equal(detalhe.slice(326, 334), "14010000");
  assert.equal(trailer, "9" + " ".repeat(393) + "000003");
});
test("Bradesco: juros mensal convertido em mora diária e protesto nas posições 157–173", () => {
  const { detalhe } = registros();
  assert.equal(detalhe.slice(156, 173), "00000000000000000");
  const r = remessa({ ...empresa, jurosMes: 3, diasProtesto: 5 } as typeof empresa)[1];
  assert.ok(r);
  assert.equal(r.slice(156, 160), "0605");
  assert.equal(r.slice(160, 173), "0000000000015");
});
test("Bradesco baixa por prazo usa instrução 18 com dois dígitos", () => {
  const r = remessa({ ...empresa, diasBaixa: 30 } as typeof empresa)[1];
  assert.ok(r);
  assert.equal(r.slice(156, 160), "1830");
});
test("Bradesco recusa configurações incompatíveis", () => {
  assert.throws(() => validarEmpresa400({ ...empresa, bancoCodigo: "756" }), /Bradesco/);
  assert.throws(() => validarEmpresa400({ ...empresa, conta: "12345678" }), /conta/);
  assert.throws(() => validarEmpresa400({ ...empresa, convenio: "ABC" }), /código da empresa/);
  assert.throws(() => validarEmpresa400({ ...empresa, carteira: "" }), /carteira/);
  assert.throws(() => validarEmpresa400({ ...empresa, diasProtesto: 2 }), /3 a 99/);
  assert.throws(
    () => validarEmpresa400({ ...empresa, diasProtesto: 3, diasBaixa: 30 }),
    /não ambos/,
  );
  assert.throws(() => validarEmpresa400({ ...empresa, diasBaixa: 100 }), /0 a 99/);
});
test("remessa não aceita data inválida, pagador sem endereço/CEP ou duplicado", () => {
  assert.throws(() => gerarRemessa400(empresa, [titulo], "2026-02-30"), /Data inválida/);
  assert.throws(
    () =>
      gerarRemessa400(
        empresa,
        [{ ...titulo, sacado: { ...titulo.sacado, cep: "" } }],
        "2026-12-07",
      ),
    /CEP/,
  );
  assert.throws(() => gerarRemessa400(empresa, [titulo, titulo], "2026-12-07"), /duplicado/);
});
test("retorno lê controle, nosso número, valor pago, mora e data de crédito", () => {
  const [l] = lerRetorno400(retorno(), empresa);
  assert.ok(l);
  assert.equal(l.seuNumero, seuNumeroDoTitulo(titulo.id));
  assert.equal(l.nossoNumero, "00000000001P");
  assert.equal(l.valorPago, 155.5);
  assert.equal(l.encargos, 5);
  assert.equal(l.dataCredito, "2026-12-21");
  assert.deepEqual(itemBaixa(l, 150.5), { principal: 150.5, juros: 5, multa: 0, desconto: 0 });
});
test("apenas liquidações 06, 15 e 17 habilitam baixa, nunca cancelamento, tarifas ou cheque vinculado", () => {
  for (const mov of ["06", "15", "17"])
    assert.equal(lerRetorno400(retorno(mov), empresa)[0]?.liquidado, true);
  for (const mov of ["02", "03", "09", "10", "16", "22", "28"])
    assert.equal(lerRetorno400(retorno(mov), empresa)[0]?.liquidado, false);
});
test("retorno recusa remessa, arquivo incompleto, outro banco e sequência errada", () => {
  assert.throws(
    () => lerRetorno400(gerarRemessa400(empresa, [titulo], "2026-12-07"), empresa),
    /retorno/,
  );
  assert.throws(() => lerRetorno400(retorno().slice(0, 402), empresa), /completo/);
  assert.throws(() => lerRetorno400(retorno().replace("237", "341"), empresa), /Bradesco/);
  assert.throws(() => lerRetorno400(retorno().replace("000003", "000004"), empresa), /Sequência/);
});
test("retorno recusa código, empresa, conta ou carteira diferentes", () => {
  for (const cfg of [
    { convenio: "55" },
    { cnpj: "11111111000111" },
    { conta: "77" },
    { carteira: "19" },
  ])
    assert.throws(() => lerRetorno400(retorno(), { ...empresa, ...cfg }), /pertence/);
});
test("liquidação sem data de crédito ou com data impossível não inventa data", () => {
  assert.throws(() => lerRetorno400(retorno("06", "000000"), empresa), /data de crédito/);
  assert.throws(() => lerRetorno400(retorno("06", "311126"), empresa), /Data inválida/);
});
test("retorno recusa rateio e pagamentos duplicados", () => {
  const linhas = retorno().trimEnd().split("\r\n");
  const d = linhas[1];
  assert.ok(d);
  assert.throws(
    () => lerRetorno400(retorno().replace(d, d.slice(0, 104) + "R" + d.slice(105)), empresa),
    /rateio/,
  );
  const h = linhas[0],
    tr = linhas[2];
  assert.ok(h && tr);
  const duplicado = [h, d, d.slice(0, 394) + "000003", tr.slice(0, 394) + "000004"].join("\r\n");
  assert.throws(() => lerRetorno400(duplicado, empresa), /duplicado/);
});
test("chave de retorno 400 é estável por arquivo, conta e data", async () => {
  const texto = retorno();
  assert.equal(
    await chaveDoRetorno(texto + "2026-12-21", "conta1"),
    await chaveDoRetorno(texto + "2026-12-21", "conta1"),
  );
  assert.notEqual(await chaveDoRetorno(texto, "conta1"), await chaveDoRetorno(texto, "conta2"));
});
