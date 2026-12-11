// Formação de preço do produto: cálculo puro, sem arredondar etapas intermediárias.
export type TabelaPreco = { nome: string; margem: number; cbs: number; ibs: number; is: number };
export type FormacaoPreco = {
  precoCompra: number;
  descontos: number[]; // até 6, em % aplicados em cascata
  icmsEntrada: number;
  federaisEntrada: number;
  ipi: number;
  frete: number;
  freteValor: number;
  acrescimo: number;
  st: number;
  descBoleto: number; // % sobre a compra líquida
  bocaCaixa: number; // R$
  icmsSaida: number;
  federaisSaida: number;
  despesas: number; // % sobre o preço de custo
  tabelas: TabelaPreco[];
};

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function formacaoVazia(precoCompra = 0, aliq = { cbs: 0.9, ibs: 0.1 }): FormacaoPreco {
  return {
    precoCompra,
    descontos: [0, 0, 0, 0, 0, 0],
    icmsEntrada: 0,
    federaisEntrada: 0,
    ipi: 0,
    frete: 0,
    freteValor: 0,
    acrescimo: 0,
    st: 0,
    descBoleto: 0,
    bocaCaixa: 0,
    icmsSaida: 0,
    federaisSaida: 0,
    despesas: 0,
    tabelas: ["Varejo", "Atacado"].map((nome) => ({
      nome,
      margem: 0,
      cbs: aliq.cbs,
      ibs: aliq.ibs,
      is: 0,
    })),
  };
}

export function normalizarFormacao(d: unknown, padrao: FormacaoPreco): FormacaoPreco {
  if (!d || typeof d !== "object") return padrao;
  const o = d as Record<string, unknown>;
  const r = { ...padrao } as Record<string, unknown>;
  for (const k of Object.keys(padrao))
    if (k !== "descontos" && k !== "tabelas" && typeof o[k] === "number" && Number.isFinite(o[k]))
      r[k] = o[k];
  const ds = Array.isArray(o["descontos"])
    ? (o["descontos"] as unknown[]).slice(0, 6).map(n)
    : padrao.descontos;
  r["descontos"] = [...ds, 0, 0, 0, 0, 0, 0].slice(0, 6);
  if (Array.isArray(o["tabelas"]))
    r["tabelas"] = (o["tabelas"] as Record<string, unknown>[]).slice(0, 7).map((t, i) => ({
      nome:
        typeof t?.["nome"] === "string" && t["nome"].trim()
          ? String(t["nome"]).slice(0, 40)
          : `Tabela ${i + 1}`,
      margem: n(t?.["margem"]),
      cbs: n(t?.["cbs"]),
      ibs: n(t?.["ibs"]),
      is: n(t?.["is"]),
    }));
  return r as FormacaoPreco;
}

export function calcularFormacao(f: FormacaoPreco) {
  const compraLiquida = f.descontos.reduce((v, d) => v * (1 - d / 100), f.precoCompra);
  const p = (x: number) => (compraLiquida * x) / 100;
  const custo =
    compraLiquida -
    p(f.icmsEntrada) -
    p(f.federaisEntrada) +
    p(f.ipi) +
    p(f.frete) +
    f.freteValor +
    p(f.acrescimo) +
    p(f.st) -
    p(f.descBoleto);
  const q = (x: number) => (custo * x) / 100;
  const custoReal = custo + f.bocaCaixa + q(f.icmsSaida) + q(f.federaisSaida) + q(f.despesas);
  const tabelas = f.tabelas.map((t) => {
    const preco = custoReal * (1 + t.margem / 100);
    const cbs = (preco * t.cbs) / 100,
      ibs = (preco * t.ibs) / 100,
      is = (preco * t.is) / 100;
    return {
      ...t,
      preco,
      valorMargem: preco - custoReal,
      valorCbs: cbs,
      valorIbs: ibs,
      valorIs: is,
      comImpostos: preco + cbs + ibs + is,
    };
  });
  return { compraLiquida, custo, custoReal, tabelas };
}
