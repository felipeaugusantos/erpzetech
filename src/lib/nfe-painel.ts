/** Painel de emissões: leitura do resumo devolvido pelo banco e contas mostradas na tela. */

export type SituacaoDoPainel = { situacao: string; qtd: number; valor: number };
export type DiaDoPainel = {
  dia: string;
  autorizadas: number;
  rejeitadas: number;
  canceladas: number;
  pendentes: number;
  valor: number;
};
export type PainelEmissoes = {
  situacoes: SituacaoDoPainel[];
  modelos: { modelo: string; qtd: number; valor: number }[];
  ambientes: { ambiente: string; qtd: number }[];
  dias: DiaDoPainel[];
  segundosAutorizacao: number | null;
  contingencia: number;
};

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const lista = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : []);
const n = (v: unknown) => {
  const x = Number(v ?? 0);
  return Number.isFinite(x) ? x : 0;
};
const s = (v: unknown) => (typeof v === "string" ? v : "");

/** Aceita o que vier do banco sem confiar no formato: campo ausente vira zero ou lista vazia. */
export function lerPainel(bruto: unknown): PainelEmissoes {
  const b = obj(bruto);
  const seg = b["segundos_autorizacao"];
  return {
    situacoes: lista(b["situacoes"]).map((x) => ({
      situacao: s(x["situacao"]),
      qtd: n(x["qtd"]),
      valor: n(x["valor"]),
    })),
    modelos: lista(b["modelos"]).map((x) => ({
      modelo: s(x["modelo"]),
      qtd: n(x["qtd"]),
      valor: n(x["valor"]),
    })),
    ambientes: lista(b["ambientes"]).map((x) => ({ ambiente: s(x["ambiente"]), qtd: n(x["qtd"]) })),
    dias: lista(b["dias"]).map((x) => ({
      dia: s(x["dia"]),
      autorizadas: n(x["autorizadas"]),
      rejeitadas: n(x["rejeitadas"]),
      canceladas: n(x["canceladas"]),
      pendentes: n(x["pendentes"]),
      valor: n(x["valor"]),
    })),
    segundosAutorizacao: seg === null || seg === undefined ? null : n(seg),
    contingencia: n(b["contingencia"]),
  };
}

export type ResumoDoPainel = {
  total: number;
  autorizadas: number;
  valorAutorizado: number;
  aguardando: number;
  rejeitadas: number;
  aTransmitir: number;
  canceladas: number;
  /** Autorizadas sobre as que a Receita já respondeu (autorizadas + rejeitadas); null sem resposta. */
  taxaAutorizacao: number | null;
};

export function resumoDoPainel(p: PainelEmissoes): ResumoDoPainel {
  const de = (...situacoes: string[]) =>
    p.situacoes.filter((x) => situacoes.includes(x.situacao)).reduce((a, x) => a + x.qtd, 0);
  const autorizadas = de("autorizada");
  const rejeitadas = de("rejeitada");
  const respondidas = autorizadas + rejeitadas;
  return {
    total: p.situacoes.reduce((a, x) => a + x.qtd, 0),
    autorizadas,
    valorAutorizado: p.situacoes
      .filter((x) => x.situacao === "autorizada")
      .reduce((a, x) => a + x.valor, 0),
    aguardando: de("transmitida"),
    rejeitadas,
    aTransmitir: de("rascunho", "pronta"),
    canceladas: de("cancelada"),
    taxaAutorizacao: respondidas === 0 ? null : (autorizadas / respondidas) * 100,
  };
}

/** Tempo médio em texto curto: "8 s", "2 min 05 s", "1 h 12 min". */
export function duracao(segundos: number | null): string {
  if (segundos === null || segundos < 0) return "—";
  const t = Math.round(segundos);
  if (t < 60) return `${t} s`;
  if (t < 3600) return `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, "0")} s`;
  return `${Math.floor(t / 3600)} h ${String(Math.floor((t % 3600) / 60)).padStart(2, "0")} min`;
}

/** Limites do período em horário de Brasília, para filtrar pela data de criação da nota. */
export function limitesDoPeriodo(de: string, ate: string): { inicio: string; fim: string } {
  const [a, m, d] = ate.split("-").map(Number);
  const seguinte = new Date(Date.UTC(a ?? 1970, (m ?? 1) - 1, (d ?? 1) + 1));
  return {
    inicio: `${de}T00:00:00-03:00`,
    fim: `${seguinte.toISOString().slice(0, 10)}T00:00:00-03:00`,
  };
}
