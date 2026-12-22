import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/lib/auth-sem-contador";

const BUCKET = "clinica-receitas-assinadas";
type Cliente = {
  rpc: (
    f: "_clinica_assinada_pode_enviar",
    a: { p_caminho: string },
  ) => PromiseLike<{ data: unknown; error: unknown }>;
};

// Confere no servidor que o PDF enviado traz uma assinatura digital válida (gov.br ou ICP-Brasil) antes de
// o banco aceitar o registro: marcas de assinatura sem a conta bater são recusadas e o arquivo é apagado.
// Só quem pode enviar o arquivo daquela receita (regra do banco) consegue pedir a conferência.
export const conferirReceitaAssinada = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        caminho: z
          .string()
          .min(10)
          .max(300)
          .regex(/^[0-9a-f-]+\/[0-9a-f-]+\/[0-9a-f-]+\.pdf$/i),
      })
      .strict()
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const pode = await (context.supabase as unknown as Cliente).rpc(
      "_clinica_assinada_pode_enviar",
      {
        p_caminho: data.caminho,
      },
    );
    if (pode.error || pode.data !== true) throw new Error("Arquivo inválido");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const arq = await supabaseAdmin.storage.from(BUCKET).download(data.caminho);
    if (arq.error || !arq.data) throw new Error("Arquivo não enviado");
    // confere a assinatura de verdade (arquivo inteiro, conta da assinatura e cadeia até a raiz oficial)
    const { conferirAssinaturaPdf } = await import("@/lib/pdf-assinatura");
    const conferencia = await conferirAssinaturaPdf(new Uint8Array(await arq.data.arrayBuffer()));
    if (!conferencia.assinado) {
      await supabaseAdmin.storage.from(BUCKET).remove([data.caminho]);
      return { assinado: false as const, motivo: conferencia.motivo };
    }
    const gravou = await supabaseAdmin
      .from("pet_documento_assinatura_conferencias")
      .upsert({ caminho: data.caminho, conferido_por: context.userId });
    if (gravou.error) throw new Error("Não foi possível conferir a assinatura");
    return { assinado: true as const };
  });
