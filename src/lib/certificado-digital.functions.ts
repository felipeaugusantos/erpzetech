/* eslint-disable @typescript-eslint/no-explicit-any -- cliente Supabase do middleware sem tipos do banco */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { certificadoDigitalSchema } from "./certificado-digital";

/** Só o administrador da empresa mexe no certificado; a configuração fiscal precisa ser da empresa dele. */
async function autorizarAdministrador(
  context: { supabase: any; userId: string },
  configId: string,
) {
  const { supabase, userId } = context;
  const { data: admin, error: papelErro } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "administrador",
  });
  if (papelErro || admin !== true)
    throw new Error("Somente o administrador da empresa pode alterar o certificado.");
  const { data: perfil, error: perfilErro } = await supabase
    .from("profiles")
    .select("tenant_id, empresa_id")
    .eq("id", userId)
    .maybeSingle();
  if (perfilErro || !perfil?.tenant_id) throw new Error("Perfil sem empresa vinculada.");
  const { data: config, error: configErro } = await supabase
    .from("fiscal_config")
    .select("id, empresa_id")
    .eq("id", configId)
    .eq("tenant_id", perfil.tenant_id)
    .maybeSingle();
  if (
    configErro ||
    !config?.empresa_id ||
    (perfil.empresa_id && config.empresa_id !== perfil.empresa_id)
  )
    throw new Error("Configuração fiscal da empresa não encontrada.");
  const { data: empresa, error: empresaErro } = await supabase
    .from("empresas")
    .select("cnpj")
    .eq("id", config.empresa_id)
    .eq("tenant_id", perfil.tenant_id)
    .maybeSingle();
  const cnpj = empresa?.cnpj?.replace(/\D/g, "") ?? "";
  if (empresaErro || cnpj.length !== 14)
    throw new Error("Cadastre o CNPJ da empresa emitente antes de importar.");
  return { tenantId: perfil.tenant_id as string, configId: config.id as string, cnpj };
}

export const importarCertificadoDigital = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => certificadoDigitalSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { tenantId, configId, cnpj } = await autorizarAdministrador(context, data.configId);
    const { conferirCertificado } = await import("./certificado-digital.server");
    const controle = conferirCertificado(data.nome, data.arquivo, data.senha, cnpj);

    // 1) Cofre próprio: o certificado fica cifrado no banco (a chave está só nos segredos do servidor).
    const { cifrarCertificado, CofreNaoConfigurado } = await import("./certificado-cofre.server");
    const acbrAtivo = Boolean(process.env["ACBR_CLIENT_ID"] && process.env["ACBR_CLIENT_SECRET"]);
    let cifrado: Awaited<ReturnType<typeof cifrarCertificado>> | null = null;
    try {
      cifrado = await cifrarCertificado({
        tenantId,
        fiscalConfigId: configId,
        pfxBase64: data.arquivo,
        senha: data.senha,
      });
    } catch (e) {
      // Cofre ainda sem chave: só segue se o emissor atual (ACBr) puder receber o certificado.
      if (!(e instanceof CofreNaoConfigurado)) {
        throw new Error("Não foi possível proteger o certificado. Tente de novo.");
      }
      if (!acbrAtivo) throw new Error(e.message);
    }

    // 2) Emissor atual (ACBr), enquanto estiver configurado.
    if (acbrAtivo) {
      const { acbr } = await import("./acbr.server");
      try {
        await acbr("producao", `/empresas/${cnpj}/certificado`, {
          method: "PUT",
          body: { certificado: data.arquivo, password: data.senha },
        });
      } catch {
        // Never propagate provider payloads: they can contain certificate/password values.
        throw new Error(
          "O emissor fiscal não confirmou a importação. Confira a conexão e se a empresa está cadastrada no emissor.",
        );
      }
    }

    if (cifrado) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: erroCofre } = await supabaseAdmin.from("fiscal_certificados" as never).upsert(
        {
          tenant_id: tenantId,
          fiscal_config_id: configId,
          cnpj,
          ...cifrado,
          validade: controle.validade,
          criado_por: userId,
          atualizado_em: new Date().toISOString(),
        } as never,
        { onConflict: "fiscal_config_id" },
      );
      if (erroCofre) throw new Error("Não foi possível guardar o certificado. Tente de novo.");
    }

    const { error } = await supabase
      .from("fiscal_config")
      .update({
        certificado_tipo: "A1",
        certificado_nome: data.nome,
        certificado_titular: controle.titular,
        certificado_validade: controle.validade,
      })
      .eq("id", configId)
      .eq("tenant_id", tenantId);
    if (error)
      throw new Error(
        "Certificado recebido pelo emissor, mas os dados de controle não foram salvos. Atualize a configuração fiscal antes de emitir.",
      );
    return { nome: data.nome, ...controle };
  });

/** Apaga o certificado guardado e limpa os dados de controle. Não mexe no que o emissor externo já recebeu. */
export const removerCertificadoDigital = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ configId: z.guid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { tenantId, configId } = await autorizarAdministrador(context, data.configId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: erroCofre } = await supabaseAdmin
      .from("fiscal_certificados" as never)
      .delete()
      .eq("tenant_id", tenantId)
      .eq("fiscal_config_id", configId);
    if (erroCofre) throw new Error("Não foi possível remover o certificado. Tente de novo.");
    const { error } = await context.supabase
      .from("fiscal_config")
      .update({
        certificado_tipo: null,
        certificado_nome: null,
        certificado_titular: null,
        certificado_validade: null,
      })
      .eq("id", configId)
      .eq("tenant_id", tenantId);
    if (error) throw new Error("Certificado removido, mas os dados de controle não foram limpos.");
    return { removido: true };
  });
