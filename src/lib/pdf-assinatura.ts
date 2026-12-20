// Confere se um PDF carrega uma assinatura digital (campo de assinatura com o conteúdo assinado),
// como os gerados pelo gov.br ou por certificado ICP-Brasil. É uma conferência de estrutura: não valida
// o certificado nem a cadeia de confiança (isso se faz em validar.iti.gov.br).
const SUBFILTROS =
  /\/SubFilter\s*\/(adbe\.pkcs7\.detached|adbe\.pkcs7\.sha1|adbe\.x509\.rsa_sha1|ETSI\.CAdES\.detached)/;
const FAIXA = /\/ByteRange\s*\[\s*\d+\s+\d+\s+\d+\s+\d+\s*\]/;
const CONTEUDO = /\/Contents\s*<[0-9A-Fa-f\s]{512,}>/;

export function pdfTemAssinaturaDigital(bytes: Uint8Array): boolean {
  if (bytes.length < 1024) return false;
  let texto = "";
  const passo = 0x8000;
  for (let i = 0; i < bytes.length; i += passo)
    texto += String.fromCharCode(...bytes.subarray(i, i + passo));
  if (!texto.slice(0, 1024).includes("%PDF-")) return false;
  return SUBFILTROS.test(texto) && FAIXA.test(texto) && CONTEUDO.test(texto);
}
