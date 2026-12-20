export const SITUACOES_LEMBRETE = {
  enviado: ["enviada", "entregue", "lida"],
  nao_entregue: ["falhou"],
  cancelado: ["cancelada"],
  pendente: ["na_fila", "enviando"],
} as const;

export type SituacaoLembrete = keyof typeof SITUACOES_LEMBRETE;

export function situacaoLembrete(valor: string): SituacaoLembrete | "desconhecido" {
  for (const [grupo, valores] of Object.entries(SITUACOES_LEMBRETE)) {
    if ((valores as readonly string[]).includes(valor)) return grupo as SituacaoLembrete;
  }
  return "desconhecido";
}

export const ROTULOS_LEMBRETE = {
  enviado: "Enviado",
  nao_entregue: "Não entregue",
  cancelado: "Cancelado",
  pendente: "Pendente",
  desconhecido: "Situação desconhecida",
} as const;

export function confirmacaoLembrete(valor: string) {
  if (valor === "lida") return "Leitura confirmada";
  if (valor === "entregue") return "Entrega confirmada";
  if (valor === "enviada") return "Entrega ainda não confirmada";
  if (valor === "falhou") return "Falha no envio";
  if (valor === "enviando") return "Envio em andamento";
  if (valor === "na_fila") return "Aguardando envio";
  return "—";
}

export function periodoLembretes(inicio: string, fim: string) {
  return {
    inicio: inicio ? `${inicio}T00:00:00-03:00` : null,
    fim: fim ? `${fim}T23:59:59.999-03:00` : null,
  };
}
