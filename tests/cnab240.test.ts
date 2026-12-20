import { test } from "node:test";
import assert from "node:assert/strict";
import {
  gerarRemessa,
  lerRetorno,
  itemBaixa,
  seuNumeroDoTitulo,
  chaveDoRetorno,
} from "../src/lib/cnab240.ts";

const empresa = {
  bancoCodigo: "756",
  agencia: "3040",
  conta: "12345",
  contaDv: "6",
  convenio: "998877",
  cnpj: "13.322.613/0001-97",
  nome: "Firmino Brindes",
  nsa: 1,
};
const titulo = {
  id: "a1b2c3d4-e5f6-4711-8899-aabbccddeeff",
  vencimento: "2026-12-20",
  emissao: "2026-12-07",
  valor: 150.5,
  sacado: {
    nome: "João da Silva",
    documento: "123.456.789-09",
    cep: "14010-000",
    cidade: "Ribeirão Preto",
    uf: "SP",
  },
};

test("remessa tem registros de 240 posições e totais do lote", () => {
  const l = gerarRemessa(empresa, [titulo], new Date("2026-12-07T12:00:00Z"))
    .split("\r\n")
    .filter(Boolean);
  assert.equal(l.length, 6);
  for (const r of l) assert.equal(r.length, 240);
  assert.equal(l[2]!.slice(13, 14), "P");
  assert.equal(l[2]!.slice(85, 100), "000000000015050");
  assert.equal(l[3]!.slice(33, 46), "JOAO DA SILVA");
  assert.equal(l[4]!.slice(17, 23), "000004");
  assert.equal(l[5]!.slice(23, 29), "000006");
});

test("remessa recusa sacado sem CPF/CNPJ e empresa sem convênio", () => {
  assert.throws(
    () => gerarRemessa(empresa, [{ ...titulo, sacado: { nome: "X", documento: "" } }]),
    /CPF\/CNPJ/,
  );
  assert.throws(() => gerarRemessa({ ...empresa, convenio: " " }, [titulo]), /convênio/);
});

function retorno(mov: string, pago: string, juros: string) {
  const r = (s: string) => s.padEnd(240, " ");
  const h = r("75600000" + " ".repeat(134) + "2");
  const t =
    "7560001300001T " +
    mov +
    " ".repeat(20) +
    "00000000000000000001" +
    " " +
    seuNumeroDoTitulo(titulo.id) +
    "20122026" +
    "000000000015050";
  const u =
    "7560001300002U " +
    mov +
    juros +
    "0".repeat(45) +
    pago +
    pago +
    " ".repeat(30) +
    "1812202619122026";
  return [h, r(t), r(u)].join("\r\n");
}

test("retorno identifica liquidação, valores e datas", () => {
  const [l] = lerRetorno(retorno("06", "000000000015550", "000000000000500"));
  assert.equal(l!.seuNumero, seuNumeroDoTitulo(titulo.id));
  assert.equal(l!.liquidado, true);
  assert.equal(l!.valorPago, 155.5);
  assert.equal(l!.encargos, 5);
  assert.equal(l!.dataCredito, "2026-12-19");
  assert.equal(lerRetorno(retorno("02", "0".repeat(15), "0".repeat(15)))[0]!.liquidado, false);
});

test("baixa limita principal ao saldo e excedente vira juros", () => {
  const [l] = lerRetorno(retorno("06", "000000000015550", "000000000000500"));
  assert.deepEqual(itemBaixa(l!, 150.5), { principal: 150.5, juros: 5, multa: 0, desconto: 0 });
  assert.deepEqual(itemBaixa(l!, 200), { principal: 155.5, juros: 0, multa: 0, desconto: 0 });
});

test("retorno inválido é recusado", () => {
  assert.throws(() => lerRetorno("abc"), /CNAB 240/);
});

test("mesmo arquivo gera a mesma chave", async () => {
  assert.equal(await chaveDoRetorno("x", "c"), await chaveDoRetorno("x", "c"));
  assert.notEqual(await chaveDoRetorno("x", "c"), await chaveDoRetorno("y", "c"));
});

test("remessa aplica carteira, espécie, aceite, juros, protesto e baixa da configuração", () => {
  const cfg = {
    ...empresa,
    carteira: "2",
    especie: "04",
    aceite: "A" as const,
    jurosMes: 2.5,
    diasProtesto: 5,
    diasBaixa: 30,
  };
  const p = gerarRemessa(cfg, [titulo], new Date("2026-12-07T12:00:00Z")).split("\r\n")[2]!;
  assert.equal(p.slice(57, 58), "2");
  assert.equal(p.slice(106, 108), "04");
  assert.equal(p.slice(108, 109), "A");
  assert.equal(p.slice(117, 118), "2");
  assert.equal(p.slice(126, 141), "000000000000250");
  assert.equal(p.slice(220, 223), "105");
  assert.equal(p.slice(223, 227), "1030");
  const padrao = gerarRemessa(empresa, [titulo], new Date("2026-12-07T12:00:00Z")).split(
    "\r\n",
  )[2]!;
  assert.equal(padrao.slice(117, 118), "3");
  assert.equal(padrao.slice(220, 227), "3000000");
});
