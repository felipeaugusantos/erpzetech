/* eslint-disable @typescript-eslint/no-explicit-any -- cliente Supabase sem tipos */
// O A1 guardado da empresa para aquele CNPJ. Só roda no servidor.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { carregarCertificadoDaEmpresa } from "./certificado-cofre.server";

export async function certificadoDoCnpj(tenantId: string, empresaId: string, cnpj: string) {
  const { data: configs, error: erroConfig } = await supabaseAdmin
    .from("fiscal_config")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("empresa_id", empresaId);
  if (erroConfig) throw erroConfig;
  const { data: certificados, error: erroCert } = await supabaseAdmin
    .from("fiscal_certificados" as never)
    .select("fiscal_config_id")
    .eq("tenant_id", tenantId)
    .eq("cnpj", cnpj)
    .in(
      "fiscal_config_id",
      (configs ?? []).map((c: any) => c.id),
    )
    .limit(1);
  if (erroCert) throw erroCert;
  const configId = (certificados as { fiscal_config_id: string }[] | null)?.[0]?.fiscal_config_id;
  if (!configId) {
    throw new Error(
      "Falta o certificado A1 deste CNPJ. Importe o certificado na configuração fiscal.",
    );
  }
  return carregarCertificadoDaEmpresa(tenantId, configId);
}
