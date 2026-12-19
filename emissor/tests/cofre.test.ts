import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { CofreCertificados } from "../src/cofre.ts";
import { gerarPfx } from "./pfx.ts";

const CHAVE = "a".repeat(64);
const CNPJ = "11222333000181";
const SENHA = "senha-secreta-123";
const pfx = gerarPfx(SENHA);
const opcoes = { skip: pfx === null && "openssl ausente" };

function novoCofre(chaveHex = CHAVE) {
  const base = mkdtempSync(join(tmpdir(), "emissor-cofre-"));
  return {
    base,
    cofre: new CofreCertificados({
      pasta: join(base, "cofre"),
      pastaTemporaria: join(base, "tmp"),
      chaveHex,
    }),
  };
}

test("chave mestra precisa ter 32 bytes em hexadecimal", () => {
  assert.throws(() => novoCofre("curta"), /64 caracteres/);
});

test("guarda criptografado: nem a senha nem o PFX aparecem em claro no disco", opcoes, () => {
  const { base, cofre } = novoCofre();
  cofre.guardar(CNPJ, pfx as Buffer, SENHA);
  const arquivo = readFileSync(join(base, "cofre", `${CNPJ}.cert`));
  assert.equal(arquivo.includes(Buffer.from(SENHA)), false);
  assert.equal(arquivo.includes((pfx as Buffer).subarray(0, 32)), false);
  assert.equal(cofre.existe(CNPJ), true);
});

test(
  "usar entrega o PFX e a senha só durante o trabalho e apaga o temporário (inclusive com erro)",
  opcoes,
  () => {
    const { base, cofre } = novoCofre();
    cofre.guardar(CNPJ, pfx as Buffer, SENHA);
    let caminho = "";
    cofre.usar(CNPJ, (p, senha) => {
      caminho = p;
      assert.equal(senha, SENHA);
      assert.deepEqual(readFileSync(p), pfx);
      assert.equal(readdirSync(join(base, "tmp")).length, 1);
    });
    assert.equal(readdirSync(join(base, "tmp")).length, 0, caminho);
    assert.throws(
      () =>
        cofre.usar(CNPJ, () => {
          throw new Error("falhou");
        }),
      /falhou/,
    );
    assert.equal(readdirSync(join(base, "tmp")).length, 0);
  },
);

test(
  "recusa senha errada ou arquivo que não é PFX, sem repetir a senha na mensagem",
  opcoes,
  () => {
    const { cofre } = novoCofre();
    assert.throws(
      () => cofre.guardar(CNPJ, pfx as Buffer, "senha-errada-xyz"),
      (e: Error) =>
        /Não foi possível abrir/.test(e.message) && !e.message.includes("senha-errada-xyz"),
    );
    assert.throws(
      () => cofre.guardar(CNPJ, Buffer.from("isto não é um pfx"), SENHA),
      /Não foi possível abrir/,
    );
    assert.equal(cofre.existe(CNPJ), false);
  },
);

test("arquivo copiado para outro CNPJ, adulterado ou lido com outra chave não abre", opcoes, () => {
  const { base, cofre } = novoCofre();
  cofre.guardar(CNPJ, pfx as Buffer, SENHA);
  const original = readFileSync(join(base, "cofre", `${CNPJ}.cert`));
  const outro = "99888777000166";
  writeFileSync(join(base, "cofre", `${outro}.cert`), original);
  assert.throws(() => cofre.usar(outro, () => 1), /Não foi possível abrir o certificado guardado/);
  const adulterado = Buffer.from(original);
  adulterado[adulterado.length - 1] = (adulterado[adulterado.length - 1] ?? 0) ^ 1;
  writeFileSync(join(base, "cofre", `${CNPJ}.cert`), adulterado);
  assert.throws(() => cofre.usar(CNPJ, () => 1), /Não foi possível abrir o certificado guardado/);
  writeFileSync(join(base, "cofre", `${CNPJ}.cert`), original);
  const outraChave = new CofreCertificados({
    pasta: join(base, "cofre"),
    pastaTemporaria: join(base, "tmp"),
    chaveHex: "b".repeat(64),
  });
  assert.throws(() => outraChave.usar(CNPJ, () => 1), /chave mestra errada/);
});

test("remover apaga o certificado; sem certificado a operação recusa", opcoes, () => {
  const { cofre } = novoCofre();
  cofre.guardar(CNPJ, pfx as Buffer, SENHA);
  assert.equal(cofre.remover(CNPJ), true);
  assert.equal(cofre.remover(CNPJ), false);
  assert.throws(() => cofre.usar(CNPJ, () => 1), /não está instalado/);
  assert.throws(() => cofre.existe("../etc/passwd"), /CNPJ inválido/);
});
