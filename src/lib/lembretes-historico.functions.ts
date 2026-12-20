import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { periodoLembretes, SITUACOES_LEMBRETE } from "./lembretes-historico";

const dataFiltro = z.union([z.literal(""), z.iso.date()]);
const filtro = z
  .object({
    inicio: dataFiltro,
    fim: dataFiltro,
    status: z.enum(["todos", "enviado", "nao_entregue", "cancelado", "pendente"]),
    pagina: z.number().int().min(1).max(100000),
  })
  .refine((d) => !d.inicio || !d.fim || d.inicio <= d.fim, "Período inválido.");

export type LinhaLembrete = {
  id: string;
  tipo: string;
  situacao: string;
  created_at: string;
  enviada_em: string | null;
  updated_at: string;
  tentativas: number;
  variaveis: { cliente?: string; pet?: string; data?: string; hora?: string; itens?: string };
};

export const listarLembretes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(filtro)
  .handler(async ({ data, context }) => {
    const periodo = periodoLembretes(data.inicio, data.fim);
    const base = () => {
      let q = context.supabase
        .from("wa_mensagens")
        .select("id, tipo, situacao, created_at, enviada_em, updated_at, tentativas, variaveis", {
          count: "exact",
        })
        .in("tipo", ["reforco_vacina", "retorno_consulta"]);
      if (periodo.inicio) q = q.gte("created_at", periodo.inicio);
      if (periodo.fim) q = q.lte("created_at", periodo.fim);
      return q;
    };
    const contar = async (situacoes: readonly string[]) => {
      let q = context.supabase
        .from("wa_mensagens")
        .select("id", { count: "exact", head: true })
        .in("tipo", ["reforco_vacina", "retorno_consulta"])
        .in("situacao", [...situacoes]);
      if (periodo.inicio) q = q.gte("created_at", periodo.inicio);
      if (periodo.fim) q = q.lte("created_at", periodo.fim);
      const r = await q;
      if (r.error) throw new Error("Não foi possível consultar o histórico de lembretes.");
      return r.count ?? 0;
    };
    let q = base();
    if (data.status !== "todos") q = q.in("situacao", [...SITUACOES_LEMBRETE[data.status]]);
    const [lista, enviado, naoEntregue, cancelado, pendente, entregue] = await Promise.all([
      q
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range((data.pagina - 1) * 30, data.pagina * 30 - 1),
      contar(SITUACOES_LEMBRETE.enviado),
      contar(SITUACOES_LEMBRETE.nao_entregue),
      contar(SITUACOES_LEMBRETE.cancelado),
      contar(SITUACOES_LEMBRETE.pendente),
      contar(["entregue", "lida"]),
    ]);
    if (lista.error) throw new Error("Não foi possível consultar o histórico de lembretes.");
    return {
      linhas: (lista.data ?? []) as unknown as LinhaLembrete[],
      total: lista.count ?? 0,
      resumo: { enviado, naoEntregue, cancelado, pendente, entregue },
    };
  });
