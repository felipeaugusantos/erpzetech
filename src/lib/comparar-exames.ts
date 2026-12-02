import type { ExameClinico, ResultadoExame } from "./exames.ts";

type ExameComparavel = Pick<
  ExameClinico,
  "id" | "nome" | "tipo" | "data_coleta" | "situacao" | "resultados"
>;
export function datasDosExames(exames: readonly ExameComparavel[]) {
  return [
    ...new Set(exames.filter((e) => e.situacao !== "cancelado").map((e) => e.data_coleta)),
  ].sort();
}

/** Align only equivalent saved fields; retain all duplicates rather than choosing a result. */
export function compararExames(
  exames: readonly ExameComparavel[],
  esquerda: string,
  direita: string,
) {
  const linhas = new Map<
    string,
    {
      chave: string;
      exame: string;
      campo: string;
      unidade: string | null;
      esquerda: { exameId: string; resultado: ResultadoExame }[];
      direita: { exameId: string; resultado: ResultadoExame }[];
    }
  >();
  for (const e of exames) {
    if (e.situacao === "cancelado" || (e.data_coleta !== esquerda && e.data_coleta !== direita))
      continue;
    for (const r of e.resultados) {
      const chave = JSON.stringify([
        e.tipo,
        e.nome.trim().toLowerCase(),
        r.grupo?.trim().toLowerCase() ?? "",
        r.nome.trim().toLowerCase(),
        r.unidade?.trim() ?? "",
        r.forma,
      ]);
      const linha = linhas.get(chave) ?? {
        chave,
        exame: e.nome,
        campo: r.nome,
        unidade: r.unidade,
        esquerda: [],
        direita: [],
      };
      if (e.data_coleta === esquerda) linha.esquerda.push({ exameId: e.id, resultado: r });
      if (e.data_coleta === direita) linha.direita.push({ exameId: e.id, resultado: r });
      linhas.set(chave, linha);
    }
  }
  return [...linhas.values()].sort(
    (a, b) => a.exame.localeCompare(b.exame, "pt-BR") || a.campo.localeCompare(b.campo, "pt-BR"),
  );
}
