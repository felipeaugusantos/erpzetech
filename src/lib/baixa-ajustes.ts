export type AjustesBaixa = { principal: string; juros: string; multa: string; desconto: string };

/** Decimal em reais, sem perda de centavos nem aceitação de texto parcial. */
export function centavosBaixa(texto: string): number {
  const t = texto.trim() || "0";
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(t))
    throw new Error("Informe valores positivos com até dois decimais");
  const [inteiro = "0", decimal = ""] = t.replace(",", ".").split(".");
  const valor = Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"));
  if (!Number.isSafeInteger(valor)) throw new Error("Valor fora do limite");
  return valor;
}

export function calcularBaixa(a: AjustesBaixa, saldo: number, extrato?: number) {
  const principal = centavosBaixa(a.principal);
  const juros = centavosBaixa(a.juros);
  const multa = centavosBaixa(a.multa);
  const desconto = centavosBaixa(a.desconto);
  if (principal <= 0 || principal > Math.round(saldo * 100))
    throw new Error("Principal deve ser maior que zero e não ultrapassar o saldo");
  if (desconto > principal) throw new Error("Desconto não pode superar o principal");
  const liquido = principal + juros + multa - desconto;
  if (liquido <= 0) throw new Error("Valor líquido deve ser maior que zero");
  if (extrato !== undefined && liquido !== Math.round(Math.abs(extrato) * 100))
    throw new Error("Valor líquido deve ser igual ao extrato");
  return {
    principal: principal / 100,
    juros: juros / 100,
    multa: multa / 100,
    desconto: desconto / 100,
    liquido: liquido / 100,
  };
}

export const formaBancaria = (forma: string) =>
  ["pix", "boleto", "transferencia", "cartao_credito", "cartao_debito"].includes(forma);
