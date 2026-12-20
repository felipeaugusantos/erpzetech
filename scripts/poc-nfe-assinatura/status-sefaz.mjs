// Teste de TLS mútuo com a Sefaz-SP (HOMOLOGAÇÃO): consulta o status do serviço (NfeStatusServico4).
// Não emite nota nem tem efeito fiscal. Rode no SEU computador, com um certificado A1 de homologação:
//   CERT_PFX=/caminho/cert.pfx CERT_SENHA='...' node status-sefaz.mjs
// A cadeia da Sefaz é ICP-Brasil e não vem no Node: aponte NODE_EXTRA_CA_CERTS para a cadeia ICP-Brasil (PEM)
// ou, só neste teste de homologação, use SEFAZ_INSEGURO=1 para não validar o servidor.
import { readFileSync } from "node:fs";
import https from "node:https";

const pfxArquivo = process.env.CERT_PFX;
const senha = process.env.CERT_SENHA;
if (!pfxArquivo || !senha) throw new Error("Informe CERT_PFX e CERT_SENHA.");

const corpo =
  `<?xml version="1.0" encoding="utf-8"?>` +
  `<soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body>` +
  `<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4">` +
  `<consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>2</tpAmb><cUF>35</cUF><xServ>STATUS</xServ></consStatServ>` +
  `</nfeDadosMsg></soap12:Body></soap12:Envelope>`;

const req = https.request(
  {
    host: "homologacao.nfe.fazenda.sp.gov.br",
    path: "/ws/nfestatusservico4.asmx",
    method: "POST",
    pfx: readFileSync(pfxArquivo),
    passphrase: senha,
    rejectUnauthorized: process.env.SEFAZ_INSEGURO !== "1",
    headers: {
      "Content-Type": "application/soap+xml; charset=utf-8",
      "Content-Length": Buffer.byteLength(corpo),
    },
  },
  (res) => {
    let texto = "";
    res.on("data", (d) => (texto += d));
    res.on("end", () => {
      console.log("HTTP", res.statusCode);
      console.log(
        texto.match(/<cStat>(\d+)<\/cStat>/)?.[0] ?? "",
        texto.match(/<xMotivo>.*?<\/xMotivo>/)?.[0] ?? texto.slice(0, 500),
      );
    });
  },
);
req.on("error", (e) => console.error("Falha:", e.message));
req.end(corpo);
