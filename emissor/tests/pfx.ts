/** Gera um certificado PFX de teste (autoassinado) com openssl; devolve null se o openssl não existir. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function gerarPfx(senha: string): Buffer | null {
  try {
    const pasta = mkdtempSync(join(tmpdir(), "emissor-pfx-"));
    const chave = join(pasta, "k.pem");
    const cert = join(pasta, "c.pem");
    const pfx = join(pasta, "t.pfx");
    execFileSync(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        chave,
        "-out",
        cert,
        "-days",
        "2",
        "-subj",
        "/CN=TESTE",
      ],
      { stdio: "ignore" },
    );
    execFileSync(
      "openssl",
      ["pkcs12", "-export", "-inkey", chave, "-in", cert, "-out", pfx, "-passout", `pass:${senha}`],
      { stdio: "ignore" },
    );
    return readFileSync(pfx);
  } catch {
    return null;
  }
}
