/** Ponto de entrada: lê o ambiente, carrega a ACBrLibNFe e sobe o servidor. */
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { BibliotecaAcbr } from "./biblioteca-acbr.ts";
import type { Ambiente } from "./motor.ts";
import { CofreCertificados, PastaCertificados } from "./cofre.ts";
import { iniciarAgendador } from "./agendador.ts";
import { Distribuicao } from "./distribuicao.ts";
import { MotorAcbrLib } from "./motor-acbrlib.ts";
import { criarServidor } from "./servidor.ts";

function obrigatoria(nome: string): string {
  const v = process.env[nome];
  if (!v) throw new Error(`Variável ${nome} ausente.`);
  return v;
}

const dados = process.env["EMISSOR_DADOS"] ?? "./dados";
const ambientes = (process.env["EMISSOR_AMBIENTES"] ?? "homologacao")
  .split(",")
  .map((x) => x.trim())
  .filter((x): x is Ambiente => x === "homologacao" || x === "producao");

for (const sub of ["xml", "xml-lib", "pdf", "eventos"])
  mkdirSync(join(dados, sub), { recursive: true, mode: 0o700 });
// Cópia dos XMLs fora do servidor (disco montado, rclone, etc.): a retenção de 5 anos não pode depender de um disco só.
const copiaXml = process.env["EMISSOR_COPIA_XML"];
if (copiaXml) mkdirSync(copiaXml, { recursive: true, mode: 0o700 });
const biblioteca = await BibliotecaAcbr.carregar(obrigatoria("ACBRLIB_CAMINHO"));
const chaveCofre = process.env["EMISSOR_CHAVE_CERTIFICADOS"];
const cofre = chaveCofre
  ? new CofreCertificados({
      pasta: join(dados, "cofre"),
      // use tmpfs (ex.: /dev/shm/emissor): o .pfx em claro só existe durante cada operação
      pastaTemporaria: process.env["EMISSOR_TMP"] ?? join(dados, "tmp"),
      chaveHex: chaveCofre,
    })
  : null;
if (!cofre) {
  console.warn(
    "AVISO: EMISSOR_CHAVE_CERTIFICADOS ausente: usando certificados em claro de EMISSOR_CERTIFICADOS (só para desenvolvimento).",
  );
}
const motor = new MotorAcbrLib({
  biblioteca,
  certificados: cofre ?? new PastaCertificados(obrigatoria("EMISSOR_CERTIFICADOS")),
  arquivoConfig: join(dados, "ACBrLib.ini"),
  pastaXml: join(dados, "xml-lib"),
  pastaPdf: join(dados, "pdf"),
});

const distribuicao = new Distribuicao({ pasta: join(dados, "distribuicao"), motor });
// UF de cada empresa para a busca automática: EMISSOR_UF_EMPRESAS="11222333000181=SP,99888777000166=PR"
const ufs = new Map(
  (process.env["EMISSOR_UF_EMPRESAS"] ?? "")
    .split(",")
    .map((x) => x.split("=").map((y) => y.trim()))
    .filter((p): p is [string, string] => p.length === 2 && Boolean(p[0]) && Boolean(p[1])),
);
const registrarLog = (evento: string, detalhe: Record<string, unknown>) =>
  appendFileSync(
    join(dados, "emissor.log"),
    `${new Date().toISOString()} ${evento} ${JSON.stringify(detalhe)}\n`,
  );
iniciarAgendador(distribuicao, (cnpj) => ufs.get(cnpj) ?? null, registrarLog);

const servidor = criarServidor({
  distribuicao,
  motor,
  token: obrigatoria("EMISSOR_TOKEN"),
  cofre,
  ambientesPermitidos: ambientes,
  registrar: (evento, detalhe) =>
    appendFileSync(
      join(dados, "emissor.log"),
      `${new Date().toISOString()} ${evento} ${JSON.stringify(detalhe)}\n`,
    ),
  guardar: (chave, tipo, conteudo) =>
    writeFileSync(join(dados, "xml", `${chave}-${tipo}`), conteudo, { mode: 0o600 }),
});

const porta = Number(process.env["EMISSOR_PORTA"] ?? 8787);
// Só escuta no endereço local por padrão: exponha por nginx com TLS, nunca a porta aberta.
servidor.listen(porta, process.env["EMISSOR_HOST"] ?? "127.0.0.1", () => {
  console.log(`Emissor no ar na porta ${porta} (${ambientes.join(", ")}).`);
});
