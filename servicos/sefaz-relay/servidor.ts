// Ponto de entrada:  node --openssl-legacy-provider --experimental-strip-types servidor.ts
import { readFileSync } from "node:fs";
import { criarServidor, enviadorSefaz } from "./relay.ts";

const token = process.env["SEFAZ_RELAY_TOKEN"] ?? "";
const caArquivo = process.env["SEFAZ_CA_FILE"];
const inseguro = process.env["SEFAZ_INSEGURO"] === "1";
if (!caArquivo && !inseguro) {
  throw new Error(
    "Informe SEFAZ_CA_FILE (cadeia ICP-Brasil em PEM). Só para testes em homologação, SEFAZ_INSEGURO=1 dispensa a cadeia.",
  );
}

const servidor = criarServidor({
  token,
  enviar: enviadorSefaz({
    ca: caArquivo ? readFileSync(caArquivo) : undefined,
    inseguroHomologacao: inseguro,
  }),
});
const porta = Number(process.env["PORT"] ?? 8787);
const host = process.env["HOST"] ?? "127.0.0.1";
servidor.listen(porta, host, () =>
  console.log(`Serviço de envio à Sefaz em http://${host}:${porta}`),
);
