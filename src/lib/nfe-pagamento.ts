/**
 * Descrição do meio de pagamento (xPag) da NF-e. A Sefaz recusa (rejeição 441) o meio 99 (outros) sem a
 * descrição; para os demais meios o campo não vai.
 */
export function descricaoPagamento(tPag: string, forma: string | null): string | undefined {
  if (tPag !== "99") return undefined;
  const texto = String(forma ?? "")
    .replace(/[_\s]+/g, " ")
    .trim()
    .slice(0, 60);
  return texto.length >= 2 ? texto : "Outros";
}
