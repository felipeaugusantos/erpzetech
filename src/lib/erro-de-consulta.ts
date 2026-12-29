/**
 * O Supabase não lança erro: devolve `error` na resposta. Sem lançar aqui, a falha vira lista vazia e a tela mostra
 * zeros como se fossem dados.
 */
export function lancarSeFalhou(...respostas: { error: { message: string } | null }[]) {
  const erro = respostas.find((r) => r.error)?.error;
  if (erro) throw new Error(erro.message);
}
