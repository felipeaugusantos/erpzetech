/**
 * Sinal (adiantamento) do pedido de venda. O sinal é um título do próprio pedido, marcado como sinal
 * e baixado na hora; as parcelas geradas depois cobrem só o que falta (espelha pedido_receber_sinal e
 * gerar_contas_receber_interno no banco). O que entrou direto no caixa pelo pedido (recebimento à vista
 * sem parcela, venda de balcão) também conta como recebido, senão o pedido seria cobrado duas vezes
 * (espelha _pedido_cobranca no banco).
 */
export type ContaDoPedido = {
  valor: number | string;
  valor_recebido: number | string;
  situacao: string;
  sinal?: boolean | null;
};

export type MovimentoCaixaDoPedido = { tipo: string; valor: number | string };

/** Dinheiro que entrou direto no caixa pelo pedido, já descontadas as saídas (cancelamento). */
export function recebidoNoCaixa(movimentos: readonly MovimentoCaixaDoPedido[]): number {
  const liquido = movimentos.reduce((s, m) => {
    if (m.tipo === "venda" || m.tipo === "recebimento") return s + Number(m.valor);
    if (m.tipo === "saida") return s - Number(m.valor);
    return s;
  }, 0);
  return Math.max(0, Math.round(liquido * 100) / 100);
}

export type ResumoFinanceiroPedido = {
  /** Valor dos títulos de sinal ainda válidos (é o que as parcelas descontam). */
  sinal: number;
  /** Quanto do sinal já entrou de fato. */
  sinalRecebido: number;
  /** O que entrou direto no caixa pelo pedido, sem título. */
  recebidoCaixa: number;
  /** Tudo o que já foi recebido: títulos do pedido (sinal incluído) mais o caixa. */
  recebido: number;
  /** O que ainda pode ser recebido: parcelas em aberto, ou o que falta quando não há parcelas. */
  saldo: number;
  /** Valor que as parcelas vão cobrir: total menos o sinal e menos o que já entrou no caixa. */
  aParcelar: number;
  /** Já existem parcelas (fora o sinal): não cabe novo sinal. */
  temParcelas: boolean;
};

const centavos = (v: number) => Math.round(v * 100) / 100;

export function resumoFinanceiroPedido(
  total: number,
  contas: readonly ContaDoPedido[],
  recebidoCaixa = 0,
): ResumoFinanceiroPedido {
  const validas = contas.filter((c) => c.situacao !== "cancelado");
  const sinais = validas.filter((c) => c.sinal === true);
  const sinal = sinais.reduce((s, c) => s + Number(c.valor), 0);
  const sinalRecebido = sinais.reduce((s, c) => s + Number(c.valor_recebido), 0);
  const caixa = Math.max(0, centavos(recebidoCaixa));
  const recebido = validas.reduce((s, c) => s + Number(c.valor_recebido), 0) + caixa;
  const aberto = validas
    .filter((c) => c.situacao === "aberto" || c.situacao === "parcial")
    .reduce((s, c) => s + Number(c.valor) - Number(c.valor_recebido), 0);
  const temParcelas = validas.some((c) => c.sinal !== true);
  const aParcelar = Math.max(0, centavos(total - sinal - caixa));
  return {
    sinal: centavos(sinal),
    sinalRecebido: centavos(sinalRecebido),
    recebidoCaixa: caixa,
    recebido: centavos(recebido),
    saldo: Math.max(0, centavos(aberto + (temParcelas ? 0 : aParcelar))),
    aParcelar,
    temParcelas,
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

/** Recebimento à vista: nunca passa do que falta, para o pedido não ser cobrado duas vezes. */
export function erroDoRecebimento(
  texto: string,
  saldo: number,
  forma: string,
  parcelas: number,
): string | null {
  const valor = valorDigitado(texto);
  if (valor <= 0) return "Informe o valor recebido.";
  if (forma === "crediario" || forma === "boleto" || parcelas > 1) return null;
  if (saldo <= 0.001) return "Este pedido já está todo recebido.";
  if (valor > saldo + 0.001)
    return `O valor passa do que falta receber deste pedido (R$ ${saldo.toFixed(2).replace(".", ",")}).`;
  return null;
}
