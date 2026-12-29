// XML original das notas de entrada: a mesma conferência que o banco faz em compra_xml_anexar.

const LIMITE = 5_000_000;

/** Motivo da recusa, ou null se o XML é o autorizado desta compra. */
export function conferirXmlDeEntrada(xml: string, chaveDaCompra: string): string | null {
  if (!/^[0-9A-Za-z]{44}$/.test(chaveDaCompra)) return "Compra sem chave de NF-e";
  if (xml.length > LIMITE) return "O XML passa de 5 MB";
  // lido como UTF-8, um arquivo em outra codificação perde os acentos e deixa de ser o original
  if (xml.includes("\uFFFD"))
    return "O arquivo não está em UTF-8: peça o XML original ao fornecedor";
  if (!xml.includes(`Id="NFe${chaveDaCompra}"`))
    return "Este XML é de outra nota: a chave não confere";
  if (!xml.includes("<nProt>")) return "XML sem o protocolo de autorização da Sefaz";
  return null;
}

/**
 * Guarda o XML depois da importação. Nunca lança: a nota já entrou e não pode ser desfeita por isso.
 * `gravar` devolve a mensagem de erro do banco, ou null. Sem XML (nota lida do PDF) não faz nada.
 */
export async function guardarXmlDeEntrada(
  gravar: (compraId: string, xml: string) => Promise<string | null>,
  compraId: string,
  xml: string | null,
  chave: string | null | undefined,
): Promise<string | null> {
  if (xml === null) return null;
  let motivo = conferirXmlDeEntrada(xml, chave ?? "");
  if (!motivo) {
    try {
      motivo = await gravar(compraId, xml);
    } catch (e) {
      motivo = e instanceof Error ? e.message : "falha ao gravar";
    }
  }
  return motivo
    ? `Nota importada, mas o XML não foi guardado (${motivo}). Anexe o arquivo em Contabilidade.`
    : null;
}
