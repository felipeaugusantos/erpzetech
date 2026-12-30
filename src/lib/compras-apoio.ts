// Apoio às telas de Compras: pedido atrasado, mensagem ao fornecedor, último preço pago e divergência de custo.
// Tudo aqui é cálculo puro: nada grava nem envia sozinho.
import { telefoneWhatsApp } from "./contato-pet.ts";

/** Situações em que o pedido já foi fechado com o fornecedor e ainda falta chegar mercadoria. */
export const SITUACOES_A_CAMINHO = ["aprovado", "pedido_enviado", "parcialmente_recebido"];

/** Dias de atraso de um pedido a caminho (0 = em dia, sem previsão ou já encerrado). */
export function diasDeAtraso(
  situacao: string,
  previsao: string | null | undefined,
  hoje: string,
): number {
  if (!previsao || !SITUACOES_A_CAMINHO.includes(situacao)) return 0;
  const a = Date.parse(`${previsao.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${hoje.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 0;
  return Math.round((b - a) / 86_400_000);
}

export type ItemDoPedido = {
  codigo?: string | null;
  descricao: string;
  quantidade: string;
  unidade?: string | null;
  custo?: string | null;
};

/** Texto do pedido para mandar ao fornecedor; quem envia é a pessoa, pelo WhatsApp ou e-mail dela. */
export function textoPedidoFornecedor(p: {
  numero: number | string;
  empresa: string;
  fornecedor?: string | null;
  itens: ItemDoPedido[];
  total?: string | null;
  condicao?: string | null;
  previsao?: string | null;
  observacoes?: string | null;
}): string {
  const linhas = [
    `Olá${p.fornecedor ? `, ${p.fornecedor.trim()}` : ""}! Segue o pedido de compra nº ${p.numero} da ${p.empresa.trim()}.`,
    "",
    ...p.itens.map((i, n) => {
      const cod = i.codigo ? `${i.codigo} - ` : "";
      const un = i.unidade ? ` ${i.unidade}` : "";
      const custo = i.custo ? ` (${i.custo} cada)` : "";
      return `${n + 1}. ${cod}${i.descricao.trim()}: ${i.quantidade}${un}${custo}`;
    }),
    "",
  ];
  if (p.total) linhas.push(`Total: ${p.total}`);
  if (p.condicao) linhas.push(`Pagamento: ${p.condicao}`);
  if (p.previsao) linhas.push(`Entrega prevista: ${p.previsao}`);
  if (p.observacoes?.trim()) linhas.push(`Observações: ${p.observacoes.trim()}`);
  linhas.push("", "Por favor, confirme o recebimento do pedido e o prazo de entrega. Obrigado!");
  return linhas.join("\n");
}

export function linkWhatsAppFornecedor(
  telefone: string | null | undefined,
  texto: string,
): string | null {
  const t = telefoneWhatsApp(telefone);
  return t ? `https://wa.me/${t}?text=${encodeURIComponent(texto)}` : null;
}

export function linkEmailFornecedor(
  email: string | null | undefined,
  assunto: string,
  texto: string,
): string | null {
  const e = (email ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return null;
  return `mailto:${e}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`;
}

export type RecebimentoAnterior = {
  produto_id: string | null;
  custo_unitario: number | string | null;
  data: string | null;
  compra_id: string | null;
  fornecedor: string | null;
};
export type UltimaCompra = { custo: number; data: string; fornecedor: string | null };

/** Último recebimento de cada produto, sem contar a compra que está aberta na tela. */
export function ultimasCompras(
  linhas: RecebimentoAnterior[],
  ignorarCompraId?: string | null,
): Record<string, UltimaCompra> {
  const r: Record<string, UltimaCompra> = {};
  for (const l of linhas) {
    if (!l.produto_id || !l.data || (ignorarCompraId && l.compra_id === ignorarCompraId)) continue;
    const custo = Number(l.custo_unitario);
    if (!Number.isFinite(custo) || custo <= 0) continue;
    const atual = r[l.produto_id];
    if (!atual || l.data > atual.data)
      r[l.produto_id] = { custo, data: l.data, fornecedor: l.fornecedor };
  }
  return r;
}

/** A partir de quanto a diferença de custo vira aviso (5%). */
export const TOLERANCIA_CUSTO = 0.05;

/**
 * Compara o custo que está entrando com o custo de referência (último custo do produto).
 * Só avisa: quem decide se aceita a nota é a pessoa.
 */
export function divergenciaDeCusto(
  novo: number | null | undefined,
  referencia: number | null | undefined,
): { sentido: "acima" | "abaixo"; percentual: number } | null {
  const n = Number(novo);
  const ref = Number(referencia);
  if (!Number.isFinite(n) || !Number.isFinite(ref) || n <= 0 || ref <= 0) return null;
  const dif = (n - ref) / ref;
  if (Math.abs(dif) < TOLERANCIA_CUSTO) return null;
  return {
    sentido: dif > 0 ? "acima" : "abaixo",
    percentual: Math.round(Math.abs(dif) * 1000) / 10,
  };
}

export type Divergencia =
  | { tipo: "fora_do_pedido"; produto: string; quantidade: number }
  | { tipo: "quantidade_a_mais"; produto: string; quantidade: number }
  | { tipo: "falta_chegar"; produto: string; quantidade: number }
  | { tipo: "custo_acima"; produto: string; custo_nota: number; custo_pedido: number };

export type ItemDaNota = {
  produto_id: string | null;
  descricao: string;
  quantidade: number;
  custo: number;
};
export type ItemPendenteDoPedido = {
  produto_id: string | null;
  descricao: string;
  quantidade: number;
  quantidade_recebida: number;
  custo_unitario: number;
};

/**
 * Prévia do que a nota diverge do pedido, pela mesma regra do banco (compra_vincular_nota):
 * a nota entra inteira; aqui só se avisa item fora do pedido, quantidade a mais,
 * custo mais de 1% acima do combinado e o que ainda falta chegar.
 */
export function compararNotaComPedido(
  nota: ItemDaNota[],
  pedido: ItemPendenteDoPedido[],
): Divergencia[] {
  const r: Divergencia[] = [];
  const falta = pedido.map((p) => Math.max(0, p.quantidade - p.quantidade_recebida));
  const porProduto = new Map<string, { descricao: string; qtd: number; valor: number }>();
  for (const i of nota) {
    if (!(i.quantidade > 0)) continue;
    if (!i.produto_id) {
      r.push({ tipo: "fora_do_pedido", produto: i.descricao, quantidade: i.quantidade });
      continue;
    }
    const a = porProduto.get(i.produto_id) ?? { descricao: i.descricao, qtd: 0, valor: 0 };
    a.qtd += i.quantidade;
    a.valor += i.quantidade * i.custo;
    porProduto.set(i.produto_id, a);
  }
  for (const [produtoId, n] of porProduto) {
    const linhas = pedido.map((p, k) => ({ p, k })).filter((x) => x.p.produto_id === produtoId);
    const primeira = linhas[0];
    if (!primeira) {
      r.push({ tipo: "fora_do_pedido", produto: n.descricao, quantidade: n.qtd });
      continue;
    }
    let resta = n.qtd;
    for (const { k } of linhas) {
      const usar = Math.min(resta, falta[k] ?? 0);
      falta[k] = (falta[k] ?? 0) - usar;
      resta -= usar;
    }
    const nome = primeira.p.descricao || n.descricao;
    if (resta > 1e-9)
      r.push({
        tipo: "quantidade_a_mais",
        produto: nome,
        quantidade: Math.round(resta * 1000) / 1000,
      });
    const custoNota = n.valor / n.qtd;
    const custoPedido = primeira.p.custo_unitario;
    if (custoPedido > 0 && custoNota > custoPedido * 1.01)
      r.push({
        tipo: "custo_acima",
        produto: nome,
        custo_nota: Math.round(custoNota * 10000) / 10000,
        custo_pedido: custoPedido,
      });
  }
  pedido.forEach((p, k) => {
    const f = falta[k] ?? 0;
    if (f > 1e-9)
      r.push({
        tipo: "falta_chegar",
        produto: p.descricao,
        quantidade: Math.round(f * 1000) / 1000,
      });
  });
  return r;
}

const numeroBR = (v: number, casas = 3) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits: casas });
const moedaBR = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function textoDivergencia(d: Divergencia): string {
  switch (d.tipo) {
    case "fora_do_pedido":
      return `${d.produto}: ${numeroBR(d.quantidade)} fora do pedido`;
    case "quantidade_a_mais":
      return `${d.produto}: ${numeroBR(d.quantidade)} a mais que o pedido`;
    case "falta_chegar":
      return `${d.produto}: ainda faltam ${numeroBR(d.quantidade)}`;
    case "custo_acima":
      return `${d.produto}: custo de ${moedaBR(d.custo_nota)} na nota contra ${moedaBR(d.custo_pedido)} no pedido`;
  }
}

/** Só os dígitos e letras do CNPJ, para comparar o fornecedor da nota com o do pedido. */
export const cnpjLimpo = (v: string | null | undefined) =>
  (v ?? "").replace(/[^0-9A-Za-z]/g, "").toUpperCase();

export type PropostaParaDividir = {
  id: string;
  fornecedor_id: string | null;
  fornecedor: string;
  prazo_entrega_dias: number | null;
  created_at: string;
};
export type PrecoCotado = {
  cotacao_id: string;
  compra_item_id: string | null;
  custo_unitario: number;
};
export type ItemParaDividir = { id: string; descricao: string; quantidade: number };
export type PreviaDivisao = {
  pedidos: { fornecedor_id: string; fornecedor: string; itens: number; total: number }[];
  semPreco: string[];
};

/**
 * Prévia da divisão da cotação, pela mesma regra de `compra_dividir_por_cotacao`: só vale preço
 * respondido item a item (proposta só com valor total não entra); vence o menor preço e, no
 * empate, o menor prazo de entrega, depois a proposta mais antiga. Item sem preço impede dividir.
 */
export function previaDivisaoCotacao(
  itens: ItemParaDividir[],
  propostas: PropostaParaDividir[],
  precos: PrecoCotado[],
): PreviaDivisao {
  const porId = new Map(propostas.filter((p) => p.fornecedor_id).map((p) => [p.id, p]));
  const pedidos = new Map<string, PreviaDivisao["pedidos"][number]>();
  const semPreco: string[] = [];
  for (const item of itens) {
    const candidatos = precos
      .filter((p) => p.compra_item_id === item.id && Number(p.custo_unitario) > 0)
      .flatMap((p) => {
        const proposta = porId.get(p.cotacao_id);
        return proposta ? [{ custo: Number(p.custo_unitario), proposta }] : [];
      })
      .sort(
        (a, b) =>
          a.custo - b.custo ||
          (a.proposta.prazo_entrega_dias ?? Infinity) -
            (b.proposta.prazo_entrega_dias ?? Infinity) ||
          a.proposta.created_at.localeCompare(b.proposta.created_at) ||
          a.proposta.id.localeCompare(b.proposta.id),
      );
    const vencedor = candidatos[0];
    if (!vencedor) {
      semPreco.push(item.descricao || "produto");
      continue;
    }
    const fornecedorId = vencedor.proposta.fornecedor_id ?? "";
    const atual = pedidos.get(fornecedorId) ?? {
      fornecedor_id: fornecedorId,
      fornecedor: vencedor.proposta.fornecedor,
      itens: 0,
      total: 0,
    };
    atual.itens += 1;
    atual.total =
      Math.round((atual.total + Math.round(item.quantidade * vencedor.custo * 100) / 100) * 100) /
      100;
    pedidos.set(fornecedorId, atual);
  }
  return { pedidos: [...pedidos.values()].sort((a, b) => b.total - a.total), semPreco };
}
