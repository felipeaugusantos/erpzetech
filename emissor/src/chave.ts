/**
 * Chave de acesso da NF-e (44 posições):
 * cUF(2) AAMM(4) CNPJ(14) mod(2) serie(3) nNF(9) tpEmis(1) cNF(8) cDV(1).
 * O CNPJ pode ter letras (a partir de 2026): cada caractere vale o código ASCII menos 48.
 */
import { createHash } from "node:crypto";

export function digitoVerificador(base: string): number {
  let peso = 2;
  let soma = 0;
  for (let i = base.length - 1; i >= 0; i--) {
    soma += (base.charCodeAt(i) - 48) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

const CNF_PROIBIDOS = new Set([
  "00000000",
  "11111111",
  "22222222",
  "33333333",
  "44444444",
  "55555555",
  "66666666",
  "77777777",
  "88888888",
  "99999999",
  "12345678",
  "23456789",
  "01234567",
]);

/**
 * Código numérico da chave. É derivado dos dados da nota (e não sorteado) para que reenviar a mesma nota
 * gere a MESMA chave: um novo cNF com o mesmo número seria recusado como duplicidade (rejeição 539).
 */
export function codigoNumerico(cnpj: string, mod: number, serie: number, nNF: number): string {
  for (let tentativa = 0; tentativa < 50; tentativa++) {
    const hash = createHash("sha256")
      .update(`${cnpj}|${mod}|${serie}|${nNF}|${tentativa}`)
      .digest();
    const cNF = String(hash.readUInt32BE(0) % 100_000_000).padStart(8, "0");
    if (CNF_PROIBIDOS.has(cNF)) continue;
    if (Number(cNF) === nNF) continue; // o MOC exige cNF diferente do número da nota
    return cNF;
  }
  throw new Error("Não foi possível gerar o código numérico da chave.");
}

export type PartesChave = {
  cUF: number | string;
  dataEmissao: Date;
  cnpj: string;
  mod: number;
  serie: number;
  nNF: number;
  tpEmis: number;
  cNF: string;
};

export function montarChave(p: PartesChave): { chave: string; cDV: number } {
  const aamm = aammEmSaoPaulo(p.dataEmissao);
  const base =
    String(p.cUF).padStart(2, "0") +
    aamm +
    p.cnpj.padStart(14, "0") +
    String(p.mod).padStart(2, "0") +
    String(p.serie).padStart(3, "0") +
    String(p.nNF).padStart(9, "0") +
    String(p.tpEmis) +
    p.cNF;
  if (base.length !== 43)
    throw new Error(`Chave de acesso inválida (${base.length} posições antes do DV).`);
  const cDV = digitoVerificador(base);
  return { chave: base + cDV, cDV };
}

export function aammEmSaoPaulo(data: Date): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "2-digit",
    month: "2-digit",
  }).formatToParts(data);
  const ano = partes.find((x) => x.type === "year")?.value ?? "";
  const mes = partes.find((x) => x.type === "month")?.value ?? "";
  return ano + mes;
}

export function chaveValida(chave: string): boolean {
  if (!/^[0-9A-Z]{44}$/.test(chave)) return false;
  return digitoVerificador(chave.slice(0, 43)) === Number(chave[43]);
}

export function cnpjDaChave(chave: string): string {
  return chave.slice(6, 20);
}
