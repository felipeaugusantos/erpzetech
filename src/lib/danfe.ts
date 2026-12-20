/**
 * DANFE (retrato) montado a partir do XML autorizado (`nfeProc`) do emissor próprio. Tudo o que aparece vem do
 * XML que a Sefaz autorizou: nada é recalculado nem lido do cadastro, para o papel nunca divergir da nota.
 */
import { jsPDF } from "jspdf";

// Code 128: 107 símbolos (103 de dados, 3 de início e o de parada, que já traz a barra final).
const BARRAS = [
  "11011001100",
  "11001101100",
  "11001100110",
  "10010011000",
  "10010001100",
  "10001001100",
  "10011001000",
  "10011000100",
  "10001100100",
  "11001001000",
  "11001000100",
  "11000100100",
  "10110011100",
  "10011011100",
  "10011001110",
  "10111001100",
  "10011101100",
  "10011100110",
  "11001110010",
  "11001011100",
  "11001001110",
  "11011100100",
  "11001110100",
  "11101101110",
  "11101001100",
  "11100101100",
  "11100100110",
  "11101100100",
  "11100110100",
  "11100110010",
  "11011011000",
  "11011000110",
  "11000110110",
  "10100011000",
  "10001011000",
  "10001000110",
  "10110001000",
  "10001101000",
  "10001100010",
  "11010001000",
  "11000101000",
  "11000100010",
  "10110111000",
  "10110001110",
  "10001101110",
  "10111011000",
  "10111000110",
  "10001110110",
  "11101110110",
  "11010001110",
  "11000101110",
  "11011101000",
  "11011100010",
  "11011101110",
  "11101011000",
  "11101000110",
  "11100010110",
  "11101101000",
  "11101100010",
  "11100011010",
  "11101111010",
  "11001000010",
  "11110001010",
  "10100110000",
  "10100001100",
  "10010110000",
  "10010000110",
  "10000101100",
  "10000100110",
  "10110010000",
  "10110000100",
  "10011010000",
  "10011000010",
  "10000110100",
  "10000110010",
  "11000010010",
  "11001010000",
  "11110111010",
  "11000010100",
  "10001111010",
  "10100111100",
  "10010111100",
  "10010011110",
  "10111100100",
  "10011110100",
  "10011110010",
  "11110100100",
  "11110010100",
  "11110010010",
  "11011011110",
  "11011110110",
  "11110110110",
  "10101111000",
  "10100011110",
  "10001011110",
  "10111101000",
  "10111100010",
  "11110101000",
  "11110100010",
  "10111011110",
  "10111101110",
  "11101011110",
  "11110101110",
  "11010000100",
  "11010010000",
  "11010011100",
  "1100011101011",
];

/** Módulos (1 = barra, 0 = espaço) do Code 128 conjunto C, usado na chave de acesso (só dígitos, em pares). */
export function barrasCode128C(digitos: string): string {
  if (!/^(\d\d)+$/.test(digitos))
    throw new Error("O código de barras da chave exige dígitos em pares.");
  const valores = digitos.match(/\d\d/g)!.map(Number);
  const soma = valores.reduce((s, v, i) => s + v * (i + 1), 105);
  return [105, ...valores, soma % 103, 106].map((v) => BARRAS[v]).join("");
}

const decod = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
const bloco = (xml: string, nome: string) =>
  new RegExp(`<${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</${nome}>`).exec(xml)?.[1] ?? "";
const blocos = (xml: string, nome: string) =>
  [...xml.matchAll(new RegExp(`<${nome}(?:\\s[^>]*)?>([\\s\\S]*?)</${nome}>`, "g"))].map(
    (m) => m[1] ?? "",
  );
const tag = (xml: string, nome: string) =>
  decod((new RegExp(`<${nome}(?:\\s[^>]*)?>([^<]*)</${nome}>`).exec(xml)?.[1] ?? "").trim());

type CampoTributo = { rotulo: string; valor: string };

/** Campos existentes no grupo, sem transformar ausência em zero nem misturar grupos homônimos. */
function camposTributo(xml: string, campos: [string, string][]): CampoTributo[] {
  return campos.flatMap(([nome, rotulo]) => {
    const valor = tag(xml, nome);
    return valor === "" ? [] : [{ rotulo, valor }];
  });
}

type ReformaItem = {
  cst: string;
  classificacao: string;
  base: string;
  aliquotaUf: string;
  valorUf: string;
  aliquotaMunicipio: string;
  valorMunicipio: string;
  aliquotaCbs: string;
  valorCbs: string;
  baseIs: string;
  aliquotaIs: string;
  valorIs: string;
  especificos: CampoTributo[];
};

function reformaItem(imposto: string): ReformaItem | null {
  const ibs = bloco(imposto, "IBSCBS");
  const is = bloco(imposto, "IS");
  if (!ibs && !is) return null;
  const g = bloco(ibs, "gIBSCBS");
  const uf = bloco(g, "gIBSUF");
  const mun = bloco(g, "gIBSMun");
  const cbs = bloco(g, "gCBS");
  const mono = bloco(ibs, "gIBSCBSMono");
  const especificos = [
    ...camposTributo(is, [
      ["qTrib", "IS: quantidade tributável"],
      ["uTrib", "IS: unidade tributável"],
      ["pISEspec", "IS: alíquota específica por unidade"],
      ["adRemIS", "IS: valor por unidade"],
    ]),
    ...["gMonoPadrao", "gMonoReten", "gMonoRet", "gMonoDif"].flatMap((nome) => {
      const grupo = bloco(mono, nome);
      return camposTributo(grupo, [
        ["qBCMono", "Mono: quantidade base"],
        ["qBCMonoReten", "Retenção: quantidade base"],
        ["qBCMonoRet", "Retido: quantidade base"],
        ["adRemIBS", "IBS mono: R$/un"],
        ["adRemCBS", "CBS mono: R$/un"],
        ["adRemIBSReten", "IBS retenção: R$/un"],
        ["adRemCBSReten", "CBS retenção: R$/un"],
        ["adRemIBSRet", "IBS retido: R$/un"],
        ["adRemCBSRet", "CBS retido: R$/un"],
        ["vIBSMono", "IBS monofásico"],
        ["vCBSMono", "CBS monofásica"],
        ["vIBSMonoReten", "IBS mono retenção"],
        ["vCBSMonoReten", "CBS mono retenção"],
        ["vIBSMonoRet", "IBS mono retido"],
        ["vCBSMonoRet", "CBS mono retida"],
        ["pDifIBS", "Diferimento IBS (%)"],
        ["pDifCBS", "Diferimento CBS (%)"],
        ["vIBSMonoDif", "IBS mono diferido"],
        ["vCBSMonoDif", "CBS mono diferida"],
      ]);
    }),
  ];
  return {
    cst: tag(ibs, "CST"),
    classificacao: tag(ibs, "cClassTrib"),
    base: tag(g, "vBC"),
    aliquotaUf: tag(bloco(uf, "gRed"), "pAliqEfet") || tag(uf, "pIBSUF"),
    valorUf: tag(uf, "vIBSUF"),
    aliquotaMunicipio: tag(bloco(mun, "gRed"), "pAliqEfet") || tag(mun, "pIBSMun"),
    valorMunicipio: tag(mun, "vIBSMun"),
    aliquotaCbs: tag(bloco(cbs, "gRed"), "pAliqEfet") || tag(cbs, "pCBS"),
    valorCbs: tag(cbs, "vCBS"),
    baseIs: tag(is, "vBCIS"),
    aliquotaIs: tag(is, "pIS"),
    valorIs: tag(is, "vIS"),
    especificos,
  };
}

export type ItemDanfe = {
  codigo: string;
  descricao: string;
  ncm: string;
  cst: string;
  cfop: string;
  unidade: string;
  quantidade: string;
  valorUnitario: string;
  valorTotal: string;
  baseIcms: string;
  valorIcms: string;
  valorIpi: string;
  aliquotaIcms: string;
  aliquotaIpi: string;
  reforma: ReformaItem | null;
};

type Pessoa = {
  nome: string;
  fantasia: string;
  documento: string;
  ie: string;
  endereco: string;
  bairro: string;
  municipio: string;
  uf: string;
  cep: string;
  fone: string;
};

export type DadosDanfe = {
  chave: string;
  numero: string;
  serie: string;
  /** 0 = entrada, 1 = saída. */
  tipo: string;
  homologacao: boolean;
  natureza: string;
  emissao: string;
  saida: string;
  protocolo: string;
  recebimento: string;
  emitente: Pessoa & { ieSt: string; crt: string };
  reforma: CampoTributo[];
  totalComTributos: string;
  destinatario: Pessoa;
  totais: Record<
    | "vBC"
    | "vICMS"
    | "vBCST"
    | "vST"
    | "vProd"
    | "vFrete"
    | "vSeg"
    | "vDesc"
    | "vOutro"
    | "vIPI"
    | "vNF",
    string
  >;
  transporte: {
    modFrete: string;
    nome: string;
    documento: string;
    ie: string;
    endereco: string;
    municipio: string;
    uf: string;
    placa: string;
    ufPlaca: string;
    antt: string;
    quantidade: string;
    especie: string;
    marca: string;
    numeracao: string;
    pesoBruto: string;
    pesoLiquido: string;
  };
  duplicatas: { numero: string; vencimento: string; valor: string }[];
  itens: ItemDanfe[];
  informacoes: string;
  fisco: string;
};

function pessoa(xml: string, ender: string): Pessoa {
  const e = bloco(xml, ender);
  const lgr = [tag(e, "xLgr"), tag(e, "nro"), tag(e, "xCpl")].filter(Boolean).join(", ");
  return {
    nome: tag(xml, "xNome"),
    fantasia: tag(xml, "xFant"),
    documento: tag(xml, "CNPJ") || tag(xml, "CPF") || tag(xml, "idEstrangeiro"),
    ie: tag(xml.replace(e, ""), "IE"),
    endereco: lgr,
    bairro: tag(e, "xBairro"),
    municipio: tag(e, "xMun"),
    uf: tag(e, "UF"),
    cep: tag(e, "CEP"),
    fone: tag(e, "fone"),
  };
}

/** Lê do `nfeProc` só o que o DANFE mostra. Recusa XML sem protocolo: sem ele o papel não vale como DANFE. */
export function lerNfeProc(xml: string): DadosDanfe {
  const inf = bloco(xml, "infNFe");
  const prot = bloco(xml, "infProt");
  const chave = tag(prot, "chNFe") || (/<infNFe[^>]*\sId="NFe(\d{44})"/.exec(xml)?.[1] ?? "");
  if (!inf || !/^\d{44}$/.test(chave)) throw new Error("O XML não é de uma NF-e.");
  if (!tag(prot, "nProt")) throw new Error("O XML não tem o protocolo de autorização da Sefaz.");
  const ide = bloco(inf, "ide");
  const emit = bloco(inf, "emit");
  const dest = bloco(inf, "dest");
  const tot = bloco(inf, "ICMSTot");
  const transp = bloco(inf, "transp");
  const transporta = bloco(transp, "transporta");
  const veic = bloco(transp, "veicTransp");
  const vol = bloco(transp, "vol");
  const adic = bloco(inf, "infAdic");
  const total = bloco(inf, "total");
  const rtc = bloco(total, "IBSCBSTot");
  const t = (n: string) => tag(tot, n);
  return {
    chave,
    numero: tag(ide, "nNF"),
    serie: tag(ide, "serie"),
    tipo: tag(ide, "tpNF"),
    homologacao: tag(ide, "tpAmb") === "2",
    natureza: tag(ide, "natOp"),
    emissao: tag(ide, "dhEmi"),
    saida: tag(ide, "dhSaiEnt"),
    protocolo: tag(prot, "nProt"),
    recebimento: tag(prot, "dhRecbto"),
    emitente: { ...pessoa(emit, "enderEmit"), ieSt: tag(emit, "IEST"), crt: tag(emit, "CRT") },
    reforma: [
      ...camposTributo(rtc, [["vBCIBSCBS", "BASE IBS/CBS"]]),
      ...camposTributo(bloco(rtc, "gIBS"), [
        ["vIBSUF", "IBS UF"],
        ["vIBSMun", "IBS MUNICÍPIO"],
        ["vIBS", "IBS TOTAL"],
      ]),
      ...camposTributo(bloco(rtc, "gCBS"), [["vCBS", "CBS"]]),
      ...camposTributo(bloco(total, "ISTot"), [["vIS", "IMPOSTO SELETIVO"]]),
      ...camposTributo(bloco(rtc, "gMono"), [
        ["vIBSMono", "IBS MONOFÁSICO"],
        ["vCBSMono", "CBS MONOFÁSICA"],
        ["vIBSMonoReten", "IBS MONO RETENÇÃO"],
        ["vCBSMonoReten", "CBS MONO RETENÇÃO"],
        ["vIBSMonoRet", "IBS MONO RETIDO"],
        ["vCBSMonoRet", "CBS MONO RETIDA"],
      ]),
    ],
    totalComTributos: tag(total, "vNFTot"),
    destinatario: pessoa(dest, "enderDest"),
    totais: {
      vBC: t("vBC"),
      vICMS: t("vICMS"),
      vBCST: t("vBCST"),
      vST: t("vST"),
      vProd: t("vProd"),
      vFrete: t("vFrete"),
      vSeg: t("vSeg"),
      vDesc: t("vDesc"),
      vOutro: t("vOutro"),
      vIPI: t("vIPI"),
      vNF: t("vNF"),
    },
    transporte: {
      modFrete: tag(transp, "modFrete"),
      nome: tag(transporta, "xNome"),
      documento: tag(transporta, "CNPJ") || tag(transporta, "CPF"),
      ie: tag(transporta, "IE"),
      endereco: tag(transporta, "xEnder"),
      municipio: tag(transporta, "xMun"),
      uf: tag(transporta, "UF"),
      placa: tag(veic, "placa"),
      ufPlaca: tag(veic, "UF"),
      antt: tag(veic, "RNTC"),
      quantidade: tag(vol, "qVol"),
      especie: tag(vol, "esp"),
      marca: tag(vol, "marca"),
      numeracao: tag(vol, "nVol"),
      pesoBruto: tag(vol, "pesoB"),
      pesoLiquido: tag(vol, "pesoL"),
    },
    duplicatas: blocos(bloco(inf, "cobr"), "dup").map((d) => ({
      numero: tag(d, "nDup"),
      vencimento: tag(d, "dVenc"),
      valor: tag(d, "vDup"),
    })),
    itens: blocos(inf, "det").map((det) => {
      const prod = bloco(det, "prod");
      const icms = bloco(bloco(det, "imposto"), "ICMS");
      const ipi = bloco(bloco(det, "imposto"), "IPI");
      const extra = tag(det, "infAdProd");
      return {
        codigo: tag(prod, "cProd"),
        descricao: extra ? `${tag(prod, "xProd")} ${extra}` : tag(prod, "xProd"),
        ncm: tag(prod, "NCM"),
        cst: `${tag(icms, "orig")}${tag(icms, "CST") || tag(icms, "CSOSN")}`,
        cfop: tag(prod, "CFOP"),
        unidade: tag(prod, "uCom"),
        quantidade: tag(prod, "qCom"),
        valorUnitario: tag(prod, "vUnCom"),
        valorTotal: tag(prod, "vProd"),
        baseIcms: tag(icms, "vBC"),
        valorIcms: tag(icms, "vICMS"),
        valorIpi: tag(ipi, "vIPI"),
        aliquotaIcms: tag(icms, "pICMS"),
        aliquotaIpi: tag(ipi, "pIPI"),
        reforma: reformaItem(bloco(det, "imposto")),
      };
    }),
    informacoes: tag(adic, "infCpl"),
    fisco: tag(adic, "infAdFisco"),
  };
}

// ---------- formatação (só apresentação: os valores são os do XML) ----------
const numero = (v: string, min = 2, max = 2) =>
  Number(v || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: min,
    maximumFractionDigits: max,
  });
const dinheiro = (v: string) => numero(v);
const data = (iso: string) =>
  iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
const hora = (iso: string) => (iso.length >= 19 ? iso.slice(11, 19) : "");
const documento = (d: string) =>
  d.length === 14
    ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`
    : d.length === 11
      ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
      : d;
const cep = (c: string) => (c.length === 8 ? `${c.slice(0, 5)}-${c.slice(5)}` : c);
const fone = (f: string) =>
  f.length === 11
    ? `(${f.slice(0, 2)}) ${f.slice(2, 7)}-${f.slice(7)}`
    : f.length === 10
      ? `(${f.slice(0, 2)}) ${f.slice(2, 6)}-${f.slice(6)}`
      : f;
const numeroNota = (n: string) => n.padStart(9, "0").replace(/(\d{3})(\d{3})(\d{3})/, "$1.$2.$3");
export const chaveFormatada = (c: string) => c.replace(/(\d{4})(?=\d)/g, "$1 ");

const FRETE: Record<string, string> = {
  "0": "0 - Por conta do remetente",
  "1": "1 - Por conta do destinatário",
  "2": "2 - Por conta de terceiros",
  "3": "3 - Próprio, por conta do remetente",
  "4": "4 - Próprio, por conta do destinatário",
  "9": "9 - Sem frete",
};

const M = 7; // margem
const L = 196; // largura útil (A4 retrato)
const FIM = 290;

/** Desenha o DANFE e devolve o documento (o chamador salva ou abre). */
export function montarDanfe(xml: string): jsPDF {
  const d = lerNfeProc(xml);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setLineWidth(0.2);

  const campo = (
    x: number,
    y: number,
    w: number,
    h: number,
    rotulo: string,
    valor = "",
    op: { direita?: boolean; negrito?: boolean; tamanho?: number } = {},
  ) => {
    doc.rect(x, y, w, h);
    doc.setFont("helvetica", "normal").setFontSize(5);
    doc.text(rotulo, x + 1, y + 2.2);
    if (!valor) return;
    const tamanho = op.tamanho ?? 8;
    doc.setFont("helvetica", op.negrito ? "bold" : "normal").setFontSize(tamanho);
    let texto = valor;
    while (texto.length > 1 && doc.getTextWidth(texto) > w - 2) texto = texto.slice(0, -1);
    doc.text(texto, op.direita ? x + w - 1 : x + 1, y + h - 1.6, {
      align: op.direita ? "right" : "left",
    });
  };
  const titulo = (texto: string, y: number) => {
    doc.setFont("helvetica", "bold").setFontSize(6);
    doc.text(texto, M, y);
  };
  /** Linha de campos lado a lado; a última largura fecha a linha. */
  const linha = (
    y: number,
    h: number,
    campos: [number, string, string?, { direita?: boolean; negrito?: boolean }?][],
  ) => {
    let x = M;
    for (const [w, rotulo, valor, op] of campos) {
      campo(x, y, w, h, rotulo, valor ?? "", op);
      x += w;
    }
    return y + h;
  };

  const marcaDagua = () => {
    if (!d.homologacao) return;
    doc.setFont("helvetica", "bold").setFontSize(34).setTextColor(215);
    doc.text("SEM VALOR FISCAL", 105, 215, { align: "center", angle: 30 });
    doc.setFontSize(12);
    doc.text("NF-e emitida em ambiente de homologação", 105, 228, { align: "center", angle: 30 });
    doc.setTextColor(0);
  };

  const posicaoFolha: { x: number; y: number }[] = [];

  /** Cabeçalho que se repete em todas as folhas; devolve o y logo abaixo. */
  const cabecalho = (y: number) => {
    const h = 34;
    // emitente
    doc.rect(M, y, 80, h);
    doc.setFont("helvetica", "normal").setFontSize(5);
    doc.text(
      `IDENTIFICAÇÃO DO EMITENTE${d.emitente.crt ? `   CRT: ${d.emitente.crt}` : ""}`,
      M + 1,
      y + 2.2,
    );
    doc.setFont("helvetica", "bold").setFontSize(10);
    const nome = doc.splitTextToSize(d.emitente.nome, 76).slice(0, 2) as string[];
    doc.text(nome, M + 40, y + 9, { align: "center" });
    let ye = y + 9 + nome.length * 4.2;
    doc.setFont("helvetica", "normal").setFontSize(7.5);
    const linhas = [
      d.emitente.fantasia,
      d.emitente.endereco,
      [d.emitente.bairro, cep(d.emitente.cep)].filter(Boolean).join(" - CEP "),
      [
        `${d.emitente.municipio} - ${d.emitente.uf}`,
        d.emitente.fone && `Fone: ${fone(d.emitente.fone)}`,
      ]
        .filter(Boolean)
        .join("  "),
    ].filter(Boolean);
    for (const l of linhas) {
      doc.text(String(doc.splitTextToSize(l, 76)[0]), M + 40, ye, { align: "center" });
      ye += 3.4;
    }
    // quadro DANFE
    const xd = M + 80;
    doc.rect(xd, y, 34, h);
    doc.setFont("helvetica", "bold").setFontSize(13);
    doc.text("DANFE", xd + 17, y + 6, { align: "center" });
    doc.setFont("helvetica", "normal").setFontSize(6);
    doc.text(["Documento Auxiliar da", "Nota Fiscal Eletrônica"], xd + 17, y + 9.5, {
      align: "center",
    });
    doc.setFontSize(7);
    doc.text(["0 - ENTRADA", "1 - SAÍDA"], xd + 3, y + 17);
    doc.rect(xd + 23, y + 14, 6, 7);
    doc.setFont("helvetica", "bold").setFontSize(11);
    doc.text(d.tipo, xd + 26, y + 19.2, { align: "center" });
    doc.setFontSize(9);
    doc.text(`Nº ${numeroNota(d.numero)}`, xd + 17, y + 25.5, { align: "center" });
    doc.text(`SÉRIE ${d.serie.padStart(3, "0")}`, xd + 17, y + 29.3, { align: "center" });
    posicaoFolha.push({ x: xd + 17, y: y + 32.8 });
    // código de barras e chave
    const xc = M + 114;
    const wc = 82;
    doc.rect(xc, y, wc, 14);
    const modulos = barrasCode128C(d.chave);
    const larg = (wc - 6) / modulos.length;
    doc.setFillColor(0, 0, 0);
    let i = 0;
    while (i < modulos.length) {
      if (modulos[i] === "1") {
        let f = i;
        while (modulos[f] === "1") f++;
        doc.rect(xc + 3 + i * larg, y + 1.5, (f - i) * larg, 11, "F");
        i = f;
      } else i++;
    }
    campo(xc, y + 14, wc, 8, "CHAVE DE ACESSO", chaveFormatada(d.chave), {
      negrito: true,
      tamanho: 7.2,
    });
    doc.rect(xc, y + 22, wc, 12);
    doc.setFont("helvetica", "normal").setFontSize(7);
    doc.text(
      [
        "Consulta de autenticidade no portal nacional da NF-e",
        "www.nfe.fazenda.gov.br/portal ou no site da Sefaz Autorizadora",
      ],
      xc + wc / 2,
      y + 27,
      { align: "center" },
    );
    let yy = y + h;
    yy = linha(yy, 8, [
      [114, "NATUREZA DA OPERAÇÃO", d.natureza],
      [
        82,
        "PROTOCOLO DE AUTORIZAÇÃO DE USO",
        `${d.protocolo} - ${data(d.recebimento)} ${hora(d.recebimento)}`,
      ],
    ]);
    yy = linha(yy, 8, [
      [66, "INSCRIÇÃO ESTADUAL", d.emitente.ie],
      [65, "INSCRIÇÃO ESTADUAL DO SUBST. TRIBUT.", d.emitente.ieSt],
      [65, "CNPJ", documento(d.emitente.documento)],
    ]);
    return yy;
  };

  // ---------- folha 1 ----------
  marcaDagua();
  let y = M;
  doc.rect(M, y, 160, 7);
  doc.setFont("helvetica", "normal").setFontSize(5.5);
  doc.text(
    doc.splitTextToSize(
      `RECEBEMOS DE ${d.emitente.nome} OS PRODUTOS E/OU SERVIÇOS CONSTANTES DA NOTA FISCAL ELETRÔNICA INDICADA AO LADO`,
      157,
    ),
    M + 1,
    y + 2.6,
  );
  campo(M, y + 7, 35, 9, "DATA DE RECEBIMENTO");
  campo(M + 35, y + 7, 125, 9, "IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR");
  doc.rect(M + 160, y, 36, 16);
  doc.setFont("helvetica", "bold").setFontSize(10);
  doc.text("NF-e", M + 178, y + 5, { align: "center" });
  doc.setFontSize(8);
  doc.text(`Nº ${numeroNota(d.numero)}`, M + 178, y + 9.5, { align: "center" });
  doc.text(`SÉRIE ${d.serie.padStart(3, "0")}`, M + 178, y + 13.5, { align: "center" });
  y += 18;
  doc.setLineDashPattern([1, 1], 0);
  doc.line(M, y, M + L, y);
  doc.setLineDashPattern([], 0);
  y = cabecalho(y + 2);

  titulo("DESTINATÁRIO / REMETENTE", y + 3);
  y += 4;
  const de = d.destinatario;
  y = linha(y, 8, [
    [120, "NOME / RAZÃO SOCIAL", de.nome],
    [46, "CNPJ / CPF", documento(de.documento)],
    [30, "DATA DA EMISSÃO", data(d.emissao)],
  ]);
  y = linha(y, 8, [
    [96, "ENDEREÇO", de.endereco],
    [48, "BAIRRO / DISTRITO", de.bairro],
    [22, "CEP", cep(de.cep)],
    [30, "DATA DA SAÍDA / ENTRADA", data(d.saida)],
  ]);
  y = linha(y, 8, [
    [76, "MUNICÍPIO", de.municipio],
    [10, "UF", de.uf],
    [36, "FONE / FAX", fone(de.fone)],
    [44, "INSCRIÇÃO ESTADUAL", de.ie],
    [30, "HORA DA SAÍDA / ENTRADA", hora(d.saida)],
  ]);

  if (d.duplicatas.length > 0) {
    titulo("FATURA / DUPLICATAS", y + 3);
    y += 4;
    const texto = d.duplicatas
      .map((p) => `${p.numero}  ${data(p.vencimento)}  R$ ${dinheiro(p.valor)}`)
      .join("     ");
    const partes = (doc.setFontSize(7), doc.splitTextToSize(texto, L - 2)) as string[];
    const h = 2 + partes.slice(0, 3).length * 3;
    doc.rect(M, y, L, h);
    doc.setFont("helvetica", "normal").setFontSize(7);
    doc.text(partes.slice(0, 3), M + 1, y + 3);
    y += h;
  }

  titulo("CÁLCULO DO IMPOSTO", y + 3);
  y += 4;
  const dir = { direita: true };
  const tt = d.totais;
  y = linha(y, 8, [
    [39, "BASE DE CÁLCULO DO ICMS", dinheiro(tt.vBC), dir],
    [39, "VALOR DO ICMS", dinheiro(tt.vICMS), dir],
    [39, "BASE DE CÁLCULO DO ICMS ST", dinheiro(tt.vBCST), dir],
    [39, "VALOR DO ICMS SUBSTITUIÇÃO", dinheiro(tt.vST), dir],
    [40, "VALOR TOTAL DOS PRODUTOS", dinheiro(tt.vProd), dir],
  ]);
  y = linha(y, 8, [
    [31, "VALOR DO FRETE", dinheiro(tt.vFrete), dir],
    [31, "VALOR DO SEGURO", dinheiro(tt.vSeg), dir],
    [31, "DESCONTO", dinheiro(tt.vDesc), dir],
    [32, "OUTRAS DESPESAS ACESSÓRIAS", dinheiro(tt.vOutro), dir],
    [31, "VALOR DO IPI", dinheiro(tt.vIPI), dir],
    [
      40,
      "VALOR TOTAL DA NOTA",
      dinheiro(d.totalComTributos || tt.vNF),
      { direita: true, negrito: true },
    ],
  ]);

  titulo("TOTAL DO IBS/CBS/IS", y + 3);
  y += 4;
  if (d.reforma.length) {
    for (let i = 0; i < d.reforma.length; i += 6) {
      const campos = d.reforma.slice(i, i + 6);
      y = linha(
        y,
        7,
        campos.map((c) => [L / campos.length, c.rotulo, dinheiro(c.valor), dir]),
      );
    }
  } else {
    campo(
      M,
      y,
      L,
      7,
      "INFORMAÇÕES DA REFORMA TRIBUTÁRIA",
      "IBS, CBS e IS não informados no XML autorizado.",
      { tamanho: 7 },
    );
    y += 7;
  }

  titulo("TRANSPORTADOR / VOLUMES TRANSPORTADOS", y + 3);
  y += 4;
  const tr = d.transporte;
  y = linha(y, 8, [
    [70, "RAZÃO SOCIAL", tr.nome],
    [42, "FRETE POR CONTA", FRETE[tr.modFrete] ?? tr.modFrete],
    [18, "CÓDIGO ANTT", tr.antt],
    [18, "PLACA DO VEÍCULO", tr.placa],
    [8, "UF", tr.ufPlaca],
    [40, "CNPJ / CPF", documento(tr.documento)],
  ]);
  y = linha(y, 8, [
    [90, "ENDEREÇO", tr.endereco],
    [58, "MUNICÍPIO", tr.municipio],
    [8, "UF", tr.uf],
    [40, "INSCRIÇÃO ESTADUAL", tr.ie],
  ]);
  y = linha(y, 8, [
    [26, "QUANTIDADE", tr.quantidade],
    [36, "ESPÉCIE", tr.especie],
    [36, "MARCA", tr.marca],
    [36, "NUMERAÇÃO", tr.numeracao],
    [31, "PESO BRUTO", tr.pesoBruto ? numero(tr.pesoBruto, 3, 3) : "", dir],
    [31, "PESO LÍQUIDO", tr.pesoLiquido ? numero(tr.pesoLiquido, 3, 3) : "", dir],
  ]);

  // ---------- itens ----------
  const COL: [number, string, "e" | "d" | "c"][] = [
    [16, "CÓDIGO", "e"],
    [48, "DESCRIÇÃO DO PRODUTO / SERVIÇO", "e"],
    [13, "NCM/SH", "c"],
    [9, "O/CST", "c"],
    [9, "CFOP", "c"],
    [7, "UN", "c"],
    [13, "QUANT.", "d"],
    [16, "V. UNITÁRIO", "d"],
    [16, "V. TOTAL", "d"],
    [14, "BC ICMS", "d"],
    [12, "V. ICMS", "d"],
    [7, "V. IPI", "d"],
    [8, "% ICMS", "d"],
    [8, "% IPI", "d"],
  ];
  const ADIC = 32; // altura reservada aos dados adicionais, só na folha 1
  const cabecalhoItens = (yy: number) => {
    titulo("DADOS DOS PRODUTOS / SERVIÇOS", yy + 3);
    yy += 4;
    let x = M;
    doc.setFont("helvetica", "normal").setFontSize(4.6);
    for (const [w, rotulo] of COL) {
      doc.rect(x, yy, w, 5);
      doc.text(doc.splitTextToSize(rotulo, w - 1), x + w / 2, yy + 2.2, { align: "center" });
      x += w;
    }
    return yy + 5;
  };
  const fecharTabela = (inicio: number, fim: number) => {
    let x = M;
    for (const [w] of COL) {
      doc.rect(x, inicio, w, fim - inicio);
      x += w;
    }
  };

  y = cabecalhoItens(y);
  let limite = FIM - ADIC - 5;
  for (const item of d.itens) {
    doc.setFont("helvetica", "normal").setFontSize(6);
    const descricao = doc.splitTextToSize(item.descricao, 46) as string[];
    const codigo = doc.splitTextToSize(item.codigo, 14.5) as string[];
    const h = Math.max(descricao.length, codigo.length) * 2.5 + 1.2;
    const reforma = item.reforma;
    const extra = reforma ? 14 + Math.ceil(reforma.especificos.length / 4) * 7 : 0;
    if (y + h + extra > limite) {
      fecharTabela(y, limite);
      doc.addPage();
      marcaDagua();
      y = cabecalhoItens(cabecalho(M));
      limite = FIM;
    }
    const celulas = [
      codigo,
      descricao,
      item.ncm,
      item.cst,
      item.cfop,
      item.unidade,
      numero(item.quantidade, 0, 4),
      numero(item.valorUnitario, 2, 4),
      dinheiro(item.valorTotal),
      item.baseIcms ? dinheiro(item.baseIcms) : "",
      item.valorIcms ? dinheiro(item.valorIcms) : "",
      item.valorIpi ? dinheiro(item.valorIpi) : "",
      item.aliquotaIcms ? numero(item.aliquotaIcms) : "",
      item.aliquotaIpi ? numero(item.aliquotaIpi) : "",
    ];
    let x = M;
    doc.setFont("helvetica", "normal").setFontSize(6);
    COL.forEach(([w, , alinha], k) => {
      doc.rect(x, y, w, h);
      const px = alinha === "e" ? x + 0.8 : alinha === "d" ? x + w - 0.8 : x + w / 2;
      doc.text(celulas[k]!, px, y + 2.6, {
        align: alinha === "e" ? "left" : alinha === "d" ? "right" : "center",
      });
      x += w;
    });
    y += h;
    if (reforma) {
      const valor = (v: string) => (v === "" ? "" : dinheiro(v));
      const percentual = (v: string) => (v === "" ? "" : numero(v, 2, 4));
      y = linha(y, 7, [
        [18, "CST IBS/CBS", reforma.cst],
        [22, "CLASS. TRIBUTÁRIA", reforma.classificacao],
        [32, "BASE IBS/CBS", valor(reforma.base), dir],
        [26, "ALÍQ. IBS UF (%)", percentual(reforma.aliquotaUf), dir],
        [32, "VALOR IBS UF", valor(reforma.valorUf), dir],
        [32, "ALÍQ. IBS MUN. (%)", percentual(reforma.aliquotaMunicipio), dir],
        [34, "VALOR IBS MUNICÍPIO", valor(reforma.valorMunicipio), dir],
      ]);
      y = linha(y, 7, [
        [32, "ALÍQ. CBS (%)", percentual(reforma.aliquotaCbs), dir],
        [40, "VALOR CBS", valor(reforma.valorCbs), dir],
        [42, "BASE IMPOSTO SELETIVO", valor(reforma.baseIs), dir],
        [40, "ALÍQ. IS (%)", percentual(reforma.aliquotaIs), dir],
        [42, "VALOR IS", valor(reforma.valorIs), dir],
      ]);
      for (let i = 0; i < reforma.especificos.length; i += 4) {
        const campos = reforma.especificos.slice(i, i + 4);
        y = linha(
          y,
          7,
          campos.map((c) => [L / campos.length, c.rotulo, c.valor]),
        );
      }
    }
  }
  fecharTabela(y, limite);

  // ---------- dados adicionais (folha 1) ----------
  doc.setPage(1);
  const ya = FIM - ADIC;
  titulo("DADOS ADICIONAIS", ya - 1);
  doc.rect(M, ya, 130, ADIC);
  doc.rect(M + 130, ya, 66, ADIC);
  doc.setFont("helvetica", "normal").setFontSize(5);
  doc.text("INFORMAÇÕES COMPLEMENTARES", M + 1, ya + 2.2);
  doc.text("RESERVADO AO FISCO", M + 131, ya + 2.2);
  doc.setFontSize(6.5);
  if (d.informacoes)
    doc.text((doc.splitTextToSize(d.informacoes, 127) as string[]).slice(0, 10), M + 1, ya + 5.5);
  if (d.fisco)
    doc.text((doc.splitTextToSize(d.fisco, 63) as string[]).slice(0, 10), M + 131, ya + 5.5);

  const folhas = doc.getNumberOfPages();
  posicaoFolha.forEach((p, k) => {
    doc.setPage(k + 1);
    doc.setFont("helvetica", "bold").setFontSize(7);
    doc.text(`FOLHA ${k + 1}/${folhas}`, p.x, p.y, { align: "center" });
  });
  return doc;
}

/** Salva o DANFE no computador da pessoa. */
export function baixarDanfe(xml: string, nomeArquivo: string) {
  montarDanfe(xml).save(nomeArquivo);
}
