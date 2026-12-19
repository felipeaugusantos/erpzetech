// TESTE TEMPORÁRIO (apague depois): descobre se uma função de borda do Supabase consegue falar com a Sefaz por TLS mútuo.
// Faz só a consulta de status do serviço da Sefaz-SP de homologação (não emite nota). Não grava nada.
// O certificado e a senha vêm no corpo do pedido, ficam só na memória e nunca vão para log nem para a resposta.
// Segredo necessário: SEFAZ_TESTE_TOKEN (cabeçalho x-teste-token).
// deno-lint-ignore-file no-explicit-any
import forgeLib from "npm:node-forge@1.3.1";
import { autoridadesSefaz } from "./icp-brasil.ts";

const forge: any = forgeLib;

const URL_STATUS = "https://homologacao.nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx";
const SOAP =
  `<?xml version="1.0" encoding="utf-8"?><soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body>` +
  `<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4">` +
  `<consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>2</tpAmb><cUF>35</cUF><xServ>STATUS</xServ></consStatServ>` +
  `</nfeDadosMsg></soap12:Body></soap12:Envelope>`;

const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

async function igual(a: string, b: string): Promise<boolean> {
  const h = async (s: string) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}

/** Abre o .pfx com JS puro (aceita a criptografia antiga dos A1) e devolve chave e certificados em PEM. */
function pemsDoPfx(pfxBase64: string, senha: string) {
  const pfx = forge.pkcs12.pkcs12FromAsn1(
    forge.asn1.fromDer(forge.util.decode64(pfxBase64)),
    true,
    senha,
  );
  const oids = forge.pki.oids as Record<string, string>;
  const chaves = [
    ...(pfx.getBags({ bagType: oids["pkcs8ShroudedKeyBag"]! })[oids["pkcs8ShroudedKeyBag"]!] ?? []),
    ...(pfx.getBags({ bagType: oids["keyBag"]! })[oids["keyBag"]!] ?? []),
  ];
  const chave = chaves.find((b: any) => b.key)?.key;
  const certs = (pfx.getBags({ bagType: oids["certBag"]! })[oids["certBag"]!] ?? [])
    .map((b: any) => b.cert)
    .filter((c: any) => !!c);
  if (!chave || certs.length === 0) throw new Error("O arquivo não tem chave e certificado.");
  // o certificado da empresa (par da chave) vai primeiro, depois as intermediárias
  const dono = certs.find((c: any) => c.publicKey.n.equals(chave.n)) ?? certs[0];
  const ordem = [dono, ...certs.filter((c: any) => c !== dono)];
  return {
    key: forge.pki.privateKeyInfoToPem(
      forge.pki.wrapRsaPrivateKey(forge.pki.privateKeyToAsn1(chave)),
    ),
    cert: ordem.map((c: any) => forge.pki.certificateToPem(c)).join(""),
  };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { erro: "Use POST." });
  const esperado = Deno.env.get("SEFAZ_TESTE_TOKEN") ?? "";
  const recebido = req.headers.get("x-teste-token") ?? "";
  if (esperado.length < 32 || !(await igual(recebido, esperado)))
    return json(401, { erro: "Não autorizado." });

  let dados: { pfx?: string; senha?: string; ca?: string };
  try {
    dados = await req.json();
  } catch {
    return json(400, { erro: "Pedido inválido." });
  }
  if (!dados.pfx || !dados.senha) return json(400, { erro: "Informe pfx (base64) e senha." });

  let pems;
  try {
    pems = pemsDoPfx(dados.pfx, dados.senha);
  } catch {
    return json(422, {
      etapa: "abrir-certificado",
      erro: "Não foi possível abrir o certificado. Confira o arquivo e a senha.",
    });
  }

  const D = Deno as any;
  if (typeof D.createHttpClient !== "function") {
    return json(200, {
      etapa: "cliente-tls",
      ok: false,
      erro: "Deno.createHttpClient não existe neste ambiente.",
    });
  }
  const ca = { caCerts: autoridadesSefaz(dados.ca) };
  // O nome das opções mudou entre versões do Deno: tenta o atual e depois o antigo.
  const variantes: [string, Record<string, unknown>][] = [
    ["cert/key", { cert: pems.cert, key: pems.key, ...ca }],
    ["certChain/privateKey", { certChain: pems.cert, privateKey: pems.key, ...ca }],
  ];
  const tentativas: { variante: string; erro: string }[] = [];
  for (const [nome, opcoes] of variantes) {
    let client;
    try {
      // A Sefaz-SP recusa HTTP/2; mantenha TLS verificado usando HTTP/1.1 nas duas variantes.
      client = D.createHttpClient({ ...opcoes, http1: true, http2: false });
    } catch (e) {
      tentativas.push({
        variante: nome,
        erro: `${(e as Error).name}: ${(e as Error).message}`.slice(0, 200),
      });
      continue;
    }
    try {
      const r = await (fetch as any)(URL_STATUS, {
        method: "POST",
        client,
        headers: { "Content-Type": "application/soap+xml; charset=utf-8" },
        body: SOAP,
        signal: AbortSignal.timeout(20000),
      });
      const texto = await r.text();
      return json(200, {
        etapa: "sefaz",
        ok: r.status === 200 && /<cStat>107<\/cStat>/.test(texto),
        variante: nome,
        httpStatus: r.status,
        cStat: /<cStat>(\d+)<\/cStat>/.exec(texto)?.[1] ?? null,
        xMotivo: /<xMotivo>([^<]*)<\/xMotivo>/.exec(texto)?.[1] ?? texto.slice(0, 200),
      });
    } catch (e) {
      const causa = (e as { cause?: { message?: string } }).cause?.message;
      tentativas.push({
        variante: nome,
        erro: `${(e as Error).name}: ${(e as Error).message}${causa ? ` (${causa})` : ""}`.slice(
          0,
          300,
        ),
      });
    } finally {
      try {
        client.close?.();
      } catch {
        // sem importância
      }
    }
  }
  return json(200, { etapa: "conexao", ok: false, tentativas });
});
