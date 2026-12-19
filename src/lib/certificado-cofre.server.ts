/**
 * Cofre do certificado A1: o .pfx e a senha só existem em texto aberto na memória do servidor, durante a chamada.
 * No banco (tabela fiscal_certificados, só service_role) ficam cifrados com AES-256-GCM (WebCrypto, roda no Lovable).
 *
 *  - A chave vem do segredo CERTIFICADO_CHAVE_V<n> (32 bytes em base64), nunca do banco nem do código.
 *  - CERTIFICADO_CHAVE_ATUAL (padrão 1) diz qual versão cifra; as antigas continuam abrindo o que já foi gravado,
 *    então dá para trocar a chave sem perder certificados (rotação).
 *  - Cada valor é amarrado à empresa e ao campo (dados autenticados adicionais): uma linha copiada para outra
 *    empresa, ou a senha no lugar do .pfx, não abre.
 *  - Formato gravado: v<versão>.<iv em base64>.<texto cifrado + etiqueta em base64>.
 */

export class CofreNaoConfigurado extends Error {}

const enc = new TextEncoder();
const dec = new TextDecoder();

export type Chaves = { atual: number; chaves: Record<number, Uint8Array> };

/** Lê as chaves do ambiente. Sem a chave não há como cifrar: nunca grava em texto aberto. */
export function chavesDoAmbiente(env: Record<string, string | undefined> = process.env): Chaves {
  const chaves: Record<number, Uint8Array> = {};
  for (const [nome, valor] of Object.entries(env)) {
    const m = /^CERTIFICADO_CHAVE_V(\d{1,3})$/.exec(nome);
    if (!m || !valor) continue;
    const bytes = base64ParaBytes(valor.trim());
    if (bytes.length !== 32) {
      throw new CofreNaoConfigurado(`A chave ${nome} deve ter 32 bytes em base64.`);
    }
    chaves[Number(m[1])] = bytes;
  }
  const atual = Number(env["CERTIFICADO_CHAVE_ATUAL"] ?? 1);
  if (!chaves[atual]) {
    throw new CofreNaoConfigurado(
      "A proteção do certificado digital ainda não está configurada (CERTIFICADO_CHAVE_V1).",
    );
  }
  return { atual, chaves };
}

function base64ParaBytes(s: string): Uint8Array {
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesParaBase64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

const importar = (bytes: Uint8Array, uso: KeyUsage) =>
  crypto.subtle.importKey("raw", bytes as BufferSource, "AES-GCM", false, [uso]);

export type Escopo = { tenantId: string; fiscalConfigId: string; campo: "pfx" | "senha" };
const aad = (e: Escopo) => enc.encode(`ezra-cert|${e.tenantId}|${e.fiscalConfigId}|${e.campo}`);

export async function cifrar(valor: string, escopo: Escopo, k: Chaves): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const chave = await importar(k.chaves[k.atual]!, "encrypt");
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv as BufferSource, additionalData: aad(escopo) as BufferSource },
      chave,
      enc.encode(valor),
    ),
  );
  return `v${k.atual}.${bytesParaBase64(iv)}.${bytesParaBase64(ct)}`;
}

export async function decifrar(texto: string, escopo: Escopo, k: Chaves): Promise<string> {
  const m = /^v(\d+)\.([A-Za-z0-9+/=]+)\.([A-Za-z0-9+/=]+)$/.exec(texto);
  const bytes = m ? k.chaves[Number(m[1])] : undefined;
  if (!m || !bytes) throw new Error("Não foi possível abrir o certificado guardado.");
  try {
    const chave = await importar(bytes, "decrypt");
    const aberto = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: base64ParaBytes(m[2]!) as BufferSource,
        additionalData: aad(escopo) as BufferSource,
      },
      chave,
      base64ParaBytes(m[3]!) as BufferSource,
    );
    return dec.decode(aberto);
  } catch {
    // Chave errada, dado adulterado ou linha de outra empresa: a mesma resposta, sem detalhe.
    throw new Error("Não foi possível abrir o certificado guardado.");
  }
}

export type CertificadoCifrado = {
  pfx_cifrado: string;
  senha_cifrada: string;
  chave_versao: number;
};

export async function cifrarCertificado(
  p: { tenantId: string; fiscalConfigId: string; pfxBase64: string; senha: string },
  k: Chaves = chavesDoAmbiente(),
): Promise<CertificadoCifrado> {
  const base = { tenantId: p.tenantId, fiscalConfigId: p.fiscalConfigId };
  return {
    pfx_cifrado: await cifrar(p.pfxBase64, { ...base, campo: "pfx" }, k),
    senha_cifrada: await cifrar(p.senha, { ...base, campo: "senha" }, k),
    chave_versao: k.atual,
  };
}

export async function decifrarCertificado(
  p: { tenantId: string; fiscalConfigId: string; pfx_cifrado: string; senha_cifrada: string },
  k: Chaves = chavesDoAmbiente(),
): Promise<{ pfxBase64: string; senha: string }> {
  const base = { tenantId: p.tenantId, fiscalConfigId: p.fiscalConfigId };
  return {
    pfxBase64: await decifrar(p.pfx_cifrado, { ...base, campo: "pfx" }, k),
    senha: await decifrar(p.senha_cifrada, { ...base, campo: "senha" }, k),
  };
}

/**
 * Para a emissão: abre o certificado guardado da empresa. Só o servidor chama isto (não é função exposta à tela),
 * e quem chama já conferiu que a configuração fiscal pertence ao tenant do usuário.
 */
export async function carregarCertificadoDaEmpresa(tenantId: string, fiscalConfigId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("fiscal_certificados" as never)
    .select("pfx_cifrado, senha_cifrada")
    .eq("tenant_id", tenantId)
    .eq("fiscal_config_id", fiscalConfigId)
    .maybeSingle();
  const linha = data as { pfx_cifrado: string; senha_cifrada: string } | null;
  if (error || !linha) {
    throw new Error("Esta empresa não tem certificado digital guardado. Importe o certificado A1.");
  }
  return decifrarCertificado({ tenantId, fiscalConfigId, ...linha });
}
