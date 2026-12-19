// Propagandas da tela de login: regras puras de período e rodízio. O cadastro é da equipe Ze Tech
// (/ze-tech-propagandas); a tela de login lê só o que está no ar.
export const BALDE_PROPAGANDAS = "login-propagandas";
export const TAMANHO_MAXIMO_IMAGEM = 2 * 1024 * 1024;
export const SEGUNDOS_POR_PROPAGANDA = 8;
export const TIPOS_DE_IMAGEM: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
export const CAMINHO_DE_IMAGEM = /^[0-9a-f-]{36}\.(png|jpg|webp)$/;

export type PeriodoPropaganda = { ativo: boolean; inicio: string; fim: string | null };
export type SituacaoPropaganda = "no_ar" | "agendada" | "encerrada" | "desligada";

export const ROTULO_SITUACAO: Record<SituacaoPropaganda, string> = {
  no_ar: "No ar",
  agendada: "Agendada",
  encerrada: "Encerrada",
  desligada: "Desligada",
};

/** Situação do anúncio no dia informado (datas AAAA-MM-DD; o início e o fim contam). */
export function situacaoDaPropaganda(p: PeriodoPropaganda, hoje: string): SituacaoPropaganda {
  if (!p.ativo) return "desligada";
  if (p.inicio > hoje) return "agendada";
  if (p.fim !== null && p.fim < hoje) return "encerrada";
  return "no_ar";
}

/** Anúncios que entram no rodízio do dia, na ordem cadastrada (empate: o mais antigo primeiro). */
export function propagandasNoAr<T extends PeriodoPropaganda & { ordem: number; created_at: string }>(
  lista: T[],
  hoje: string,
): T[] {
  return lista
    .filter((p) => situacaoDaPropaganda(p, hoje) === "no_ar")
    .sort((a, b) => a.ordem - b.ordem || a.created_at.localeCompare(b.created_at));
}

/** Endereço da imagem do anúncio no ar; o sufixo troca quando a imagem é substituída. */
export const enderecoDaImagem = (id: string, caminho: string) =>
  `/api/public/propaganda-login/${id}?v=${caminho.slice(0, 8)}`;

/** Tipos de contagem do anúncio: cada vez que aparece na tela de login e cada clique no link. */
export const TIPOS_DE_CONTAGEM = ["exibicao", "clique"] as const;
export type TipoDeContagem = (typeof TIPOS_DE_CONTAGEM)[number];

/** Cliques a cada 100 exibições, com uma casa; sem exibição no período não há taxa. */
export function taxaDeCliques(exibicoes: number, cliques: number): number | null {
  if (exibicoes <= 0) return null;
  return Math.round((cliques / exibicoes) * 1000) / 10;
}

/** Primeiro dia do mês da data informada (AAAA-MM-DD). */
export const primeiroDiaDoMes = (dia: string) => `${dia.slice(0, 7)}-01`;
