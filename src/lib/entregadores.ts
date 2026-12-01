// Entregadores do delivery: diária fixa + valor por entrega. O acerto do dia vem do banco
// (restaurante_entregadores_acerto); aqui fica só a conta do saldo mostrada na tela.

export type Entregador = {
  id: string;
  nome: string;
  telefone: string | null;
  diaria: number;
  taxa_por_entrega: number;
  ativo: boolean;
};

export type LinhaAcerto = {
  entregador_id: string;
  nome: string;
  entregas: number;
  repasse_entregas: number;
  diaria: number;
  total_a_pagar: number;
  dinheiro_recebido: number;
};

const centavos = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Saldo do acerto: o que a loja deve ao entregador (diária + corridas) menos o dinheiro dos clientes
 * que ficou com ele. Positivo: a loja paga. Negativo: o entregador devolve ao caixa.
 */
export function saldoAcerto(l: Pick<LinhaAcerto, "total_a_pagar" | "dinheiro_recebido">): number {
  return centavos(Number(l.total_a_pagar) - Number(l.dinheiro_recebido));
}
