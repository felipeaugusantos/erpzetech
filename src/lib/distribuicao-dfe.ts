// Distribuição de DF-e (NFeDistribuicaoDFe): montar o pedido e ler a resposta. Sem rede e sem banco.
// Leiaute conferido nos esquemas distDFeInt, retDistDFeInt, resNFe e resEvento (v1.01).

const NS = 'xmlns="http://www.portalfiscal.inf.br/nfe"';
const CANCELAMENTO = "110111";

export type DocumentoDist = {
  nsu: string;
  tipo: "resumo" | "completa" | "cancelamento";
  chave: string;
  emitente: string | null;
  emitenteCnpj: string | null;
  emissao: string | null;
  valor: number | null;
  /** XML original, só da nota completa. */
  xml: string | null;
  /** resumo que a Sefaz já entrega como cancelado */
  cancelada?: boolean;
};

export type RespostaDist = {
  cStat: string;
  motivo: string;
  ultNsu: string | null;
  maxNsu: string | null;
  documentos: DocumentoDist[];
};

type Pedido = { ambiente: "producao" | "homologacao"; cUF: string; cnpj: string };

function montarPedido(p: Pedido, consulta: string): string {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(p.cnpj)) throw new Error("CNPJ inválido para a consulta");
  if (!/^\d{2}$/.test(p.cUF)) throw new Error("UF inválida para a consulta");
  return (
    `<distDFeInt ${NS} versao="1.01"><tpAmb>${p.ambiente === "producao" ? 1 : 2}</tpAmb>` +
    `<cUFAutor>${p.cUF}</cUFAutor><CNPJ>${p.cnpj}</CNPJ>${consulta}</distDFeInt>`
  );
}

export function montarDistNsu(p: Pedido & { ultNsu: string }): string {
  if (!/^\d{1,15}$/.test(p.ultNsu)) throw new Error("NSU inválido");
  return montarPedido(p, `<distNSU><ultNSU>${p.ultNsu.padStart(15, "0")}</ultNSU></distNSU>`);
}

/** Uma nota pela chave. A distribuição só atende NF-e (modelo 55, posições 21 e 22 da chave). */
export function montarConsChave(p: Pedido & { chave: string }): string {
  if (!/^\d{6}[0-9A-Z]{12}\d{26}$/.test(p.chave) || p.chave.slice(20, 22) !== "55")
    throw new Error("A chave precisa ser de uma NF-e, com 44 números.");
  return montarPedido(p, `<consChNFe><chNFe>${p.chave}</chNFe></consChNFe>`);
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function tag(xml: string, nome: string): string | null {
  const m = new RegExp(`<${nome}(?:\\s[^>]*)?>([^<]*)</${nome}>`).exec(xml);
  return m ? m[1]!.replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => ENTIDADES[e]!) : null;
}

const bloco = (xml: string, nome: string) =>
  new RegExp(`<${nome}(?:\\s[^>]*)?>[\\s\\S]*?</${nome}>`).exec(xml)?.[0] ?? "";

async function descompactar(base64: string): Promise<string> {
  const bytes = Uint8Array.from(atob(base64.trim()), (c) => c.charCodeAt(0));
  const fluxo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(fluxo).text();
}

/** Descartar em silêncio um documento conhecido o perderia de vez, porque o NSU avança. */
function exigirChave(chave: string | null | undefined, nsu: string): string {
  if (!chave)
    throw new Error(`Não foi possível ler o documento de NSU ${nsu} devolvido pela Sefaz`);
  return chave;
}

/** Documento que interessa à tela, ou null (outros eventos e esquemas desconhecidos). */
function lerDocumento(nsu: string, schema: string, xml: string): DocumentoDist | null {
  const vazio = { nsu, emitente: null, emitenteCnpj: null, emissao: null, valor: null, xml: null };
  if (schema.startsWith("resNFe")) {
    const chave = exigirChave(tag(xml, "chNFe"), nsu);
    return {
      ...vazio,
      tipo: "resumo",
      chave,
      emitente: tag(xml, "xNome"),
      emitenteCnpj: tag(xml, "CNPJ") ?? tag(xml, "CPF"),
      emissao: tag(xml, "dhEmi"),
      valor: Number(tag(xml, "vNF") ?? 0),
      ...(tag(xml, "cSitNFe") === "3" && { cancelada: true }),
    };
  }
  if (schema.startsWith("procNFe")) {
    const id = /Id=["']NFe([0-9A-Z]{44})["']/.exec(xml)?.[1];
    const chave = exigirChave(id ?? tag(xml, "chNFe"), nsu);
    const emit = bloco(xml, "emit");
    return {
      ...vazio,
      tipo: "completa",
      chave,
      emitente: tag(emit, "xNome"),
      emitenteCnpj: tag(emit, "CNPJ") ?? tag(emit, "CPF"),
      emissao: tag(xml, "dhEmi"),
      valor: Number(tag(bloco(xml, "ICMSTot"), "vNF") ?? 0),
      xml,
    };
  }
  if (schema.startsWith("resEvento") || schema.startsWith("procEventoNFe")) {
    if (tag(xml, "tpEvento") !== CANCELAMENTO) return null;
    return { ...vazio, tipo: "cancelamento", chave: exigirChave(tag(xml, "chNFe"), nsu) };
  }
  return null;
}

export async function lerRetDist(corpo: string): Promise<RespostaDist> {
  const ret = bloco(corpo, "retDistDFeInt");
  const cStat = tag(ret, "cStat");
  if (!cStat)
    throw new Error("A Sefaz devolveu uma resposta que não é da distribuição de documentos");
  const documentos: DocumentoDist[] = [];
  for (const m of ret.matchAll(/<docZip\s([^>]*)>([^<]*)<\/docZip>/g)) {
    const nsu = /NSU="(\d+)"/.exec(m[1]!)?.[1] ?? "";
    const schema = /schema="([^"]*)"/.exec(m[1]!)?.[1] ?? "";
    const doc = lerDocumento(nsu, schema, await descompactar(m[2]!));
    if (doc) documentos.push(doc);
  }
  return {
    cStat,
    motivo: tag(ret, "xMotivo") ?? "",
    ultNsu: tag(ret, "ultNSU"),
    maxNsu: tag(ret, "maxNSU"),
    documentos,
  };
}
