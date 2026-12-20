import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Flower2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

function hojeSP() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export function ObitoPaciente({
  petId,
  petNome,
  obito,
}: {
  petId: string;
  petNome: string;
  obito: boolean;
}) {
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [data, setData] = useState(hojeSP());
  const salvar = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("clinica_pet_obito", {
        p_pet_id: petId,
        p_obito: !obito,
        ...(obito ? {} : { p_data: data }),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(obito ? "Registro de falecimento desfeito" : "Falecimento registrado");
      setAberto(false);
      void qc.invalidateQueries({ queryKey: ["clinica-historico", petId] });
      void qc.invalidateQueries({ queryKey: ["clinica-pacientes-atendidos"] });
      void qc.invalidateQueries({ queryKey: ["clinica-pacientes"] });
    },
    onError: (e: Error) => toast.error("Não foi possível salvar", { description: e.message }),
  });
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setAberto(true)}>
        {obito ? <Undo2 /> : <Flower2 />}
        {obito ? "Desfazer falecimento" : "Registrar falecimento"}
      </Button>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {obito
                ? `Desfazer falecimento de ${petNome}?`
                : `Registrar falecimento de ${petNome}`}
            </DialogTitle>
            <DialogDescription>
              {obito
                ? "Use só se o registro foi feito por engano. O paciente volta a aceitar atendimentos."
                : "Todo o histórico, exames, vacinas e receitas continuam guardados para consulta. Novos atendimentos ficam bloqueados."}
            </DialogDescription>
          </DialogHeader>
          {!obito && (
            <div className="grid gap-2">
              <Label htmlFor="obito-data">Data do óbito</Label>
              <Input
                id="obito-data"
                type="date"
                max={hojeSP()}
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)}>
              Voltar
            </Button>
            <Button
              variant={obito ? "default" : "destructive"}
              disabled={salvar.isPending || (!obito && !data)}
              onClick={() => salvar.mutate()}
            >
              {obito ? "Desfazer" : "Confirmar falecimento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
