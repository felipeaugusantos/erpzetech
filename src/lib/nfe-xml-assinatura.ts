/**
 * Conferência da assinatura (XMLDSig) de uma NF-e recebida, só com node-forge: roda no navegador e no servidor.
 * Confere que o conteúdo assinado não mudou, que a assinatura bate com o certificado que veio no XML e que
 * esse certificado é do emitente. NÃO confere a cadeia do certificado até a ICP-Brasil (o XML não traz os
 * certificados intermediários) nem revogação: isso continua sendo a consulta da chave na Sefaz.
 */
import forge from "node-forge";

const NS_DS = "http://www.w3.org/2000/09/xmldsig#";
const C14N = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";

export type ConferenciaXml = { ok: true } | { ok: false; motivo: string };

const recusa = (motivo: string): ConferenciaXml => ({ ok: false, motivo });

class NaoLido extends Error {}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodificar(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, (tudo, e: string) => {
    if (e.startsWith("#x")) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith("#")) return String.fromCodePoint(Number(e.slice(1)));
    const v = ENTIDADES[e];
    if (v === undefined) throw new NaoLido(tudo);
    return v;
  });
}

const textoCanonico = (s: string) =>
  decodificar(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\r/g, "&#xD;");

const atributoCanonico = (s: string) =>
  decodificar(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;")
    .replace(/\t/g, "&#x9;")
    .replace(/\n/g, "&#xA;")
    .replace(/\r/g, "&#xD;");

/**
 * Forma canônica (C14N 1.0, sem comentários) de um elemento sem prefixos de namespace, como os da NF-e.
 * `nsHerdado` é o xmlns em vigor no elemento pai, que a forma canônica declara no elemento raiz.
 */
export function canonizar(elemento: string, nsHerdado: string): string {
  const partes = elemento.match(/<!--[\s\S]*?-->|<[^>]*>|[^<]+/g) ?? [];
  const pilha: string[] = [];
  let saida = "";
  for (const parte of partes) {
    if (parte.startsWith("<!--")) continue;
    if (!parte.startsWith("<")) {
      saida += textoCanonico(parte);
      continue;
    }
    if (parte.startsWith("</")) {
      pilha.pop();
      saida += `</${parte.slice(2, -1).trim()}>`;
      continue;
    }
    if (parte.startsWith("<!") || parte.startsWith("<?")) throw new NaoLido(parte.slice(0, 20));
    const vazio = parte.endsWith("/>");
    const miolo = parte.slice(1, vazio ? -2 : -1);
    const nome = /^[^\s/]+/.exec(miolo)?.[0] ?? "";
    if (!nome || nome.includes(":")) throw new NaoLido(nome);
    const emVigor = pilha.length ? (pilha[pilha.length - 1] as string) : "";
    let ns = pilha.length ? emVigor : nsHerdado;
    const atributos: [string, string][] = [];
    const re = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    for (let m = re.exec(miolo.slice(nome.length)); m; m = re.exec(miolo.slice(nome.length))) {
      const chave = m[1] as string;
      const valor = m[2] ?? m[3] ?? "";
      if (chave === "xmlns") ns = decodificar(valor);
      else if (chave.includes(":")) throw new NaoLido(chave);
      else atributos.push([chave, atributoCanonico(valor)]);
    }
    atributos.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    // a declaração só aparece onde o namespace muda (na raiz, em relação ao documento "sem pai")
    const declara = ns !== emVigor ? ` xmlns="${atributoCanonico(ns)}"` : "";
    saida += `<${nome}${declara}${atributos.map(([k, v]) => ` ${k}="${v}"`).join("")}>`;
    if (vazio) saida += `</${nome}>`;
    else pilha.push(ns);
  }
  return saida;
}

function resumo(algoritmo: string, texto: string) {
  const md = algoritmo.endsWith("sha256") ? forge.md.sha256.create() : forge.md.sha1.create();
  md.update(forge.util.encodeUtf8(texto));
  return md;
}

const tag = (xml: string, nome: string) =>
  new RegExp(`<${nome}[^>]*>([\\s\\S]*?)</${nome}>`).exec(xml)?.[1]?.trim() ?? null;
const algoritmoDe = (xml: string, nome: string) =>
  new RegExp(`<${nome}[^>]*\\sAlgorithm\\s*=\\s*["']([^"']+)["']`).exec(xml)?.[1] ?? "";
/** Quantas vezes o elemento abre (`<Signature` não pode contar `<SignatureValue`). */
const vezes = (xml: string, nome: string) =>
  (xml.match(new RegExp(`<${nome}[\\s>]`, "g")) ?? []).length;
const soDoc = (v: string | null) => (v ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");

/** Confere a assinatura de um XML de NF-e (com ou sem o `nfeProc` em volta). */
export function conferirAssinaturaNfe(xmlBruto: string): ConferenciaXml {
  const xml = xmlBruto.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  try {
    if (/<!DOCTYPE|<!ENTITY|<!\[CDATA\[/i.test(xml))
      return recusa("o arquivo usa recursos de XML que uma NF-e não tem");
    // um único infNFe e uma única assinatura: sem isso dá para assinar um trecho e exibir outro
    if (vezes(xml, "infNFe") !== 1 || vezes(xml, "Signature") !== 1)
      return recusa("o arquivo não tem exatamente uma nota e uma assinatura");
    const inf = /<infNFe[\s>][\s\S]*?<\/infNFe>/.exec(xml)?.[0];
    const assinatura = /<Signature[\s>][\s\S]*?<\/Signature>/.exec(xml)?.[0];
    if (!inf || !assinatura) return recusa("o arquivo não tem a assinatura do emitente");
    const id = /^<infNFe[^>]*\sId\s*=\s*["']([^"']+)["']/.exec(inf)?.[1];
    const nsNfe = /<NFe[^>]*\sxmlns\s*=\s*["']([^"']+)["']/.exec(xml)?.[1] ?? "";
    const info = /<SignedInfo[\s>][\s\S]*?<\/SignedInfo>/.exec(assinatura)?.[0];
    const referencia = /<Reference[^>]*\sURI\s*=\s*["']([^"']*)["']/.exec(info ?? "")?.[1];
    const digestInformado = tag(info ?? "", "DigestValue");
    const valor = tag(assinatura, "SignatureValue");
    const certificadoB64 = tag(assinatura, "X509Certificate");
    if (!id || !info || !digestInformado || !valor || !certificadoB64)
      return recusa("a assinatura do arquivo está incompleta");
    if (referencia !== `#${id}` || vezes(info, "Reference") !== 1)
      return recusa("a assinatura não se refere a esta nota");

    const metodo = algoritmoDe(info, "SignatureMethod");
    const digestMetodo = algoritmoDe(info, "DigestMethod");
    const conhecido = (a: string) => a.endsWith("sha1") || a.endsWith("sha256");
    if (!metodo.includes("rsa-") || !conhecido(metodo) || !conhecido(digestMetodo))
      throw new NaoLido(metodo);
    if (algoritmoDe(info, "CanonicalizationMethod") !== C14N) throw new NaoLido("c14n");

    const digest = forge.util.encode64(
      resumo(digestMetodo, canonizar(inf, nsNfe)).digest().getBytes(),
    );
    if (digest !== digestInformado.replace(/\s/g, ""))
      return recusa("o conteúdo da nota foi alterado depois de assinado");

    const certificado = forge.pki.certificateFromAsn1(
      forge.asn1.fromDer(forge.util.decode64(certificadoB64.replace(/\s/g, ""))),
    );
    const nsAssinatura =
      /^<Signature[^>]*\sxmlns\s*=\s*["']([^"']+)["']/.exec(assinatura)?.[1] ?? NS_DS;
    const chave = certificado.publicKey as forge.pki.rsa.PublicKey;
    const confere = chave.verify(
      resumo(metodo, canonizar(info, nsAssinatura)).digest().getBytes(),
      forge.util.decode64(valor.replace(/\s/g, "")),
    );
    if (!confere) return recusa("a assinatura não confere com o certificado do arquivo");

    // o certificado é do emitente: mesma raiz de CNPJ (a matriz assina pelas filiais) ou mesmo CPF.
    // Nota avulsa (séries 890 a 899) é assinada pela Sefaz, não pelo emitente.
    const emit = tag(inf, "emit") ?? "";
    const serie = Number(tag(tag(inf, "ide") ?? "", "serie") ?? 0);
    const docCertificado = /:([0-9A-Z]{11}|[0-9A-Z]{14})$/.exec(
      String(certificado.subject.getField("CN")?.value ?? "")
        .trim()
        .toUpperCase(),
    )?.[1];
    const cnpj = soDoc(tag(emit, "CNPJ"));
    const cpf = soDoc(tag(emit, "CPF"));
    if (docCertificado && !(serie >= 890 && serie <= 899)) {
      const mesmo =
        docCertificado.length === 14
          ? !cnpj || cnpj.slice(0, 8) === docCertificado.slice(0, 8)
          : !cpf || cpf === docCertificado;
      if (!mesmo) return recusa("o certificado que assinou a nota não é do emitente");
    }

    const emissao = Date.parse(tag(inf, "dhEmi") ?? "");
    const DIA = 86_400_000;
    if (
      Number.isFinite(emissao) &&
      (emissao < certificado.validity.notBefore.getTime() - DIA ||
        emissao > certificado.validity.notAfter.getTime() + DIA)
    )
      return recusa("o certificado não estava válido na data de emissão da nota");
    return { ok: true };
  } catch (e) {
    if (e instanceof NaoLido) return recusa("o formato da assinatura não pôde ser conferido");
    return recusa("não foi possível ler a assinatura do arquivo");
  }
}
