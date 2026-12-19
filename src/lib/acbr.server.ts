/**
 * Integração com a API fiscal ACBr (https://dev.acbr.api.br/docs/api/).
 * Autenticação OAuth 2.0 client_credentials; ambientes homologação e produção.
 */

const AUTH_URL = "https://auth.acbr.api.br/realms/ACBrAPI/protocol/openid-connect/token";

export type Ambiente = "homologacao" | "producao";

/**
 * O token emitido para a conta tem audiência do host de produção; o ambiente de
 * homologação é escolhido pelo campo tpAmb de cada nota, não por outro host.
 */
export function baseUrl(_ambiente: Ambiente): string {
  return "https://prod.acbr.api.br";
}

let cache: { token: string; expira: number } | null = null;

export async function acbrToken(): Promise<string> {
  const agora = Date.now();
  if (cache && agora < cache.expira - 30_000) return cache.token;

  const clientId = process.env["ACBR_CLIENT_ID"];
  const clientSecret = process.env["ACBR_CLIENT_SECRET"];
  if (!clientId || !clientSecret) {
    throw new Error(
      "Credenciais do emissor fiscal ausentes. Cadastre ACBR_CLIENT_ID e ACBR_CLIENT_SECRET.",
    );
  }

  const corpo = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    scope: "empresa nfe distribuicao-nfe",
  });

  const resposta = await fetch(AUTH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: corpo.toString(),
  });
  const texto = await resposta.text();
  if (!resposta.ok) {
    throw new Error(`Falha na autenticação com o emissor fiscal (${resposta.status}): ${texto}`);
  }
  const json = JSON.parse(texto) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new Error("O emissor fiscal não devolveu o token de acesso.");

  cache = { token: json.access_token, expira: agora + (json.expires_in ?? 300) * 1000 };
  return json.access_token;
}

export async function acbr<T = unknown>(
  ambiente: Ambiente,
  caminho: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  const token = await acbrToken();
  const resposta = await fetch(`${baseUrl(ambiente)}${caminho}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    ...(init?.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const texto = await resposta.text();
  let json: unknown = null;
  try {
    json = texto ? JSON.parse(texto) : null;
  } catch {
    json = { mensagem: texto };
  }
  if (!resposta.ok) {
    const erro = new Error(mensagemDeErro(json, resposta.status));
    (erro as Error & { detalhe?: unknown }).detalhe = json;
    throw erro;
  }
  return json as T;
}

/**
 * Emissor próprio (ACBrLibNFe direto na SEFAZ, pasta `emissor/`). Fica desligado sem EMISSOR_URL e EMISSOR_TOKEN.
 * EMISSOR_AMBIENTES (padrão "homologacao") diz em quais ambientes ele atende; o resto continua na ACBr API.
 */
export function emissorProprioAtivo(ambiente: Ambiente): boolean {
  if (!process.env["EMISSOR_URL"] || !process.env["EMISSOR_TOKEN"]) return false;
  const liberados = (process.env["EMISSOR_AMBIENTES"] ?? "homologacao")
    .split(",")
    .map((x) => x.trim());
  return liberados.includes(ambiente);
}

export async function emissor<T = unknown>(
  ambiente: Ambiente,
  caminho: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  const base = String(process.env["EMISSOR_URL"] ?? "").replace(/\/+$/, "");
  const token = process.env["EMISSOR_TOKEN"];
  if (!base || !token)
    throw new Error("Emissor próprio não configurado (EMISSOR_URL e EMISSOR_TOKEN).");
  const separador = caminho.includes("?") ? "&" : "?";
  const resposta = await fetch(`${base}${caminho}${separador}ambiente=${ambiente}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    ...(init?.body === undefined
      ? {}
      : { body: JSON.stringify({ ambiente, ...(init.body as object) }) }),
  });
  const texto = await resposta.text();
  let json: unknown = null;
  try {
    json = texto ? JSON.parse(texto) : null;
  } catch {
    json = { mensagem: texto };
  }
  if (!resposta.ok) {
    const erro = new Error(mensagemDeErro(json, resposta.status));
    (erro as Error & { detalhe?: unknown }).detalhe = json;
    throw erro;
  }
  return json as T;
}

/** Baixa um arquivo (PDF/XML) do emissor próprio; null quando ele não o tem. */
export async function emissorArquivo(
  ambiente: Ambiente,
  caminho: string,
): Promise<Uint8Array | null> {
  const base = String(process.env["EMISSOR_URL"] ?? "").replace(/\/+$/, "");
  const token = process.env["EMISSOR_TOKEN"];
  if (!base || !token)
    throw new Error("Emissor próprio não configurado (EMISSOR_URL e EMISSOR_TOKEN).");
  const resposta = await fetch(`${base}${caminho}?ambiente=${ambiente}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resposta.ok) return null;
  return new Uint8Array(await resposta.arrayBuffer());
}

/** Notas já emitidas seguem no motor que as emitiu; só as novas escolhem pelo ambiente. */
export function motorDaNota<T = unknown>(
  ambiente: Ambiente,
  providerDaNota: string | null | undefined,
): typeof acbr<T> {
  const proprio = providerDaNota ? providerDaNota === "emissor" : emissorProprioAtivo(ambiente);
  return (proprio ? emissor : acbr) as typeof acbr<T>;
}

export function mensagemDeErro(json: unknown, status?: number): string {
  const bruto = (json ?? {}) as Record<string, unknown>;
  // O emissor costuma devolver o erro dentro de "error": { message, errors: [...] }.
  const interno = bruto["error"];
  const obj = interno && typeof interno === "object" ? (interno as Record<string, unknown>) : bruto;
  const partes: string[] = [];
  for (const chave of ["mensagem", "message", "detail", "erro", "error_description", "title"]) {
    const valor = obj[chave];
    if (typeof valor === "string" && valor) partes.push(valor);
  }
  const lista = obj["erros"] ?? obj["errors"];
  if (Array.isArray(lista)) {
    for (const item of lista) {
      if (typeof item === "string") partes.push(item);
      else if (item && typeof item === "object") {
        const m =
          (item as Record<string, unknown>)["mensagem"] ??
          (item as Record<string, unknown>)["message"];
        if (typeof m === "string") partes.push(m);
      }
    }
    // A lista detalha cada campo; o resumo ("Validation failed: ...") só repetiria o mesmo.
    const detalhadas = partes.filter((p) => !/^validation failed/i.test(p));
    if (detalhadas.length > 0) partes.splice(0, partes.length, ...new Set(detalhadas));
  }
  if (partes.length === 0)
    partes.push(`O emissor fiscal recusou a requisição${status ? ` (${status})` : ""}.`);
  return partes.join(" · ").slice(0, 900);
}

/**
 * Código IBGE do município a partir do CEP (usado quando o cadastro não tem o código).
 * A consulta de CEP do emissor fiscal depende do plano contratado e pode ser recusada;
 * nesse caso valem as bases públicas de CEP, que trazem o mesmo código IBGE.
 */
export async function codigoMunicipioPorCep(
  ambiente: Ambiente,
  cep: string,
): Promise<{ codigo: string; municipio: string; uf: string } | null> {
  const limpo = (cep ?? "").replace(/\D/g, "");
  if (limpo.length !== 8) return null;
  const valido = (codigo: unknown) => /^\d{7}$/.test(String(codigo ?? ""));
  try {
    const resposta = await acbr<{ codigo_ibge?: string | number; municipio?: string; uf?: string }>(
      ambiente,
      `/cep/${limpo}`,
    );
    if (valido(resposta?.codigo_ibge)) {
      return {
        codigo: String(resposta.codigo_ibge),
        municipio: String(resposta.municipio ?? ""),
        uf: String(resposta.uf ?? ""),
      };
    }
  } catch {
    // segue para as bases públicas
  }
  const publica = async (url: string) => {
    const resposta = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!resposta.ok) return null;
    return (await resposta.json()) as Record<string, unknown>;
  };
  try {
    const j = await publica(`https://viacep.com.br/ws/${limpo}/json/`);
    if (j && valido(j["ibge"])) {
      return {
        codigo: String(j["ibge"]),
        municipio: String(j["localidade"] ?? ""),
        uf: String(j["uf"] ?? ""),
      };
    }
  } catch {
    // segue para a próxima base
  }
  try {
    const j = await publica(`https://brasilapi.com.br/api/cep/v2/${limpo}`);
    const ibge = (j?.["ibge"] ?? {}) as Record<string, unknown>;
    if (j && valido(ibge["city"])) {
      return {
        codigo: String(ibge["city"]),
        municipio: String(j["city"] ?? ""),
        uf: String(j["state"] ?? ""),
      };
    }
  } catch {
    // sem resposta de nenhuma base
  }
  return null;
}

export const CODIGO_UF: Record<string, number> = {
  AC: 12,
  AL: 27,
  AP: 16,
  AM: 13,
  BA: 29,
  CE: 23,
  DF: 53,
  ES: 32,
  GO: 52,
  MA: 21,
  MT: 51,
  MS: 50,
  MG: 31,
  PA: 15,
  PB: 25,
  PR: 41,
  PE: 26,
  PI: 22,
  RJ: 33,
  RN: 24,
  RS: 43,
  RO: 11,
  RR: 14,
  SC: 42,
  SP: 35,
  SE: 28,
  TO: 17,
};

/**
 * Inscrição estadual do emitente no formato aceito pela nota: só os números (2 a 14)
 * ou a palavra ISENTO. Devolve null quando o cadastro não serve para emitir.
 */
export function ieDoEmitente(valor: unknown): string | null {
  const texto = String(valor ?? "").trim();
  if (/^isent[oa]$/i.test(texto)) return "ISENTO";
  const numeros = texto.replace(/\D/g, "");
  return /^\d{2,14}$/.test(numeros) ? numeros : null;
}

export function so(valor: unknown): string {
  return String(valor ?? "").replace(/\D/g, "");
}

export function num(valor: unknown, casas = 2): number {
  const n = Number(valor ?? 0);
  if (!Number.isFinite(n)) return 0;
  return Number(n.toFixed(casas));
}
