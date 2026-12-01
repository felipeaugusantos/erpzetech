// Manufatura (fase 1): contas e regras sem dependência de tela, com a mesma fórmula do banco
// (supabase/migrations/20261203000001_manufatura_fase1.sql e 20261203000002_manufatura_custo_refugo.sql).

import { consumoReal } from "./ficha-tecnica.ts";

const arredonda = (n: number, casas: number) => {
  const f = 10 ** casas;
  return Math.round((n + Number.EPSILON) * f) / f;
};

/** Piloto fechado: o módulo só abre por liberação explícita da equipe (nada de CNAE, ramo ou escolha sem CNPJ). */
export function manufaturaLiberadaEmpresa(
  empresa?: { modulos_liberados?: string[] | null } | null,
) {
  return empresa?.modulos_liberados?.includes("manufatura") === true;
}

/** Perfis que mantêm lista de materiais e ordens, e perfis que apontam produção. */
export const PERFIS_GESTAO_MANUFATURA = ["administrador", "gestor"] as const;
export const PERFIS_APONTAMENTO = ["administrador", "gestor", "producao"] as const;
/** Quem consulta a necessidade de materiais e monta o pedido de compra (as mesmas funções de compras já aceitam estes perfis). */
export const PERFIS_NECESSIDADE = ["administrador", "gestor", "comprador", "estoquista"] as const;

export const temPerfil = (roles: readonly string[], perfis: readonly string[]) =>
  roles.some((r) => perfis.includes(r));

export type SituacaoOrdem = "planejada" | "liberada" | "em_producao" | "concluida" | "cancelada";

export const SITUACAO_ORDEM: Record<SituacaoOrdem, string> = {
  planejada: "Planejada",
  liberada: "Liberada",
  em_producao: "Em produção",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

export const SITUACAO_BOM: Record<string, string> = {
  rascunho: "Rascunho",
  ativa: "Ativa",
  obsoleta: "Obsoleta",
};

/** Quantidade por unidade produzida de um item da lista: o item é por receita e a receita rende `rendimento` unidades. */
export function baseDoItem(quantidadePorReceita: number, rendimento: number): number {
  return arredonda(quantidadePorReceita / (rendimento > 0 ? rendimento : 1), 6);
}

/** Necessidade de um insumo para a ordem, com a perda (mesma conta do banco, 3 casas). */
export function necessidadeDoItem(
  base: number,
  quantidadePlanejada: number,
  perdaPercentual: number,
): number {
  return arredonda(consumoReal(base * quantidadePlanejada, perdaPercentual), 3);
}

/** Consumo acumulado esperado depois de produzir `boa` peças boas e `refugo` de refugo. O banco consome a diferença para o já consumido. */
export function consumoAcumulado(
  base: number,
  perdaPercentual: number,
  boa: number,
  refugo: number,
): number {
  const perda = Math.min(Math.max(perdaPercentual, 0), 89.99);
  return arredonda(((base * 100) / (100 - perda)) * (boa + refugo), 3);
}

export type ItemCusto = { quantidadePlanejada: number; custoUnitario: number };

/** Custo padrão da ordem: insumos planejados pelo custo de referência, mais a mão de obra informada. */
export function custoPadraoDaOrdem(itens: ItemCusto[], maoDeObra = 0): number {
  const insumos = itens.reduce((s, i) => s + i.quantidadePlanejada * i.custoUnitario, 0);
  return arredonda(insumos + Math.max(maoDeObra, 0), 2);
}

/** Mão de obra de um apontamento: minutos pelo custo por hora da etapa (mesma conta do banco, 2 casas). */
export function custoMaoDeObra(minutos: number, custoHora: number): number {
  if (!(minutos > 0) || !(custoHora > 0)) return 0;
  return arredonda((minutos * custoHora) / 60, 2);
}

/**
 * Erro de um apontamento (ou texto vazio se estiver certo). Vale peça boa ou refugo; ou só o tempo de uma etapa (a mesma peça passa por
 * mais de uma etapa, e o tempo de cada uma entra sem repetir a produção). Mesma regra do banco.
 */
export function erroDoApontamento(a: {
  boa: number;
  refugo: number;
  minutos: number | null;
  etapaId: string | null;
}): string {
  if (!(a.boa >= 0) || !(a.refugo >= 0)) return "As quantidades não podem ser negativas.";
  if (a.minutos !== null && !(a.minutos >= 0)) return "Os minutos não podem ser negativos.";
  if (a.boa + a.refugo > 0) return "";
  if (a.etapaId && (a.minutos ?? 0) > 0) return "";
  return "Informe a quantidade produzida, o refugo ou o tempo de uma etapa.";
}

/** Horas e minutos para as telas (ex.: 95 min vira "1h35"). */
export function formatarMinutos(minutos: number): string {
  const m = Math.max(Math.round(minutos), 0);
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h${String(m % 60).padStart(2, "0")}` : `${m} min`;
}

/** Texto curto de quantidade para as telas (até 3 casas, sem zeros sobrando). */
export function formatarQuantidadeMf(n: number): string {
  return Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
}

/** Chave que repete igual se o envio for repetido; uma nova a cada apontamento digitado. */
export function novaChaveApontamento(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `ap-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

export type LinhaItemForm = { insumo_id: string; quantidade: string; perda_percentual: string };

/** Erro de um item do formulário (ou texto vazio se estiver certo), antes de ir ao banco. */
export function erroDoItem(l: LinhaItemForm): string {
  if (!l.insumo_id) return "Escolha o insumo.";
  const q = Number(l.quantidade.replace(",", "."));
  if (!Number.isFinite(q) || q <= 0) return "A quantidade precisa ser maior que zero.";
  const p = Number((l.perda_percentual || "0").replace(",", "."));
  if (!Number.isFinite(p) || p < 0 || p >= 90) return "A perda precisa ficar entre 0 e 90%.";
  return "";
}

/** Itens do formulário no formato que as funções do banco recebem. */
export function itensParaBanco(linhas: LinhaItemForm[]) {
  return linhas.map((l) => ({
    insumo_id: l.insumo_id,
    quantidade: Number(l.quantidade.replace(",", ".")),
    perda_percentual: Number((l.perda_percentual || "0").replace(",", ".")),
  }));
}

export type LinhaNecessidade = {
  insumo_id: string;
  descricao: string;
  deposito_id: string;
  fornecedor_id: string | null;
  falta: number;
};

/** Chave de um grupo de compra: o pedido é de um fornecedor para um depósito. */
export const chaveDeCompra = (l: { fornecedor_id: string | null; deposito_id: string }) =>
  `${l.fornecedor_id ?? "sem"}|${l.deposito_id}`;

/** Separa as linhas com falta em pedidos de compra, um por fornecedor e depósito. Linhas sem falta ficam de fora. */
export function agruparParaCompra<T extends LinhaNecessidade>(linhas: T[]): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const l of linhas) {
    if (!(l.falta > 0)) continue;
    const k = chaveDeCompra(l);
    m.set(k, [...(m.get(k) ?? []), l]);
  }
  return m;
}

/** Valor estimado da compra de uma quantidade, pelo custo de referência do insumo. */
export const valorEstimadoDaCompra = (quantidade: number, custoUnitario: number): number =>
  arredonda(Math.max(quantidade, 0) * Math.max(custoUnitario, 0), 2);

/** Lucro e margem de um pedido sob medida: receita menos o custo real das ordens ligadas a ele. Sem receita não há margem. */
export function margemDoPedido(
  receita: number,
  custoReal: number,
): { lucro: number; margem: number | null } {
  const lucro = arredonda(receita - custoReal, 2);
  return { lucro, margem: receita > 0 ? arredonda((lucro / receita) * 100, 1) : null };
}

/**
 * Preço de venda que deixa a margem desejada sobre o preço (a mesma margem do relatório), depois de descontar as despesas sobre a venda
 * (impostos, comissão, taxa de cartão), também em % do preço. Sem custo, ou com margem + despesas de 100% ou mais, não há preço possível.
 */
export function precoSugerido(
  custo: number,
  margemPercentual: number,
  despesasPercentual = 0,
): number | null {
  const margem = Math.max(margemPercentual, 0);
  const despesas = Math.max(despesasPercentual, 0);
  if (!(custo > 0) || margem + despesas >= 100) return null;
  return arredonda(custo / (1 - (margem + despesas) / 100), 2);
}

export const TIPO_ENTREGA: Record<string, string> = {
  entrega: "Entrega",
  instalacao: "Instalação",
  entrega_instalacao: "Entrega e instalação",
};

export const SITUACAO_ENTREGA: Record<string, string> = {
  agendada: "Agendada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

/** Próximo passo de um compromisso da agenda (null quando já foi encerrado). */
export function proximoPassoEntrega(
  situacao: string,
): { para: "em_andamento" | "concluida"; rotulo: string } | null {
  if (situacao === "agendada") return { para: "em_andamento", rotulo: "Iniciar" };
  if (situacao === "em_andamento") return { para: "concluida", rotulo: "Concluir" };
  return null;
}

/** Agrupa a agenda por dia, mantendo a ordem recebida (o banco já ordena por data e hora). */
export function agruparPorDia<T extends { data: string }>(
  itens: T[],
): Array<{ data: string; itens: T[] }> {
  const grupos: Array<{ data: string; itens: T[] }> = [];
  for (const i of itens) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.data === i.data) ultimo.itens.push(i);
    else grupos.push({ data: i.data, itens: [i] });
  }
  return grupos;
}

/** Erro do formulário de compromisso (texto vazio se estiver certo). O endereço pode ficar vazio quando a ordem tem pedido com endereço. */
export function erroDoCompromisso(c: {
  ordemId: string;
  tipo: string;
  data: string;
  endereco: string;
  ordemTemPedido: boolean;
}): string {
  if (!c.ordemId) return "Escolha a ordem de produção.";
  if (!(c.tipo in TIPO_ENTREGA)) return "Escolha entrega, instalação ou as duas.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.data)) return "Informe a data.";
  if (!c.endereco.trim() && !c.ordemTemPedido) return "Informe o endereço.";
  return "";
}

export type CamadaEstoque = "materia_prima" | "produto_pronto";

/**
 * Em que camada da fábrica um produto fica: o que tem lista de materiais é produto pronto; o que só
 * aparece como insumo é matéria-prima. Produto intermediário (tem lista e é insumo de outra) conta
 * como produto pronto, porque sai de uma ordem de produção. Fora das listas, não entra no painel.
 */
export function camadaDoProduto(
  produtoId: string,
  produzidos: ReadonlySet<string>,
  insumos: ReadonlySet<string>,
): CamadaEstoque | null {
  if (produzidos.has(produtoId)) return "produto_pronto";
  if (insumos.has(produtoId)) return "materia_prima";
  return null;
}
