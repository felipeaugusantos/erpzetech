/**
 * Sinal (adiantamento) do pedido de venda. O sinal é um título do próprio pedido, marcado como sinal
 * e baixado na hora; as parcelas geradas depois cobrem só o que falta (espelha pedido_receber_sinal e
 * gerar_contas_receber_interno no banco).
 */
export type ContaDoPedido = {
  valor: number | string;
  valor_recebido: number | string;
  situacao: string;
  sinal?: boolean | null;
};

export type ResumoFinanceiroPedido = {
  /** Valor dos títulos de sinal ainda válidos (é o que as parcelas descontam). */
  sinal: number;
  /** Quanto do sinal já entrou de fato. */
  sinalRecebido: number;
  /** Tudo o que já foi recebido nos títulos do pedido, sinal incluído. */
  recebido: number;
  /** O que falta receber do pedido. */
  saldo: number;
  /** Valor que as parcelas vão cobrir: total menos o sinal. */
  aParcelar: number;
  /** Já existem parcelas (fora o sinal): não cabe novo sinal. */
  temParcelas: boolean;
};

const centavos = (v: number) => Math.round(v * 100) / 100;

export function resumoFinanceiroPedido(
  total: number,
  contas: readonly ContaDoPedido[],
): ResumoFinanceiroPedido {
  const validas = contas.filter((c) => c.situacao !== "cancelado");
  const sinais = validas.filter((c) => c.sinal === true);
  const sinal = sinais.reduce((s, c) => s + Number(c.valor), 0);
  const sinalRecebido = sinais.reduce((s, c) => s + Number(c.valor_recebido), 0);
  const recebido = validas.reduce((s, c) => s + Number(c.valor_recebido), 0);
  return {
    sinal: centavos(sinal),
    sinalRecebido: centavos(sinalRecebido),
    recebido: centavos(recebido),
    saldo: Math.max(0, centavos(total - recebido)),
    aParcelar: Math.max(0, centavos(total - sinal)),
    temParcelas: validas.some((c) => c.sinal !== true),
  };
}

/** Atalhos do sinal: percentual do total do pedido, nunca acima do que ainda cabe de sinal. */
export function valorDoAtalhoSinal(total: number, percentual: number, limite: number): number {
  return Math.max(0, Math.min(centavos((total * percentual) / 100), centavos(limite)));
}

/** Lê o valor digitado ("150,00" ou "1.500,50") e diz por que não serve, se não servir. */
export function erroDoSinal(texto: string, limite: number, forma: string): string | null {
  const limpo = texto.trim();
  const valor = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
  if (!Number.isFinite(valor) || valor <= 0) return "Informe o valor do sinal.";
  if (forma === "crediario" || forma === "boleto")
    return "O sinal é recebido à vista (dinheiro, Pix, cartão ou transferência).";
  if (valor > limite + 0.001) return "O sinal não pode passar do que falta receber do pedido.";
  return null;
}

export function valorDigitado(texto: string): number {
  const limpo = texto.trim();
  const valor = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
  return Number.isFinite(valor) ? centavos(valor) : 0;
}
