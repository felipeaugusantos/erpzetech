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

export type DocumentoLido = {
  chave: string;
  nsu: number | null;
  emitente_cpf_cnpj: string;
  emitente_nome_razao_social: string;
  data_emissao: string | null;
  valor_nfe: number;
  tipo_nfe: number | null;
  resumo: boolean;
};

export type DistribuicaoLida = {
  cStat: number | null;
  xMotivo: string | null;
  ultNSU: number | null;
  maxNSU: number | null;
  documentos: DocumentoLido[];
};

/**
 * Lê a resposta da distribuição: o cStat do lote (138 localizado, 137 nenhum, 656 consumo indevido), os NSU e os
 * documentos. Documento = grupo que tem chNFe e não é evento; "resNFe" é só resumo, "procNFe" é a nota completa.
 * Os nomes dos grupos e campos variam entre versões da ACBrLib: a leitura ignora maiúsculas.
 */
export function interpretarDistribuicao(bruto: string): DistribuicaoLida {
  let raiz: unknown;
  try {
    raiz = JSON.parse(bruto);
  } catch {
    throw new Error(`Resposta da ACBrLib não está em JSON: ${bruto.slice(0, 200)}`);
  }
  const lote: Qualquer[] = [];
  busca(raiz, lote);
  const cabecalho =
    lote.find((n) => campo(n, "cStat") !== undefined && campo(n, "ultNSU") !== undefined) ??
    lote.find((n) => campo(n, "cStat") !== undefined);
  const documentos: DocumentoLido[] = [];
  const vistos = new Set<string>();
  const percorre = (no: unknown, nomeDoGrupo: string): void => {
    if (Array.isArray(no)) {
      for (const x of no) percorre(x, nomeDoGrupo);
      return;
    }
    if (!no || typeof no !== "object") return;
    const o = no as Qualquer;
    const nome = nomeDoGrupo.toLowerCase();
    const chave = texto(campo(o, "chNFe"));
    if (chave && /^[0-9A-Z]{44}$/.test(chave) && !nome.includes("evento") && !vistos.has(chave)) {
      vistos.add(chave);
      documentos.push({
        chave,
        nsu: numero(campo(o, "NSU")),
        emitente_cpf_cnpj: texto(campo(o, "CNPJCPF")) ?? texto(campo(o, "CNPJ")) ?? "",
        emitente_nome_razao_social: texto(campo(o, "xNome")) ?? "",
        data_emissao: texto(campo(o, "dhEmi")),
        valor_nfe: numero(campo(o, "vNF")) ?? 0,
        tipo_nfe: numero(campo(o, "tpNF")),
        resumo: !nome.includes("procnfe"),
      });
    }
    for (const [k, v] of Object.entries(o)) percorre(v, k);
  };
  percorre(raiz, "");
  return {
    cStat: cabecalho ? numero(campo(cabecalho, "cStat")) : null,
    xMotivo: cabecalho ? texto(campo(cabecalho, "xMotivo")) : null,
    ultNSU: cabecalho ? numero(campo(cabecalho, "ultNSU")) : null,
    maxNSU: cabecalho ? numero(campo(cabecalho, "maxNSU")) : null,
    documentos,
  };
}
