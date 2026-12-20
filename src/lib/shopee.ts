import { z } from "zod";

export const MODULO_SHOPEE = "shopee";

/** Adicional pago: ramo, CNAE e seleções manuais nunca substituem a contratação. */
export function shopeeLiberada(modulos: readonly string[] | null | undefined): boolean {
  return modulos?.includes(MODULO_SHOPEE) === true;
}

export function podeGerenciarShopee(roles: readonly string[]): boolean {
  return roles.some((role) => role === "administrador" || role === "gestor");
}

export function exigirOperadorShopee(operador: unknown, erro: unknown): void {
  if (erro || operador !== true) throw new Error("Área exclusiva da equipe Ze Tech.");
}

export const liberacaoShopeeSchema = z
  .object({
    empresaId: z.guid(),
    liberado: z.boolean(),
  })
  .strict();

export const preferenciasShopeeSchema = z
  .object({
    estoque: z.boolean(),
    pedidos: z.boolean(),
  })
  .strict();

export function contatoShopee(empresa: string): string {
  const texto = `Olá! Quero contratar o módulo adicional Shopee para a empresa ${empresa}. Gostaria de saber os valores e as condições de ativação.`;
  return `https://wa.me/5516988547561?text=${encodeURIComponent(texto)}`;
}
