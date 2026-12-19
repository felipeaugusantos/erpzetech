/**
 * Cofre dos certificados A1 (.pfx + senha) por CNPJ, criptografados em disco com AES-256-GCM.
 *
 * - A chave mestra (32 bytes em hexadecimal) vem do ambiente (EMISSOR_CHAVE_CERTIFICADOS) e nunca fica em disco.
 * - O CNPJ entra como dado autenticado: um arquivo copiado para outro CNPJ não abre.
 * - A ACBrLib só lê certificado de arquivo: durante UMA operação o .pfx é gravado numa pasta temporária
 *   (modo 600; use tmpfs, ex. /dev/shm) e apagado ao terminar, mesmo com erro.
 * - Senha e conteúdo do certificado nunca vão para log nem para mensagem de erro.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createSecureContext } from "node:tls";

export interface ProvedorCertificado {
  existe(cnpj: string): boolean;
  /** Entrega caminho do .pfx e senha só durante `trabalho`. */
  usar<T>(cnpj: string, trabalho: (pfx: string, senha: string) => T): T;
}

const VERSAO = 1;
const CNPJ_OK = /^[0-9A-Z]{12}\d{2}$/;

function exigirCnpj(cnpj: string): void {
  if (!CNPJ_OK.test(cnpj)) throw new Error("CNPJ inválido.");
}

export class CofreCertificados implements ProvedorCertificado {
  private readonly pasta: string;
  private readonly temporaria: string;
  private readonly chave: Buffer;

  constructor(opcoes: { pasta: string; pastaTemporaria: string; chaveHex: string }) {
    if (!/^[0-9a-fA-F]{64}$/.test(opcoes.chaveHex)) {
      throw new Error("EMISSOR_CHAVE_CERTIFICADOS deve ter 64 caracteres hexadecimais (32 bytes).");
    }
    this.chave = Buffer.from(opcoes.chaveHex, "hex");
    this.pasta = opcoes.pasta;
    this.temporaria = opcoes.pastaTemporaria;
    mkdirSync(this.pasta, { recursive: true, mode: 0o700 });
    mkdirSync(this.temporaria, { recursive: true, mode: 0o700 });
  }

  private arquivo(cnpj: string): string {
    return join(this.pasta, `${cnpj}.cert`);
  }

  existe(cnpj: string): boolean {
    exigirCnpj(cnpj);
    return existsSync(this.arquivo(cnpj));
  }

  guardar(cnpj: string, pfx: Buffer, senha: string): void {
    exigirCnpj(cnpj);
    if (pfx.length === 0 || pfx.length > 256 * 1024)
      throw new Error("Arquivo do certificado inválido.");
    try {
      // Abre o PFX com a senha: recusa arquivo corrompido ou senha errada antes de guardar.
      createSecureContext({ pfx, passphrase: senha });
    } catch {
      throw new Error("Não foi possível abrir o certificado. Confira o arquivo e a senha.");
    }
    const iv = randomBytes(12);
    const cifra = createCipheriv("aes-256-gcm", this.chave, iv);
    cifra.setAAD(Buffer.from(cnpj));
    const claro = Buffer.from(JSON.stringify({ pfx: pfx.toString("base64"), senha }), "utf8");
    const cifrado = Buffer.concat([cifra.update(claro), cifra.final()]);
    const conteudo = Buffer.concat([Buffer.from([VERSAO]), iv, cifra.getAuthTag(), cifrado]);
    writeFileSync(this.arquivo(cnpj), conteudo, { mode: 0o600 });
  }

  remover(cnpj: string): boolean {
    exigirCnpj(cnpj);
    if (!existsSync(this.arquivo(cnpj))) return false;
    rmSync(this.arquivo(cnpj));
    return true;
  }

  private abrir(cnpj: string): { pfx: Buffer; senha: string } {
    if (!existsSync(this.arquivo(cnpj))) {
      throw new Error(`Certificado A1 do CNPJ ${cnpj} não está instalado no emissor.`);
    }
    const bruto = readFileSync(this.arquivo(cnpj));
    if (bruto.length < 30 || bruto[0] !== VERSAO)
      throw new Error("Cofre de certificado em formato desconhecido.");
    try {
      const decifra = createDecipheriv("aes-256-gcm", this.chave, bruto.subarray(1, 13));
      decifra.setAAD(Buffer.from(cnpj));
      decifra.setAuthTag(bruto.subarray(13, 29));
      const claro = Buffer.concat([decifra.update(bruto.subarray(29)), decifra.final()]);
      const o = JSON.parse(claro.toString("utf8")) as { pfx: string; senha: string };
      return { pfx: Buffer.from(o.pfx, "base64"), senha: o.senha };
    } catch {
      throw new Error(
        "Não foi possível abrir o certificado guardado (chave mestra errada ou arquivo alterado).",
      );
    }
  }

  usar<T>(cnpj: string, trabalho: (pfx: string, senha: string) => T): T {
    exigirCnpj(cnpj);
    const { pfx, senha } = this.abrir(cnpj);
    const caminho = join(this.temporaria, `${randomBytes(12).toString("hex")}.pfx`);
    writeFileSync(caminho, pfx, { mode: 0o600 });
    try {
      return trabalho(caminho, senha);
    } finally {
      rmSync(caminho, { force: true });
    }
  }
}

/** Modo antigo (desenvolvimento): `<cnpj>.pfx` e `<cnpj>.senha` em claro numa pasta. Não use em produção. */
export class PastaCertificados implements ProvedorCertificado {
  private readonly pasta: string;
  constructor(pasta: string) {
    this.pasta = pasta;
  }
  existe(cnpj: string): boolean {
    return (
      existsSync(join(this.pasta, `${cnpj}.pfx`)) && existsSync(join(this.pasta, `${cnpj}.senha`))
    );
  }
  usar<T>(cnpj: string, trabalho: (pfx: string, senha: string) => T): T {
    if (!this.existe(cnpj))
      throw new Error(`Certificado A1 do CNPJ ${cnpj} não está instalado no emissor.`);
    return trabalho(
      join(this.pasta, `${cnpj}.pfx`),
      readFileSync(join(this.pasta, `${cnpj}.senha`), "utf8").trim(),
    );
  }
}
