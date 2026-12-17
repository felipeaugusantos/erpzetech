// Radar de legislação: lê páginas oficiais (MAPA e NF-e), descobre publicações novas e monta o chamado para a equipe.
// Só regras puras aqui (sem rede nem banco), para poderem ser testadas.

export type AreaRadar = "mapa" | "nfe";
export type FonteRadar = {
  id: string;
  area: AreaRadar;
  nome: string;
  url: string;
  leitor: "svrs" | "mapa";
};
export type ItemRadar = {
  chave: string;
  titulo: string;
  resumo: string | null;
  url: string;
  publicadoEm: string | null; // AAAA-MM-DD
};

const MAPA_LEGISLACAO =
  "https://www.gov.br/agricultura/pt-br/assuntos/insumos-agropecuarios/insumos-pecuarios/produtos-veterinarios/legislacao-1";

export const FONTES_RADAR: FonteRadar[] = [
  {
    id: "nfe-documentos",
    area: "nfe",
    nome: "Portal da NF-e (Sefaz Virtual RS) — Notas Técnicas, manuais e esquemas",
    url: "https://dfe-portal.svrs.rs.gov.br/Nfe/Documentos",
    leitor: "svrs",
  },
  {
    id: "mapa-portarias",
    area: "mapa",
    nome: "MAPA — Produtos veterinários: Portarias",
    url: `${MAPA_LEGISLACAO}/portaria`,
    leitor: "mapa",
  },
  {
    id: "mapa-instrucoes",
    area: "mapa",
    nome: "MAPA — Produtos veterinários: Instruções Normativas",
    url: `${MAPA_LEGISLACAO}/instrucoes-normativas`,
    leitor: "mapa",
  },
  {
    id: "mapa-leis-decretos",
    area: "mapa",
    nome: "MAPA — Produtos veterinários: Leis e Decretos",
    url: `${MAPA_LEGISLACAO}/lei-decretos`,
    leitor: "mapa",
  },
  {
    id: "mapa-oficios",
    area: "mapa",
    nome: "MAPA — Produtos veterinários: Memorandos e Ofícios",
    url: `${MAPA_LEGISLACAO}/memorandos-e-oficios`,
    leitor: "mapa",
  },
];

export const ROTULO_AREA: Record<AreaRadar, string> = { mapa: "MAPA", nfe: "NF-e" };

/** Quantos chamados a rotina abre por execução; o que passar disso fica pendente para a próxima. */
export const LIMITE_CHAMADOS_POR_EXECUCAO = 5;
export const LIMITE_TENTATIVAS_CHAMADO = 5;
/** Acima disso numa só leitura a página provavelmente mudou de formato: registra sem abrir chamado, para a equipe conferir. */
export const LIMITE_NOVIDADES_POR_FONTE = 10;
export const AVISO_MUITAS_NOVIDADES =
  "Muitas publicações apareceram de uma vez nesta fonte. Confira a página antes de abrir os chamados.";

const ENTIDADES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ordm: "º",
  ordf: "ª",
  deg: "°",
  ndash: "–",
  mdash: "—",
};

/** Texto visível de um trecho de HTML: sem marcações, entidades decodificadas e espaços unidos. */
export function textoDoHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (tudo: string, nome: string) => ENTIDADES[nome.toLowerCase()] ?? tudo)
    .replace(/\s+/g, " ")
    .trim();
}

/** Chave estável de um título: minúsculas, sem acento e sem pontuação. */
export function chaveDoTitulo(titulo: string): string {
  return titulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const MESES: Record<string, string> = {
  janeiro: "01",
  fevereiro: "02",
  marco: "03",
  abril: "04",
  maio: "05",
  junho: "06",
  julho: "07",
  agosto: "08",
  setembro: "09",
  outubro: "10",
  novembro: "11",
  dezembro: "12",
};

/** Data escrita no título da norma ("de 23 de setembro de 2025" ou "23/09/2025"); nula quando não há. */
export function dataDoTitulo(titulo: string): string | null {
  const barra = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(titulo);
  if (barra) return `${barra[3]}-${barra[2]!.padStart(2, "0")}-${barra[1]!.padStart(2, "0")}`;
  const extenso = /\b(\d{1,2})[ºo°]?\s+de\s+([a-z]+)\s+de\s+(\d{4})\b/.exec(
    titulo
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase(),
  );
  const mes = extenso ? MESES[extenso[2]!] : undefined;
  return extenso && mes ? `${extenso[3]}-${mes}-${extenso[1]!.padStart(2, "0")}` : null;
}

const cortar = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

/** Documentos da página "Documentos" do portal da NF-e (SVRS): cada versão de arquivo é uma publicação. */
export function lerDocumentosNfe(html: string, paginaUrl: string): ItemRadar[] {
  const itens = new Map<string, ItemRadar>();
  for (const bloco of html.split(/<article\b/i).slice(1)) {
    const artigo = bloco.split(/<\/article>/i)[0] ?? "";
    const arq =
      /download_arquivo_estatico\('([^']+)',\s*(\d+),\s*'([^']+)'\)[^>]*>([\s\S]*?)<\/a>/i.exec(
        artigo,
      );
    if (!arq) continue;
    const [, sistema, tipo, nome, rotulo] = arq as unknown as [
      string,
      string,
      string,
      string,
      string,
    ];
    const titulo = textoDoHtml(rotulo);
    if (!titulo) continue;
    const data = /(\d{2})\/(\d{2})\/(\d{4})/.exec(artigo.split(/<\/time>/i)[0] ?? "");
    const resumo = textoDoHtml(artigo.split(/<\/header>/i)[1] ?? "");
    const origem = new URL(paginaUrl).origin;
    const chave = `${tipo}:${nome.trim().toLowerCase()}`;
    if (itens.has(chave)) continue;
    itens.set(chave, {
      chave,
      titulo: cortar(titulo, 300),
      resumo: resumo ? cortar(resumo, 1500) : null,
      url: `${origem}/${sistema}/DownloadArquivoEstatico/?sistema=${sistema}&tipoArquivo=${tipo}&nomeArquivo=${encodeURIComponent(nome)}`,
      publicadoEm: data ? `${data[3]}-${data[2]}-${data[1]}` : null,
    });
  }
  return [...itens.values()];
}

const NORMA =
  /^(lei|decreto|portaria|instru[cç][aã]o|nota t[eé]cnica|of[ií]cio|memorando|ato|resolu[cç][aã]o|medida provis[oó]ria)\b/i;

/** Normas listadas numa página de legislação do MAPA: links cujo texto começa pelo tipo da norma e traz número. */
export function lerNormasMapa(html: string, paginaUrl: string): ItemRadar[] {
  const itens = new Map<string, ItemRadar>();
  const ancora =
    /<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]{0,900}?)(?=<a\b|<\/p>|<\/li>|<\/div>|$)/gi;
  for (const m of html.matchAll(ancora)) {
    const titulo = textoDoHtml(m[2] ?? "");
    if (!NORMA.test(titulo) || !/\d/.test(titulo)) continue;
    const chave = chaveDoTitulo(titulo);
    if (!chave || itens.has(chave)) continue;
    let url: string;
    try {
      url = new URL(textoDoHtml(m[1] ?? ""), paginaUrl).toString();
    } catch {
      continue;
    }
    if (!/^https?:/.test(url)) continue;
    const resumo = textoDoHtml(m[3] ?? "")
      .replace(/^[\s\-–—\\:.]+/, "")
      .trim();
    itens.set(chave, {
      chave: cortar(chave, 300),
      titulo: cortar(titulo, 300),
      resumo: resumo ? cortar(resumo, 1500) : null,
      url,
      publicadoEm: dataDoTitulo(titulo),
    });
  }
  return [...itens.values()];
}

export function lerFonte(fonte: FonteRadar, html: string): ItemRadar[] {
  return fonte.leitor === "svrs"
    ? lerDocumentosNfe(html, fonte.url)
    : lerNormasMapa(html, fonte.url);
}

/**
 * Separa o que a leitura trouxe: na primeira leitura de uma fonte tudo vira base (o que já existia antes do radar,
 * sem chamado); depois disso, só o que ainda não foi registrado é novidade.
 */
export function separarNovidades(
  lidos: ItemRadar[],
  chavesConhecidas: ReadonlySet<string>,
  fonteJaLida: boolean,
): { base: ItemRadar[]; novos: ItemRadar[] } {
  const ineditos = lidos.filter((i) => !chavesConhecidas.has(i.chave));
  return fonteJaLida ? { base: [], novos: ineditos } : { base: ineditos, novos: [] };
}

export type ChamadoRadar = { subject: string; description: string; priority: "normal" };

/** Texto do chamado aberto para a equipe técnica: só o que a fonte oficial publicou, sem interpretação. */
export function montarChamadoRadar(
  item: Pick<ItemRadar, "titulo" | "resumo" | "url" | "publicadoEm">,
  fonte: Pick<FonteRadar, "area" | "nome" | "url">,
): ChamadoRadar {
  const data = item.publicadoEm ? item.publicadoEm.split("-").reverse().join("/") : null;
  const linhas = [
    "Chamado aberto automaticamente pelo radar de legislação do ERP.",
    "",
    `Publicação: ${item.titulo}`,
    data ? `Data: ${data}` : null,
    `Fonte: ${fonte.nome}`,
    `Documento: ${item.url}`,
    `Página consultada: ${fonte.url}`,
    "",
    item.resumo ? `Resumo publicado pela fonte: ${item.resumo}` : "A fonte não publicou resumo.",
    "",
    "O que fazer: ler o documento oficial e avaliar se exige alteração no sistema e até quando. O radar só avisa que a publicação apareceu; ele não interpreta a norma nem informa a data de vigência.",
  ];
  return {
    subject: cortar(`[Radar ${ROTULO_AREA[fonte.area]}] ${item.titulo}`, 200),
    description: linhas.filter((l) => l !== null).join("\n"),
    priority: "normal",
  };
}

// ============ avisos à equipe (WhatsApp e e-mail) ============

/** Quantas publicações cabem em um aviso; o restante sai no aviso seguinte. */
export const LIMITE_ITENS_POR_AVISO = 10;
/** Publicação sem aviso há mais dias que isto não é mais avisada (evita disparo atrasado e repetição sem fim). */
export const DIAS_PARA_AVISAR = 7;
export const LIMITE_TELEFONES_AVISO = 10;

/** Número de WhatsApp com DDI (só dígitos). Aceita o número brasileiro com DDD e acrescenta o 55. */
export function telefoneDeAviso(bruto: string): string | null {
  const d = bruto.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) return d;
  return null;
}

/** Lê a lista digitada (um número por linha, vírgula ou ponto e vírgula), sem repetir. */
export function lerTelefonesDeAviso(texto: string): { validos: string[]; invalidos: string[] } {
  const validos = new Set<string>();
  const invalidos: string[] = [];
  for (const parte of texto.split(/[\n,;]+/)) {
    const p = parte.trim();
    if (!p) continue;
    const n = telefoneDeAviso(p);
    if (n) validos.add(n);
    else invalidos.push(p);
  }
  return { validos: [...validos], invalidos };
}

export type ItemAviso = {
  titulo: string;
  url: string;
  area: string;
  situacao: string;
  chamadoNumero: string | null;
};

/** Texto do aviso à equipe: a publicação, o link oficial e o chamado (ou a falta dele). Sem interpretação da norma. */
export function montarAvisoRadar(itens: ItemAviso[]): { assunto: string; texto: string } {
  const n = itens.length;
  const assunto =
    n === 1
      ? `Radar de legislação: 1 publicação nova (${ROTULO_AREA[itens[0]!.area as AreaRadar] ?? itens[0]!.area})`
      : `Radar de legislação: ${n} publicações novas`;
  const blocos = itens.map((i, k) => {
    const chamado =
      i.situacao === "chamado_aberto"
        ? i.chamadoNumero
          ? `Chamado nº ${i.chamadoNumero} aberto na central.`
          : "Chamado aberto na central."
        : "ATENÇÃO: o chamado não abriu na central. Abra pela tela Radar de legislação.";
    return [
      `${k + 1}. [${ROTULO_AREA[i.area as AreaRadar] ?? i.area}] ${i.titulo}`,
      i.url,
      chamado,
    ].join("\n");
  });
  const texto = [
    "Radar de legislação — ERP Ze Tech",
    n === 1 ? "1 publicação oficial nova:" : `${n} publicações oficiais novas:`,
    "",
    blocos.join("\n\n"),
    "",
    "O radar só avisa que a publicação apareceu. Leia o documento oficial para avaliar o que muda no sistema.",
  ].join("\n");
  return { assunto, texto };
}
