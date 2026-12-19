import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { BibliotecaAcbr, type FuncoesAcbr } from "../src/biblioteca-acbr.ts";
import { PastaCertificados } from "../src/cofre.ts";
import { MotorAcbrLib } from "../src/motor-acbrlib.ts";
import { interpretarResposta } from "../src/resposta.ts";
import { payloadParaXml } from "../src/xml.ts";
import { payloadAmostra } from "./amostra.ts";

function temGcc(): boolean {
  try {
    execFileSync("gcc", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

test("interpreta a resposta: pega o status da NOTA, não o do lote", () => {
  const bruto = JSON.stringify({
    Retorno: {
      CStat: 104,
      XMotivo: "Lote processado",
      NFe3526X: {
        CStat: 100,
        XMotivo: "Autorizado o uso da NF-e",
        NProt: "1352600001",
        ChNFe: "C1",
      },
    },
  });
  const r = interpretarResposta(bruto, "C1");
  assert.equal(r.cStat, 100);
  assert.equal(r.nProt, "1352600001");
  assert.equal(r.xMotivo, "Autorizado o uso da NF-e");
  assert.throws(() => interpretarResposta("[Retorno]\nCStat=100", "C1"), /não está em JSON/);
});

test("resposta maior que o buffer é lida por NFE_UltimoRetorno, sem repetir a operação", () => {
  let enviadas = 0;
  const grande = JSON.stringify({ Retorno: { CStat: 100, XMotivo: "x".repeat(100_000) } });
  const escreve = (texto: string, buf: Buffer, tam: number[]) => {
    const cap = tam[0] as number;
    Buffer.from(texto).copy(buf, 0, 0, Math.min(cap, texto.length));
    tam[0] = Buffer.byteLength(texto);
    return 0;
  };
  const nada = () => 0;
  const f: FuncoesAcbr = {
    inicializar: nada,
    finalizar: nada,
    nome: nada,
    configGravarValor: nada,
    carregarXml: nada,
    assinar: nada,
    validar: nada,
    consultar: nada,
    cancelar: nada,
    statusServico: nada,
    enviarEvento: nada,
    inutilizar: nada,
    obterXml: nada,
    imprimirPdf: nada,
    limparLista: nada,
    distribuicaoPorUltNsu: nada,
    limparListaEventos: nada,
    carregarEventoIni: nada,
    enviar: (...a: unknown[]) => {
      enviadas++;
      return escreve(grande, a[4] as Buffer, a[5] as number[]);
    },
    ultimoRetorno: (...a: unknown[]) => escreve(grande, a[0] as Buffer, a[1] as number[]),
  };
  const lib = BibliotecaAcbr.deFuncoes(f);
  assert.equal(lib.enviar("1").length, grande.length);
  assert.equal(enviadas, 1);
});

test("erro da biblioteca vira exceção com a mensagem de NFE_UltimoRetorno", () => {
  const nada = () => 0;
  const f: FuncoesAcbr = {
    inicializar: nada,
    finalizar: nada,
    nome: nada,
    configGravarValor: nada,
    assinar: nada,
    validar: nada,
    enviar: nada,
    consultar: nada,
    cancelar: nada,
    statusServico: nada,
    enviarEvento: nada,
    inutilizar: nada,
    obterXml: nada,
    imprimirPdf: nada,
    limparLista: nada,
    distribuicaoPorUltNsu: nada,
    limparListaEventos: nada,
    carregarEventoIni: nada,
    carregarXml: () => -10,
    ultimoRetorno: (...a: unknown[]) => {
      const b = a[0] as Buffer;
      const t = "XML inválido";
      Buffer.from(t).copy(b);
      (a[1] as number[])[0] = Buffer.byteLength(t);
      return 0;
    },
  };
  assert.throws(() => BibliotecaAcbr.deFuncoes(f).carregarXml("<x/>"), /erro -10: XML inválido/);
});

test(
  "ponte FFI real com uma biblioteca de mentira (assinaturas NFE_*)",
  { skip: !temGcc() && "gcc ausente" },
  async () => {
    const pasta = mkdtempSync(join(tmpdir(), "emissor-ffi-"));
    const so = join(pasta, "libfalsa.so");
    execFileSync("gcc", [
      "-shared",
      "-fPIC",
      "-o",
      so,
      join(import.meta.dirname, "fixtures", "falsa_acbrlib.c"),
    ]);
    const certs = join(pasta, "certs");
    mkdirSync(certs);
    writeFileSync(join(certs, "11222333000181.pfx"), "x");
    writeFileSync(join(certs, "11222333000181.senha"), "senha-de-teste\n");

    const lib = (await BibliotecaAcbr.carregar(so)) as BibliotecaAcbr & { configGravada(): string };
    const koffi = (
      (await import("koffi")) as unknown as {
        default: { load(c: string): { func(a: string): (...x: unknown[]) => number } };
      }
    ).default;
    const falsa = koffi.load(so).func("int FALSA_UltimoIni(_Out_ uint8_t *r, _Inout_ int *t)");
    const configGravada = () => {
      const b = Buffer.alloc(8192);
      const t = [8192];
      falsa(b, t);
      return b.toString("utf8", 0, t[0]);
    };
    Object.assign(lib, { configGravada });
    const motor = new MotorAcbrLib({
      biblioteca: lib,
      certificados: new PastaCertificados(certs),
      arquivoConfig: join(pasta, "ACBrLib.ini"),
    });
    assert.equal(lib.nome(), "ACBrLibNFe-Falsa");

    const nota = payloadParaXml(payloadAmostra());
    const r = await motor.enviar(nota);
    assert.equal(r.status, "autorizado");
    assert.equal(r.codigo_status, 100);
    assert.equal(r.protocolo, "135260000000001");
    assert.equal(r.chave, nota.chave);

    assert.equal((await motor.consultar(nota.chave, "homologacao")).status, "rejeitado");
    const c = await motor.cancelar(
      nota.chave,
      "Erro no preenchimento da nota",
      null,
      "homologacao",
    );
    assert.equal(c.status, "cancelado");
    assert.equal(
      (await motor.statusServico("11222333000181", "SP", "homologacao")).codigo_status,
      107,
    );
  },
);

test("sem certificado instalado a emissão recusa antes de qualquer envio", async () => {
  const pasta = mkdtempSync(join(tmpdir(), "emissor-sem-cert-"));
  let enviou = false;
  const nada = () => 0;
  const lib = BibliotecaAcbr.deFuncoes({
    inicializar: nada,
    finalizar: nada,
    nome: nada,
    configGravarValor: nada,
    carregarXml: nada,
    assinar: nada,
    validar: nada,
    consultar: nada,
    cancelar: nada,
    statusServico: nada,
    enviarEvento: nada,
    inutilizar: nada,
    obterXml: nada,
    imprimirPdf: nada,
    limparLista: nada,
    distribuicaoPorUltNsu: nada,
    limparListaEventos: nada,
    carregarEventoIni: nada,
    ultimoRetorno: nada,
    enviar: () => {
      enviou = true;
      return 0;
    },
  });
  const motor = new MotorAcbrLib({
    biblioteca: lib,
    certificados: new PastaCertificados(pasta),
    arquivoConfig: join(pasta, "x.ini"),
  });
  await assert.rejects(
    motor.enviar(payloadParaXml(payloadAmostra())),
    /Certificado A1 do CNPJ 11222333000181 não está instalado/,
  );
  assert.equal(enviou, false);
});

test("depois de cada operação o caminho e a senha do certificado saem da configuração da biblioteca", async () => {
  const pasta = mkdtempSync(join(tmpdir(), "emissor-limpa-"));
  writeFileSync(join(pasta, "11222333000181.pfx"), "x");
  writeFileSync(join(pasta, "11222333000181.senha"), "senha-x");
  const gravados: string[] = [];
  const nada = () => 0;
  const resposta =
    (t: string) =>
    (...a: unknown[]) => {
      Buffer.from(t).copy(a[a.length - 2] as Buffer);
      (a[a.length - 1] as number[])[0] = Buffer.byteLength(t);
      return 0;
    };
  const lib = BibliotecaAcbr.deFuncoes({
    inicializar: nada,
    finalizar: nada,
    nome: nada,
    carregarXml: nada,
    assinar: nada,
    validar: nada,
    consultar: nada,
    cancelar: nada,
    enviarEvento: nada,
    inutilizar: nada,
    obterXml: nada,
    imprimirPdf: nada,
    limparLista: nada,
    distribuicaoPorUltNsu: nada,
    limparListaEventos: nada,
    carregarEventoIni: nada,
    ultimoRetorno: nada,
    configGravarValor: (...a: unknown[]) => {
      gravados.push(`${a[1]}=${a[2]}`);
      return 0;
    },
    statusServico: resposta('{"Status":{"CStat":107}}'),
    enviar: nada,
  });
  const motor = new MotorAcbrLib({
    biblioteca: lib,
    certificados: new PastaCertificados(pasta),
    arquivoConfig: join(pasta, "x.ini"),
    pastaXml: pasta,
    pastaPdf: pasta,
  });
  await motor.statusServico("11222333000181", "SP", "homologacao");
  const ultimos = gravados.slice(-2);
  assert.deepEqual(ultimos, ["ArquivoPFX=", "Senha="]);
  assert.ok(gravados.some((g) => g.startsWith("Senha=senha-x")));
});
