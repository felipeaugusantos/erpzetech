// Regras do painel contábil (PDF e XML das notas): nomes, resumo e montagem do ZIP. Sem banco e sem tela.
import { strToU8, zipSync } from "fflate";

export type NotaContabil = {
  id: string;
  tipo: "saida" | "entrada";
  modelo: string;
  numero: string | null;
  serie: string | null;
  /** AAAA-MM-DD no horário de Brasília. */
  data: string;
  parte: string | null;
  documento: string | null;
  valor: number;
  situacao: string;
  chave: string | null;
  temXml: boolean;
  /** Emitida em homologação: sem valor fiscal. */
  teste: boolean;
  /** Entrada lançada sem empresa definida (só a gestão vê). */
  semEmpresa?: boolean;
  /** Veio das compras (o id é da compra, não da NF-e). Vai na própria nota para sobreviver ao cache. */
  compra?: boolean;
  /** Veio da Sefaz e não tem compra lançada; o id é chave-ambiente. */
  semEntrada?: { ambiente: "producao" | "homologacao" };
};

export function xmlPelaOrigem(
  n: Pick<NotaContabil, "id" | "compra" | "semEntrada"> & { chave?: string | null },
  fontes: {
    daCompra: (id: string) => Promise<string>;
    daSefaz: (chave: string, ambiente: "producao" | "homologacao") => Promise<string>;
    daNota: (id: string) => Promise<string>;
  },
): Promise<string> {
  if (n.semEntrada) return fontes.daSefaz(n.chave ?? "", n.semEntrada.ambiente);
  return n.compra ? fontes.daCompra(n.id) : fontes.daNota(n.id);
}

export type ArquivosDaNota = { xml: string | null; pdf: Uint8Array | null; motivo?: string };

/** [início, fim) do mês no horário de Brasília. */
export function intervaloDoMesBrasilia(mes: string): { inicio: string; fim: string } {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(mes ?? "");
  if (!m) throw new Error("Informe o mês no formato AAAA-MM");
  const ano = Number(m[1]);
  const mm = Number(m[2]);
  const prox = mm === 12 ? `${ano + 1}-01` : `${ano}-${String(mm + 1).padStart(2, "0")}`;
  return { inicio: `${mes}-01T00:00:00-03:00`, fim: `${prox}-01T00:00:00-03:00` };
}

/** Quando a consulta confirma a autorização: a hora do protocolo da Sefaz; sem ela, agora. */
export function dataDaAutorizacao(retorno: unknown, agora: Date = new Date()): string {
  const r = (retorno ?? {}) as {
    autorizacao?: { data_recebimento?: string };
    xml_protocolo?: string;
  };
  const texto =
    r.autorizacao?.data_recebimento ?? /<dhRecbto>([^<]+)</.exec(r.xml_protocolo ?? "")?.[1];
  const quando = texto ? Date.parse(texto) : NaN;
  return (Number.isNaN(quando) ? agora : new Date(quando)).toISOString();
}

export function nomeBase(n: NotaContabil): string {
  const base = (n.chave ?? "").replace(/[^0-9A-Za-z]/g, "") || `sem-chave-${n.id}`;
  return n.situacao === "cancelada" ? `${base}-cancelada` : base;
}

/** Campo de CSV: texto começado por =, +, - ou @ ganha apóstrofo para não virar fórmula na planilha. */
function campo(valor: string) {
  const t = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function csvResumo(linhas: { nota: NotaContabil; faltou: string }[]): string {
  const cabecalho = "tipo;numero;serie;data;parte;documento;valor;situacao;chave;ambiente;faltou";
  const corpo = linhas.map(({ nota: n, faltou }) =>
    [
      n.tipo,
      n.numero ?? "",
      n.serie ?? "",
      n.data,
      n.parte ?? "",
      n.documento ?? "",
      n.valor.toFixed(2).replace(".", ","),
      n.semEntrada ? `${n.situacao} (sem entrada)` : n.situacao,
      n.chave ?? "",
      n.teste ? "homologacao" : "producao",
      faltou,
    ]
      // o valor é número nosso: o sinal de menos não pode virar texto
      .map((v, i) => (i === 6 ? v : campo(v)))
      .join(";"),
  );
  return `\uFEFF${[cabecalho, ...corpo].join("\r\n")}\r\n`;
}

/** Busca uma nota por vez (o emissor é compartilhado) e nunca deixa uma nota sumir do resumo. */
export async function montarPacote(
  notas: NotaContabil[],
  buscar: (n: NotaContabil) => Promise<ArquivosDaNota>,
  aoAvancar?: (feitas: number, total: number) => void,
): Promise<{ zip: Uint8Array; faltas: number }> {
  const arquivos: Record<string, Uint8Array> = {};
  const linhas: { nota: NotaContabil; faltou: string }[] = [];
  let faltas = 0;
  for (const [i, nota] of notas.entries()) {
    let r: ArquivosDaNota;
    try {
      r = await buscar(nota);
    } catch (e) {
      r = { xml: null, pdf: null, motivo: e instanceof Error ? e.message : "erro ao buscar" };
    }
    const caminho = `${nota.tipo === "saida" ? "saidas" : "entradas"}/${nomeBase(nota)}`;
    if (r.xml) arquivos[`${caminho}.xml`] = strToU8(r.xml);
    if (r.pdf) arquivos[`${caminho}.pdf`] = r.pdf;
    const sem = [r.xml ? "" : "xml", r.pdf ? "" : "pdf"].filter(Boolean).join(" e ");
    if (sem) faltas++;
    linhas.push({ nota, faltou: sem ? `${sem}${r.motivo ? `: ${r.motivo}` : ""}` : "" });
    aoAvancar?.(i + 1, notas.length);
  }
  arquivos["resumo.csv"] = strToU8(csvResumo(linhas));
  return { zip: zipSync(arquivos), faltas };
}

/** Pedido do XML de uma nota sem entrada, como chega do navegador. */
export function pedidoSemEntrada(input: { chave: string; ambiente: string }) {
  const chave = String(input?.chave ?? "");
  if (!/^[0-9A-Z]{44}$/.test(chave)) throw new Error("Nota não informada");
  return { chave, ambiente: input?.ambiente === "producao" ? "producao" : "homologacao" };
}
