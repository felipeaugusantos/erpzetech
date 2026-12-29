/* eslint-disable @typescript-eslint/no-explicit-any -- cliente Supabase injetado pelas funções de servidor */
// Leitura das notas para o painel contábil. Quem chama já conferiu a empresa; o RLS do usuário continua valendo.
import { intervaloDoMesBrasilia, type NotaContabil } from "./contabil.ts";
import { SITUACOES_COM_XML } from "./contador-escopo.ts";
import { isoBrasilia } from "./fuso.ts";

const PAGINA = 1000;

export async function listarSaidas(
  supabase: any,
  empresaId: string,
  mes: string,
): Promise<NotaContabil[]> {
  const { inicio, fim } = intervaloDoMesBrasilia(mes);
  const linhas: any[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await supabase
      .from("nfe")
      .select(
        "id, modelo, cfop, numero, serie, situacao, chave, valor_total, autorizada_em, transmitida_em, created_at, destinatario, provider, provider_id, ambiente",
      )
      .eq("empresa_id", empresaId)
      .in("situacao", [...SITUACOES_COM_XML])
      .neq("modelo", "nfse")
      .or(
        // sem a data de autorização (nota confirmada depois, em "Consultar") vale a da transmissão
        [
          `and(autorizada_em.gte.${inicio},autorizada_em.lt.${fim})`,
          `and(autorizada_em.is.null,transmitida_em.gte.${inicio},transmitida_em.lt.${fim})`,
          `and(autorizada_em.is.null,transmitida_em.is.null,created_at.gte.${inicio},created_at.lt.${fim})`,
        ].join(","),
      )
      .order("numero", { ascending: true })
      .order("id", { ascending: true })
      .range(de, de + PAGINA - 1);
    if (error) throw new Error("Não foi possível listar as notas");
    linhas.push(...(data ?? []));
    if ((data ?? []).length < PAGINA) break;
  }
  return linhas.map((n) => ({
    id: n.id,
    // devolução de venda é nota emitida pela empresa, mas de entrada: o CFOP (1, 2 ou 3) diz a direção
    tipo: /^[123]/.test(String(n.cfop ?? "")) ? ("entrada" as const) : ("saida" as const),
    modelo: n.modelo ?? "nfe",
    numero: n.numero == null ? null : String(n.numero),
    serie: n.serie == null ? null : String(n.serie),
    data: isoBrasilia(new Date(n.autorizada_em ?? n.transmitida_em ?? n.created_at)),
    parte: n.destinatario?.nome ?? n.destinatario?.razao_social ?? null,
    documento: n.destinatario?.cnpj ?? n.destinatario?.cpf ?? null,
    valor: Number(n.valor_total ?? 0),
    situacao: n.situacao,
    chave: n.chave ?? null,
    temXml: n.provider === "proprio" || !!n.provider_id,
    teste: n.ambiente !== "producao",
  }));
}

/** XML autorizado original: o guardado (emissor próprio) ou o do ACBr. Nunca é remontado a partir do banco. */
export async function xmlAutorizado(nota: {
  provider?: string | null;
  provider_id?: string | null;
  ambiente?: string | null;
  retorno?: unknown;
}): Promise<string> {
  const indisponivel = "XML autorizado não disponível para esta nota";
  if (nota.provider === "proprio") {
    const r = (nota.retorno ?? {}) as { xml_nfe?: string; xml_protocolo?: string };
    if (!r.xml_nfe || !r.xml_protocolo) throw new Error(indisponivel);
    const { montarNfeProc } = await import("./nfe-emissao-propria.server.ts");
    return montarNfeProc(r.xml_nfe, r.xml_protocolo);
  }
  if (!nota.provider_id) throw new Error(indisponivel);
  const { acbrToken, baseUrl } = await import("./acbr.server.ts");
  const ambiente = nota.ambiente === "producao" ? "producao" : "homologacao";
  const resposta = await fetch(
    `${baseUrl(ambiente)}/nfe/${encodeURIComponent(nota.provider_id)}/xml`,
    { headers: { Authorization: `Bearer ${await acbrToken()}` } },
  );
  if (!resposta.ok) throw new Error(indisponivel);
  return resposta.text();
}

/** As funções contabil_* recusam com mensagem nossa (P0001); o resto não vai para a tela. */
function erroDoBanco(error: any, padrao: string) {
  return new Error(error?.code === "P0001" ? error.message : padrao);
}

/** Todas as linhas de uma função do painel, sem o corte de 1000 do PostgREST. */
async function todasAsLinhas(supabase: any, funcao: string, empresaId: string, mes: string) {
  const linhas: any[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await supabase
      .rpc(funcao, { p_empresa_id: empresaId, p_mes: mes })
      .range(de, de + PAGINA - 1);
    if (error) throw error;
    linhas.push(...(data ?? []));
    if ((data ?? []).length < PAGINA) return linhas;
  }
}

const comum = (n: any) => ({
  tipo: "entrada" as const,
  modelo: "nfe",
  numero: n.numero ?? null,
  serie: n.serie ?? null,
  data: n.data as string,
  parte: n.parte ?? null,
  documento: n.documento ?? null,
  valor: Number(n.valor ?? 0),
  situacao: n.situacao,
  chave: n.chave ?? null,
  temXml: n.tem_xml === true,
});

/** Entradas do mês: as compras e as notas da Sefaz sem compra. O banco confere o acesso. */
export async function listarEntradas(
  supabase: any,
  empresaId: string,
  mes: string,
): Promise<NotaContabil[]> {
  const falha = (e: any) => {
    throw erroDoBanco(e, "Não foi possível listar as entradas");
  };
  const [compras, soltas] = await Promise.all([
    todasAsLinhas(supabase, "contabil_entradas", empresaId, mes).catch(falha),
    todasAsLinhas(supabase, "contabil_sem_entrada", empresaId, mes).catch((e) =>
      // a função ainda não existe (migração não aplicada): o painel abre como antes
      e?.code === "PGRST202" || e?.code === "42883" ? [] : falha(e),
    ),
  ]);
  return [
    ...compras.map((n) => ({
      ...comum(n),
      id: n.id as string,
      teste: false,
      semEmpresa: n.sem_empresa === true,
      compra: true,
    })),
    ...soltas.map((n) => ({
      ...comum(n),
      id: `${n.chave}-${n.ambiente}`,
      teste: n.ambiente !== "producao",
      semEntrada: { ambiente: n.ambiente },
    })),
  ].sort((a, b) => a.data.localeCompare(b.data));
}

export async function xmlDaNotaSemEntrada(
  supabase: any,
  empresaId: string,
  chave: string,
  ambiente: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("contabil_sem_entrada_xml", {
    p_empresa_id: empresaId,
    p_chave: chave,
    p_ambiente: ambiente,
  });
  if (error || !data) throw erroDoBanco(error, "Não foi possível ler o XML");
  return data as string;
}

export async function xmlDeEntrada(supabase: any, compraId: string): Promise<string> {
  const { data, error } = await supabase.rpc("contabil_entrada_xml", { p_compra_id: compraId });
  if (error || !data) throw erroDoBanco(error, "Não foi possível ler o XML");
  return data as string;
}
