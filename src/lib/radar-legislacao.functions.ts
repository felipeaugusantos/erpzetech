import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { exigirAdminDosAvisos } from "@/lib/equipe-ze-tech";
import { LIMITE_TELEFONES_AVISO, lerTelefonesDeAviso } from "@/lib/radar-legislacao";

// Painel do radar de legislação: só a equipe Ze Tech. As tabelas são exclusivas da chave de serviço,
// então toda leitura e ação confere antes o acesso de operador da pessoa.
type Cliente = { rpc: (f: "eh_saas_operador") => PromiseLike<{ data: unknown; error: unknown }> };
async function exigirEquipe(supabase: unknown) {
  const acesso = await (supabase as Cliente).rpc("eh_saas_operador");
  if (acesso.error || acesso.data !== true) throw new Error("Área exclusiva da equipe Ze Tech.");
}
// Destinatários e envio de teste: só o administrador principal, para que nenhum outro operador
// consiga mandar mensagem pelo WhatsApp da equipe a um número qualquer.
async function exigirAdminAvisos(supabase: unknown, userId: string) {
  const acesso = await (supabase as Cliente).rpc("eh_saas_operador");
  exigirAdminDosAvisos(userId, acesso.error ? false : acesso.data);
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

export const salvarAvisosRadar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        whatsappAtivo: z.boolean(),
        emailAtivo: z.boolean(),
        telefones: z.string().max(600),
      })
      .strict()
      .transform((v, ctx) => {
        const { validos, invalidos } = lerTelefonesDeAviso(v.telefones);
        if (invalidos.length > 0)
          ctx.addIssue({ code: "custom", message: `Número inválido: ${invalidos[0]}` });
        if (validos.length > LIMITE_TELEFONES_AVISO)
          ctx.addIssue({
            code: "custom",
            message: `Cadastre no máximo ${LIMITE_TELEFONES_AVISO} números.`,
          });
        return { whatsappAtivo: v.whatsappAtivo, emailAtivo: v.emailAtivo, telefones: validos };
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await exigirAdminAvisos(context.supabase, context.userId);
    const { salvarConfigDosAvisos } = await import("@/lib/radar-legislacao.server");
    await salvarConfigDosAvisos(data, context.userId);
    return { ok: true };
  });

export const testarAvisosRadar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await exigirAdminAvisos(context.supabase, context.userId);
    const { enviarAvisoDeTeste } = await import("@/lib/radar-legislacao.server");
    return enviarAvisoDeTeste();
  });
