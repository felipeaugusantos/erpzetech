/**
 * Gera o XML da NF-e (modelo 55, leiaute 4.00) a partir do mesmo objeto `infNFe` que o sistema já monta para o
 * emissor atual (ACBr). Sem dependências e sem nada do Node: roda no servidor do Lovable.
 *
 * O que o emissor externo completava e aqui passa a ser nosso: chave de acesso (cNF e DV), data e hora com o
 * fuso da UF, endereço do emitente, ordem dos campos (vem do XSD, em nfe-xml-ordem.ts) e formato dos números.
 * A assinatura fica em nfe-assinatura.ts.
 */
import { ORDEM_NFE } from "./nfe-xml-ordem.ts";

export type Obj = { [k: string]: Valor };
export type Valor = string | number | null | undefined | Obj | Valor[];

const NS_NFE = "http://www.portalfiscal.inf.br/nfe";

/** Deslocamento do horário de cada UF em relação a UTC (horas, sem horário de verão desde 2019). */
const FUSO_HORAS: Record<string, number> = {
  AC: -5,
  AM: -4,
  MT: -4,
  MS: -4,
  RO: -4,
  RR: -4,
  // as demais UFs seguem Brasília (-3); Fernando de Noronha (-2) não é tratado.
};
const fusoDaUf = (uf: string) => FUSO_HORAS[uf] ?? -3;

/** Data e hora no formato da NF-e (AAAA-MM-DDThh:mm:ss±hh:mm), no fuso da UF do emitente. */
export function dataHoraNfe(valor: Date | string, uf: string): string {
  const d = typeof valor === "string" ? new Date(valor) : valor;
  if (Number.isNaN(d.getTime())) throw new Error("Data e hora da nota inválidas.");
  const h = fusoDaUf(uf);
  const local = new Date(d.getTime() + h * 3_600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  const sinal = h < 0 ? "-" : "+";
  return (
    `${local.getUTCFullYear()}-${p(local.getUTCMonth() + 1)}-${p(local.getUTCDate())}` +
    `T${p(local.getUTCHours())}:${p(local.getUTCMinutes())}:${p(local.getUTCSeconds())}` +
    `${sinal}${p(Math.abs(h))}:00`
  );
}

/** Ano da emissão na data local do emitente: é ele que decide as alíquotas de IBS e CBS. */
export const anoDaNfe = (valor: Date | string, uf: string) =>
  Number(dataHoraNfe(valor, uf).slice(0, 4));

/** Dígito verificador da chave de acesso (módulo 11, pesos de 2 a 9 da direita para a esquerda). */
export function digitoVerificador(base43: string): number {
  if (!/^\d{43}$/.test(base43)) throw new Error("Base da chave de acesso inválida.");
  let soma = 0;
  let peso = 2;
  for (let i = base43.length - 1; i >= 0; i--) {
    soma += Number(base43[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

export function chaveDeAcesso(p: {
  cUF: number | string;
  dhEmi: string;
  cnpj: string;
  mod: number | string;
  serie: number | string;
  nNF: number | string;
  tpEmis: number | string;
  cNF: string;
}): string {
  const aamm = p.dhEmi.slice(2, 4) + p.dhEmi.slice(5, 7);
  const z = (v: number | string, n: number) => String(v).replace(/\D/g, "").padStart(n, "0");
  const base =
    z(p.cUF, 2) +
    aamm +
    z(p.cnpj, 14) +
    z(p.mod, 2) +
    z(p.serie, 3) +
    z(p.nNF, 9) +
    z(p.tpEmis, 1) +
    z(p.cNF, 8);
  if (base.length !== 43) throw new Error("Não foi possível montar a chave de acesso da nota.");
  return base + digitoVerificador(base);
}

/** Código numérico aleatório de 8 dígitos (cNF); precisa ser diferente do número da nota. */
export function codigoNumerico(nNF: number | string): string {
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    const c = String((buf[0] ?? 0) % 100_000_000).padStart(8, "0");
    if (Number(c) !== Number(nNF) && c !== "00000000") return c;
  }
}

// ---------- Formato dos valores ----------
const aparar = (s: string, minimo: number) => {
  const [i = "0", f = ""] = s.split(".");
  let dec = f;
  while (dec.length > minimo && dec.endsWith("0")) dec = dec.slice(0, -1);
  return dec.length ? `${i}.${dec}` : i;
};

function numero(chave: string, n: number): string {
  if (!Number.isFinite(n)) throw new Error(`Valor inválido no campo ${chave}.`);
  if (chave === "vUnCom" || chave === "vUnTrib") return aparar(n.toFixed(10), 2);
  if (/^v[A-Z]/.test(chave)) return n.toFixed(2);
  if (/^p[A-Z]/.test(chave)) return aparar(n.toFixed(4), 2);
  if (/^q[A-Z]/.test(chave)) return aparar(n.toFixed(4), 0);
  return String(n);
}

/** Texto como a Sefaz aceita: sem quebra de linha, sem espaços nas pontas e sem espaços repetidos. */
function texto(s: string): string {
  return (
    s
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
  );
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function ordenar(caminho: string, obj: Obj): string[] {
  const chaves = Object.keys(obj);
  const ordem = ORDEM_NFE[caminho];
  if (!ordem) return chaves;
  for (const c of chaves) {
    if (!ordem.includes(c)) {
      throw new Error(`Campo ${c} não existe em ${caminho} no leiaute da NF-e.`);
    }
  }
  return ordem.filter((c) => chaves.includes(c));
}

function elemento(nome: string, valor: Valor, caminho: string): string {
  if (valor === null || valor === undefined) return "";
  if (Array.isArray(valor)) return valor.map((v) => elemento(nome, v, caminho)).join("");
  if (typeof valor === "object") {
    const { nItem, ...resto } = valor;
    const interno = ordenar(caminho, resto)
      .map((c) => elemento(c, resto[c], `${caminho}/${c}`))
      .join("");
    if (!interno) return "";
    const attr = nome === "det" && typeof nItem === "number" ? ` nItem="${nItem}"` : "";
    return `<${nome}${attr}>${interno}</${nome}>`;
  }
  const t = typeof valor === "number" ? numero(nome, valor) : texto(valor);
  return t === "" ? "" : `<${nome}>${esc(t)}</${nome}>`;
}

export type DadosEmitente = {
  xFant?: string | undefined;
  /** Endereço do emitente (o emissor externo o completava pelo cadastro da empresa). */
  xLgr: string;
  nro: string;
  xCpl?: string | undefined;
  xBairro: string;
  cMun: string;
  xMun: string;
  UF: string;
  CEP: string;
  fone?: string | undefined;
};

export type NotaMontada = {
  chave: string;
  /** `<infNFe Id="NFe…" versao="4.00">…</infNFe>` já em forma canônica (sem espaços entre as tags). */
  infNFe: string;
  /** Data e hora de emissão no formato da nota (a mesma que está dentro de infNFe). */
  dhEmi: string;
};

/**
 * O sistema nomeia o grupo de ICMS pelo código (ICMSSN103, ICMS41…), mas o leiaute 4.00 agrupa vários códigos
 * numa mesma tag: CSOSN 102, 103, 300 e 400 usam ICMSSN102; CST 40, 41 e 50 usam ICMS40. O código segue no
 * campo CSOSN/CST, só a tag muda.
 */
const GRUPO_ICMS: Record<string, string> = {
  ICMSSN103: "ICMSSN102",
  ICMSSN300: "ICMSSN102",
  ICMSSN400: "ICMSSN102",
  ICMS41: "ICMS40",
  ICMS50: "ICMS40",
};

function normalizarItens(det: Valor): Valor {
  if (!Array.isArray(det)) return det;
  return det.map((item) => {
    const imposto = (item as Obj | null)?.["imposto"] as Obj | undefined;
    const icms = imposto?.["ICMS"] as Obj | undefined;
    if (!item || !imposto || !icms) return item;
    const novo: Obj = {};
    for (const [k, v] of Object.entries(icms)) novo[GRUPO_ICMS[k] ?? k] = v;
    return { ...(item as Obj), imposto: { ...imposto, ICMS: novo } };
  });
}

/** Monta o `infNFe` e a chave a partir do objeto do sistema. `cNF` e `agora` são injetáveis para teste. */
export function montarInfNfe(
  infNFe: Obj,
  emitente: DadosEmitente,
  opcoes: { cNF?: string } = {},
): NotaMontada {
  const ide = { ...((infNFe["ide"] as Obj) ?? {}) };
  const emit = { ...((infNFe["emit"] as Obj) ?? {}) };
  const uf = String(emitente.UF).toUpperCase();
  const dhEmi = dataHoraNfe(String(ide["dhEmi"]), uf);
  const cNF = opcoes.cNF ?? codigoNumerico(ide["nNF"] as number);
  if (!/^\d{8}$/.test(cNF)) throw new Error("O código numérico da nota deve ter 8 dígitos.");
  const chave = chaveDeAcesso({
    cUF: ide["cUF"] as number,
    dhEmi,
    cnpj: String(emit["CNPJ"] ?? ""),
    mod: ide["mod"] as number,
    serie: ide["serie"] as number,
    nNF: ide["nNF"] as number,
    tpEmis: ide["tpEmis"] as number,
    cNF,
  });
  ide["cNF"] = cNF;
  ide["cDV"] = Number(chave[43]);
  ide["dhEmi"] = dhEmi;
  if (ide["dhCont"]) ide["dhCont"] = dataHoraNfe(String(ide["dhCont"]), uf);
  emit["enderEmit"] = {
    xLgr: emitente.xLgr,
    nro: emitente.nro,
    ...(emitente.xCpl ? { xCpl: emitente.xCpl } : {}),
    xBairro: emitente.xBairro,
    cMun: emitente.cMun,
    xMun: emitente.xMun,
    UF: uf,
    CEP: emitente.CEP,
    cPais: "1058",
    xPais: "BRASIL",
    ...(emitente.fone ? { fone: emitente.fone } : {}),
  };
  if (emitente.xFant) emit["xFant"] = emitente.xFant;

  const { versao: _versao, ...sem } = infNFe;
  void _versao;
  const interno = elemento(
    "infNFe",
    { ...sem, ide, emit, det: normalizarItens(sem["det"]) },
    "infNFe",
  );
  if (!interno) throw new Error("Nota sem conteúdo.");
  return {
    chave,
    infNFe: `<infNFe Id="NFe${chave}" versao="4.00">${interno.slice(interno.indexOf(">") + 1)}`,
    dhEmi,
  };
}

/** `<NFe>` com a assinatura já pronta (ver nfe-assinatura.ts). */
export const nfeComAssinatura = (infNFe: string, assinatura: string) =>
  `<NFe xmlns="${NS_NFE}">${infNFe}${assinatura}</NFe>`;

/** Lote de envio (`enviNFe`) para a autorização síncrona (indSinc 1: uma nota por lote). */
export function loteEnviNfe(nfeAssinada: string, idLote: number | string): string {
  const id = String(idLote).replace(/\D/g, "").slice(0, 15);
  if (!id) throw new Error("Número do lote inválido.");
  return `<enviNFe xmlns="${NS_NFE}" versao="4.00"><idLote>${id}</idLote><indSinc>1</indSinc>${nfeAssinada}</enviNFe>`;
}
