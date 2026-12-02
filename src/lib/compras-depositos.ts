/** A purchase targets exactly one existing active warehouse; never infer it from its name. */
export function depositoDaCompra(
  id: string,
  depositos: readonly { id: string; ativo: boolean; filial_id: string | null }[],
) {
  const deposito = depositos.find((d) => d.id === id && d.ativo);
  if (!deposito) throw new Error("Selecione um depósito ativo para receber os insumos");
  return deposito;
}

/** Receiving changes the shared stock, factory valuation and kitchen ingredient costs. */
export const CONSULTAS_APOS_RECEBIMENTO = [
  "estoque",
  "estoque-movimentos",
  "movimentacoes",
  "alertas",
  "dashboard",
  "mf-estoque-fabrica",
  "restaurante",
] as const;
