/** Contrato do motor fiscal: o servidor só conhece isto; trocar a biblioteca não muda o resto. */
import type { NotaMontada } from "./xml.ts";

export type Ambiente = "homologacao" | "producao";

export type Resultado = {
  status: "autorizado" | "rejeitado" | "denegado" | "processando" | "cancelado" | "registrado";
  chave: string;
  codigo_status: number | null;
  motivo: string | null;
  protocolo: string | null;
  /** XML devolvido pelo motor (nota autorizada ou do evento), quando houver. */
  xml?: string | null;
};

export type DocumentoDistribuido = {
  chave: string;
  nsu: number | null;
  emitente_cpf_cnpj: string;
  emitente_nome_razao_social: string;
  data_emissao: string | null;
  valor_nfe: number;
  tipo_nfe: number | null;
  /** true: só o resumo (resNFe); false: nota completa (procNFe). */
  resumo: boolean;
};

export type ResultadoDistribuicao = {
  cStat: number | null;
  motivo: string | null;
  ultNSU: number | null;
  maxNSU: number | null;
  documentos: DocumentoDistribuido[];
};

export interface MotorFiscal {
  enviar(nota: NotaMontada): Promise<Resultado>;
  consultar(chave: string, ambiente: Ambiente): Promise<Resultado>;
  cancelar(
    chave: string,
    justificativa: string,
    protocolo: string | null,
    ambiente: Ambiente,
  ): Promise<Resultado>;
  /** Carta de correção (evento 110110). `sequencia` conta as cartas já aceitas da nota (1 a 20). */
  cartaCorrecao(
    chave: string,
    correcao: string,
    sequencia: number,
    ambiente: Ambiente,
  ): Promise<Resultado>;
  inutilizar(pedido: PedidoInutilizacao): Promise<Resultado>;
  /** XML da nota autorizada (com o protocolo), se o motor o tiver. */
  xmlAutorizado(chave: string): Promise<string | null>;
  /** DANFE em PDF da nota autorizada. */
  danfePdf(chave: string, ambiente: Ambiente): Promise<Buffer | null>;
  statusServico(
    cnpj: string,
    uf: string,
    ambiente: Ambiente,
  ): Promise<{ codigo_status: number | null; motivo: string | null }>;
}

export type PedidoInutilizacao = {
  cnpj: string;
  ano: number;
  modelo: number;
  serie: number;
  numeroInicial: number;
  numeroFinal: number;
  justificativa: string;
  uf: string;
  ambiente: Ambiente;
};

export const UF_POR_CODIGO: Record<string, string> = {
  "11": "RO",
  "12": "AC",
  "13": "AM",
  "14": "RR",
  "15": "PA",
  "16": "AP",
  "17": "TO",
  "21": "MA",
  "22": "PI",
  "23": "CE",
  "24": "RN",
  "25": "PB",
  "26": "PE",
  "27": "AL",
  "28": "SE",
  "29": "BA",
  "31": "MG",
  "32": "ES",
  "33": "RJ",
  "35": "SP",
  "41": "PR",
  "42": "SC",
  "43": "RS",
  "50": "MS",
  "51": "MT",
  "52": "GO",
  "53": "DF",
};

/** cStat da SEFAZ para o estado da nota. */
export function statusDoCodigo(codigo: number | null): Resultado["status"] {
  if (codigo === 100 || codigo === 150) return "autorizado";
  if (codigo === 101 || codigo === 151 || codigo === 135 || codigo === 155) return "cancelado";
  if (codigo === 110 || codigo === 301 || codigo === 302 || codigo === 303) return "denegado";
  if (codigo === 103 || codigo === 105 || codigo === 104 || codigo === null) return "processando";
  return "rejeitado";
}

/** cStat de evento: 135/136 registrado (136 sem vincular à nota), 102 inutilização homologada. */
export function statusDoEvento(codigo: number | null): Resultado["status"] {
  if (codigo === 135 || codigo === 136 || codigo === 102) return "registrado";
  if (codigo === null || codigo === 128) return "processando";
  return "rejeitado";
}
