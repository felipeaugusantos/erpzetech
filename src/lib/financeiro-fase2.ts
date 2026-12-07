import { calcularBaixa, type AjustesBaixa } from "./baixa-ajustes.ts";

export type TituloLote = { id: string; saldo: number; descricao: string; numero: number | null };
export function calcularLote(titulos: TituloLote[], ajustes: Record<string, AjustesBaixa>) {
  if (!titulos.length || titulos.length > 100) throw new Error("Selecione de 1 a 100 títulos");
  if (new Set(titulos.map((t) => t.id)).size !== titulos.length) throw new Error("Título repetido");
  const itens = titulos.map((t) => {
    const a = ajustes[t.id];
    if (!a) throw new Error("Confira os valores de cada título");
    return { id: t.id, ...calcularBaixa(a, t.saldo) };
  });
  return { itens, total: itens.reduce((s, i) => s + Math.round(i.liquido * 100), 0) / 100 };
}

export function vencimentoRecorrente(primeiro: string, parcela: number) {
  const data = new Date(`${primeiro}T12:00:00Z`);
  if (!Number.isInteger(parcela) || parcela < 1 || Number.isNaN(data.getTime()))
    throw new Error("Data inválida");
  const dia = data.getUTCDate();
  data.setUTCDate(1);
  data.setUTCMonth(data.getUTCMonth() + parcela - 1);
  const ultimo = new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + 1, 0)).getUTCDate();
  data.setUTCDate(Math.min(dia, ultimo));
  return data.toISOString().slice(0, 10);
}

export function validarDocumentoFinanceiro(arquivo: { size: number; type: string }) {
  if (!["application/pdf", "image/jpeg", "image/png"].includes(arquivo.type))
    throw new Error("Selecione PDF, JPG ou PNG");
  if (arquivo.size <= 0 || arquivo.size > 10 * 1024 * 1024)
    throw new Error("O arquivo deve ter até 10 MB e não pode estar vazio");
}
