import assert from "node:assert/strict";
import { test } from "node:test";

import { listarSaidas, xmlAutorizado } from "../src/lib/contabil-xml.server.ts";

const proprio = {
  provider: "proprio",
  provider_id: null,
  ambiente: "producao",
  retorno: { xml_nfe: '<NFe xmlns="x"><infNFe/></NFe>', xml_protocolo: "<protNFe/>" },
};

test("xml do emissor próprio vem do que a Sefaz devolveu, sem chamar o ACBr", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (() => assert.fail("não devia chamar a rede")) as typeof fetch;
  try {
    const xml = await xmlAutorizado(proprio);
    assert.match(xml, /<nfeProc .*<protNFe\/><\/nfeProc>$/);
    for (const retorno of [null, { xml_nfe: "<NFe/>" }, { xml_protocolo: "<p/>" }])
      await assert.rejects(() => xmlAutorizado({ ...proprio, retorno }), /não disponível/);
    await assert.rejects(
      () => xmlAutorizado({ provider: "acbr", provider_id: null, ambiente: null, retorno: null }),
      /não disponível/,
    );
  } finally {
    globalThis.fetch = original;
  }
});

/** Cliente falso: registra os filtros e pagina as linhas como o PostgREST. */
function banco(linhas: Record<string, unknown>[]) {
  const filtros: unknown[][] = [];
  const q = Object.fromEntries(
    ["select", "eq", "in", "neq", "or", "order"].map((m) => [
      m,
      (...a: unknown[]) => {
        filtros.push([m, ...a]);
        return q;
      },
    ]),
  ) as Record<string, unknown>;
  q["range"] = async (de: number, ate: number) => ({
    data: linhas.slice(de, ate + 1),
    error: null,
  });
  return { supabase: { from: () => q }, filtros };
}

const linha = (i: number) => ({
  id: `n${i}`,
  modelo: "nfe",
  numero: i,
  serie: 1,
  situacao: "autorizada",
  chave: `K${i}`,
  valor_total: "10.50",
  autorizada_em: "2027-02-01T01:00:00Z",
  created_at: "2027-01-31T12:00:00Z",
  destinatario: { nome: "Cliente", cpf: "123" },
  provider: "acbr",
  provider_id: "p",
  ambiente: "producao",
});

test("saídas: traz tudo acima de 1000, deixa a NFS-e de fora e data em Brasília", async () => {
  const { supabase, filtros } = banco(Array.from({ length: 1500 }, (_, i) => linha(i)));
  const r = await listarSaidas(supabase, "e1", "2027-01");
  assert.equal(r.length, 1500);
  assert.deepEqual(r[0], {
    id: "n0",
    tipo: "saida",
    modelo: "nfe",
    numero: "0",
    serie: "1",
    data: "2027-01-31",
    parte: "Cliente",
    documento: "123",
    valor: 10.5,
    situacao: "autorizada",
    chave: "K0",
    temXml: true,
    teste: false,
  });
  assert.ok(filtros.some(([m, c, v]) => m === "neq" && c === "modelo" && v === "nfse"));
  assert.ok(filtros.some(([m, c, v]) => m === "eq" && c === "empresa_id" && v === "e1"));
});

test("saídas: sem data de autorização vale a transmissão; homologação vem marcada", async () => {
  const { supabase, filtros } = banco([
    {
      ...linha(1),
      autorizada_em: null,
      transmitida_em: "2026-12-30T12:00:00Z",
      created_at: "2026-11-30T12:00:00Z",
      ambiente: "homologacao",
    },
  ]);
  const [n] = await listarSaidas(supabase, "e1", "2026-12");
  assert.equal(n!.data, "2026-12-30");
  assert.equal(n!.teste, true);
  const ou = filtros.find(([m]) => m === "or")![1] as string;
  assert.ok(ou.includes("and(autorizada_em.is.null,transmitida_em.gte."));
  assert.ok(ou.includes("and(autorizada_em.is.null,transmitida_em.is.null,created_at.gte."));
});

// devolução de venda é emitida pela empresa como nota de entrada (tpNF 0, CFOP 1202/2202/1411/2411)
test("saídas: nota emitida com CFOP de entrada sai como entrada", async () => {
  const { supabase } = banco(
    ["1202", "2411", "5102", "6202", null].map((cfop, i) => ({ ...linha(i), cfop })),
  );
  const r = await listarSaidas(supabase, "e1", "2027-01");
  assert.deepEqual(
    r.map((n) => n.tipo),
    ["entrada", "entrada", "saida", "saida", "saida"],
  );
});
