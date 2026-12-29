// Manifestação do destinatário direto na Sefaz (NFeRecepcaoEvento4, Ambiente Nacional): montar, assinar e ler.
// Leiaute conferido nos esquemas envConfRecebto e e210200 a e210240 (1.00). Sem rede e sem banco.

import { assinarElemento, type ChaveEmitente } from "./nfe-assinatura.ts";
import { dataHoraNfe } from "./nfe-xml-emissao.ts";
import type { TipoEvento } from "./nfe-recebidas.ts";

const NS = 'xmlns="http://www.portalfiscal.inf.br/nfe"';
/** Código do Ambiente Nacional na tabela de órgãos. */
const ORGAO_AN = "91";

const DESCRICAO: Record<TipoEvento, string> = {
  "210200": "Confirmacao da Operacao",
  "210210": "Ciencia da Operacao",
  "210220": "Desconhecimento da Operacao",
  "210240": "Operacao nao Realizada",
};

const escapar = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function justificativaDoEvento(tipo: TipoEvento, justificativa: string | null): string {
  if ((tipo !== "210220" && tipo !== "210240") || !justificativa) return "";
  const texto = justificativa.replace(/\s+/g, " ").trim();
  if (!/^[ -ÿ]+$/.test(texto)) {
    throw new Error(
      "A justificativa tem um caractere que a Sefaz não aceita (travessão, aspas curvas ou emoji).",
    );
  }
  return `<xJust>${escapar(texto)}</xJust>`;
}

export function montarEventoManifestacao(p: {
  ambiente: "producao" | "homologacao";
  cnpj: string;
  chave: string;
  tipo: TipoEvento;
  justificativa: string | null;
  agora: Date;
  emitente: ChaveEmitente;
}): string {
  if (!/^\d{44}$/.test(p.chave)) throw new Error("Chave de acesso inválida.");
  if (!/^[0-9A-Z]{12}\d{2}$/.test(p.cnpj)) throw new Error("CNPJ inválido.");
  const inf =
    `<infEvento Id="ID${p.tipo}${p.chave}01"><cOrgao>${ORGAO_AN}</cOrgao>` +
    `<tpAmb>${p.ambiente === "producao" ? 1 : 2}</tpAmb><CNPJ>${p.cnpj}</CNPJ><chNFe>${p.chave}</chNFe>` +
    `<dhEvento>${dataHoraNfe(p.agora, "DF")}</dhEvento><tpEvento>${p.tipo}</tpEvento>` +
    `<nSeqEvento>1</nSeqEvento><verEvento>1.00</verEvento>` +
    `<detEvento versao="1.00"><descEvento>${DESCRICAO[p.tipo]}</descEvento>` +
    `${justificativaDoEvento(p.tipo, p.justificativa)}</detEvento></infEvento>`;
  return (
    `<envEvento ${NS} versao="1.00"><idLote>${p.agora.getTime()}</idLote>` +
    `<evento ${NS} versao="1.00">${inf}${assinarElemento(inf, "infEvento", p.emitente)}</evento></envEvento>`
  );
}

const tag = (xml: string, nome: string) =>
  new RegExp(`<${nome}(?:\\s[^>]*)?>([^<]*)</${nome}>`).exec(xml)?.[1] ?? null;

export type ResultadoEvento = {
  status: "registrado" | "rejeitado";
  cStat: string;
  mensagem: string;
  protocolo: string | null;
};

export function lerRetEnvEvento(corpo: string): ResultadoEvento {
  const ret = /<retEnvEvento[\s>][\s\S]*<\/retEnvEvento>/.exec(corpo)?.[0] ?? "";
  const evento = /<retEvento[\s>][\s\S]*?<\/retEvento>/.exec(ret)?.[0] ?? "";
  // o cStat do lote vem antes do retEvento; o do evento, dentro dele
  const lote = tag(ret.replace(evento, ""), "cStat");
  if (!lote) throw new Error("A Sefaz devolveu uma resposta que não é do registro de eventos.");
  const alvo = lote === "128" && evento ? evento : ret.replace(evento, "");
  const cStat = tag(alvo, "cStat") ?? lote;
  // 135 e 136: registrado; 573: já estava registrado (reenvio depois de uma resposta perdida)
  const registrado = alvo === evento && ["135", "136", "573"].includes(cStat);
  return {
    status: registrado ? "registrado" : "rejeitado",
    cStat,
    mensagem: tag(alvo, "xMotivo") ?? "",
    protocolo: tag(evento, "nProt"),
  };
}
