// Bradesco CNAB 400 — Manual de Procedimentos Operacionais, março/2023.
// Cobrança registrada com emissão pelo banco (tipo 1); sem rateio/débito automático.
import {
  alfa,
  num,
  seuNumeroDoTitulo,
  type EmpresaCnab,
  type TituloCnab,
  type LinhaRetorno,
} from "./cnab240.ts";

export const ESPECIES_BRADESCO = [
  ["01", "01 – Duplicata"],
  ["02", "02 – Nota promissória"],
  ["03", "03 – Nota de seguro"],
  ["05", "05 – Recibo"],
  ["10", "10 – Letras de câmbio"],
  ["11", "11 – Nota de débito"],
  ["12", "12 – Duplicata de serviço"],
  ["31", "31 – Cartão de crédito"],
  ["32", "32 – Boleto de proposta"],
  ["33", "33 – Depósito e aporte"],
  ["99", "99 – Outros"],
] as const;
export const MOVIMENTOS_BRADESCO: Record<string, string> = {
  "02": "Entrada confirmada",
  "03": "Entrada rejeitada",
  "06": "Liquidação normal",
  "09": "Baixado automaticamente via arquivo",
  "10": "Baixado conforme instruções da agência",
  "11": "Título pendente",
  "12": "Abatimento concedido",
  "13": "Abatimento cancelado",
  "14": "Vencimento alterado",
  "15": "Liquidação em cartório",
  "16": "Pagamento em cheque vinculado",
  "17": "Liquidação após baixa ou título não registrado",
  "19": "Instrução de protesto confirmada",
  "20": "Sustação de protesto confirmada",
  "21": "Controle do participante alterado",
  "22": "Pagamento cancelado",
  "23": "Entrada em cartório",
  "24": "Entrada rejeitada por CEP irregular",
  "27": "Baixa rejeitada",
  "28": "Débito de tarifas/custas",
  "29": "Ocorrências do pagador",
};
const digitos = (s: string) => s.replace(/\D/g, "");
const campo = (l: string, inicio: number, fim: number) => l.slice(inicio - 1, fim);

function dataIso(s: string): string | null {
  if (s === "000000" || !s.trim()) return null;
  if (!/^\d{6}$/.test(s)) throw new Error("Data inválida no CNAB 400");
  const dia = Number(s.slice(0, 2)),
    mes = Number(s.slice(2, 4)),
    ano = 2000 + Number(s.slice(4));
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia)
    throw new Error("Data inválida no CNAB 400");
  return d.toISOString().slice(0, 10);
}
function data400(iso: string) {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(iso))
    throw new Error("Data inválida para CNAB 400 (2000–2099)");
  const s = iso.slice(8, 10) + iso.slice(5, 7) + iso.slice(2, 4);
  if (dataIso(s) !== iso) throw new Error("Data inválida para CNAB 400");
  return s;
}
function dinheiro(s: string) {
  if (!/^\d{13}$/.test(s)) throw new Error("Valor inválido no retorno CNAB 400");
  return Number(s) / 100;
}
const centavos = (n: number, tamanho = 13) => {
  if (!Number.isFinite(n) || n < 0) throw new Error("Valor inválido no CNAB 400");
  return num(Math.round(n * 100), tamanho);
};

export function validarConfiguracao400(e: Omit<EmpresaCnab, "cnpj" | "nome">) {
  if (e.bancoCodigo !== "237") throw new Error("CNAB 400 disponível somente para Bradesco (237)");
  if (!/^\d{1,20}$/.test(e.convenio))
    throw new Error("Informe o código da empresa fornecido pelo Bradesco (até 20 dígitos)");
  if (
    !/^\d{1,5}$/.test(e.agencia) ||
    !/^\d{1,7}$/.test(e.conta) ||
    !/^[0-9P]$/i.test(e.contaDv ?? "")
  )
    throw new Error(
      "Bradesco: agência até 5 dígitos, conta até 7 dígitos e dígito da conta obrigatório",
    );
  if (!/^\d{1,3}$/.test(e.carteira ?? "") || Number(e.carteira) === 0)
    throw new Error("Informe a carteira contratada no Bradesco (até 3 dígitos)");
  if (!ESPECIES_BRADESCO.some(([v]) => v === e.especie))
    throw new Error("Selecione a espécie do título Bradesco");
  if (!Number.isInteger(e.nsa) || e.nsa < 1 || e.nsa > 999999)
    throw new Error("Sequencial da remessa deve ser de 1 a 999999");
  const dp = e.diasProtesto ?? 0,
    db = e.diasBaixa ?? 0;
  if (!Number.isInteger(dp) || dp < 0 || dp > 99 || (dp > 0 && dp < 3))
    throw new Error("Protesto Bradesco: 0 ou de 3 a 99 dias");
  if (!Number.isInteger(db) || db < 0 || db > 99)
    throw new Error("Baixa por prazo Bradesco: de 0 a 99 dias");
  if (dp && db) throw new Error("CNAB 400: escolha protesto ou baixa por prazo, não ambos");
  if (!Number.isFinite(e.jurosMes ?? 0) || (e.jurosMes ?? 0) < 0 || (e.jurosMes ?? 0) > 100)
    throw new Error("Juros ao mês deve ficar entre 0 e 100%");
}

export function validarEmpresa400(e: EmpresaCnab) {
  validarConfiguracao400(e);
  if (!/^\d{14}$/.test(digitos(e.cnpj)) || !e.nome.trim())
    throw new Error("Informe CNPJ e razão social da empresa");
}

function identidade(e: EmpresaCnab) {
  return "0" + num(e.carteira, 3) + num(e.agencia, 5) + num(e.conta, 7) + alfa(e.contaDv, 1);
}

export function gerarRemessa400(e: EmpresaCnab, titulos: TituloCnab[], dataGravacao: string) {
  validarEmpresa400(e);
  if (!titulos.length) throw new Error("Selecione ao menos um título");
  if (titulos.length > 100) throw new Error("Selecione no máximo 100 títulos por remessa");
  const controles = new Set<string>();
  const registros: string[] = [];
  const header =
    "01REMESSA01" +
    alfa("COBRANCA", 15) +
    num(e.convenio, 20) +
    alfa(e.nome, 30) +
    "237" +
    alfa("BRADESCO", 15) +
    data400(dataGravacao) +
    alfa("", 8) +
    "MX" +
    num(e.nsa, 7) +
    alfa("", 277) +
    "000001";
  registros.push(header);
  for (const t of titulos) {
    if (!(t.valor > 0)) throw new Error("Título sem saldo");
    const doc = digitos(t.sacado.documento),
      controle = seuNumeroDoTitulo(t.id);
    if (doc.length !== 11 && doc.length !== 14)
      throw new Error(`CPF/CNPJ inválido para ${t.sacado.nome}`);
    if (doc === digitos(e.cnpj))
      throw new Error("O pagador não pode ter o mesmo CNPJ do beneficiário");
    if (
      !t.sacado.nome.trim() ||
      !t.sacado.endereco?.trim() ||
      !/^\d{8}$/.test(digitos(t.sacado.cep ?? ""))
    )
      throw new Error(`Informe nome, endereço e CEP do pagador ${t.sacado.nome}`);
    if (!/^[A-F0-9]{15}$/.test(controle) || controles.has(controle))
      throw new Error("Controle do participante inválido ou duplicado");
    controles.add(controle);
    const dp = e.diasProtesto ?? 0,
      db = e.diasBaixa ?? 0;
    const instrucoes = dp ? "06" + num(dp, 2) : db ? "18" + num(db, 2) : "0000";
    const detalhe =
      "1" +
      num(0, 5) +
      " " +
      num(0, 5) +
      num(0, 7) +
      " " +
      identidade(e) +
      alfa(controle, 25) +
      "000" +
      "0" +
      "0000" +
      num(0, 12) +
      num(0, 10) +
      "1" +
      " " +
      alfa("", 10) +
      " " +
      "0" +
      "  " +
      "01" +
      alfa(controle.slice(0, 10), 10) +
      data400(t.vencimento) +
      centavos(t.valor) +
      "000" +
      "00000" +
      num(e.especie, 2) +
      "N" +
      data400(t.emissao) +
      instrucoes +
      centavos((t.valor * (e.jurosMes ?? 0)) / 100 / 30) +
      "000000" +
      num(0, 13) +
      num(0, 13) +
      num(0, 13) +
      (doc.length === 14 ? "02" : "01") +
      num(doc, 14) +
      alfa(t.sacado.nome, 40) +
      alfa(t.sacado.endereco, 40) +
      alfa("", 12) +
      digitos(t.sacado.cep ?? "") +
      alfa("", 60) +
      num(registros.length + 1, 6);
    registros.push(detalhe);
  }
  registros.push("9" + alfa("", 393) + num(registros.length + 1, 6));
  if (registros.some((r) => r.length !== 400))
    throw new Error("Registro CNAB 400 com tamanho inválido");
  return registros.join("\r\n") + "\r\n";
}

/** Valida o arquivo inteiro e a conta antes de oferecer qualquer baixa. */
export function lerRetorno400(texto: string, empresa: EmpresaCnab): LinhaRetorno[] {
  const linhas = texto
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.length > 0);
  const header = linhas[0],
    trailer = linhas.at(-1);
  if (!header || !trailer || linhas.length < 2 || linhas.some((l) => l.length !== 400))
    throw new Error("O arquivo não está no formato CNAB 400 completo");
  if (
    header.slice(0, 11).toUpperCase() !== "02RETORNO01" ||
    campo(header, 77, 79) !== "237" ||
    trailer[0] !== "9"
  )
    throw new Error("O arquivo não é um retorno Bradesco CNAB 400");
  if (
    empresa.bancoCodigo !== "237" ||
    !/^\d{1,20}$/.test(empresa.convenio) ||
    campo(header, 27, 46) !== num(empresa.convenio, 20)
  )
    throw new Error("O retorno não pertence ao código da empresa/conta selecionada");
  const out: LinhaRetorno[] = [];
  const eventos = new Set<string>();
  linhas.forEach((l, i) => {
    if (campo(l, 395, 400) !== num(i + 1, 6))
      throw new Error("Sequência de registros inválida no CNAB 400");
    if (i === 0 || i === linhas.length - 1) return;
    if (l[0] === "3" || campo(l, 105, 105) === "R")
      throw new Error(
        "Retorno com rateio exige conciliação específica; nenhuma baixa será aplicada",
      );
    if (l[0] === "4") return; // Complemento QR Code: não é um novo pagamento.
    if (l[0] !== "1") throw new Error("Tipo de registro não suportado no retorno CNAB 400");
    if (campo(l, 4, 17) !== digitos(empresa.cnpj) || campo(l, 21, 37) !== identidade(empresa))
      throw new Error("Título do retorno pertence a outra empresa, carteira ou conta");
    const movimento = campo(l, 109, 110),
      credito = dataIso(campo(l, 296, 301));
    const liquidado = ["06", "15", "17"].includes(movimento);
    const valorPago = dinheiro(campo(l, 254, 266));
    if (liquidado && valorPago > 0 && !credito)
      throw new Error("Pagamento sem data de crédito; confira o retorno com o banco");
    const seuNumero = campo(l, 38, 62).trim().toUpperCase();
    const evento = [seuNumero, campo(l, 71, 82), movimento, credito, valorPago].join("|");
    if (liquidado && eventos.has(evento))
      throw new Error("Pagamento duplicado no arquivo de retorno");
    eventos.add(evento);
    out.push({
      seuNumero,
      nossoNumero: campo(l, 71, 82).trim(),
      movimento,
      liquidado,
      valorTitulo: dinheiro(campo(l, 153, 165)),
      valorPago,
      encargos: dinheiro(campo(l, 267, 279)),
      desconto: dinheiro(campo(l, 241, 253)),
      abatimento: dinheiro(campo(l, 228, 240)),
      dataOcorrencia: dataIso(campo(l, 111, 116)),
      dataCredito: credito,
      motivo:
        campo(l, 319, 328)
          .match(/.{2}/g)
          ?.filter((m) => m.trim() && m !== "00")
          .join(", ") ?? "",
    });
  });
  return out;
}
