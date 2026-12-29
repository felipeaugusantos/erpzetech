/* eslint-disable @typescript-eslint/no-explicit-any -- cliente Supabase sem tipos e retorno do emissor */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { desligarBuscaDoEmissor, rodarBusca } from "./distribuicao-busca.ts";
import { lerRetDist, montarDistNsu } from "./distribuicao-dfe.ts";
import { empresasDaPessoa, exigirPapel, usaConsultaDireta } from "./nfe-recebidas-escopo.ts";
import { PAPEIS_MANIFESTACAO, cnpjParaDistribuicao, exigirCnpjPermitido } from "./nfe-recebidas.ts";

/** Notas contra o CNPJ direto na Sefaz (Distribuição de DF-e), só onde a equipe ligou. */

type Ctx = { supabase: any; userId: string };
type Ambiente = "homologacao" | "producao";

const POR_PAGINA = 25;
const entrada = (input: { cnpj: string; ambiente?: string }) => ({
  cnpj: String(input?.cnpj ?? ""),
  ambiente: (input?.ambiente === "producao" ? "producao" : "homologacao") as Ambiente,
});

/** Empresa da pessoa com aquele CNPJ e com a consulta direta ligada. */
async function empresaLigada(supabase: any, userId: string, cnpjPedido: string) {
  const { tenantId, empresas } = await empresasDaPessoa(supabase, userId);
  const cnpj = exigirCnpjPermitido(
    cnpjPedido,
    empresas.map((e) => String(e.cnpj)),
  );
  const empresa = empresas.find((e) => cnpjParaDistribuicao(e.cnpj) === cnpj);
  if (!empresa || !(await usaConsultaDireta(supabase, tenantId, empresa.id))) {
    throw new Error("A consulta direta na Sefaz não está ligada para esta empresa.");
  }
  return { tenantId, cnpj, empresa };
}

export const buscarNaSefaz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(entrada)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as unknown as Ctx;
    await exigirPapel(
      supabase,
      userId,
      PAPEIS_MANIFESTACAO,
      "Somente administrador, gestor ou financeiro pode buscar notas na Sefaz.",
    );
    const { tenantId, cnpj, empresa } = await empresaLigada(supabase, userId, data.cnpj);
    const { acbr, CODIGO_UF } = await import("./acbr.server");
    const { carregarCertificadoDaEmpresa } = await import("./certificado-cofre.server");
    const { enviarSefaz } = await import("./sefaz-relay.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const cUF = CODIGO_UF[String(empresa.estado ?? "").toUpperCase()];
    if (!cUF) throw new Error("Informe a UF no cadastro da empresa.");

    const { data: configs, error: erroConfig } = await supabaseAdmin
      .from("fiscal_config")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("empresa_id", empresa.id);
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
    const certificado = await carregarCertificadoDaEmpresa(tenantId, configId);

    const caminho = `/empresas/${cnpj}/distnfe`;
    await desligarBuscaDoEmissor({
      configurado: Boolean(process.env["ACBR_CLIENT_ID"] && process.env["ACBR_CLIENT_SECRET"]),
      ler: async () => {
        const r = await acbr<any>(data.ambiente, caminho);
        return {
          distribuicao_automatica: r?.distribuicao_automatica === true,
          distribuicao_intervalo_horas: Number(r?.distribuicao_intervalo_horas ?? 24),
          ciencia_automatica: r?.ciencia_automatica === true,
        };
      },
      desligar: async (config) => {
        await acbr(data.ambiente, caminho, {
          method: "PUT",
          body: { ...config, ambiente: data.ambiente },
        });
      },
    });

    const chave = { p_tenant: tenantId, p_cnpj: cnpj, p_ambiente: data.ambiente };
    return rodarBusca({
      reservar: async () => {
        const { data: linhas, error } = await supabaseAdmin.rpc("nfe_dist_reservar", chave);
        if (error || !linhas?.[0]) throw new Error("Não foi possível iniciar a consulta.");
        const l = linhas[0];
        return {
          reservado: l.reservado,
          ultNsu: l.ult_nsu,
          bloqueadoAte: l.bloqueado_ate,
          nsuRecusado: l.nsu_recusado,
        };
      },
      enviar: async (ultNsu) => {
        const r = await enviarSefaz({
          uf: "AN",
          ambiente: data.ambiente,
          servico: "distribuicao",
          xml: montarDistNsu({ ambiente: data.ambiente, cUF: String(cUF), cnpj, ultNsu }),
          ...certificado,
        });
        return lerRetDist(r.corpo);
      },
      gravar: async (docs, ultNsu, maxNsu) => {
        const { error } = await supabaseAdmin.rpc("nfe_dist_gravar", {
          ...chave,
          p_documentos: docs,
          p_ult_nsu: ultNsu as string,
          p_max_nsu: maxNsu as string,
        });
        if (error) throw new Error("Não foi possível gravar os documentos recebidos.");
      },
      encerrar: async (bloqueadoAte, mensagem, nsuRecusado) => {
        const { error } = await supabaseAdmin.rpc("nfe_dist_encerrar", {
          ...chave,
          p_bloqueado_ate: bloqueadoAte as string,
          p_mensagem: mensagem.slice(0, 500),
          ...(nsuRecusado ? { p_nsu_recusado: nsuRecusado } : {}),
        });
        if (error) console.error("nfe_dist_encerrar:", error.message);
      },
      agora: () => new Date(),
    });
  });

export const listarDaSefaz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { cnpj: string; ambiente?: string; pagina?: number }) => ({
    ...entrada(input),
    pagina: Math.max(0, Math.trunc(Number(input?.pagina ?? 0)) || 0),
  }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as unknown as Ctx;
    const { tenantId, cnpj } = await empresaLigada(supabase, userId, data.cnpj);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [lista, estado] = await Promise.all([
      supabaseAdmin
        .from("nfe_dist_documentos")
        .select("chave_acesso, tipo, emitente, emitente_cnpj, emissao, valor, cancelada", {
          count: "exact",
        })
        .eq("tenant_id", tenantId)
        .eq("cnpj", cnpj)
        .eq("ambiente", data.ambiente)
        .neq("tipo", "cancelamento")
        .order("emissao", { ascending: false })
        .order("chave_acesso")
        .range(data.pagina * POR_PAGINA, (data.pagina + 1) * POR_PAGINA - 1),
      supabaseAdmin
        .from("nfe_dist_estado")
        .select("ultima_consulta, bloqueado_ate, mensagem")
        .eq("tenant_id", tenantId)
        .eq("cnpj", cnpj)
        .eq("ambiente", data.ambiente)
        .maybeSingle(),
    ]);
    if (lista.error) throw lista.error;
    if (estado.error) throw estado.error;
    return {
      notas: (lista.data ?? []).map((n) => ({
        chave: n.chave_acesso,
        emitente: n.emitente ?? "",
        emitenteCnpj: n.emitente_cnpj ?? "",
        emissao: n.emissao,
        valor: Number(n.valor ?? 0),
        resumo: n.tipo === "resumo",
        cancelada: n.cancelada,
      })),
      total: lista.count ?? 0,
      porPagina: POR_PAGINA,
      ultimaConsulta: estado.data?.ultima_consulta ?? null,
      bloqueadoAte: estado.data?.bloqueado_ate ?? null,
      mensagem: estado.data?.mensagem ?? null,
    };
  });
