import { useQuery } from "@tanstack/react-query";
import { useSessionData } from "@/hooks/useSessionData";
import { supabase } from "@/integrations/supabase/client";
import type { Raca } from "@/lib/pet-racas";

export function useRacas() {
  const { data: session } = useSessionData();
  const tenant = session?.profile?.tenant_id;
  return useQuery({
    queryKey: ["pet-racas", tenant],
    enabled: Boolean(tenant),
    queryFn: async (): Promise<Raca[]> => {
      const lista: Raca[] = [];
      for (let inicio = 0; inicio <= 100000; inicio += 500) {
        const { data, error } = await supabase.rpc("pet_racas_listar", { p_inicio: inicio });
        if (error) throw error;
        lista.push(...(data ?? []));
        if ((data ?? []).length < 500) return lista;
      }
      throw new Error("O cadastro excedeu o limite de consulta.");
    },
  });
}
