import forge from "node-forge";
import { validarArquivoCertificado } from "./certificado-digital.ts";

function cnpjDoCertificado(cert: forge.pki.Certificate): string | null {
  const san = cert.getExtension("subjectAltName");
  if (!san || typeof san !== "object" || !("value" in san) || typeof san.value !== "string")
    return null;
  const raiz = forge.asn1.fromDer(san.value);
  function visitar(no: forge.asn1.Asn1): string | null {
    if (!Array.isArray(no.value)) return null;
    const oid = no.value[0];
    if (
      oid?.type === forge.asn1.Type.OID &&
      typeof oid.value === "string" &&
      forge.asn1.derToOid(oid.value) === "2.16.76.1.3.3"
    ) {
      const textos: string[] = [];
      function coletar(n: forge.asn1.Asn1) {
        if (typeof n.value === "string") textos.push(n.value);
        else if (Array.isArray(n.value)) n.value.forEach(coletar);
      }
      no.value.slice(1).forEach(coletar);
      return textos.find((v) => /^\d{14}$/.test(v)) ?? null;
    }
    for (const filho of no.value) {
      const resultado = visitar(filho);
      if (resultado) return resultado;
    }
    return null;
  }
  return visitar(raiz);
}

export function conferirCertificado(
  nome: string,
  arquivo: string,
  senha: string,
  cnpj: string,
  agora = new Date(),
) {
  const bytes = forge.util.decode64(arquivo);
  validarArquivoCertificado(nome, bytes.length);
  let pfx: forge.pkcs12.Pkcs12Pfx;
  try {
    pfx = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(bytes), true, senha);
  } catch {
    throw new Error("Não foi possível abrir o certificado. Confira o arquivo e a senha.");
  }
  const certOid = forge.pki.oids["certBag"];
  const keyOid = forge.pki.oids["pkcs8ShroudedKeyBag"];
  const plainKeyOid = forge.pki.oids["keyBag"];
  if (!certOid || !keyOid || !plainKeyOid) throw new Error("Formato de certificado não suportado.");
  const certificados = pfx.getBags({ bagType: certOid })[certOid] ?? [];
  const chaves = [
    ...(pfx.getBags({ bagType: keyOid })[keyOid] ?? []),
    ...(pfx.getBags({ bagType: plainKeyOid })[plainKeyOid] ?? []),
  ];
  const cert = certificados.map((bag) => bag.cert).find((c) => c && cnpjDoCertificado(c) === cnpj);
  if (!cert) throw new Error("O CNPJ do certificado não corresponde ao da empresa emitente.");
  const chave = chaves.find((bag) => {
    const key = bag.key as forge.pki.rsa.PrivateKey | undefined;
    const pub = cert.publicKey as forge.pki.rsa.PublicKey;
    return key?.n && pub.n && key.n.equals(pub.n) && key.e.equals(pub.e);
  });
  if (!chave) throw new Error("O arquivo não contém a chave privada do certificado da empresa.");
  if (cert.validity.notAfter <= agora) throw new Error("O certificado está vencido.");
  if (cert.validity.notBefore > agora) throw new Error("O certificado ainda não está válido.");
  return {
    titular: String(cert.subject.getField("CN")?.value ?? cnpj),
    validade: cert.validity.notAfter.toISOString().slice(0, 10),
  };
}
