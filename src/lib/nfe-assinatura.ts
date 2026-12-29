/**
 * Assinatura XMLDSig da NF-e (RSA-SHA1, C14N 1.0, envelopada) só com node-forge, que roda no servidor do Lovable.
 * Vale para o `infNFe` produzido por nfe-xml-emissao.ts: sem espaços entre as tags e sem elementos vazios,
 * então a forma canônica é o próprio texto com o xmlns herdado do <NFe> declarado no elemento.
 * O certificado e a senha ficam só na memória desta chamada.
 */
import forge from "node-forge";

const NS_NFE = "http://www.portalfiscal.inf.br/nfe";
const NS_DS = "http://www.w3.org/2000/09/xmldsig#";
const C14N = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";

export type ChaveEmitente = {
  chavePrivada: forge.pki.rsa.PrivateKey;
  certificadoDerBase64: string;
};

/** Abre o .pfx (base64) e devolve a chave privada e o certificado. O erro nunca cita a senha. */
export function abrirPfx(pfxBase64: string, senha: string): ChaveEmitente {
  try {
    const pfx = forge.pkcs12.pkcs12FromAsn1(
      forge.asn1.fromDer(forge.util.decode64(pfxBase64)),
      true,
      senha,
    );
    const certOid = forge.pki.oids["certBag"];
    const shroudedOid = forge.pki.oids["pkcs8ShroudedKeyBag"];
    const keyOid = forge.pki.oids["keyBag"];
    if (!certOid || !shroudedOid || !keyOid) throw new Error("oid");
    const chaves = [
      ...(pfx.getBags({ bagType: shroudedOid })[shroudedOid] ?? []),
      ...(pfx.getBags({ bagType: keyOid })[keyOid] ?? []),
    ];
    const chave = chaves.find((b) => b.key)?.key as forge.pki.rsa.PrivateKey | undefined;
    const cert = (pfx.getBags({ bagType: certOid })[certOid] ?? []).find((b) => b.cert)?.cert;
    if (!chave || !cert) throw new Error("vazio");
    return {
      chavePrivada: chave,
      certificadoDerBase64: forge.util.encode64(
        forge.asn1.toDer(forge.pki.certificateToAsn1(cert)).getBytes(),
      ),
    };
  } catch {
    throw new Error("Não foi possível abrir o certificado. Confira o arquivo e a senha.");
  }
}

const sha1Base64 = (s: string) =>
  forge.util.encode64(forge.md.sha1.create().update(forge.util.encodeUtf8(s)).digest().getBytes());

const ID_DO_ELEMENTO = {
  infNFe: /^<infNFe Id="(NFe\d{44})"/,
  infEvento: /^<infEvento Id="(ID\d{52})"/,
} as const;

/** Devolve o elemento `<Signature>` do infNFe (a referência é o Id da própria chave de acesso). */
export function assinarInfNfe(infNFe: string, emitente: ChaveEmitente): string {
  return assinarElemento(infNFe, "infNFe", emitente);
}

/** Assina um elemento com Id (NF-e ou evento), escrito já na forma canônica. */
export function assinarElemento(
  xml: string,
  tag: keyof typeof ID_DO_ELEMENTO,
  emitente: ChaveEmitente,
): string {
  const id = ID_DO_ELEMENTO[tag].exec(xml)?.[1];
  if (!id) throw new Error(`${tag} sem Id válido para assinar.`);
  const canonico = xml.replace(`<${tag} `, `<${tag} xmlns="${NS_NFE}" `);
  const interno =
    `<CanonicalizationMethod Algorithm="${C14N}"></CanonicalizationMethod>` +
    `<SignatureMethod Algorithm="${NS_DS}rsa-sha1"></SignatureMethod>` +
    `<Reference URI="#${id}"><Transforms>` +
    `<Transform Algorithm="${NS_DS}enveloped-signature"></Transform>` +
    `<Transform Algorithm="${C14N}"></Transform></Transforms>` +
    `<DigestMethod Algorithm="${NS_DS}sha1"></DigestMethod>` +
    `<DigestValue>${sha1Base64(canonico)}</DigestValue></Reference>`;
  const md = forge.md.sha1.create();
  md.update(`<SignedInfo xmlns="${NS_DS}">${interno}</SignedInfo>`, "utf8");
  const valor = forge.util.encode64(emitente.chavePrivada.sign(md));
  return (
    `<Signature xmlns="${NS_DS}"><SignedInfo>${interno}</SignedInfo>` +
    `<SignatureValue>${valor}</SignatureValue>` +
    `<KeyInfo><X509Data><X509Certificate>${emitente.certificadoDerBase64}</X509Certificate></X509Data></KeyInfo></Signature>`
  );
}
