export const ANTECEDENCIAS_RETORNO = [60, 90, 120] as const;

export function instanteLembreteRetorno(inicio: string, minutos: number): string | null {
  if (!ANTECEDENCIAS_RETORNO.some((m) => m === minutos)) return null;
  const data = new Date(inicio);
  if (!Number.isFinite(data.getTime())) return null;
  return new Date(data.getTime() - minutos * 60_000).toISOString();
}
