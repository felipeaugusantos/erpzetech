/* eslint-disable @typescript-eslint/no-explicit-any -- cliente Supabase sem tipos e retorno do emissor */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { buscarPelaChave, desligarBuscaDoEmissor, rodarBusca } from "./distribuicao-busca.ts";
import { lerRetDist, montarConsChave, montarDistNsu } from "./distribuicao-dfe.ts";
import { empresasDaPessoa, exigirPapel, usaConsultaDireta } from "./nfe-recebidas-escopo.ts";
import {
  PAPEIS_MANIFESTACAO,
  cnpjParaDistribuicao,
  exigirCnpjPermitido,
  type TipoEvento,
} from "./nfe-recebidas.ts";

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

/** Permissão, certificado e emissor desligado: o que toda consulta à Sefaz precisa antes de sair. */
async function prepararConsulta(context: unknown, data: ReturnType<typeof entrada>) {
  const { supabase, userId } = context as Ctx;
  await exigirPapel(
    supabase,
    userId,
    PAPEIS_MANIFESTACAO,
    "Somente administrador, gestor ou financeiro pode buscar notas na Sefaz.",
  );
  const { tenantId, cnpj, empresa } = await empresaLigada(supabase, userId, data.cnpj);
  const { acbr, CODIGO_UF } = await import("./acbr.server");
  const { certificadoDoCnpj } = await import("./certificado-da-empresa.server");
  const { enviarSefaz } = await import("./sefaz-relay.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const cUF = CODIGO_UF[String(empresa.estado ?? "").toUpperCase()];
  if (!cUF) throw new Error("Informe a UF no cadastro da empresa.");

  const certificado = await certificadoDoCnpj(tenantId, empresa.id, cnpj);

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

  const xmlDe = (xml: string) =>
    enviarSefaz({
      uf: "AN",
      ambiente: data.ambiente,
      servico: "distribuicao",
      xml,
      ...certificado,
    }).then((r) => lerRetDist(r.corpo));
  return {
    supabaseAdmin,
    enviar: xmlDe,
    pedido: { ambiente: data.ambiente, cUF: String(cUF), cnpj },
    chave: { p_tenant: tenantId, p_cnpj: cnpj, p_ambiente: data.ambiente },
  };
}

export const buscarNaSefaz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(entrada)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin, enviar, pedido, chave } = await prepararConsulta(context, data);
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
      enviar: (ultNsu) => enviar(montarDistNsu({ ...pedido, ultNsu })),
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

export const buscarChaveNaSefaz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { cnpj: string; ambiente?: string; chaveAcesso: string }) => ({
    ...entrada(input),
    chaveAcesso: String(input?.chaveAcesso ?? "").replace(/\s/g, ""),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin, enviar, pedido, chave } = await prepararConsulta(context, data);
    const xml = montarConsChave({ ...pedido, chave: data.chaveAcesso });
    return buscarPelaChave({
      chave: data.chaveAcesso,
      reservar: async () => {
        const { data: liberado, error } = await supabaseAdmin.rpc("nfe_dist_reservar_chave", chave);
        if (error) throw new Error("Não foi possível iniciar a consulta.");
        return liberado === true;
      },
      enviar: () => enviar(xml),
      gravar: async (docs) => {
        const { error } = await supabaseAdmin.rpc("nfe_dist_gravar", {
          ...chave,
          p_documentos: docs,
          p_ult_nsu: null as unknown as string,
          p_max_nsu: null as unknown as string,
        });
        if (error) throw new Error("Não foi possível gravar a nota recebida.");
      },
      pausar: async () => {
        const { error } = await supabaseAdmin.rpc("nfe_dist_pausar", chave);
        if (error) console.error("nfe_dist_pausar:", error.message);
      },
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
    const manifestacoes = await supabaseAdmin
      .from("nfe_manifestacoes" as never)
      .select("chave_acesso, tipo_evento")
      .eq("tenant_id", tenantId)
      .eq("cnpj", cnpj)
      .eq("ambiente", data.ambiente)
      .eq("status", "registrado")
      .in(
        "chave_acesso",
        (lista.data ?? []).map((n) => n.chave_acesso),
      )
      .order("created_at");
    if (manifestacoes.error) throw manifestacoes.error;
    // em ordem de data: a mais recente fica
    const ultima = new Map(
      ((manifestacoes.data ?? []) as { chave_acesso: string; tipo_evento: TipoEvento }[]).map(
        (m) => [m.chave_acesso, m.tipo_evento],
      ),
    );
    return {
      notas: (lista.data ?? []).map((n) => ({
        chave: n.chave_acesso,
        emitente: n.emitente ?? "",
        emitenteCnpj: n.emitente_cnpj ?? "",
        emissao: n.emissao,
        valor: Number(n.valor ?? 0),
        resumo: n.tipo === "resumo",
        cancelada: n.cancelada,
        manifestacao: ultima.get(n.chave_acesso) ?? null,
      })),
      total: lista.count ?? 0,
      porPagina: POR_PAGINA,
      ultimaConsulta: estado.data?.ultima_consulta ?? null,
      bloqueadoAte: estado.data?.bloqueado_ate ?? null,
      mensagem: estado.data?.mensagem ?? null,
    };
  });

/** O XML original de uma nota completa, para baixar ou gerar o PDF no navegador. */
export const xmlDaSefaz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { cnpj: string; ambiente?: string; chave: string }) => ({
    ...entrada(input),
    chave: String(input?.chave ?? ""),
  }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as unknown as Ctx;
    // o XML traz os preços de compra: só quem manifesta (os papéis do desenho) baixa
    await exigirPapel(
      supabase,
      userId,
      PAPEIS_MANIFESTACAO,
      "Somente administrador, gestor ou financeiro pode baixar o XML da nota.",
    );
    const { tenantId, cnpj } = await empresaLigada(supabase, userId, data.cnpj);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: nota, error } = await supabaseAdmin
      .from("nfe_dist_documentos")
      .select("xml")
      .eq("tenant_id", tenantId)
      .eq("cnpj", cnpj)
      .eq("ambiente", data.ambiente)
      .eq("chave_acesso", data.chave)
      .maybeSingle();
    if (error) throw error;
    if (!nota?.xml) throw new Error("O XML completo desta nota ainda não chegou da Sefaz.");
    return { xml: nota.xml };
  });
