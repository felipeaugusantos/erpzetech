/* eslint-disable @typescript-eslint/no-explicit-any -- cliente Supabase injetado pelas funções de servidor */
// Painel contábil da empresa (administrador e gestor). O contador usa contador.functions.ts.
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import {
  listarEntradas,
  listarSaidas,
  xmlAutorizado,
  xmlDaNotaSemEntrada,
  xmlDeEntrada,
} from "./contabil-xml.server.ts";
import { pedidoSemEntrada } from "./contabil.ts";
import { SITUACOES_COM_XML } from "./contador-escopo.ts";

type Ctx = { supabase: any; userId: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Só administrador e gestor; devolve a conta e, se o perfil for preso a uma empresa, qual. */
async function escopoContabil(supabase: any, userId: string) {
  const respostas = await Promise.all(
    ["administrador", "gestor"].map((r) =>
      supabase.rpc("has_role", { _user_id: userId, _role: r }),
    ),
  );
  if (!respostas.some((r: any) => r.data === true))
    throw new Error("Somente administrador ou gestor pode usar o painel contábil.");
  const { data: perfil, error } = await supabase
    .from("profiles")
    .select("tenant_id, empresa_id")
    .eq("id", userId)
    .maybeSingle();
  if (error || !perfil?.tenant_id) throw new Error("Perfil sem empresa vinculada.");
  return {
    tenantId: perfil.tenant_id as string,
    empresaId: (perfil.empresa_id as string | null) ?? null,
  };
}

export const contabilEmpresas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as unknown as Ctx;
    const escopo = await escopoContabil(supabase, userId);
    let q = supabase
      .from("empresas")
      .select("id, razao_social, nome_fantasia, cnpj")
      .eq("tenant_id", escopo.tenantId);
    if (escopo.empresaId) q = q.eq("id", escopo.empresaId);
    const { data, error } = await q.order("razao_social");
    if (error) throw new Error("Não foi possível listar as empresas");
    return ((data ?? []) as any[]).map((e) => ({
      id: e.id as string,
      nome: String(e.nome_fantasia || e.razao_social || "Empresa"),
      cnpj: (e.cnpj as string | null) ?? null,
    }));
  });

function pedidoDoMes(input: { mes: string; empresaId: string }) {
  if (!UUID.test(String(input?.empresaId ?? ""))) throw new Error("Empresa não informada");
  return { mes: String(input?.mes ?? ""), empresaId: input.empresaId };
}

function idDaCompra(input: { compraId: string }) {
  if (!UUID.test(String(input?.compraId ?? ""))) throw new Error("Compra não informada");
  return { compraId: input.compraId };
}

export const contabilSaidas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(pedidoDoMes)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as unknown as Ctx;
    const escopo = await escopoContabil(supabase, userId);
    if (escopo.empresaId && escopo.empresaId !== data.empresaId)
      throw new Error("Empresa não encontrada");
    // o RLS do usuário limita à conta dele
    return listarSaidas(supabase, data.empresaId, data.mes);
  });

export const contabilXmlSaida = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { nfeId: string }) => {
    if (!UUID.test(String(input?.nfeId ?? ""))) throw new Error("Nota fiscal não informada");
    return { nfeId: input.nfeId };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as unknown as Ctx;
    const escopo = await escopoContabil(supabase, userId);
    const { data: nota, error } = await supabase
      .from("nfe")
      .select(
        "id, tenant_id, empresa_id, situacao, modelo, provider, provider_id, retorno, chave, ambiente",
      )
      .eq("id", data.nfeId)
      .maybeSingle();
    if (error) throw new Error("Não foi possível ler a nota");
    if (
      !nota ||
      nota.tenant_id !== escopo.tenantId ||
      (escopo.empresaId && nota.empresa_id !== escopo.empresaId) ||
      nota.modelo === "nfse" ||
      !(SITUACOES_COM_XML as readonly string[]).includes(nota.situacao)
    )
      throw new Error("Nota fiscal não encontrada");
    return { xml: await xmlAutorizado(nota), nome: `${nota.chave ?? nota.id}.xml` };
  });

// Entradas: as funções do banco conferem papel, conta e empresa em cada chamada.
export const contabilEntradas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(pedidoDoMes)
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    return listarEntradas(supabase, data.empresaId, data.mes);
  });

export const contabilXmlEntrada = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idDaCompra)
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    return { xml: await xmlDeEntrada(supabase, data.compraId) };
  });

export const contabilXmlSemEntrada = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { empresaId: string; chave: string; ambiente: string }) => {
    if (!UUID.test(String(input?.empresaId ?? ""))) throw new Error("Empresa não informada");
    return { empresaId: input.empresaId, ...pedidoSemEntrada(input) };
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    return { xml: await xmlDaNotaSemEntrada(supabase, data.empresaId, data.chave, data.ambiente) };
  });

export const contabilAnexarXml = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { compraId: string; xml: string }) => {
    const xml = String(input?.xml ?? "");
    if (!xml || xml.length > 5_000_000) throw new Error("Envie um XML de até 5 MB");
    return { ...idDaCompra(input), xml };
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    // só entra como "XML original" o arquivo cuja assinatura do emitente confere
    const { conferirAssinaturaNfe } = await import("./nfe-xml-assinatura.ts");
    const assinatura = conferirAssinaturaNfe(data.xml);
    if (!assinatura.ok) throw new Error(`XML recusado: ${assinatura.motivo}`);
    const { error } = await supabase.rpc("compra_xml_anexar", {
      p_compra_id: data.compraId,
      p_xml: data.xml,
    });
    if (error)
      throw new Error(error.code === "P0001" ? error.message : "Não foi possível guardar o XML");
    return { ok: true };
  });
