// Ordem do envio de uma manifestação: conferir a nota, registrar, enviar e concluir. Sem rede e sem banco.

import type { ResultadoEvento } from "./manifestacao-sefaz.ts";

export async function enviarManifestacao(d: {
  /** a nota entre as recebidas daquela conta, CNPJ e ambiente; null se não houver */
  nota: () => Promise<{ cancelada: boolean } | null>;
  /** ciência pela chave: a nota ainda não chegou pela distribuição; quem recusa chave alheia é a Sefaz */
  aceitaForaDaLista?: boolean;
  /** este mesmo evento já consta registrado para a chave? */
  jaRegistrada: () => Promise<boolean>;
  /** grava como pendente (ou reaproveita a pendência do mesmo evento): se a resposta não voltar, o envio não se perde */
  registrar: () => Promise<{ id: string; jaPendente: boolean }>;
  enviar: () => Promise<ResultadoEvento>;
  concluir: (
    id: string,
    patch: {
      status: string;
      protocolo: string | null;
      mensagem: string;
      justificativa?: string | null;
      autor_id?: string;
      created_at?: string;
    },
  ) => Promise<void>;
  agora: () => Date;
  /** quem está enviando agora e com que justificativa */
  tentativa: { justificativa: string | null; autor_id: string };
}) {
  const nota = await d.nota();
  if (!nota && !d.aceitaForaDaLista)
    throw new Error("Esta chave não está entre as notas recebidas da empresa.");
  if (nota?.cancelada) throw new Error("A nota está cancelada: não cabe manifestação.");
  // a Sefaz não aceita repetir o evento; um registro novo pareceria ser a manifestação em vigor
  if (await d.jaRegistrada()) {
    throw new Error(
      "Esta manifestação já está registrada para a nota. A Sefaz não aceita repetir.",
    );
  }
  const { id, jaPendente } = await d.registrar();
  let r: ResultadoEvento;
  try {
    r = await d.enviar();
  } catch (err) {
    const falha = err as Error & { naoEnviado?: boolean };
    if (falha.naoEnviado && !jaPendente) {
      const mensagem = `Nada foi enviado à Sefaz: ${falha.message}`;
      await d.concluir(id, { status: "erro", protocolo: null, mensagem }).catch(() => undefined);
    }
    throw err;
  }
  const resultado = { status: r.status, protocolo: r.protocolo, mensagem: r.mensagem };
  let registroLocalFalhou: string | null = null;
  try {
    // 573: o que a Sefaz registrou foi o envio anterior, então autor, justificativa e data dele ficam
    const desteEnvio = r.cStat !== "573";
    await d.concluir(id, {
      ...resultado,
      ...(desteEnvio && d.tentativa),
      ...(desteEnvio && r.status === "registrado" && { created_at: d.agora().toISOString() }),
    });
  } catch (err) {
    registroLocalFalhou = err instanceof Error ? err.message : "Falha ao gravar o resultado.";
  }
  return { ...resultado, registroLocalFalhou };
}
