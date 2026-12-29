// Manifestação direto na Sefaz: liga a ordem do envio ao banco, ao cofre e ao serviço da VPS.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { certificadoDoCnpj } from "./certificado-da-empresa.server";
import { enviarManifestacao } from "./manifestacao-envio.ts";
import { lerRetEnvEvento, montarEventoManifestacao } from "./manifestacao-sefaz.ts";
import { abrirPfx } from "./nfe-assinatura.ts";
import type { PedidoManifestacao } from "./nfe-recebidas.ts";
import { enviarSefaz } from "./sefaz-relay.server";

export async function manifestarNaSefaz(p: {
  tenantId: string;
  empresaId: string;
  cnpj: string;
  ambiente: "producao" | "homologacao";
  userId: string;
  pedido: PedidoManifestacao;
  emitente: string | null;
  valor: number | null;
}) {
  const { pedido, tenantId, cnpj, ambiente } = p;
  const certificado = await certificadoDoCnpj(tenantId, p.empresaId, cnpj);
  // monta e assina antes de registrar: justificativa recusada não vira pendência
  const xml = montarEventoManifestacao({
    ambiente,
    cnpj,
    chave: pedido.chave,
    tipo: pedido.tipo,
    justificativa: pedido.justificativa,
    agora: new Date(),
    emitente: abrirPfx(certificado.pfxBase64, certificado.senha),
  });
  const eventoDaChave = (status: string) =>
    supabaseAdmin
      .from("nfe_manifestacoes" as never)
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("cnpj", cnpj)
      .eq("ambiente", ambiente)
      .eq("chave_acesso", pedido.chave)
      .eq("tipo_evento", pedido.tipo)
      .eq("status", status);
  return enviarManifestacao({
    nota: async () => {
      const { data, error } = await supabaseAdmin
        .from("nfe_dist_documentos")
        .select("cancelada")
        .eq("tenant_id", tenantId)
        .eq("cnpj", cnpj)
        .eq("ambiente", ambiente)
        .eq("chave_acesso", pedido.chave)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    jaRegistrada: async () => {
      const { data, error } = await eventoDaChave("registrado").limit(1);
      if (error) throw new Error(error.message);
      return (data ?? []).length > 0;
    },
    registrar: async () => {
      const campos = {
        justificativa: pedido.justificativa,
        mensagem: "Enviado à Sefaz, sem resposta registrada.",
        autor_id: p.userId,
      };
      const falha = "Não foi possível registrar a manifestação; nada foi enviado.";
      const anterior = await eventoDaChave("pendente").is("provider_id", null).limit(1);
      if (anterior.error) throw new Error(falha);
      const pendente = (anterior.data as { id: string }[] | null)?.[0];
      if (pendente) {
        const { error } = await supabaseAdmin
          .from("nfe_manifestacoes" as never)
          .update(campos as never)
          .eq("id", pendente.id)
          .eq("tenant_id", tenantId);
        if (error) throw new Error(falha);
        return { id: pendente.id, jaPendente: true };
      }
      const { data, error } = await supabaseAdmin
        .from("nfe_manifestacoes" as never)
        .insert({
          ...campos,
          tenant_id: tenantId,
          cnpj,
          ambiente,
          chave_acesso: pedido.chave,
          tipo_evento: pedido.tipo,
          status: "pendente",
          emitente: p.emitente,
          valor: p.valor,
        } as never)
        .select("id")
        .single();
      if (error) throw new Error(falha);
      return { id: (data as { id: string }).id, jaPendente: false };
    },
    agora: () => new Date(),
    enviar: async () => {
      const r = await enviarSefaz({
        uf: "AN",
        ambiente,
        servico: "evento",
        xml,
        ...certificado,
      });
      return lerRetEnvEvento(r.corpo);
    },
    concluir: async (id, patch) => {
      const { error } = await supabaseAdmin
        .from("nfe_manifestacoes" as never)
        .update(patch as never)
        .eq("id", id)
        .eq("tenant_id", tenantId);
      if (error) throw new Error(error.message);
    },
  });
}
