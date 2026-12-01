import { useQuery } from "@tanstack/react-query";

import type { Entregador } from "@/lib/entregadores";
import { CHAVE_REST, tabela } from "@/lib/restaurante-dados";

/** Entregadores cadastrados; por padrão só os ativos (os que podem levar um pedido). */
export function useEntregadores(todos = false) {
  return useQuery({
    queryKey: [CHAVE_REST, "entregadores", todos],
    queryFn: async () => {
      let q = tabela("restaurante_entregadores").select("*").order("nome");
      if (!todos) q = q.eq("ativo", true);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as Entregador[];
    },
  });
}
