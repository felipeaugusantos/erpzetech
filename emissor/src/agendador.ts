/**
 * Busca automática de notas recebidas e ciência automática (o que a ACBr API agendava por conta própria).
 * Só age em empresas cuja configuração liga a busca; o intervalo é o da configuração (1 a 24 h), e a espera
 * imposta pela SEFAZ continua valendo dentro de `Distribuicao.buscar`.
 */
import type { Distribuicao } from "./distribuicao.ts";

export type UfDaEmpresa = (cnpj: string) => string | null;

export async function rodarAgendador(
  d: Distribuicao,
  ufDe: UfDaEmpresa,
  agora: Date,
  registrar: (evento: string, detalhe: Record<string, unknown>) => void = () => undefined,
): Promise<void> {
  for (const { cnpj, ambiente } of d.pares()) {
    const c = d.config(cnpj, ambiente);
    if (!c.distribuicao_automatica) continue;
    const uf = ufDe(cnpj);
    if (!uf) {
      registrar("agendador-sem-uf", { cnpj });
      continue;
    }
    const ultima = d.estado(cnpj, ambiente).ultimaConsulta;
    const vencida =
      !ultima ||
      agora.getTime() - new Date(ultima).getTime() >= c.distribuicao_intervalo_horas * 3_600_000;
    if (!vencida) continue;
    try {
      const r = await d.buscar(cnpj, uf, ambiente);
      registrar("agendador-busca", {
        cnpj,
        ambiente,
        status: r.status,
        novos: r.documentos.length,
      });
      if (c.ciencia_automatica) {
        // ciência (210210) não é conclusiva; no máximo 20 por rodada para não estourar a SEFAZ
        for (const chave of d.semCiencia(cnpj, ambiente).slice(0, 20)) {
          const m = await d.manifestar(cnpj, uf, ambiente, chave, "210210", null);
          registrar("agendador-ciencia", { cnpj, chave, status: m.status });
        }
      }
    } catch (e) {
      registrar("agendador-erro", { cnpj, mensagem: e instanceof Error ? e.message : "falha" });
    }
  }
}

export function iniciarAgendador(
  d: Distribuicao,
  ufDe: UfDaEmpresa,
  registrar: (evento: string, detalhe: Record<string, unknown>) => void,
  intervaloMs = 15 * 60_000,
): () => void {
  const timer = setInterval(() => void rodarAgendador(d, ufDe, new Date(), registrar), intervaloMs);
  timer.unref();
  return () => clearInterval(timer);
}
