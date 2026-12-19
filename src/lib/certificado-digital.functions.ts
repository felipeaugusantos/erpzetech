import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { certificadoDigitalSchema } from "./certificado-digital";

export const importarCertificadoDigital = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => certificadoDigitalSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: admin, error: papelErro } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "administrador",
    });
    if (papelErro || admin !== true)
      throw new Error("Somente o administrador da empresa pode importar o certificado.");
    const { data: perfil, error: perfilErro } = await supabase
      .from("profiles")
      .select("tenant_id, empresa_id")
      .eq("id", userId)
      .maybeSingle();
    if (perfilErro || !perfil?.tenant_id) throw new Error("Perfil sem empresa vinculada.");
    const { data: config, error: configErro } = await supabase
      .from("fiscal_config")
      .select("id, empresa_id")
      .eq("id", data.configId)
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
    const { conferirCertificado } = await import("./certificado-digital.server");
    const controle = conferirCertificado(data.nome, data.arquivo, data.senha, cnpj);
    const { acbr, emissor, emissorProprioAtivo } = await import("./acbr.server");
    const emissorConfigurado = Boolean(process.env["EMISSOR_URL"] && process.env["EMISSOR_TOKEN"]);
    // Com o emissor próprio já valendo em produção a ACBr API não é mais usada: o certificado vai só para o cofre dele.
    if (!emissorProprioAtivo("producao")) {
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
    if (emissorConfigurado) {
      try {
        await emissor("homologacao", `/empresas/${cnpj}/certificado`, {
          method: "PUT",
          body: { certificado: data.arquivo, password: data.senha },
        });
      } catch {
        // Idem: a resposta do emissor não é repassada, para não arriscar eco de certificado ou senha.
        throw new Error(
          "O emissor próprio não confirmou a importação do certificado. Confira a conexão e a chave do cofre do emissor.",
        );
      }
    }
    const { error } = await supabase
      .from("fiscal_config")
      .update({
        certificado_tipo: "A1",
        certificado_nome: data.nome,
        certificado_titular: controle.titular,
        certificado_validade: controle.validade,
      })
      .eq("id", config.id)
      .eq("tenant_id", perfil.tenant_id);
    if (error)
      throw new Error(
        "Certificado recebido pelo emissor, mas os dados de controle não foram salvos. Atualize a configuração fiscal antes de emitir.",
      );
    return { nome: data.nome, ...controle };
  });
