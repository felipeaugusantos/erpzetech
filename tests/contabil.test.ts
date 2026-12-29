import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";

import {
  csvResumo,
  dataDaAutorizacao,
  intervaloDoMesBrasilia,
  montarPacote,
  nomeBase,
  type NotaContabil,
} from "../src/lib/contabil.ts";
import { xmlPelaOrigem } from "../src/lib/contabil.ts";
import { consultaPersistivel } from "../src/lib/cache-clinico.ts";

const nota = (p: Partial<NotaContabil> = {}): NotaContabil => ({
  id: "n1",
  tipo: "saida",
  modelo: "nfe",
  numero: "101",
  serie: "1",
  data: "2026-12-02",
  parte: "Cliente A",
  documento: "12345678000199",
  valor: 250,
  situacao: "autorizada",
  chave: "K1",
  temXml: true,
  teste: false,
  ...p,
});

test("mês em Brasília", () => {
  const r = intervaloDoMesBrasilia("2026-12");
  assert.deepEqual(r, {
    inicio: "2026-12-01T00:00:00-03:00",
    fim: "2027-01-01T00:00:00-03:00",
  });
  // 31/01 às 22h em Brasília ainda é janeiro
  const jan = intervaloDoMesBrasilia("2027-01");
  assert.ok(Date.parse("2027-02-01T01:00:00Z") < Date.parse(jan.fim));
  assert.throws(() => intervaloDoMesBrasilia("2026-13"));
});

test("nomes dos arquivos", () => {
  assert.equal(nomeBase(nota()), "K1");
  assert.equal(nomeBase(nota({ situacao: "cancelada" })), "K1-cancelada");
  assert.equal(nomeBase(nota({ chave: null })), "sem-chave-n1");
});

test("csv do resumo: cabeçalho, valor, fórmula e separadores", () => {
  const csv = csvResumo([
    { nota: nota({ parte: "=1+1" }), faltou: "" },
    { nota: nota({ parte: 'Casa; "Azul"\nLtda' }), faltou: "xml e pdf" },
  ]);
  assert.ok(
    csv.startsWith(
      "\uFEFFtipo;numero;serie;data;parte;documento;valor;situacao;chave;ambiente;faltou\r\n",
    ),
  );
  assert.ok(csv.includes(";'=1+1;"));
  assert.ok(csv.includes(';"Casa; ""Azul""\nLtda";'));
  assert.ok(csv.includes(";250,00;"));
});

test("pacote: nota sem arquivo não some, entra no resumo com o motivo", async () => {
  const notas = [
    nota(),
    nota({ id: "n2", chave: "K2", numero: "102" }),
    nota({ id: "n3", chave: "K3", numero: "103" }),
  ];
  const avancos: [number, number][] = [];
  const { zip, faltas } = await montarPacote(
    notas,
    async (n) => {
      if (n.id === "n3") throw new Error("emissor fora do ar");
      return {
        xml: "<x/>",
        pdf: n.id === "n1" ? new Uint8Array([37, 80]) : null,
        ...(n.id === "n2" ? { motivo: "pdf não gerado" } : {}),
      };
    },
    (feitas, total) => avancos.push([feitas, total]),
  );
  const arquivos = unzipSync(zip);
  assert.deepEqual(Object.keys(arquivos).sort(), [
    "resumo.csv",
    "saidas/K1.pdf",
    "saidas/K1.xml",
    "saidas/K2.xml",
  ]);
  assert.equal(faltas, 2);
  const linhas = strFromU8(arquivos["resumo.csv"]!).trim().split("\r\n");
  assert.equal(linhas.length, 4);
  assert.ok(linhas[2]!.endsWith("pdf: pdf não gerado"));
  assert.ok(linhas[3]!.endsWith("xml e pdf: emissor fora do ar"));
  assert.deepEqual(avancos.at(-1), [3, 3]);
});

test("pacote: entradas vão na própria pasta", async () => {
  const { zip } = await montarPacote([nota({ tipo: "entrada" })], async () => ({
    xml: "<x/>",
    pdf: null,
  }));
  assert.ok("entradas/K1.xml" in unzipSync(zip));
});

test("csv diz quando a nota é de homologação", () => {
  const csv = csvResumo([{ nota: nota({ teste: true }), faltou: "" }]);
  assert.ok(csv.includes(";K1;homologacao;"));
});

test("data da autorização gravada pela consulta", () => {
  const agora = new Date("2027-01-02T12:00:00Z");
  const sefaz = { autorizacao: { data_recebimento: "2026-12-31T22:00:00-03:00" } };
  const proprio = {
    xml_protocolo: "<protNFe><dhRecbto>2026-12-30T10:00:00-03:00</dhRecbto></protNFe>",
  };
  assert.equal(dataDaAutorizacao(sefaz, agora), "2027-01-01T01:00:00.000Z");
  assert.equal(dataDaAutorizacao(proprio, agora), "2026-12-30T13:00:00.000Z");
  assert.equal(dataDaAutorizacao({}, agora), agora.toISOString());
  assert.equal(dataDaAutorizacao(null, agora), agora.toISOString());
});

test("consultas do painel não ficam salvas no navegador", () => {
  assert.equal(consultaPersistivel(["painel-contabil", "contador", "saida", "2026-12"]), false);
  assert.equal(consultaPersistivel(["contabil-empresas"]), false);
});

test("o XML é pedido pela origem gravada na nota, mesmo que a lista venha do cache", async () => {
  const fontes = {
    daCompra: async (id: string) => `compra ${id}`,
    daSefaz: async () => "sefaz",
    daNota: async (id: string) => `nota ${id}`,
  };
  assert.equal(await xmlPelaOrigem({ id: "1", compra: true }, fontes), "compra 1");
  // devolução emitida pela empresa: entrada, mas é uma NF-e nossa
  assert.equal(await xmlPelaOrigem({ id: "2" }, fontes), "nota 2");
});
