import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { erroEdicaoAdendo, podeEditarAdendo, type VersoesAdendo } from "@/lib/adendos";
import { dateTimeBR } from "@/lib/format";

type Adendo = VersoesAdendo & { id: string; texto: string; created_at: string };

export function EditarAdendo({
  adendo,
  tipo,
  fechado,
}: {
  adendo: Adendo;
  tipo: "consulta" | "exame";
  fechado: boolean;
}) {
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [revisao, setRevisao] = useState(0);
  const [textoInicial, setTextoInicial] = useState("");
  const vet = useQuery({
    queryKey: ["clinica-meu-veterinario"],
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_meu_veterinario");
      if (error) throw error;
      return data as string;
    },
  });
  const erro = erroEdicaoAdendo(texto, tipo);
  const salvar = useMutation({
    mutationFn: async () => {
      if (erro) throw new Error(erro);
      const { error } = await supabase.rpc("clinica_adendo_editar", {
        p_id: adendo.id,
        p_tipo: tipo,
        p_texto: texto.trim(),
        p_revisao: revisao,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Adendo atualizado");
      setAberto(false);
      await Promise.all(
        [
          "clinica-historico",
          "clinica-atendimento",
          "clinica-exame",
          "clinica-exames-pet",
          "clinica-exame-evolucao",
        ].map((chave) => qc.invalidateQueries({ queryKey: [chave] })),
      );
    },
    onError: (e: Error) =>
      toast.error("Não foi possível alterar o adendo", { description: e.message }),
  });
  const revisoes = adendo.revisoes ?? [];
  return (
    <>
      {revisoes.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            Histórico de alterações ({revisoes.length})
          </summary>
          <div className="mt-2 grid gap-3 border-l pl-3">
            <div>
              <p className="text-xs text-muted-foreground">
                Original · {dateTimeBR(adendo.created_at)}
              </p>
              <p className="whitespace-pre-wrap break-words">{adendo.texto_original}</p>
            </div>
            {revisoes.map((r, i) => (
              <div key={`${r.alterado_em}-${i}`}>
                <p className="text-xs text-muted-foreground">
                  Versão {i + 1} · {dateTimeBR(r.alterado_em)}
                </p>
                <p className="whitespace-pre-wrap break-words">{r.texto}</p>
              </div>
            ))}
          </div>
        </details>
      )}
      {fechado && podeEditarAdendo(adendo.veterinario_id, vet.data) && (
        <Button
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={() => {
            setTexto(adendo.texto);
            setTextoInicial(adendo.texto);
            setRevisao(revisoes.length);
            setAberto(true);
          }}
        >
          <Pencil className="size-4" /> Editar adendo
        </Button>
      )}
      <Dialog
        open={aberto}
        onOpenChange={(o) => {
          if (!salvar.isPending) setAberto(o);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar adendo</DialogTitle>
            <DialogDescription>
              O texto original e as versões anteriores permanecem no histórico.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor={`editar-adendo-${adendo.id}`}>Texto do adendo</Label>
            <Textarea
              id={`editar-adendo-${adendo.id}`}
              rows={6}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              disabled={salvar.isPending}
            />
            {erro && (
              <p role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" disabled={salvar.isPending} onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button
              disabled={salvar.isPending || Boolean(erro) || texto.trim() === textoInicial.trim()}
              onClick={() => salvar.mutate()}
            >
              {salvar.isPending ? "Salvando…" : "Salvar alterações"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
