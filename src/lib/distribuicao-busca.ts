// Regras da busca na Sefaz: quantos lotes, quando bloquear e o que fazer em caso de falha.
// Sem rede e sem banco: quem chama entrega as operações.

import type { DocumentoDist, RespostaDist } from "./distribuicao-dfe.ts";
import type { ConfigRecebidas } from "./nfe-recebidas.ts";

const MAX_LOTES = 20;
/** A Sefaz exige 1 hora de espera quando não há mais nada (ou rejeita com 656). */
const ESPERA_MS = 60 * 60 * 1000;

export type ResultadoBusca = { novos: number; bloqueadoAte: string | null; mensagem: string };

export async function rodarBusca(d: {
  reservar: () => Promise<{
    reservado: boolean;
    ultNsu: string;
    bloqueadoAte: string | null;
    nsuRecusado: string | null;
  }>;
  enviar: (ultNsu: string) => Promise<RespostaDist>;
  gravar: (docs: DocumentoDist[], ultNsu: string | null, maxNsu: string | null) => Promise<void>;
  encerrar: (
    bloqueadoAte: string | null,
    mensagem: string,
    nsuRecusado?: string | null,
  ) => Promise<void>;
  agora: () => Date;
}): Promise<ResultadoBusca> {
  const reserva = await d.reservar();
  if (!reserva.reservado) {
    return {
      novos: 0,
      bloqueadoAte: reserva.bloqueadoAte,
      mensagem: "A Sefaz só permite uma nova consulta depois do horário indicado.",
    };
  }
  let ult = reserva.ultNsu;
  let novos = 0;
  let esperar = false;
  let recusado: string | null = null;
  let mensagem = "Há mais documentos na Sefaz: busque de novo para continuar.";
  try {
    for (let lote = 0; lote < MAX_LOTES; lote++) {
      const r = await d.enviar(ult);
      if (!["137", "138", "656"].includes(r.cStat)) {
        throw new Error(`A Sefaz recusou a consulta (${r.cStat}): ${r.motivo}`);
      }
      if (r.cStat === "656") {
        esperar = true;
        mensagem = `A Sefaz pediu para esperar 1 hora: ${r.motivo}`;
        // A rejeição informa o NSU da última consulta do CNPJ, não entrega documentos. Avançar de primeira
        // pularia notas: tenta de novo do nosso; só na segunda recusa do mesmo ponto segue o NSU dela.
        if (r.ultNsu && r.ultNsu > ult) {
          if (reserva.nsuRecusado === ult) {
            await d.gravar([], r.ultNsu, r.maxNsu);
            mensagem += ` Os documentos do NSU ${Number(ult) + 1} ao ${Number(r.ultNsu)} não foram recebidos aqui: fale com a equipe Ze Tech.`;
          } else recusado = ult;
        }
        break;
      }
      // o lote é salvo junto com o avanço do NSU; a falha seguinte não perde o que já veio
      await d.gravar(r.documentos, r.ultNsu, r.maxNsu);
      novos += r.documentos.length;
      // 137 com o ultNSU ainda abaixo do maxNSU não é o fim: o trecho consultado é que não tem documento
      const haMais = !!r.ultNsu && !!r.maxNsu && r.ultNsu > ult && r.ultNsu < r.maxNsu;
      if ((r.cStat === "137" && !haMais) || r.ultNsu === r.maxNsu) {
        esperar = true;
        mensagem = novos ? `${novos} documento(s) recebido(s).` : "Nenhum documento novo na Sefaz.";
        break;
      }
      if (!r.ultNsu || r.ultNsu <= ult) break; // sem avanço: não repetir a mesma consulta
      ult = r.ultNsu;
    }
  } catch (err) {
    await d.encerrar(null, err instanceof Error ? err.message : "Falha na consulta à Sefaz.");
    throw err;
  }
  const bloqueadoAte = esperar ? new Date(d.agora().getTime() + ESPERA_MS).toISOString() : null;
  await d.encerrar(bloqueadoAte, mensagem, recusado);
  return { novos, bloqueadoAte, mensagem };
}

export type ResultadoChave = { encontrada: boolean; mensagem: string; cStat: string | null };

/** Consulta de uma nota pela chave. Não usa nem altera a numeração (NSU). */
export async function buscarPelaChave(d: {
  chave: string;
  /** falso: já foram as 20 consultas da hora */
  reservar: () => Promise<boolean>;
  enviar: () => Promise<RespostaDist>;
  gravar: (docs: DocumentoDist[]) => Promise<void>;
  /** a Sefaz recusou por excesso: nenhuma consulta do CNPJ pela próxima hora */
  pausar: () => Promise<void>;
}): Promise<ResultadoChave> {
  if (!(await d.reservar())) {
    return {
      encontrada: false,
      cStat: null,
      mensagem:
        "A Sefaz permite 20 consultas por chave a cada hora e, quando recusa por excesso, pede 1 hora de espera. Tente mais tarde.",
    };
  }
  const r = await d.enviar();
  if (r.cStat === "656") await d.pausar();
  const docs = r.documentos.filter((doc) => doc.chave === d.chave);
  if (!docs.length) {
    const mensagem = `A Sefaz não entregou a nota (${r.cStat}): ${r.motivo}`;
    return { encontrada: false, cStat: r.cStat, mensagem };
  }
  await d.gravar(docs);
  return { encontrada: true, cStat: r.cStat, mensagem: "Nota recebida da Sefaz." };
}

/**
 * Duas consultas do mesmo CNPJ disputam o NSU e levam ao bloqueio 656: antes de consultar direto na Sefaz,
 * desliga a busca e a ciência automáticas do emissor. Se não der para confirmar, a consulta não acontece.
 */
export async function desligarBuscaDoEmissor(d: {
  /** falso: o sistema não tem credenciais do emissor, então não há o que desligar */
  configurado: boolean;
  ler: () => Promise<ConfigRecebidas>;
  desligar: (config: ConfigRecebidas) => Promise<void>;
}): Promise<void> {
  if (!d.configurado) return;
  let atual: ConfigRecebidas;
  try {
    atual = await d.ler();
  } catch (err) {
    if ((err as { status?: number }).status === 404) return; // CNPJ não cadastrado no emissor
    throw err;
  }
  if (!atual.distribuicao_automatica && !atual.ciencia_automatica) return;
  await d.desligar({ ...atual, distribuicao_automatica: false, ciencia_automatica: false });
}
