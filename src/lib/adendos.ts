export type RevisaoAdendo = {
  texto: string;
  alterado_em: string;
  veterinario_id: string;
  usuario_id: string;
};

export type VersoesAdendo = {
  veterinario_id?: string;
  texto_original?: string;
  revisoes?: RevisaoAdendo[];
};

export function podeEditarAdendo(autor: string | undefined, veterinario: string | undefined) {
  return Boolean(autor && veterinario && autor === veterinario);
}

export function erroEdicaoAdendo(texto: string, tipo: "consulta" | "exame") {
  if (!texto.trim()) return "Escreva o adendo";
  const limite = tipo === "consulta" ? 8000 : 4000;
  if (texto.trim().length > limite) return `O adendo aceita até ${limite} caracteres`;
  return null;
}
