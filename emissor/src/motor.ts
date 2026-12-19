/** Contrato do motor fiscal: o servidor só conhece isto; trocar a biblioteca não muda o resto. */
import type { NotaMontada } from "./xml.ts";

export type Ambiente = "homologacao" | "producao";

export type Resultado = {
  status: "autorizado" | "rejeitado" | "denegado" | "processando" | "cancelado";
  chave: string;
  codigo_status: number | null;
  motivo: string | null;
  protocolo: string | null;
  /** XML devolvido pelo motor (nota autorizada ou do evento), quando houver. */
  xml?: string | null;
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
  statusServico(
    cnpj: string,
    uf: string,
    ambiente: Ambiente,
  ): Promise<{ codigo_status: number | null; motivo: string | null }>;
}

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
