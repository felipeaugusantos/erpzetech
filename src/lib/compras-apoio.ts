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
  return { sentido: dif > 0 ? "acima" : "abaixo", percentual: Math.round(Math.abs(dif) * 1000) / 10 };
}
