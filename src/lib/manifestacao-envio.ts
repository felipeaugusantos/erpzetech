// Ordem do envio de uma manifestação: conferir a nota, registrar, enviar e concluir. Sem rede e sem banco.

import type { ResultadoEvento } from "./manifestacao-sefaz.ts";

export async function enviarManifestacao(d: {
  /** a nota entre as recebidas daquela conta, CNPJ e ambiente; null se não houver */
  nota: () => Promise<{ cancelada: boolean } | null>;
  /** grava como pendente e devolve o id: se a resposta não voltar, o envio não se perde */
  registrar: () => Promise<string>;
  enviar: () => Promise<ResultadoEvento>;
  concluir: (
    id: string,
    patch: { status: string; protocolo: string | null; mensagem: string },
  ) => Promise<void>;
}) {
  const nota = await d.nota();
  if (!nota) throw new Error("Esta chave não está entre as notas recebidas da empresa.");
  if (nota.cancelada) throw new Error("A nota está cancelada: não cabe manifestação.");
  const id = await d.registrar();
  const r = await d.enviar();
  const patch = { status: r.status, protocolo: r.protocolo, mensagem: r.mensagem };
  let registroLocalFalhou: string | null = null;
  try {
    await d.concluir(id, patch);
  } catch (err) {
    registroLocalFalhou = err instanceof Error ? err.message : "Falha ao gravar o resultado.";
  }
  return { ...patch, registroLocalFalhou };
}
