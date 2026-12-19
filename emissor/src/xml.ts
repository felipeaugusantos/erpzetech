/**
 * Converte o JSON que o ERP já monta para a ACBr API (mesmos nomes de campo do XML da NF-e 4.00)
 * no XML sem assinatura, com a chave de acesso e na ordem que o XSD exige.
 *
 * A ACBr API aceitava os campos em qualquer ordem; o XSD não. Por isso as ordens abaixo são explícitas.
 * Quem valida de verdade é a ACBrLib (NFE_Validar) contra o schema: se um grupo novo sair fora de ordem,
 * a recusa aponta o campo e a ordem entra aqui.
 */
import { codigoNumerico, montarChave } from "./chave.ts";

type Obj = Record<string, unknown>;

const ORDEM: Record<string, string[]> = {
  infNFe: [
    "ide",
    "emit",
    "avulsa",
    "dest",
    "retirada",
    "entrega",
    "autXML",
    "det",
    "total",
    "transp",
    "cobr",
    "pag",
    "infIntermed",
    "infAdic",
    "exporta",
    "compra",
    "cana",
    "infRespTec",
    "infSolicNFF",
    "agropecuario",
  ],
  ide: [
    "cUF",
    "cNF",
    "natOp",
    "mod",
    "serie",
    "nNF",
    "dhEmi",
    "dhSaiEnt",
    "tpNF",
    "idDest",
    "cMunFG",
    "cMunFGIBS",
    "tpImp",
    "tpEmis",
    "cDV",
    "tpAmb",
    "finNFe",
    "tpNFDebito",
    "tpNFCredito",
    "indFinal",
    "indPres",
    "indIntermed",
    "procEmi",
    "verProc",
    "dhCont",
    "xJust",
    "NFref",
    "gCompraGov",
    "gPagAntecipado",
  ],
  emit: ["CNPJ", "CPF", "xNome", "xFant", "enderEmit", "IE", "IEST", "IM", "CNAE", "CRT"],
  enderEmit: [
    "xLgr",
    "nro",
    "xCpl",
    "xBairro",
    "cMun",
    "xMun",
    "UF",
    "CEP",
    "cPais",
    "xPais",
    "fone",
  ],
  dest: [
    "CNPJ",
    "CPF",
    "idEstrangeiro",
    "xNome",
    "enderDest",
    "indIEDest",
    "IE",
    "ISUF",
    "IM",
    "email",
  ],
  enderDest: [
    "xLgr",
    "nro",
    "xCpl",
    "xBairro",
    "cMun",
    "xMun",
    "UF",
    "CEP",
    "cPais",
    "xPais",
    "fone",
  ],
  det: ["prod", "imposto", "impostoDevol", "infAdProd", "obsItem", "vItem", "DFeReferenciado"],
  prod: [
    "cProd",
    "cEAN",
    "cBarra",
    "xProd",
    "NCM",
    "NVE",
    "CEST",
    "indEscala",
    "CNPJFab",
    "cBenef",
    "gCred",
    "EXTIPI",
    "CFOP",
    "uCom",
    "qCom",
    "vUnCom",
    "vProd",
    "cEANTrib",
    "cBarraTrib",
    "uTrib",
    "qTrib",
    "vUnTrib",
    "vFrete",
    "vSeg",
    "vDesc",
    "vOutro",
    "indTot",
    "indBemMovelUsado",
    "xPed",
    "nItemPed",
    "nFCI",
  ],
  imposto: [
    "vTotTrib",
    "ICMS",
    "IPI",
    "II",
    "ISSQN",
    "PIS",
    "PISST",
    "COFINS",
    "COFINSST",
    "ICMSUFDest",
    "IS",
    "IBSCBS",
  ],
  ICMSUFDest: [
    "vBCUFDest",
    "vBCFCPUFDest",
    "pFCPUFDest",
    "pICMSUFDest",
    "pICMSInter",
    "pICMSInterPart",
    "vFCPUFDest",
    "vICMSUFDest",
    "vICMSUFRemet",
  ],
  total: ["ICMSTot", "ISSQNtot", "retTrib", "ISTot", "IBSCBSTot", "vNFTot"],
  ICMSTot: [
    "vBC",
    "vICMS",
    "vICMSDeson",
    "vFCPUFDest",
    "vICMSUFDest",
    "vICMSUFRemet",
    "vFCP",
    "vBCST",
    "vST",
    "vFCPST",
    "vFCPSTRet",
    "qBCMono",
    "vICMSMono",
    "qBCMonoReten",
    "vICMSMonoReten",
    "qBCMonoRet",
    "vICMSMonoRet",
    "vProd",
    "vFrete",
    "vSeg",
    "vDesc",
    "vII",
    "vIPI",
    "vIPIDevol",
    "vPIS",
    "vCOFINS",
    "vOutro",
    "vNF",
    "vTotTrib",
  ],
  transp: ["modFrete", "transporta", "retTransp", "veicTransp", "reboque", "vagao", "balsa", "vol"],
  pag: ["detPag", "vTroco"],
  detPag: ["indPag", "tPag", "xPag", "vPag", "dPag", "CNPJPag", "UFPag", "card"],
  infAdic: ["infAdFisco", "infCpl", "obsCont", "obsFisco", "procRef"],
  infRespTec: ["CNPJ", "xContato", "email", "fone", "idCSRT", "hashCSRT"],
};

/** Campos que viram atributo do elemento pai (e não elemento filho). */
const ATRIBUTOS: Record<string, string[]> = { det: ["nItem"] };

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Número como o XSD pede: valores em 2 casas, unitário e quantidade até 10/4, percentuais de 2 a 4. */
export function formatarNumero(tag: string, valor: number): string {
  if (!Number.isFinite(valor)) throw new Error(`Valor numérico inválido em ${tag}.`);
  if (tag === "vUnCom" || tag === "vUnTrib") return semZerosSobrando(valor.toFixed(10), 2);
  if (tag === "qCom" || tag === "qTrib") return semZerosSobrando(valor.toFixed(4), 0);
  if (/^p[A-Z]/.test(tag)) return semZerosSobrando(valor.toFixed(4), 2);
  if (/^v[A-Z]/.test(tag)) return valor.toFixed(2);
  return Number.isInteger(valor) ? String(valor) : String(valor);
}

function semZerosSobrando(texto: string, minimoDecimais: number): string {
  const [inteiro, decimais = ""] = texto.split(".");
  let d = decimais;
  while (d.length > minimoDecimais && d.endsWith("0")) d = d.slice(0, -1);
  return d.length > 0 ? `${inteiro}.${d}` : (inteiro ?? "");
}

/** dhEmi, dhCont etc.: o XSD não aceita milissegundos; vão no horário de Brasília (-03:00). */
export function dataHoraNfe(valor: string | Date): string {
  const data = valor instanceof Date ? valor : new Date(String(valor).replace("-00:00", "Z"));
  if (Number.isNaN(data.getTime())) throw new Error(`Data e hora inválidas: ${String(valor)}`);
  const p = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(data);
  return `${p.replace(" ", "T")}-03:00`;
}

function ordenar(tag: string, objeto: Obj): string[] {
  const chaves = Object.keys(objeto).filter((k) => objeto[k] !== undefined && objeto[k] !== null);
  const ordem = ORDEM[tag];
  if (!ordem) return chaves;
  const conhecidas = ordem.filter((k) => chaves.includes(k));
  const outras = chaves.filter((k) => !ordem.includes(k));
  return [...conhecidas, ...outras];
}

function emitir(tag: string, valor: unknown): string {
  if (Array.isArray(valor)) return valor.map((v) => emitir(tag, v)).join("");
  if (valor && typeof valor === "object") {
    const obj = valor as Obj;
    const attrs = (ATRIBUTOS[tag] ?? [])
      .filter((a) => obj[a] !== undefined)
      .map((a) => ` ${a}="${escapar(String(obj[a]))}"`)
      .join("");
    const filhos = ordenar(tag, obj)
      .filter((k) => !(ATRIBUTOS[tag] ?? []).includes(k))
      .map((k) => emitir(k, obj[k]))
      .join("");
    return `<${tag}${attrs}>${filhos}</${tag}>`;
  }
  if (typeof valor === "number") return `<${tag}>${formatarNumero(tag, valor)}</${tag}>`;
  if (typeof valor === "boolean") return `<${tag}>${valor ? "1" : "0"}</${tag}>`;
  return `<${tag}>${escapar(String(valor))}</${tag}>`;
}

export type NotaMontada = { xml: string; chave: string; ambiente: "homologacao" | "producao" };

export function payloadParaXml(payload: { ambiente?: string; infNFe?: Obj }): NotaMontada {
  const inf = payload?.infNFe;
  if (!inf || typeof inf !== "object") throw new Error("Nota sem o grupo infNFe.");
  const ide = { ...((inf["ide"] as Obj) ?? {}) };
  const emit = (inf["emit"] as Obj) ?? {};
  const cnpj = String(emit["CNPJ"] ?? "");
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj)) throw new Error("CNPJ do emitente inválido.");
  if (!emit["enderEmit"]) throw new Error("Endereço do emitente (enderEmit) ausente.");

  const mod = Number(ide["mod"]);
  const serie = Number(ide["serie"]);
  const nNF = Number(ide["nNF"]);
  const tpEmis = Number(ide["tpEmis"] ?? 1);
  const emissao = new Date(String(ide["dhEmi"] ?? "").replace("-00:00", "Z"));
  if (Number.isNaN(emissao.getTime())) throw new Error("Data de emissão (dhEmi) inválida.");

  const cNF = codigoNumerico(cnpj, mod, serie, nNF);
  const { chave, cDV } = montarChave({
    cUF: Number(ide["cUF"]),
    dataEmissao: emissao,
    cnpj,
    mod,
    serie,
    nNF,
    tpEmis,
    cNF,
  });

  ide["cNF"] = cNF;
  ide["cDV"] = cDV;
  ide["tpEmis"] = tpEmis;
  ide["dhEmi"] = dataHoraNfe(emissao);
  if (ide["dhCont"]) ide["dhCont"] = dataHoraNfe(String(ide["dhCont"]));

  const { versao: _versao, ...infSemVersao } = inf;
  const corpo = emitir("infNFe", { ...infSemVersao, ide }).replace(
    "<infNFe>",
    `<infNFe versao="${escapar(String(inf["versao"] ?? "4.00"))}" Id="NFe${chave}">`,
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?><NFe xmlns="http://www.portalfiscal.inf.br/nfe">${corpo}</NFe>`;
  return { xml, chave, ambiente: payload.ambiente === "producao" ? "producao" : "homologacao" };
}
