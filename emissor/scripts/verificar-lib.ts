/**
 * Confere, na máquina que tem a ACBrLibNFe, se a biblioteca carrega e se o certificado de homologação
 * consegue consultar o status do serviço da SEFAZ. Não emite nada.
 *   ACBRLIB_CAMINHO=... EMISSOR_CERTIFICADOS=... CNPJ=... UF=SP npm run verificar
 */
import { join } from "node:path";
import { BibliotecaAcbr } from "../src/biblioteca-acbr.ts";
import { PastaCertificados } from "../src/cofre.ts";
import { MotorAcbrLib } from "../src/motor-acbrlib.ts";

const biblioteca = await BibliotecaAcbr.carregar(String(process.env["ACBRLIB_CAMINHO"]));
const motor = new MotorAcbrLib({
  biblioteca,
  certificados: new PastaCertificados(String(process.env["EMISSOR_CERTIFICADOS"])),
  arquivoConfig: join(process.env["EMISSOR_DADOS"] ?? "./dados", "ACBrLib.ini"),
  pastaXml: join(process.env["EMISSOR_DADOS"] ?? "./dados", "xml-lib"),
  pastaPdf: join(process.env["EMISSOR_DADOS"] ?? "./dados", "pdf"),
});
console.log("Biblioteca:", biblioteca.nome());
console.log(
  "Status SEFAZ (homologação):",
  await motor.statusServico(
    String(process.env["CNPJ"]),
    String(process.env["UF"] ?? "SP"),
    "homologacao",
  ),
);
