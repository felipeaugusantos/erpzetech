/**
 * Lê a resposta da ACBrLib (configurada para JSON). Os nomes dos campos variam entre versões
 * (CStat/cStat, XMotivo/xMotivo...), então a busca ignora maiúsculas e desce por todos os níveis.
 */
type Qualquer = Record<string, unknown>;

export type Encontrado = {
  cStat: number | null;
  xMotivo: string | null;
  nProt: string | null;
  chNFe: string | null;
};

function busca(no: unknown, saida: Qualquer[]): void {
  if (Array.isArray(no)) {
    for (const x of no) busca(x, saida);
  } else if (no && typeof no === "object") {
    saida.push(no as Qualquer);
    for (const v of Object.values(no as Qualquer)) busca(v, saida);
  }
}

function campo(obj: Qualquer, nome: string): unknown {
  const chave = Object.keys(obj).find((k) => k.toLowerCase() === nome.toLowerCase());
  return chave === undefined ? undefined : obj[chave];
}

function texto(v: unknown): string | null {
  return v === undefined || v === null || v === "" ? null : String(v);
}

function numero(v: unknown): number | null {
  const n = Number(v);
  return v === undefined || v === null || v === "" || !Number.isFinite(n) ? null : n;
}

/**
 * Escolhe o grupo que fala da NOTA (tem protocolo ou a chave dela) e não o do lote (104 "lote processado").
 * Sem esse grupo, devolve o último que tiver cStat.
 */
export function interpretarResposta(bruto: string, chave: string): Encontrado {
  let raiz: unknown;
  try {
    raiz = JSON.parse(bruto);
  } catch {
    throw new Error(`Resposta da ACBrLib não está em JSON: ${bruto.slice(0, 200)}`);
  }
  const nos: Qualquer[] = [];
  busca(raiz, nos);
  const comStatus = nos.filter((n) => campo(n, "cStat") !== undefined);
  const daNota =
    comStatus.find((n) => texto(campo(n, "chNFe")) === chave && texto(campo(n, "nProt"))) ??
    comStatus.find((n) => texto(campo(n, "nProt"))) ??
    comStatus.find((n) => texto(campo(n, "chNFe")) === chave) ??
    comStatus[comStatus.length - 1];
  if (!daNota) return { cStat: null, xMotivo: null, nProt: null, chNFe: null };
  return {
    cStat: numero(campo(daNota, "cStat")),
    xMotivo: texto(campo(daNota, "xMotivo")),
    nProt: texto(campo(daNota, "nProt")),
    chNFe: texto(campo(daNota, "chNFe")),
  };
}

/** Primeiro grupo de evento (cStat do evento, não o do lote 128). */
export function interpretarEvento(bruto: string): Encontrado {
  let raiz: unknown;
  try {
    raiz = JSON.parse(bruto);
  } catch {
    throw new Error(`Resposta da ACBrLib não está em JSON: ${bruto.slice(0, 200)}`);
  }
  const nos: Qualquer[] = [];
  busca(raiz, nos);
  const comStatus = nos.filter((n) => campo(n, "cStat") !== undefined);
  const doEvento =
    comStatus.find((n) => texto(campo(n, "nProt"))) ?? comStatus[comStatus.length - 1];
  if (!doEvento) return { cStat: null, xMotivo: null, nProt: null, chNFe: null };
  return {
    cStat: numero(campo(doEvento, "cStat")),
    xMotivo: texto(campo(doEvento, "xMotivo")),
    nProt: texto(campo(doEvento, "nProt")),
    chNFe: texto(campo(doEvento, "chNFe")),
  };
}
