/**
 * Cliente do serviço de envio à Sefaz (servicos/sefaz-relay). O Cloudflare do Lovable não apresenta certificado
 * de cliente (TLS mútuo), então o XML já assinado segue para esse serviço, que fala com a Sefaz.
 * O .pfx e a senha só viajam neste pedido: nunca entram em log, mensagem de erro ou resposta.
 */
export type ServicoSefaz =
  | "status"
  | "autorizacao"
  | "retautorizacao"
  | "consulta"
  | "evento"
  | "inutilizacao"
  /** Só no Ambiente Nacional: enviar com uf "AN". */
  | "distribuicao";

export type RespostaSefaz = {
  httpStatus: number;
  cStat: string | null;
  xMotivo: string | null;
  corpo: string;
};

/** Recusas do próprio serviço: ele não chegou a falar com a Sefaz. */
const RECUSAS_SEM_ENVIO = [400, 401, 404, 413, 422, 429];

const semEnvio = (mensagem: string) => Object.assign(new Error(mensagem), { naoEnviado: true });

export async function enviarSefaz(p: {
  uf: string;
  ambiente: "homologacao" | "producao";
  servico: ServicoSefaz;
  /** Mensagem do serviço (ex.: <enviNFe>…</enviNFe>), já assinada quando o serviço exige. */
  xml: string;
  pfxBase64: string;
  senha: string;
}): Promise<RespostaSefaz> {
  const url = process.env["SEFAZ_RELAY_URL"];
  const token = process.env["SEFAZ_RELAY_TOKEN"];
  if (!url || !token) {
    throw semEnvio(
      "O serviço de envio à Sefaz não está configurado (SEFAZ_RELAY_URL e SEFAZ_RELAY_TOKEN).",
    );
  }
  let resposta: Response;
  try {
    resposta = await fetch(`${url.replace(/\/+$/, "")}/v1/sefaz`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        uf: p.uf,
        ambiente: p.ambiente,
        servico: p.servico,
        xml: p.xml,
        pfx: p.pfxBase64,
        senha: p.senha,
      }),
      signal: AbortSignal.timeout(40_000),
    });
  } catch {
    throw new Error("Não foi possível falar com o serviço de envio à Sefaz.");
  }
  const json = (await resposta.json().catch(() => null)) as
    (Partial<RespostaSefaz> & { erro?: string }) | null;
  if (!resposta.ok) {
    const mensagem =
      json?.erro ?? `O serviço de envio à Sefaz recusou o pedido (${resposta.status}).`;
    throw RECUSAS_SEM_ENVIO.includes(resposta.status) ? semEnvio(mensagem) : new Error(mensagem);
  }
  return {
    httpStatus: json?.httpStatus ?? 0,
    cStat: json?.cStat ?? null,
    xMotivo: json?.xMotivo ?? null,
    corpo: json?.corpo ?? "",
  };
}
