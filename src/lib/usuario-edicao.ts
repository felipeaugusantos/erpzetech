/**
 * Telefone a enviar ao salvar a edição de um usuário. Sem alteração devolve `undefined`, e o servidor mantém o que
 * está gravado: a lista pode vir da cópia guardada no navegador, sem o telefone, e um vazio apagaria o número.
 */
export function telefoneParaSalvar(digitado: string, carregado: string): string | undefined {
  return digitado === carregado ? undefined : digitado;
}
