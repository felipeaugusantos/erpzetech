/** Atributos do campo: obrigatório, inválido e ligado à mensagem, para o leitor de tela. */
export function aria(id: string, erro: string | undefined, obrigatorio = false) {
  return {
    ...(obrigatorio ? { "aria-required": true } : {}),
    ...(erro ? { "aria-invalid": true, "aria-describedby": `${id}-erro` } : {}),
  };
}
