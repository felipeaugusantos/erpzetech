// Propagandas da tela de login (servidor): a tabela só é gravada com a chave de serviço, depois de
// a função conferir que quem chama é da equipe Ze Tech. A imagem fica em área privada de arquivos.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isoBrasilia } from "./fuso";
import { BALDE_PROPAGANDAS, primeiroDiaDoMes, type TipoDeContagem } from "./propagandas-login";

const COLUNAS = "id, titulo, link, imagem_caminho, inicio, fim, ativo, ordem, created_at";

export type DadosPropaganda = {
  id?: string | undefined;
  titulo: string;
  link: string | null;
  imagemCaminho: string;
  inicio: string;
  fim: string | null;
  ativo: boolean;
  ordem: number;
};

/** Marca do visitante para a contagem: resumo do endereço de rede com o anúncio, nunca o endereço em si. */
export async function marcaDoVisitante(ip: string, id: string): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`propaganda-login|${id.toLowerCase()}|${ip}`),
  );
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Soma uma exibição ou um clique no dia. O banco ignora anúncio fora do ar e conta cada visitante
 * (rede) uma vez por anúncio, por tipo e por dia; sem endereço de rede confiável nada é contado.
 */
export async function registrarContagem(id: string, tipo: TipoDeContagem, ip: string | null) {
  if (!ip) return;
  const { error } = await supabaseAdmin.rpc("login_propaganda_registrar", {
    p_id: id,
    p_tipo: tipo,
    p_visitante: await marcaDoVisitante(ip, id),
  });
  if (error) console.error("[propagandas] contagem não registrada", id, tipo, error.message);
}

export async function listarPropagandas(periodo?: { de: string; ate: string }) {
  const hoje = isoBrasilia();
  // Sem período escolhido: do primeiro dia do mês até hoje.
  const de = periodo?.de ?? primeiroDiaDoMes(hoje);
  const ate = periodo?.ate ?? hoje;
  const totais = await supabaseAdmin.rpc("login_propaganda_totais", { p_de: de, p_ate: ate });
  if (totais.error) throw new Error("Não foi possível ler a contagem das propagandas.");
  const { data, error } = await supabaseAdmin
    .from("login_propagandas")
    .select(COLUNAS)
    .order("ordem")
    .order("created_at");
  if (error) throw new Error("Não foi possível ler as propagandas.");
  const linhas = data ?? [];
  const caminhos = linhas.map((l) => l.imagem_caminho);
  const assinadas =
    caminhos.length > 0
      ? ((await supabaseAdmin.storage.from(BALDE_PROPAGANDAS).createSignedUrls(caminhos, 300))
          .data ?? [])
      : [];
  return {
    hoje,
    de,
    ate,
    itens: linhas.map((l) => {
      const total = (totais.data ?? []).find((t) => t.propaganda_id === l.id);
      return {
        ...l,
        exibicoes: Number(total?.exibicoes ?? 0),
        cliques: Number(total?.cliques ?? 0),
        miniatura: assinadas.find((a) => a.path === l.imagem_caminho)?.signedUrl ?? null,
      };
    }),
  };
}

async function apagarImagem(caminho: string) {
  const { error } = await supabaseAdmin.storage.from(BALDE_PROPAGANDAS).remove([caminho]);
  if (error) console.error("[propagandas] imagem não apagada", caminho, error.message);
}

export async function salvarPropaganda(d: DadosPropaganda, userId: string) {
  // A imagem informada precisa existir de fato na área de arquivos.
  const { data: arquivos } = await supabaseAdmin.storage
    .from(BALDE_PROPAGANDAS)
    .list("", { search: d.imagemCaminho, limit: 1 });
  if (!arquivos?.some((a) => a.name === d.imagemCaminho))
    return { ok: false as const, erro: "A imagem não foi enviada. Envie de novo." };

  const valores = {
    titulo: d.titulo,
    link: d.link,
    imagem_caminho: d.imagemCaminho,
    inicio: d.inicio,
    fim: d.fim,
    ativo: d.ativo,
    ordem: d.ordem,
  };
  if (!d.id) {
    const { error } = await supabaseAdmin
      .from("login_propagandas")
      .insert({ ...valores, criado_por: userId });
    if (error) throw new Error("Não foi possível salvar a propaganda.");
    return { ok: true as const };
  }
  const { data: antes } = await supabaseAdmin
    .from("login_propagandas")
    .select("imagem_caminho")
    .eq("id", d.id)
    .maybeSingle();
  if (!antes) return { ok: false as const, erro: "Propaganda não encontrada." };
  const { error } = await supabaseAdmin
    .from("login_propagandas")
    .update({ ...valores, updated_at: new Date().toISOString() })
    .eq("id", d.id);
  if (error) throw new Error("Não foi possível salvar a propaganda.");
  if (antes.imagem_caminho !== d.imagemCaminho) await apagarImagem(antes.imagem_caminho);
  return { ok: true as const };
}

export async function ligarPropaganda(id: string, ativo: boolean) {
  const { error } = await supabaseAdmin
    .from("login_propagandas")
    .update({ ativo, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error("Não foi possível alterar a propaganda.");
}

export async function excluirPropaganda(id: string) {
  const { data, error } = await supabaseAdmin
    .from("login_propagandas")
    .delete()
    .eq("id", id)
    .select("imagem_caminho")
    .maybeSingle();
  if (error) throw new Error("Não foi possível excluir a propaganda.");
  if (data) await apagarImagem(data.imagem_caminho);
}

/** Imagem de um anúncio que está no ar hoje; qualquer outro responde nada. */
export async function imagemDaPropagandaNoAr(id: string) {
  const hoje = isoBrasilia();
  const { data } = await supabaseAdmin
    .from("login_propagandas")
    .select("imagem_caminho")
    .eq("id", id)
    .eq("ativo", true)
    .lte("inicio", hoje)
    .or(`fim.is.null,fim.gte.${hoje}`)
    .maybeSingle();
  if (!data) return null;
  const arquivo = await supabaseAdmin.storage.from(BALDE_PROPAGANDAS).download(data.imagem_caminho);
  if (arquivo.error || !arquivo.data) return null;
  return arquivo.data;
}
