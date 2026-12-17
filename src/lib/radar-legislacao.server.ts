// Radar de legislação (servidor): lê as fontes oficiais, registra o que é novo e abre o chamado na central Ze Tech.
// Só a rotina agendada e as funções da equipe chegam aqui; as tabelas são exclusivas da chave de serviço.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ADMIN_EQUIPE_ZE_TECH } from "./equipe-ze-tech";
import {
  AVISO_MUITAS_NOVIDADES,
  FONTES_RADAR,
  LIMITE_CHAMADOS_POR_EXECUCAO,
  LIMITE_NOVIDADES_POR_FONTE,
  LIMITE_TENTATIVAS_CHAMADO,
  lerFonte,
  montarChamadoRadar,
  separarNovidades,
  type FonteRadar,
  type ItemRadar,
} from "./radar-legislacao";

const CENTRAL = "https://helpzetech.lovable.app/api/public/erp/tickets";
const PRODUTO_ERP = "33333333-0000-0000-0000-000000000001";
const NAVEGADOR =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

export type ResumoFonte = {
  id: string;
  nome: string;
  lidos: number;
  novos: number;
  base: number;
  via: "direta" | "leitor" | null;
  erro: string | null;
};
export type ResumoExecucao = {
  fontes: ResumoFonte[];
  chamadosAbertos: number;
  chamadosComFalha: number;
};

async function baixarDireto(url: string): Promise<string> {
  let ultimo = "sem resposta";
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": NAVEGADOR, Accept: "text/html", "Accept-Language": "pt-BR" },
        signal: AbortSignal.timeout(20000),
      });
      if (r.ok) return await r.text();
      ultimo = `resposta ${r.status}`;
    } catch (e) {
      ultimo = (e as Error).message;
    }
  }
  throw new Error(`A página não abriu (${ultimo}).`);
}

async function baixarPeloLeitor(url: string): Promise<string | null> {
  const chave = process.env["FIRECRAWL_API_KEY"];
  if (!chave) return null;
  const r = await fetch("https://api.firecrawl.dev/v2/scrape", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${chave}` },
    body: JSON.stringify({ url, formats: ["rawHtml"], onlyMainContent: false }),
    signal: AbortSignal.timeout(60000),
  });
  if (!r.ok) {
    const corpo = await r.text();
    console.error(`[radar] leitor de páginas falhou [${r.status}]: ${corpo.slice(0, 500)}`);
    throw new Error(`O leitor de páginas recusou a consulta (${r.status}).`);
  }
  const corpo = (await r.json()) as { data?: { rawHtml?: string } };
  return corpo.data?.rawHtml ?? null;
}

/** Lê a fonte direto; se a página não abrir ou vier sem publicações reconhecidas, tenta pelo leitor de páginas. */
async function lerFonteOnline(
  fonte: FonteRadar,
): Promise<{ itens: ItemRadar[]; via: "direta" | "leitor" }> {
  let motivo = "";
  try {
    const itens = lerFonte(fonte, await baixarDireto(fonte.url));
    if (itens.length > 0) return { itens, via: "direta" };
    motivo = "A página abriu, mas nenhuma publicação foi reconhecida.";
  } catch (e) {
    motivo = (e as Error).message;
  }
  const html = await baixarPeloLeitor(fonte.url);
  if (html === null) throw new Error(motivo);
  const itens = lerFonte(fonte, html);
  if (itens.length === 0)
    throw new Error("A página abriu, mas nenhuma publicação foi reconhecida.");
  return { itens, via: "leitor" };
}

async function chavesRegistradas(fonteId: string): Promise<Set<string>> {
  const chaves = new Set<string>();
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabaseAdmin
      .from("radar_legislacao_itens")
      .select("chave")
      .eq("fonte", fonteId)
      .order("chave")
      .range(de, de + 999);
    if (error) throw new Error(error.message);
    for (const l of data ?? []) chaves.add(l.chave);
    if ((data ?? []).length < 1000) return chaves;
  }
}

async function verificarFonte(fonte: FonteRadar): Promise<ResumoFonte> {
  const resumo: ResumoFonte = {
    id: fonte.id,
    nome: fonte.nome,
    lidos: 0,
    novos: 0,
    base: 0,
    via: null,
    erro: null,
  };
  try {
    const { itens, via } = await lerFonteOnline(fonte);
    resumo.lidos = itens.length;
    resumo.via = via;
    const conhecidas = await chavesRegistradas(fonte.id);
    const { base, novos } = separarNovidades(itens, conhecidas, conhecidas.size > 0);
    const muitas = novos.length > LIMITE_NOVIDADES_POR_FONTE;
    const linhas = [
      ...base.map((i) => ({ i, situacao: "base", erro: null as string | null })),
      ...novos.map((i) => ({
        i,
        situacao: muitas ? "dispensado" : "pendente",
        erro: muitas ? AVISO_MUITAS_NOVIDADES : null,
      })),
    ].map(({ i, situacao, erro }) => ({
      fonte: fonte.id,
      area: fonte.area,
      chave: i.chave,
      titulo: i.titulo,
      resumo: i.resumo,
      url: i.url,
      publicado_em: i.publicadoEm,
      situacao,
      erro,
    }));
    if (linhas.length > 0) {
      const { error } = await supabaseAdmin
        .from("radar_legislacao_itens")
        .upsert(linhas, { onConflict: "fonte,chave", ignoreDuplicates: true });
      if (error) throw new Error(error.message);
    }
    resumo.base = base.length;
    resumo.novos = novos.length;
    if (muitas) resumo.erro = AVISO_MUITAS_NOVIDADES;
  } catch (e) {
    console.error(`[radar] fonte ${fonte.id}`, e);
    resumo.erro = (e as Error).message;
  }
  return resumo;
}

type Identidade = {
  empresa: { external_id: string; cnpj: string; name: string };
  usuario: { name: string; email: string };
};

/** Os chamados do radar saem em nome da empresa e da conta principal da equipe Ze Tech. */
async function identidadeDoRadar(): Promise<Identidade> {
  const perfil = await supabaseAdmin
    .from("profiles")
    .select("tenant_id, empresa_id")
    .eq("id", ADMIN_EQUIPE_ZE_TECH)
    .maybeSingle();
  if (perfil.error || !perfil.data?.tenant_id)
    throw new Error("A conta principal da equipe Ze Tech não tem empresa vinculada.");
  let consulta = supabaseAdmin
    .from("empresas")
    .select("id, cnpj, razao_social, nome_fantasia")
    .eq("tenant_id", perfil.data.tenant_id);
  if (perfil.data.empresa_id) consulta = consulta.eq("id", perfil.data.empresa_id);
  const empresa = await consulta.order("created_at").limit(1).maybeSingle();
  const cnpj = (empresa.data?.cnpj ?? "").replace(/\D/g, "");
  if (empresa.error || !empresa.data || cnpj.length !== 14)
    throw new Error("A empresa da equipe Ze Tech precisa de CNPJ para abrir chamados na central.");
  const conta = await supabaseAdmin.auth.admin.getUserById(ADMIN_EQUIPE_ZE_TECH);
  const email = conta.data.user?.email;
  if (conta.error || !email) throw new Error("A conta principal da equipe Ze Tech não tem e-mail.");
  return {
    empresa: {
      external_id: empresa.data.id,
      cnpj,
      name: empresa.data.razao_social || empresa.data.nome_fantasia || "Ze Tech",
    },
    usuario: { name: "Radar de legislação — ERP Ze Tech", email },
  };
}

type LinhaRadar = {
  id: string;
  fonte: string;
  titulo: string;
  resumo: string | null;
  url: string;
  publicado_em: string | null;
  tentativas: number;
};

/**
 * Abre o chamado de uma publicação. O id da linha é a chave da requisição, então repetir depois de uma resposta
 * perdida não duplica o chamado na central.
 */
async function abrirChamado(linha: LinhaRadar, identidade: Identidade): Promise<boolean> {
  const fonte = FONTES_RADAR.find((f) => f.id === linha.fonte);
  const chave = process.env["ERP_ZETECH_API_KEY"];
  let erro: string | null = null;
  let chamado: { id?: string | number; number?: string | number } | null = null;
  if (!fonte) erro = "Fonte não é mais acompanhada.";
  else if (!chave) erro = "A conexão com a central de chamados não está configurada.";
  else {
    const texto = montarChamadoRadar(
      {
        titulo: linha.titulo,
        resumo: linha.resumo,
        url: linha.url,
        publicadoEm: linha.publicado_em,
      },
      fonte,
    );
    try {
      const r = await fetch(CENTRAL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-erp-key": chave },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          request_id: linha.id,
          company: identidade.empresa,
          user: identidade.usuario,
          ticket: { product_id: PRODUTO_ERP, ...texto },
        }),
      });
      const corpo = (await r.json().catch(() => ({}))) as {
        error?: string;
        ticket?: { id?: string | number; number?: string | number };
      };
      if (r.ok && corpo.ticket) chamado = corpo.ticket;
      else
        erro = `A central recusou o chamado (${r.status}${corpo.error ? `: ${corpo.error}` : ""}).`;
    } catch (e) {
      erro = `A central não respondeu (${(e as Error).message}).`;
    }
  }
  const { error } = await supabaseAdmin
    .from("radar_legislacao_itens")
    .update({
      situacao: chamado ? "chamado_aberto" : "falha",
      chamado_id: chamado?.id != null ? String(chamado.id) : null,
      chamado_numero: chamado?.number != null ? String(chamado.number) : null,
      erro,
      tentativas: linha.tentativas + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("id", linha.id);
  if (error) console.error("[radar] não gravou o resultado do chamado", error.message);
  return chamado !== null;
}

const COLUNAS_CHAMADO = "id, fonte, titulo, resumo, url, publicado_em, tentativas";

async function abrirChamadosPendentes(): Promise<{ abertos: number; falhas: number }> {
  const { data, error } = await supabaseAdmin
    .from("radar_legislacao_itens")
    .select(COLUNAS_CHAMADO)
    .in("situacao", ["pendente", "falha"])
    .lt("tentativas", LIMITE_TENTATIVAS_CHAMADO)
    .order("created_at")
    .order("id")
    .limit(LIMITE_CHAMADOS_POR_EXECUCAO);
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) return { abertos: 0, falhas: 0 };
  const identidade = await identidadeDoRadar();
  let abertos = 0;
  for (const linha of data) if (await abrirChamado(linha, identidade)) abertos++;
  return { abertos, falhas: data.length - abertos };
}

/** Uma rodada completa: lê todas as fontes, registra as novidades e abre os chamados que faltam. Repetir é seguro. */
export async function rodarRadar(origem: "agendada" | "manual"): Promise<ResumoExecucao> {
  const execucao = await supabaseAdmin
    .from("radar_legislacao_execucoes")
    .insert({ origem })
    .select("id")
    .single();
  const fontes: ResumoFonte[] = [];
  for (const fonte of FONTES_RADAR) fontes.push(await verificarFonte(fonte));
  const resumo: ResumoExecucao = { fontes, chamadosAbertos: 0, chamadosComFalha: 0 };
  try {
    const r = await abrirChamadosPendentes();
    resumo.chamadosAbertos = r.abertos;
    resumo.chamadosComFalha = r.falhas;
  } catch (e) {
    console.error("[radar] chamados", e);
    resumo.chamadosComFalha = -1;
  }
  if (execucao.data)
    await supabaseAdmin
      .from("radar_legislacao_execucoes")
      .update({ concluido_em: new Date().toISOString(), resumo })
      .eq("id", execucao.data.id);
  return resumo;
}

/** Abre (ou tenta de novo) o chamado de uma publicação escolhida pela equipe. */
export async function abrirChamadoDoItem(
  id: string,
): Promise<{ ok: boolean; erro: string | null }> {
  const { data, error } = await supabaseAdmin
    .from("radar_legislacao_itens")
    .select(`${COLUNAS_CHAMADO}, situacao`)
    .eq("id", id)
    .maybeSingle();
  if (error || !data) throw new Error("Publicação não encontrada.");
  if (data.situacao === "chamado_aberto") return { ok: true, erro: null };
  const ok = await abrirChamado(data, await identidadeDoRadar());
  if (ok) return { ok, erro: null };
  const depois = await supabaseAdmin
    .from("radar_legislacao_itens")
    .select("erro")
    .eq("id", id)
    .maybeSingle();
  return { ok, erro: depois.data?.erro ?? "Não foi possível abrir o chamado." };
}

export async function dispensarItem(id: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("radar_legislacao_itens")
    .update({ situacao: "dispensado", updated_at: new Date().toISOString() })
    .eq("id", id)
    .in("situacao", ["pendente", "falha"]);
  if (error) throw new Error("Não foi possível dispensar a publicação.");
}

export async function painelDoRadar(mostrarBase: boolean) {
  let consulta = supabaseAdmin
    .from("radar_legislacao_itens")
    .select(
      "id, fonte, area, titulo, resumo, url, publicado_em, situacao, chamado_numero, erro, tentativas, created_at",
    )
    .order("created_at", { ascending: false })
    .order("id")
    .limit(300);
  if (!mostrarBase) consulta = consulta.neq("situacao", "base");
  const [itens, base, execucoes] = await Promise.all([
    consulta,
    supabaseAdmin
      .from("radar_legislacao_itens")
      .select("id", { count: "exact", head: true })
      .eq("situacao", "base"),
    supabaseAdmin
      .from("radar_legislacao_execucoes")
      .select("id, origem, iniciado_em, concluido_em, resumo")
      .order("iniciado_em", { ascending: false })
      .limit(1),
  ]);
  if (itens.error || execucoes.error) throw new Error("Não foi possível consultar o radar.");
  const ultima = execucoes.data?.[0] ?? null;
  return {
    itens: itens.data ?? [],
    totalBase: base.count ?? 0,
    ultima: ultima
      ? {
          origem: ultima.origem,
          iniciadoEm: ultima.iniciado_em,
          concluidoEm: ultima.concluido_em,
          resumo: ultima.resumo as unknown as ResumoExecucao | Record<string, never>,
        }
      : null,
  };
}
