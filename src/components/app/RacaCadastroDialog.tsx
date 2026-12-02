import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { ESPECIES } from "@/lib/pet";
import { erroDaRaca, type Raca } from "@/lib/pet-racas";

export function RacaCadastroDialog({
  nomeInicial = "",
  especieInicial = "cao",
  especieFixa = false,
  onFechar,
  onSalva,
}: {
  nomeInicial?: string;
  especieInicial?: string;
  especieFixa?: boolean;
  onFechar: () => void;
  onSalva: (raca: Raca) => void;
}) {
  const [nome, setNome] = useState(nomeInicial);
  const [especie, setEspecie] = useState(especieInicial);
  const qc = useQueryClient();
  const salvar = useMutation({
    mutationFn: async () => {
      const erro = erroDaRaca(nome, especie);
      if (erro) throw new Error(erro);
      const { data, error } = await supabase.rpc("pet_raca_cadastrar", {
        p_nome: nome.trim(),
        p_especie: especie,
      });
      if (error) throw error;
      if (!data?.id) throw new Error("Não foi possível confirmar o cadastro da raça.");
      return data;
    },
    onSuccess: (raca) => {
      void qc.invalidateQueries({ queryKey: ["pet-racas"] });
      toast.success("Raça disponível no cadastro.");
      onSalva(raca);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o && !salvar.isPending) onFechar();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nova raça</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            salvar.mutate();
          }}
          className="grid gap-4"
        >
          <div className="grid gap-1.5">
            <Label htmlFor="nova-raca-nome">Nome da raça</Label>
            <Input
              id="nova-raca-nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={60}
              autoFocus
              disabled={salvar.isPending}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="nova-raca-especie">Espécie</Label>
            <Select
              value={especie}
              onValueChange={setEspecie}
              disabled={especieFixa || salvar.isPending}
            >
              <SelectTrigger id="nova-raca-especie">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ESPECIES.map((e) => (
                  <SelectItem key={e.value} value={e.value}>
                    {e.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={salvar.isPending} onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvar.isPending || Boolean(erroDaRaca(nome, especie))}>
              {salvar.isPending ? "Salvando…" : "Salvar raça"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
