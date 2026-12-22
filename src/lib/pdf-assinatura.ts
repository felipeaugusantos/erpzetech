// Confere de verdade a assinatura digital de um PDF (gov.br ou certificado ICP-Brasil):
//   1. a assinatura cobre o arquivo inteiro (nada foi acrescentado ou trocado depois de assinar);
//   2. o resumo do arquivo e a assinatura conferem com o certificado de quem assinou;
//   3. esse certificado sobe, elo a elo, até uma raiz oficial (ICP-Brasil ou Governo Federal).
// Marcas de assinatura sem a conta bater são recusadas. Não consulta revogação do certificado
// (isso continua em validar.iti.gov.br) e não lê assinaturas de curva elíptica nem RSA-PSS:
// o que não consegue conferir é recusado, nunca aceito.
import forge from "node-forge";

import { RAIZES_CONFIAVEIS } from "./assinatura-raizes.ts";

export type MotivoRecusa = "sem_assinatura" | "alterado" | "nao_confiavel" | "nao_suportada";
export type ConferenciaAssinatura =
  | { assinado: true; assinante: string; emissor: string }
  | { assinado: false; motivo: MotivoRecusa };

const FAIXA = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
const OID_RESUMO = "1.2.840.113549.1.9.4";
const OID_HORA = "1.2.840.113549.1.9.5";
const OID_DADOS_ASSINADOS = "1.2.840.113549.1.7.2";
const RESUMOS: Record<string, { web: string; forge: "sha256" | "sha384" | "sha512" }> = {
  "2.16.840.1.101.3.4.2.1": { web: "SHA-256", forge: "sha256" },
  "2.16.840.1.101.3.4.2.2": { web: "SHA-384", forge: "sha384" },
  "2.16.840.1.101.3.4.2.3": { web: "SHA-512", forge: "sha512" },
};
// RSA com PKCS#1 v1.5 (rsaEncryption e shaNNNWithRSAEncryption)
const ASSINATURAS_RSA = new Set([
  "1.2.840.113549.1.1.1",
  "1.2.840.113549.1.1.11",
  "1.2.840.113549.1.1.12",
  "1.2.840.113549.1.1.13",
]);
const ORDEM: Record<MotivoRecusa, number> = {
  sem_assinatura: 0,
  nao_suportada: 1,
  alterado: 2,
  nao_confiavel: 3,
};

const recusa = (motivo: MotivoRecusa): ConferenciaAssinatura => ({ assinado: false, motivo });

function paraTexto(bytes: Uint8Array): string {
  let texto = "";
  const passo = 0x8000;
  for (let i = 0; i < bytes.length; i += passo)
    texto += String.fromCharCode(...bytes.subarray(i, i + passo));
  return texto;
}

function hexParaBinario(hex: string): string {
  const limpo = hex.replace(/\s+/g, "");
  return forge.util.hexToBytes(limpo.length % 2 ? limpo + "0" : limpo);
}

type No = forge.asn1.Asn1;
const filhos = (n: No | undefined): No[] => (n && Array.isArray(n.value) ? (n.value as No[]) : []);

function nomeDe(campos: { getField: (s: string) => { value?: unknown } | null }): string {
  const v = campos.getField("CN")?.value ?? campos.getField("O")?.value;
  return typeof v === "string" ? v.slice(0, 200) : "";
}

function horaAssinada(atributos: No[]): Date | null {
  for (const a of atributos) {
    const [oid, valores] = filhos(a);
    if (!oid || forge.asn1.derToOid(oid.value as string) !== OID_HORA) continue;
    const v = filhos(valores)[0];
    if (!v || typeof v.value !== "string") return null;
    return v.type === forge.asn1.Type.UTCTIME
      ? forge.asn1.utcTimeToDate(v.value)
      : forge.asn1.generalizedTimeToDate(v.value);
  }
  return null;
}

async function conferirFaixa(
  bytes: Uint8Array,
  texto: string,
  b: number,
  c: number,
  raizes: forge.pki.CAStore,
  agora: Date,
): Promise<ConferenciaAssinatura> {
  const { asn1, pki } = forge;
  let raiz: No;
  try {
    // o espaço da assinatura vem preenchido com zeros depois do conteúdo: lê só a primeira estrutura
    const lerDer = asn1.fromDer as unknown as (
      b: forge.util.ByteBuffer,
      o: { strict: boolean; parseAllBytes: boolean },
    ) => No;
    raiz = lerDer(forge.util.createBuffer(hexParaBinario(texto.slice(b + 1, c - 1))), {
      strict: true,
      parseAllBytes: false,
    });
  } catch {
    return recusa("sem_assinatura");
  }
  const [tipo, envelope] = filhos(raiz);
  if (!tipo || asn1.derToOid(tipo.value as string) !== OID_DADOS_ASSINADOS)
    return recusa("nao_suportada");
  const partes = filhos(filhos(envelope)[0]);
  const blocoCertificados = partes.find(
    (p) => p.tagClass === asn1.Class.CONTEXT_SPECIFIC && p.type === 0,
  );
  const assinantes = filhos(partes[partes.length - 1]);
  if (assinantes.length !== 1) return recusa("nao_suportada");

  const certificados: forge.pki.Certificate[] = [];
  for (const n of filhos(blocoCertificados)) {
    try {
      certificados.push(pki.certificateFromAsn1(n));
    } catch {
      // certificado que esta conferência não lê (curva elíptica): fica fora da cadeia
    }
  }

  // SignerInfo: versão, quem assinou, resumo, [0] atributos assinados, algoritmo, assinatura
  const campos = filhos(assinantes[0]);
  const posicao = campos.findIndex(
    (p) => p.tagClass === asn1.Class.CONTEXT_SPECIFIC && p.type === 0 && p.constructed,
  );
  if (posicao !== 3) return recusa("nao_suportada");
  const atributos = filhos(campos[3]);
  const oidResumo = filhos(campos[2])[0]?.value;
  const oidAssinatura = filhos(campos[4])[0]?.value;
  const assinatura = campos[5]?.value;
  const serieLida = filhos(campos[1])[1]?.value;
  if (
    typeof oidResumo !== "string" ||
    typeof oidAssinatura !== "string" ||
    typeof assinatura !== "string" ||
    typeof serieLida !== "string" ||
    !atributos.length
  )
    return recusa("nao_suportada");
  const resumo = RESUMOS[asn1.derToOid(oidResumo)];
  if (!resumo || !ASSINATURAS_RSA.has(asn1.derToOid(oidAssinatura))) return recusa("nao_suportada");

  // 1) o resumo gravado nos atributos assinados é o do arquivo (tudo, menos o espaço da assinatura)
  const assinados = new Uint8Array(b + (bytes.length - c));
  assinados.set(bytes.subarray(0, b), 0);
  assinados.set(bytes.subarray(c), b);
  const calculado = forge.util.binary.raw.encode(
    new Uint8Array(await crypto.subtle.digest(resumo.web, assinados)),
  );
  const gravado = atributos
    .map((a) => filhos(a))
    .find(([oid]) => oid && asn1.derToOid(oid.value as string) === OID_RESUMO);
  const valorGravado = filhos(gravado?.[1])[0]?.value;
  if (typeof valorGravado !== "string" || valorGravado !== calculado) return recusa("alterado");

  // 2) a assinatura confere com a chave do certificado indicado como assinante
  const md = forge.md[resumo.forge].create();
  md.update(
    asn1.toDer(asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, atributos)).getBytes(),
  );
  const serie = forge.util.bytesToHex(serieLida).replace(/^(00)+/, "");
  const assinante = certificados.find((cert) => {
    if (cert.serialNumber.replace(/^(00)+/, "").toLowerCase() !== serie.toLowerCase()) return false;
    try {
      return (cert.publicKey as forge.pki.rsa.PublicKey).verify(md.digest().getBytes(), assinatura);
    } catch {
      return false;
    }
  });
  if (!assinante) return recusa(certificados.length ? "alterado" : "nao_suportada");

  // 3) o certificado sobe até uma raiz oficial e valia na hora da assinatura
  const quando = horaAssinada(atributos) ?? agora;
  if (quando.getTime() > agora.getTime() + 10 * 60_000) return recusa("nao_confiavel");
  const cadeia = [assinante];
  for (let i = 0; i < 6; i++) {
    const atual = cadeia[cadeia.length - 1]!;
    if (raizes.getIssuer(atual)) break;
    const pai = certificados.find((c2) => !cadeia.includes(c2) && atual.isIssuer(c2));
    if (!pai) return recusa("nao_confiavel");
    cadeia.push(pai);
  }
  try {
    if (!pki.verifyCertificateChain(raizes, cadeia, { validityCheckDate: quando }))
      return recusa("nao_confiavel");
  } catch {
    return recusa("nao_confiavel");
  }
  const emissor = cadeia[cadeia.length - 1]!;
  return {
    assinado: true,
    assinante: nomeDe(assinante.subject),
    emissor: nomeDe(emissor.issuer),
  };
}

/**
 * Confere a assinatura digital do PDF. `raizes` e `agora` existem para os testes; em uso normal valem
 * as raízes oficiais e a hora atual.
 */
export async function conferirAssinaturaPdf(
  bytes: Uint8Array,
  opcoes: { raizes?: readonly string[]; agora?: Date } = {},
): Promise<ConferenciaAssinatura> {
  if (bytes.length < 1024) return recusa("sem_assinatura");
  const texto = paraTexto(bytes);
  if (!texto.slice(0, 1024).includes("%PDF-")) return recusa("sem_assinatura");
  const raizes = forge.pki.createCaStore([...(opcoes.raizes ?? RAIZES_CONFIAVEIS)]);
  const agora = opcoes.agora ?? new Date();

  let pior: ConferenciaAssinatura = recusa("sem_assinatura");
  let vistas = 0;
  for (const m of texto.matchAll(FAIXA)) {
    if (++vistas > 16) break;
    const [a, b, c, d] = [m[1], m[2], m[3], m[4]].map(Number) as [number, number, number, number];
    const naAssinatura = m.index >= b && m.index < c;
    const inteiro = a === 0 && b > 0 && c > b + 2 && c + d === bytes.length;
    // só vale a assinatura que cobre o arquivo até o fim: conteúdo acrescentado depois não foi assinado
    if (!inteiro || naAssinatura || texto[b] !== "<" || texto[c - 1] !== ">") {
      if (ORDEM[pior.assinado ? "sem_assinatura" : pior.motivo] < ORDEM.alterado)
        pior = recusa("alterado");
      continue;
    }
    if (!/^[0-9A-Fa-f\s]{128,}$/.test(texto.slice(b + 1, c - 1))) continue;
    let r: ConferenciaAssinatura;
    try {
      r = await conferirFaixa(bytes, texto, b, c, raizes, agora);
    } catch {
      r = recusa("nao_suportada");
    }
    if (r.assinado) return r;
    if (!pior.assinado && ORDEM[r.motivo] > ORDEM[pior.motivo]) pior = r;
  }
  return pior;
}
