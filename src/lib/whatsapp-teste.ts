import { z } from "zod";
import { MENSAGEM_PADRAO, telefoneWhatsApp } from "./contato-pet.ts";
import { textoDoItem } from "./whatsapp-despacho.ts";

export const entradaTesteWhatsApp = z.object({
  numero: z
    .string()
    .max(30)
    .transform(telefoneWhatsApp)
    .refine((v) => v !== null, "Informe o número com DDD"),
  modelo: z.enum(["vacina_antes", "vacina_atrasada", "consulta_antes"]),
  tutor: z.string().trim().min(1).max(100),
  pet: z.string().trim().min(1).max(100),
  data: z.iso.date(),
  itens: z.string().trim().max(200),
});

export function textoTesteWhatsApp(
  dados: z.output<typeof entradaTesteWhatsApp>,
  loja: string,
  modeloSalvo?: string | null,
) {
  return textoDoItem({
    id: "teste",
    tenant_id: "",
    instancia: "",
    numero: dados.numero ?? "",
    tipo: dados.modelo === "consulta_antes" ? "retorno_consulta" : "reforco_vacina",
    tentativas: 1,
    modelo: modeloSalvo?.trim() || MENSAGEM_PADRAO[dados.modelo],
    loja,
    variaveis: { cliente: dados.tutor, pet: dados.pet, data: dados.data, itens: dados.itens },
  });
}

/** Teto de testes por pessoa a cada 24 horas. */
export const MAX_TESTES_DIA = 10;
/** Quantos números diferentes uma pessoa pode usar em testes a cada 30 dias. */
export const MAX_NUMEROS_TESTE_30D = 2;

/**
 * O teste vai para o telefone do cadastro de quem testa, que a própria pessoa edita:
 * o teto diário e o limite de números diferentes impedem trocar o telefone a cada envio
 * para usar o WhatsApp da clínica como canal para terceiros.
 */
export function limiteTesteWhatsApp(
  anteriores: { numero: string; created_at: string }[],
  numero: string,
  agora: Date = new Date(),
): string | null {
  const t = agora.getTime();
  const dia = 24 * 3600 * 1000;
  const recentes = anteriores.filter((a) => {
    const q = new Date(a.created_at).getTime();
    return !Number.isNaN(q) && t - q < 30 * dia;
  });
  const hoje = recentes.filter((a) => t - new Date(a.created_at).getTime() < dia);
  if (hoje.length >= MAX_TESTES_DIA)
    return `Limite de ${MAX_TESTES_DIA} testes por dia atingido. Tente novamente amanhã.`;
  const numeros = new Set(recentes.map((a) => a.numero));
  if (!numeros.has(numero) && numeros.size >= MAX_NUMEROS_TESTE_30D)
    return `Você já testou em ${MAX_NUMEROS_TESTE_30D} números diferentes nos últimos 30 dias. Use um deles ou peça a outra pessoa da equipe para testar.`;
  return null;
}
