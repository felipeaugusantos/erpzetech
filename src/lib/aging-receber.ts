// Aging (inadimplência por faixa de atraso) e mensagem de cobrança por WhatsApp.
// A cobrança só abre o WhatsApp com o texto pronto: nada é enviado sozinho.

export type FaixaAging = "a_vencer" | "1_30" | "31_60" | "61_90" | "90_mais";

export const FAIXAS_AGING: { id: FaixaAging; label: string }[] = [
  { id: "a_vencer", label: "A vencer" },
  { id: "1_30", label: "1 a 30 dias" },
  { id: "31_60", label: "31 a 60 dias" },
  { id: "61_90", label: "61 a 90 dias" },
  { id: "90_mais", label: "Mais de 90 dias" },
];

export function diasAtraso(vencimento: string, hoje: string): number {
  const v = Date.UTC(
    +vencimento.slice(0, 4),
    +vencimento.slice(5, 7) - 1,
    +vencimento.slice(8, 10),
  );
  const h = Date.UTC(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1, +hoje.slice(8, 10));
  return Math.round((h - v) / 86_400_000);
}

export function faixaDoAtraso(dias: number): FaixaAging {
  if (dias <= 0) return "a_vencer";
  if (dias <= 30) return "1_30";
  if (dias <= 60) return "31_60";
  if (dias <= 90) return "61_90";
  return "90_mais";
}

export interface TituloAging {
  situacao: string;
  vencimento: string;
  saldo: number;
}

export function montarAging(titulos: TituloAging[], hoje: string) {
  const res: Record<FaixaAging, { total: number; qtd: number }> = {
    a_vencer: { total: 0, qtd: 0 },
    "1_30": { total: 0, qtd: 0 },
    "31_60": { total: 0, qtd: 0 },
    "61_90": { total: 0, qtd: 0 },
    "90_mais": { total: 0, qtd: 0 },
  };
  for (const t of titulos) {
    if (!["aberto", "parcial"].includes(t.situacao) || t.saldo <= 0) continue;
    const f = res[faixaDoAtraso(diasAtraso(t.vencimento, hoje))];
    f.total = Math.round((f.total + t.saldo) * 100) / 100;
    f.qtd += 1;
  }
  return res;
}

/** Telefone brasileiro em formato internacional (55 + DDD + número) ou null. */
export function telefoneWhatsApp(telefone: string | null | undefined): string | null {
  let d = (telefone ?? "").replace(/\D/g, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) return d;
  d = d.replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) return `55${d}`;
  return null;
}

export function mensagemCobranca(p: {
  cliente: string;
  valor: string;
  vencimento: string;
  descricao: string;
  dias: number;
}): string {
  const primeiro = p.cliente.trim().split(/\s+/)[0] || "cliente";
  const quando =
    p.dias > 0
      ? `venceu em ${p.vencimento} (${p.dias} dia${p.dias === 1 ? "" : "s"} em atraso)`
      : `vence em ${p.vencimento}`;
  return `Olá, ${primeiro}! Tudo bem? Passando para lembrar que a conta "${p.descricao}" no valor de ${p.valor} ${quando}. Se já pagou, por favor desconsidere. Qualquer dúvida, estamos à disposição.`;
}

export function linkWhatsApp(telefone: string, texto: string): string {
  return `https://wa.me/${telefone}?text=${encodeURIComponent(texto)}`;
}
