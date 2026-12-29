// NFS-e padrão nacional e a Reforma Tributária: o Ato Conjunto RFB/CGIBS nº 4/2026 prevê o grupo IBS/CBS a partir de
// 01/12/2026 para locações e demais serviços do cronograma. Até 31/12/2026 o sistema nacional não rejeita a nota sem o
// grupo, mas a ausência é desconformidade; por isso o ERP gera o grupo e avisa quando não conseguir. Sem tela nem rede.
import {
  TRIBUTACAO_INTEGRAL,
  calcularItemIbsCbs,
  crtDoRegime,
  type ResultadoItemIbsCbs,
} from "./ibs-cbs.ts";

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

/** Regime tributário da nota: configuração da loja e, sem ela, o padrão da empresa (como no banco,
 *  que cria a nota de serviço). Configuração de outra loja nunca vale. */
export function regimeDaNota(
  configs: readonly {
    empresa_id: string | null;
    filial_id: string | null;
    regime_tributario: string | null;
  }[],
  nota: { empresa_id?: string | null | undefined; filial_id?: string | null | undefined },
): string | null {
  const padroes = configs.filter((c) => !c.filial_id);
  const cfg =
    (nota.filial_id ? configs.find((c) => c.filial_id === nota.filial_id) : undefined) ??
    padroes.find((c) => c.empresa_id === nota.empresa_id) ??
    padroes.find((c) => !c.empresa_id);
  return cfg?.regime_tributario ?? null;
}

/** Grupo IBS/CBS da nota de serviço. Sem classificação própria do serviço, usa tributação integral (como a NF-e). */
export function ibsCbsDaNfse(e: {
  competencia: string;
  baseCalculo: number;
  cst?: string | null;
  cClassTrib?: string | null;
  regime?: string | null | undefined;
}): IbsCbsNfse {
  if (!nfseExigeIbsCbs(e.competencia)) return { exigido: false };
  // Simples e MEI não usam o grupo do regime normal. Até 28/02/2027 não precisam destacar nada
  // (comunicado conjunto RFB/CGIBS de 23/12/2026); depois, têm grupo próprio, que o sistema não gera.
  if (crtDoRegime(e.regime) !== 3) {
    if (e.competencia <= "2027-02-28") return { exigido: false };
    return {
      exigido: true,
      ok: false,
      aviso:
        "IBS/CBS não gerado: o grupo do Simples Nacional (gTribSN) ainda não é gerado pelo sistema.",
    };
  }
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
