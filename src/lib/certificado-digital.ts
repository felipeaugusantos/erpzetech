import { z } from "zod";

export const LIMITE_CERTIFICADO = 1024 * 1024;
export const certificadoDigitalSchema = z.object({
  configId: z.guid(),
  nome: z
    .string()
    .min(1)
    .max(200)
    .regex(/\.(pfx|p12)$/i, "Selecione um certificado A1 .pfx ou .p12."),
  arquivo: z
    .string()
    .min(4)
    .max(4 * Math.ceil(LIMITE_CERTIFICADO / 3))
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, "Arquivo inválido."),
  senha: z.string().min(1, "Informe a senha do certificado.").max(256),
});

export function validarArquivoCertificado(nome: string, tamanho: number) {
  if (!/\.(pfx|p12)$/i.test(nome)) throw new Error("Selecione um certificado A1 .pfx ou .p12.");
  if (tamanho <= 0 || tamanho > LIMITE_CERTIFICADO)
    throw new Error("O certificado deve ter até 1 MB e não pode estar vazio.");
}
