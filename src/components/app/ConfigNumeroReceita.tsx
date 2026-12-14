import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Seq = { ano: number; proximo: number; minimo: number };

/** Próximo número das receitas (controladas incluídas) no ano atual; só avança. */
export function ConfigNumeroReceita() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["clinica-receita-sequencia"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_receita_sequencia");
      if (error) throw error;
      return data as unknown as Seq;
    },
  });
  const [valor, setValor] = useState("");
  useEffect(() => {
    if (q.data) setValor(String(q.data.proximo));
  }, [q.data]);

  const salvar = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("clinica_receita_sequencia_definir", {
        p_proximo: Number(valor),
      });
      if (error) throw error;
      return data as unknown as Seq;
    },
    onSuccess: (d) => {
      qc.setQueryData(["clinica-receita-sequencia"], d);
      toast.success(`Próxima receita: ${String(d.proximo).padStart(5, "0")}/${d.ano}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (q.isError) return null;
  const n = Number(valor);
  const invalido = !Number.isInteger(n) || n < (q.data?.proximo ?? 1) || n > 99999;

  return (
    <div className="panel max-w-3xl p-5">
      <p className="font-display text-sm font-semibold">Próximo número da receita</p>
      <p className="mb-3 text-xs text-muted-foreground">
        Use para continuar a numeração do seu caderno de controlados. O número só pode avançar, para
        nunca repetir uma receita, e recomeça em 00001 a cada ano.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label htmlFor="num-receita">Próxima receita de {q.data?.ano ?? "—"}</Label>
          <Input
            id="num-receita"
            type="number"
            min={q.data?.proximo ?? 1}
            max={99999}
            className="w-40"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            disabled={q.isLoading}
          />
        </div>
        <Button
          onClick={() => salvar.mutate()}
          disabled={invalido || salvar.isPending || q.isLoading}
        >
          Salvar número
        </Button>
      </div>
      {q.data && (
        <p className="mt-2 text-xs text-muted-foreground">
          Atual: {String(q.data.proximo).padStart(5, "0")}/{q.data.ano}
          {Number.isInteger(n) && n > 0 && ` · Ficará: ${String(n).padStart(5, "0")}/${q.data.ano}`}
        </p>
      )}
    </div>
  );
}
