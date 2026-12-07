import type { QueryClient } from "@tanstack/react-query";

export function invalidarFinanceiro(qc: QueryClient) {
  for (const chave of [
    "financeiro-recorrencias",
    "contas-pagar",
    "contas-receber",
    "historico-titulo",
    "caixa-movimentos",
    "banco-extrato",
    "banco-extrato-pendentes",
    "baixa-titulos-extrato",
    "contas-bancarias",
    "fluxo-baixas",
    "fluxo-receber",
    "fluxo-pagar",
    "fluxo-caixa-movimentos",
    "extrato-receber",
    "extrato-receber-baixas",
    "clientes",
  ]) {
    void qc.invalidateQueries({ queryKey: [chave] });
  }
}
