// NFS-e padrão nacional e a Reforma Tributária: o Ato Conjunto RFB/CGIBS nº 4/2026 prevê o grupo IBS/CBS a partir de
// 01/12/2026 para locações e demais serviços do cronograma. Até 31/12/2026 o sistema nacional não rejeita a nota sem o
// grupo, mas a ausência é desconformidade; por isso o ERP gera o grupo e avisa quando não conseguir. Sem tela nem rede.
import { TRIBUTACAO_INTEGRAL, calcularItemIbsCbs, type ResultadoItemIbsCbs } from "./ibs-cbs.ts";

export const INICIO_IBS_CBS_NFSE = "2026-12-01";

/** Data da competência (AAAA-MM-DD) a partir do instante de emissão, no horário de Brasília. */
export function competenciaNfse(instante: string): string {
  const d = new Date(instante);
  if (Number.isNaN(d.getTime())) return String(instante).slice(0, 10);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}

export const nfseExigeIbsCbs = (competencia: string) => competencia >= INICIO_IBS_CBS_NFSE;

export type IbsCbsNfse =
  | { exigido: false }
  | { exigido: true; ok: true; resultado: Extract<ResultadoItemIbsCbs, { grupo: true }> }
  | { exigido: true; ok: false; aviso: string };

/** Grupo IBS/CBS da nota de serviço. Sem classificação própria do serviço, usa tributação integral (como a NF-e). */
export function ibsCbsDaNfse(e: {
  competencia: string;
  baseCalculo: number;
  cst?: string | null;
  cClassTrib?: string | null;
}): IbsCbsNfse {
  if (!nfseExigeIbsCbs(e.competencia)) return { exigido: false };
  const cst = e.cst || TRIBUTACAO_INTEGRAL.cst;
  const cClassTrib = e.cClassTrib || TRIBUTACAO_INTEGRAL.cClassTrib;
  try {
    const r = calcularItemIbsCbs({
      cst,
      cClassTrib,
      baseCalculo: e.baseCalculo,
      ano: Number(e.competencia.slice(0, 4)),
    });
    if (!r.grupo)
      return { exigido: true, ok: false, aviso: `CST ${cst} não leva o grupo IBS/CBS.` };
    return { exigido: true, ok: true, resultado: r };
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : "cálculo indisponível";
    return {
      exigido: true,
      ok: false,
      aviso: `Grupo IBS/CBS obrigatório desde 01/12/2026 não gerado: ${motivo}`,
    };
  }
}
