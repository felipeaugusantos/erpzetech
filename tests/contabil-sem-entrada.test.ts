import assert from "node:assert/strict";
import { test } from "node:test";

import { listarEntradas, xmlDaNotaSemEntrada } from "../src/lib/contabil-xml.server.ts";
import { xmlPelaOrigem } from "../src/lib/contabil.ts";

const compra = (i: number, data: string) => ({
  id: `c${i}`,
  numero: String(i),
  data,
  valor: 1,
  situacao: "autorizada",
  tem_xml: true,
});
const solta = (i: number, data: string, ambiente = "producao") => ({
  chave: `K${i}`,
  ambiente,
  numero: String(i),
  serie: "1",
  data,
  parte: "Forn",
  documento: "11222333000181",
  valor: "2.5",
  situacao: "autorizada",
  tem_xml: false,
});

/** Cliente falso: cada função devolve as suas linhas, paginadas como o PostgREST, ou um erro. */
function banco(funcoes: Record<string, unknown[] | { code: string }>) {
  return {
    rpc: (nome: string) => ({
      range: async (de: number, ate: number) => {
        const r = funcoes[nome] ?? [];
        return Array.isArray(r)
          ? { data: r.slice(de, ate + 1), error: null }
          : { data: null, error: r };
      },
    }),
  };
}

test("junta compras e notas sem entrada, em ordem de data e sem corte em 1000", async () => {
  const soltas = Array.from({ length: 1001 }, (_, i) => solta(i, "2026-12-02"));
  const notas = await listarEntradas(
    banco({
      contabil_entradas: [compra(1, "2026-12-03"), compra(2, "2026-12-01")],
      contabil_sem_entrada: soltas,
    }),
    "e",
    "2026-12",
  );
  assert.equal(notas.length, 1003);
  assert.equal(notas[0]!.id, "c2");
  assert.equal(notas.at(-1)!.id, "c1");
  const n = notas[1]!;
  assert.equal(n.id, "K0-producao");
  assert.deepEqual(n.semEntrada, { ambiente: "producao" });
  assert.equal(n.chave, "K0");
  assert.equal(n.valor, 2.5);
  assert.equal(n.temXml, false);
  assert.equal(n.teste, false);
  assert.equal(n.compra, undefined);
});

test("homologação vem como teste", async () => {
  const notas = await listarEntradas(
    banco({ contabil_sem_entrada: [solta(1, "2026-12-02", "homologacao")] }),
    "e",
    "2026-12",
  );
  assert.equal(notas[0]!.teste, true);
});

test("antes da migração o painel abre com as compras; outro erro sobe", async () => {
  for (const code of ["PGRST202", "42883"]) {
    const notas = await listarEntradas(
      banco({ contabil_entradas: [compra(1, "2026-12-03")], contabil_sem_entrada: { code } }),
      "e",
      "2026-12",
    );
    assert.equal(notas.length, 1);
  }
  await assert.rejects(
    () => listarEntradas(banco({ contabil_sem_entrada: { code: "XX000" } }), "e", "2026-12"),
    /Não foi possível listar/,
  );
});

test("o XML sem entrada é pedido por empresa, chave e ambiente", async () => {
  let pedido: unknown;
  const supabase = {
    rpc: async (nome: string, p: unknown) => {
      pedido = [nome, p];
      return { data: "<nfeProc/>", error: null };
    },
  };
  assert.equal(await xmlDaNotaSemEntrada(supabase, "e", "K", "producao"), "<nfeProc/>");
  assert.deepEqual(pedido, [
    "contabil_sem_entrada_xml",
    { p_empresa_id: "e", p_chave: "K", p_ambiente: "producao" },
  ]);
  const fontes = {
    daCompra: async () => "compra",
    daSefaz: async (chave: string, ambiente: string) => `${chave} ${ambiente}`,
    daNota: async () => "nota",
  };
  assert.equal(
    await xmlPelaOrigem(
      { id: "K-producao", chave: "K", semEntrada: { ambiente: "producao" } },
      fontes,
    ),
    "K producao",
  );
});
