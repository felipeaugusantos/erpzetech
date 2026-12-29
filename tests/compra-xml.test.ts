import assert from "node:assert/strict";
import test from "node:test";

import { conferirXmlDeEntrada, guardarXmlDeEntrada } from "../src/lib/compra-xml.ts";

const chave = "3".repeat(44);
const xml = `<nfeProc><NFe><infNFe Id="NFe${chave}" versao="4.00"></infNFe></NFe><protNFe><infProt><nProt>1</nProt></infProt></protNFe></nfeProc>`;

test("conferirXmlDeEntrada: aceita o XML autorizado da própria compra", () => {
  assert.equal(conferirXmlDeEntrada(xml, chave), null);
});

test("conferirXmlDeEntrada: recusa outra nota, sem protocolo, grande demais e compra sem chave", () => {
  assert.match(conferirXmlDeEntrada(xml, "4".repeat(44))!, /outra nota/);
  assert.match(conferirXmlDeEntrada(xml.replace("<nProt>1</nProt>", ""), chave)!, /protocolo/);
  assert.match(conferirXmlDeEntrada(xml + "x".repeat(5_000_000), chave)!, /5 MB/);
  assert.match(conferirXmlDeEntrada(xml, "")!, /sem chave/);
});

test("guardarXmlDeEntrada: grava o XML sem alterar; PDF não anexa nada", async () => {
  const chamadas: unknown[] = [];
  const gravar = async (compraId: string, texto: string) => {
    chamadas.push([compraId, texto]);
    return null;
  };
  assert.equal(await guardarXmlDeEntrada(gravar, "c1", xml, chave), null);
  assert.equal(await guardarXmlDeEntrada(gravar, "c2", null, chave), null);
  assert.deepEqual(chamadas, [["c1", xml]]);
});

test("guardarXmlDeEntrada: recusa ou falha vira aviso, nunca erro", async () => {
  const aviso = /Nota importada, mas o XML não foi guardado.*Contabilidade/;
  const nunca = async () => assert.fail("não devia gravar");
  assert.match((await guardarXmlDeEntrada(nunca, "c1", "<NFe/>", chave))!, aviso);
  assert.match((await guardarXmlDeEntrada(async () => "sem rede", "c1", xml, chave))!, aviso);
  const estoura = async (): Promise<string | null> => {
    throw new Error("sem rede");
  };
  assert.match((await guardarXmlDeEntrada(estoura, "c1", xml, chave))!, aviso);
});

test("conferirXmlDeEntrada: recusa arquivo fora do UTF-8, que seria guardado corrompido", () => {
  const latin1 = Buffer.from(xml.replace('versao="4.00">', 'versao="4.00">São João'), "latin1");
  assert.match(conferirXmlDeEntrada(latin1.toString("utf8"), chave)!, /UTF-8/);
});
