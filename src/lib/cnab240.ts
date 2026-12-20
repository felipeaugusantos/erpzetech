// CNAB 240 FEBRABAN (cobrança, v10.7): remessa com segmentos P/Q e leitura do retorno T/U.
export type EmpresaCnab = {
  bancoCodigo: string;
  agencia: string;
  agenciaDv?: string;
  conta: string;
  contaDv?: string;
  convenio: string;
  cnpj: string;
  nome: string;
  bancoNome?: string;
  nsa: number;
  /** Instruções da conta (configuração de remessa); ausentes = padrão anterior. */
  carteira?: string;
  especie?: string;
  aceite?: "A" | "N";
  jurosMes?: number;
  diasProtesto?: number;
  diasBaixa?: number;
};
export type TituloCnab = {
  id: string;
  vencimento: string;
  valor: number;
  emissao: string;
  sacado: {
    nome: string;
    documento: string;
    endereco?: string;
    bairro?: string;
    cep?: string;
    cidade?: string;
    uf?: string;
  };
};
export type LinhaRetorno = {
  seuNumero: string;
  nossoNumero: string;
  movimento: string;
  liquidado: boolean;
  valorTitulo: number;
  valorPago: number;
  encargos: number;
  desconto: number;
  abatimento: number;
  dataOcorrencia: string | null;
  dataCredito: string | null;
  motivo: string;
};

const sem = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .toUpperCase();
export const alfa = (s: string | null | undefined, n: number) =>
  sem(s ?? "")
    .slice(0, n)
    .padEnd(n, " ");
export const num = (v: string | number | null | undefined, n: number) => {
  const d = String(v ?? "").replace(/\D/g, "");
  if (d.length > n) throw new Error(`Valor "${v}" não cabe em ${n} dígitos`);
  return d.padStart(n, "0");
};
const centavos = (v: number, n: number) => num(Math.round(v * 100), n);
const dataCnab = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}${m}${a}`;
};

/** Seu número: 15 primeiros dígitos hexadecimais do id do título (identifica a parcela no retorno). */
export const seuNumeroDoTitulo = (id: string) => id.replace(/-/g, "").slice(0, 15).toUpperCase();

function linha(partes: string[]) {
  const l = partes.join("");
  if (l.length !== 240) throw new Error(`Registro com ${l.length} posições`);
  return l;
}

export function gerarRemessa(e: EmpresaCnab, titulos: TituloCnab[], agora = new Date()) {
  if (!titulos.length) throw new Error("Selecione ao menos um título");
  if (!/^\d{3}$/.test(e.bancoCodigo)) throw new Error("Código do banco precisa ter 3 dígitos");
  if (!e.agencia || !e.conta) throw new Error("Agência e conta são obrigatórias");
  if (!e.convenio.trim()) throw new Error("Informe o convênio de cobrança");
  const cnpj = e.cnpj.replace(/\D/g, "");
  if (cnpj.length !== 14) throw new Error("CNPJ da empresa inválido");
  const b = num(e.bancoCodigo, 3);
  const ag = num(e.agencia, 5) + alfa(e.agenciaDv, 1);
  const cc = num(e.conta, 12) + alfa(e.contaDv, 1) + " ";
  const hoje = dataCnab(agora.toISOString());
  const hora = agora.toISOString().slice(11, 19).replace(/:/g, "");
  const regs: string[] = [];
  regs.push(
    linha([
      b,
      "0000",
      "0",
      alfa("", 9),
      "2",
      num(cnpj, 14),
      alfa(e.convenio, 20),
      ag,
      cc,
      alfa(e.nome, 30),
      alfa(e.bancoNome, 30),
      alfa("", 10),
      "1",
      hoje,
      hora,
      num(e.nsa, 6),
      "103",
      "00000",
      alfa("", 69),
    ]),
  );
  regs.push(
    linha([
      b,
      "0001",
      "1",
      "R",
      "01",
      "  ",
      "060",
      " ",
      "2",
      num(cnpj, 15),
      alfa(e.convenio, 20),
      ag,
      cc,
      alfa(e.nome, 30),
      alfa("", 80),
      num(e.nsa, 8),
      hoje,
      "00000000",
      alfa("", 33),
    ]),
  );
  const carteira = /^[1-7]$/.test(e.carteira ?? "") ? e.carteira! : "1";
  const especie = /^\d{2}$/.test(e.especie ?? "") ? e.especie! : "02";
  const aceite = e.aceite === "A" ? "A" : "N";
  // Juros: código 2 = taxa mensal (13,2); 3 = isento.
  const juros =
    (e.jurosMes ?? 0) > 0
      ? ["2", "00000000", centavos(e.jurosMes!, 15)]
      : ["3", "00000000", num(0, 15)];
  const dp = Math.trunc(e.diasProtesto ?? 0),
    db = Math.trunc(e.diasBaixa ?? 0);
  const protesto = dp > 0 ? ["1", num(dp, 2)] : ["3", "00"];
  const baixa = db > 0 ? ["1", num(db, 3)] : ["0", "000"];
  let seq = 0;
  let total = 0;
  for (const t of titulos) {
    if (!(t.valor > 0)) throw new Error("Título sem saldo");
    const doc = t.sacado.documento.replace(/\D/g, "");
    if (doc.length !== 11 && doc.length !== 14)
      throw new Error(`CPF/CNPJ ausente para ${t.sacado.nome}`);
    const sn = seuNumeroDoTitulo(t.id);
    total += Math.round(t.valor * 100);
    regs.push(
      linha([
        b,
        "0001",
        "3",
        num(++seq, 5),
        "P",
        " ",
        "01",
        ag,
        cc,
        alfa("", 20),
        carteira,
        "1",
        "1",
        "2",
        "2",
        alfa(sn, 15),
        dataCnab(t.vencimento),
        centavos(t.valor, 15),
        "00000",
        " ",
        num(especie, 2),
        aceite,
        dataCnab(t.emissao),
        ...juros,
        "0",
        "00000000",
        num(0, 15),
        num(0, 15),
        num(0, 15),
        alfa(sn, 25),
        ...protesto,
        ...baixa,
        "09",
        num(0, 10),
        " ",
      ]),
    );
    const cep = num(t.sacado.cep ?? "", 8);
    regs.push(
      linha([
        b,
        "0001",
        "3",
        num(++seq, 5),
        "Q",
        " ",
        "01",
        doc.length === 14 ? "2" : "1",
        num(doc, 15),
        alfa(t.sacado.nome, 40),
        alfa(t.sacado.endereco, 40),
        alfa(t.sacado.bairro, 15),
        cep.slice(0, 5),
        cep.slice(5),
        alfa(t.sacado.cidade, 15),
        alfa(t.sacado.uf, 2),
        "0",
        num(0, 15),
        alfa("", 40),
        "000",
        alfa("", 20),
        alfa("", 8),
      ]),
    );
  }
  regs.push(
    linha([
      b,
      "0001",
      "5",
      alfa("", 9),
      num(seq + 2, 6),
      num(titulos.length, 6),
      num(total, 17),
      num(0, 69),
      alfa("", 8),
      alfa("", 117),
    ]),
  );
  regs.push(
    linha([
      b,
      "9999",
      "9",
      alfa("", 9),
      "000001",
      num(regs.length + 1, 6),
      "000000",
      alfa("", 205),
    ]),
  );
  return regs.join("\r\n") + "\r\n";
}

const valor = (s: string) => Number(s.replace(/\D/g, "") || "0") / 100;
const dataIso = (s: string) =>
  /^\d{8}$/.test(s) && s !== "00000000" ? `${s.slice(4)}-${s.slice(2, 4)}-${s.slice(0, 2)}` : null;
const p = (l: string, i: number, f: number) => l.slice(i - 1, f);

/** Lê o retorno CNAB 240; movimento 06 (e 17, liquidação após baixa) indica pagamento. */
export function lerRetorno(texto: string): LinhaRetorno[] {
  const linhas = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/\r$/, ""))
    .filter((l) => l.trim());
  if (!linhas.length) throw new Error("Arquivo vazio");
  if (linhas.some((l) => l.length < 240)) throw new Error("O arquivo não está no formato CNAB 240");
  if (p(linhas[0]!, 8, 8) !== "0" || p(linhas[0]!, 143, 143) !== "2")
    throw new Error("O arquivo não é um retorno CNAB 240");
  const out: LinhaRetorno[] = [];
  let atual: LinhaRetorno | null = null;
  for (const l of linhas) {
    if (p(l, 8, 8) !== "3") continue;
    const seg = p(l, 14, 14);
    if (seg === "T") {
      const mov = p(l, 16, 17);
      atual = {
        seuNumero: p(l, 59, 73).trim(),
        nossoNumero: p(l, 38, 57).trim(),
        movimento: mov,
        liquidado: mov === "06" || mov === "17",
        valorTitulo: valor(p(l, 82, 96)),
        valorPago: 0,
        encargos: 0,
        desconto: 0,
        abatimento: 0,
        dataOcorrencia: null,
        dataCredito: null,
        motivo: p(l, 214, 223).trim(),
      };
      out.push(atual);
    } else if (seg === "U" && atual) {
      atual.encargos = valor(p(l, 18, 32));
      atual.desconto = valor(p(l, 33, 47));
      atual.abatimento = valor(p(l, 48, 62));
      atual.valorPago = valor(p(l, 78, 92));
      atual.dataOcorrencia = dataIso(p(l, 138, 145));
      atual.dataCredito = dataIso(p(l, 146, 153)) ?? atual.dataOcorrencia;
      atual = null;
    }
  }
  return out;
}

export const MOVIMENTOS: Record<string, string> = {
  "02": "Entrada confirmada",
  "03": "Entrada rejeitada",
  "06": "Liquidação",
  "09": "Baixa",
  "17": "Liquidação após baixa",
  "28": "Débito de tarifas",
};

/** Item de baixa a partir do pagamento: principal limitado ao saldo; o excedente vira juros/multa. */
export function itemBaixa(l: LinhaRetorno, saldo: number) {
  const pago = Math.round(l.valorPago * 100);
  const desconto = Math.round((l.desconto + l.abatimento) * 100);
  const s = Math.round(saldo * 100);
  const principal = Math.min(s, pago + desconto);
  const juros = Math.max(0, pago + desconto - principal);
  if (principal <= 0) throw new Error("Pagamento sem valor");
  return { principal: principal / 100, juros: juros / 100, multa: 0, desconto: desconto / 100 };
}

/** Chave idempotente determinística por arquivo + conta: reimportar o mesmo retorno não baixa de novo. */
export async function chaveDoRetorno(texto: string, contaId: string) {
  const h = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(contaId + "\n" + texto)),
  );
  h[6] = (h[6]! & 0x0f) | 0x50;
  h[8] = (h[8]! & 0x3f) | 0x80;
  const x = [...h.slice(0, 16)].map((v) => v.toString(16).padStart(2, "0")).join("");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}
