/* eslint-disable @typescript-eslint/no-explicit-any -- cliente Supabase injetado pelas funções de servidor */
// Funções de servidor do contador: lista das notas da empresa autorizada e download do XML autorizado.
// Cada chamada confere de novo o acesso (revogação vale na hora). O cliente só informa o id da nota: o id do
// emissor, a empresa e o ambiente vêm do banco, e a leitura passa pelo RLS do contador.
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth as requireAuth } from "@/integrations/supabase/auth-middleware";
import { pedidoSemEntrada } from "./contabil.ts";
import { conferirNotaDoContador, exigirContador } from "./contador-escopo.ts";
import {
  listarEntradas,
  listarSaidas,
  xmlAutorizado,
  xmlDaNotaSemEntrada,
  xmlDeEntrada,
} from "./contabil-xml.server.ts";

type Ctx = { supabase: any; userId: string };

export const contadorNotas = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input: { mes: string }) => ({ mes: String(input?.mes ?? "") }))
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    const acesso = await exigirContador(supabase);
    const notas = await listarSaidas(supabase, acesso.empresa_id, data.mes);
    return { empresa: { nome: acesso.empresa_nome, cnpj: acesso.cnpj }, notas };
  });

export const contadorXml = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input: { nfeId: string }) => {
    const id = String(input?.nfeId ?? "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      throw new Error("Nota fiscal não informada");
    }
    return { nfeId: id };
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    const acesso = await exigirContador(supabase);
    const { data: nota, error } = await supabase
      .from("nfe")
      .select("id, empresa_id, situacao, provider, provider_id, retorno, chave, ambiente")
      .eq("id", data.nfeId)
      .maybeSingle();
    if (error) throw new Error("Não foi possível ler a nota");
    const alvo = conferirNotaDoContador(nota, acesso);

    const xml = await xmlAutorizado({
      provider: alvo.provider,
      provider_id: alvo.providerId,
      ambiente: alvo.ambiente,
      retorno: alvo.retorno,
    });
    return { xml, nome: `${alvo.chave ?? data.nfeId}.xml` };
  });

export const contadorEntradas = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input: { mes: string }) => ({ mes: String(input?.mes ?? "") }))
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    const acesso = await exigirContador(supabase);
    const notas = await listarEntradas(supabase, acesso.empresa_id, data.mes);
    return { empresa: { nome: acesso.empresa_nome, cnpj: acesso.cnpj }, notas };
  });

export const contadorXmlEntrada = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input: { compraId: string }) => {
    const id = String(input?.compraId ?? "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      throw new Error("Compra não informada");
    }
    return { compraId: id };
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    await exigirContador(supabase);
    // o banco só entrega o XML da empresa do contador
    return { xml: await xmlDeEntrada(supabase, data.compraId) };
  });

export const contadorXmlSemEntrada = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator(pedidoSemEntrada)
  .handler(async ({ data, context }) => {
    const { supabase } = context as unknown as Ctx;
    const acesso = await exigirContador(supabase);
    const { empresa_id } = acesso;
    return { xml: await xmlDaNotaSemEntrada(supabase, empresa_id, data.chave, data.ambiente) };
  });
