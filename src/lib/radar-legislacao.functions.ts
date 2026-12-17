import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/lib/auth-sem-contador";

// Painel do radar de legislação: só a equipe Ze Tech. As tabelas são exclusivas da chave de serviço,
// então toda leitura e ação confere antes o acesso de operador da pessoa.
type Cliente = { rpc: (f: "eh_saas_operador") => PromiseLike<{ data: unknown; error: unknown }> };
async function exigirEquipe(supabase: unknown) {
  const acesso = await (supabase as Cliente).rpc("eh_saas_operador");
  if (acesso.error || acesso.data !== true) throw new Error("Área exclusiva da equipe Ze Tech.");
}

export const consultarRadar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ mostrarBase: z.boolean() }).strict().parse(d))
  .handler(async ({ data, context }) => {
    await exigirEquipe(context.supabase);
    const { painelDoRadar } = await import("@/lib/radar-legislacao.server");
    return painelDoRadar(data.mostrarBase);
  });

export const verificarRadarAgora = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await exigirEquipe(context.supabase);
    const { rodarRadar } = await import("@/lib/radar-legislacao.server");
    return rodarRadar("manual");
  });

const item = (d: unknown) => z.object({ id: z.guid() }).strict().parse(d);

export const abrirChamadoRadar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(item)
  .handler(async ({ data, context }) => {
    await exigirEquipe(context.supabase);
    const { abrirChamadoDoItem } = await import("@/lib/radar-legislacao.server");
    return abrirChamadoDoItem(data.id);
  });

export const dispensarRadar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(item)
  .handler(async ({ data, context }) => {
    await exigirEquipe(context.supabase);
    const { dispensarItem } = await import("@/lib/radar-legislacao.server");
    await dispensarItem(data.id);
    return { ok: true };
  });
