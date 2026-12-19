import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { CAMINHO_DE_IMAGEM } from "@/lib/propagandas-login";

// Cadastro das propagandas da tela de login: só a equipe Ze Tech. A tabela é gravada com a chave
// de serviço, então toda leitura e ação confere antes o acesso de operador da pessoa.
type Cliente = { rpc: (f: "eh_saas_operador") => PromiseLike<{ data: unknown; error: unknown }> };
async function exigirEquipe(supabase: unknown) {
  const acesso = await (supabase as Cliente).rpc("eh_saas_operador");
  if (acesso.error || acesso.data !== true) throw new Error("Área exclusiva da equipe Ze Tech.");
}

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const propaganda = z
  .object({
    id: z.guid().optional(),
    titulo: z.string().trim().min(1).max(120),
    link: z
      .string()
      .trim()
      .max(500)
      .regex(/^https:\/\/\S+$/)
      .nullable(),
    imagemCaminho: z.string().regex(CAMINHO_DE_IMAGEM),
    inicio: dia,
    fim: dia.nullable(),
    ativo: z.boolean(),
    ordem: z.number().int().min(0).max(999),
  })
  .strict()
  .refine((v) => v.fim === null || v.fim >= v.inicio, {
    message: "A data de fim não pode ser antes do início.",
  });

export const consultarPropagandas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({ de: dia, ate: dia })
      .strict()
      .refine((v) => v.ate >= v.de)
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await exigirEquipe(context.supabase);
    const { listarPropagandas } = await import("@/lib/propagandas-login.server");
    return listarPropagandas(data);
  });

export const salvarPropagandaLogin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => propaganda.parse(d))
  .handler(async ({ data, context }) => {
    await exigirEquipe(context.supabase);
    const { salvarPropaganda } = await import("@/lib/propagandas-login.server");
    return salvarPropaganda(data, context.userId);
  });

export const ligarPropagandaLogin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.guid(), ativo: z.boolean() }).strict().parse(d))
  .handler(async ({ data, context }) => {
    await exigirEquipe(context.supabase);
    const { ligarPropaganda } = await import("@/lib/propagandas-login.server");
    await ligarPropaganda(data.id, data.ativo);
    return { ok: true };
  });

export const excluirPropagandaLogin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.guid() }).strict().parse(d))
  .handler(async ({ data, context }) => {
    await exigirEquipe(context.supabase);
    const { excluirPropaganda } = await import("@/lib/propagandas-login.server");
    await excluirPropaganda(data.id);
    return { ok: true };
  });
