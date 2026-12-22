import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useConsultaCep } from "@/hooks/useConsultaCep";
import { AVISO_TUTOR_SEM_TELEFONE, tutorTemTelefone } from "@/lib/tutor-novo";

type Tutor = {
  id: string;
  nome: string;
  telefone?: string | null;
  whatsapp?: string | null;
  cep: string | null;
  endereco: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
};
type Dados = Record<
  | "nome"
  | "telefone"
  | "cep"
  | "endereco"
  | "numero"
  | "complemento"
  | "bairro"
  | "cidade"
  | "estado",
  string
>;

const doTutor = (t: Tutor): Dados => ({
  nome: t.nome ?? "",
  telefone: t.telefone ?? "",
  cep: t.cep ?? "",
  endereco: t.endereco ?? "",
  numero: t.numero ?? "",
  complemento: t.complemento ?? "",
  bairro: t.bairro ?? "",
  cidade: t.cidade ?? "",
  estado: t.estado ?? "",
});

/** Falta algum dado que a receita exige (rua, número, bairro, cidade, UF e CEP)? */
function enderecoTutorIncompleto(t: Tutor) {
  return (
    !t.endereco ||
    !t.numero ||
    !t.bairro ||
    !t.cidade ||
    !t.estado ||
    (t.cep ?? "").replace(/\D/g, "").length !== 8
  );
}

export function CompletarTutor({
  tutor,
  avisaTelefone = false,
}: {
  tutor: Tutor;
  /** Na clínica: avisa quando o tutor não tem telefone para receber o lembrete de vacina. */
  avisaTelefone?: boolean;
}) {
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [d, setD] = useState<Dados>(() => doTutor(tutor));
  const cep = useConsultaCep(d, setD, aberto, tutor.id);
  const incompleto = enderecoTutorIncompleto(tutor);
  const semTelefone = avisaTelefone && !tutorTemTelefone(tutor.telefone, tutor.whatsapp);

  const salvar = useMutation({
    mutationFn: async () => {
      const nome = d.nome.trim();
      if (nome.length < 2) throw new Error("Informe o nome do tutor.");
      const fone = d.telefone.trim();
      const foneNum = fone.replace(/\D/g, "");
      if (fone && (foneNum.length < 10 || foneNum.length > 13 || fone.length > 30))
        throw new Error("Telefone inválido: informe com DDD.");
      const cepNum = d.cep.replace(/\D/g, "");
      if (!d.endereco.trim() || !d.numero.trim() || !d.bairro.trim() || !d.cidade.trim())
        throw new Error("Preencha rua, número, bairro e cidade.");
      if (!/^[A-Za-z]{2}$/.test(d.estado.trim())) throw new Error("Informe a UF com 2 letras.");
      if (cepNum.length !== 8) throw new Error("O CEP tem 8 números.");
      const { error } = await supabase
        .from("clientes")
        .update({
          nome,
          telefone: fone || null,
          cep: cepNum,
          endereco: d.endereco.trim(),
          numero: d.numero.trim(),
          complemento: d.complemento.trim() || null,
          bairro: d.bairro.trim(),
          cidade: d.cidade.trim(),
          estado: d.estado.trim().toUpperCase(),
        })
        .eq("id", tutor.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cadastro do tutor atualizado");
      setAberto(false);
      void qc.invalidateQueries({ queryKey: ["pets"] });
      void qc.invalidateQueries({ queryKey: ["clientes"] });
      void qc.invalidateQueries({ queryKey: ["clinica-historico"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!aberto)
    return (
      <div className="space-y-1">
        {semTelefone && (
          <p className="text-xs font-medium text-amber-700">{AVISO_TUTOR_SEM_TELEFONE}</p>
        )}
        {incompleto && (
          <p className="text-xs font-medium text-amber-700">
            Endereço incompleto: a receita precisa de rua, número, bairro, cidade, UF e CEP.
          </p>
        )}
        <Button
          type="button"
          size="sm"
          variant={incompleto || semTelefone ? "default" : "outline"}
          onClick={() => {
            setD(doTutor(tutor));
            setAberto(true);
          }}
        >
          <MapPin className="size-4" /> Completar nome, telefone e endereço do tutor
        </Button>
      </div>
    );

  const campo = (k: keyof Dados, titulo: string, classe = "") => (
    <div className={classe}>
      <Label htmlFor={`ct-${k}`} className="text-xs">
        {titulo}
      </Label>
      <Input
        id={`ct-${k}`}
        value={d[k]}
        maxLength={k === "estado" ? 2 : 160}
        {...(k === "cep" ? { mascara: "cep" as const, inputMode: "numeric" as const } : {})}
        {...(k === "telefone" ? { mascara: "telefone" as const } : {})}
        onChange={(e) =>
          setD({ ...d, [k]: k === "estado" ? e.target.value.toUpperCase() : e.target.value })
        }
      />
    </div>
  );

  return (
    <div className="mt-2 space-y-2 rounded-md border bg-background p-3 text-foreground">
      <p className="text-sm font-semibold">Nome, telefone e endereço do tutor</p>
      <div className="grid grid-cols-6 gap-2">
        {campo("nome", "Nome completo", "col-span-6 sm:col-span-4")}
        {campo("telefone", "Telefone (com DDD)", "col-span-6 sm:col-span-2")}
        {campo("cep", "CEP", "col-span-6 sm:col-span-2")}
        {campo("endereco", "Rua", "col-span-6 sm:col-span-4")}
        {campo("numero", "Número", "col-span-2")}
        {campo("complemento", "Complemento", "col-span-4")}
        {campo("bairro", "Bairro", "col-span-6 sm:col-span-3")}
        {campo("cidade", "Cidade", "col-span-4 sm:col-span-2")}
        {campo("estado", "UF", "col-span-2 sm:col-span-1")}
      </div>
      {cep.mensagem && (
        <p className={`text-xs ${cep.erro ? "text-destructive" : "text-muted-foreground"}`}>
          {cep.mensagem}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={() => setAberto(false)}>
          Cancelar
        </Button>
        <Button type="button" size="sm" onClick={() => salvar.mutate()} disabled={salvar.isPending}>
          Salvar tutor
        </Button>
      </div>
    </div>
  );
}
