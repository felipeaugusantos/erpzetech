import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileCheck2, Upload } from "lucide-react";
import { toast } from "sonner";

import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { conferirReceitaAssinada } from "@/lib/receita-assinada.functions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type Assinada = {
  documento_id: string;
  caminho: string;
  nome_arquivo: string;
  created_at: string;
};

const BUCKET = "clinica-receitas-assinadas";

const MOTIVOS_RECUSA = {
  sem_assinatura: "Este PDF não tem assinatura digital. Assine o arquivo e envie de novo.",
  alterado:
    "A assinatura deste PDF não confere com o arquivo: ele foi alterado depois de assinado ou a assinatura não cobre o arquivo inteiro. Assine de novo e envie o arquivo como saiu do assinador.",
  nao_confiavel:
    "A assinatura deste PDF não foi emitida pelo gov.br nem por certificado ICP-Brasil válido na data da assinatura.",
  nao_suportada:
    "Não foi possível conferir este tipo de assinatura. Assine pelo gov.br ou com certificado ICP-Brasil e envie de novo.",
} as const;

/** Arquivos assinados (gov.br ou certificado) dos documentos listados, por id do documento. */
export function useReceitasAssinadas(ids: string[]) {
  return useQuery({
    queryKey: ["clinica-assinadas", [...ids].sort()],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_receitas_assinadas", {
        p_documentos: ids,
      });
      if (error) throw error;
      return new Map((data ?? []).map((a) => [a.documento_id, a as Assinada]));
    },
  });
}

export async function abrirAssinada(caminho: string) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(caminho, 10);
  if (error || !data) {
    toast.error("Não foi possível abrir o arquivo assinado");
    return;
  }
  window.open(data.signedUrl, "_blank", "noopener");
}

export function ReceitaAssinada({
  documento,
  assinada,
  podeEnviar,
}: {
  documento: { id: string };
  assinada?: Assinada | undefined;
  podeEnviar: boolean;
}) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const conferir = useServerFn(conferirReceitaAssinada);
  const enviar = useMutation({
    mutationFn: async (f: File) => {
      if (f.type !== "application/pdf") throw new Error("Envie o PDF assinado");
      if (f.size > 10 * 1024 * 1024) throw new Error("O arquivo passa de 10 MB");
      const { data: tenant, error: e0 } = await supabase.rpc("current_tenant_id");
      if (e0 || !tenant) throw new Error("Empresa não identificada");
      const caminho = `${tenant}/${documento.id}/${crypto.randomUUID()}.pdf`;
      const up = await supabase.storage
        .from(BUCKET)
        .upload(caminho, f, { contentType: "application/pdf" });
      if (up.error) throw new Error("Não foi possível enviar o arquivo");
      const conf = await conferir({ data: { caminho } });
      if (!conf.assinado) throw new Error(MOTIVOS_RECUSA[conf.motivo]);
      const { error } = await supabase.rpc("clinica_receita_assinada_registrar", {
        p_documento: documento.id,
        p_caminho: caminho,
        p_nome: f.name,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Receita assinada anexada");
      qc.invalidateQueries({ queryKey: ["clinica-assinadas"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (assinada)
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-primary/10 text-primary hover:bg-primary/10">
          <FileCheck2 className="mr-1 size-3.5" /> Assinada digitalmente
        </Badge>
        <Button
          size="sm"
          variant="link"
          className="h-auto p-0"
          onClick={() => abrirAssinada(assinada.caminho)}
        >
          Abrir arquivo assinado
        </Button>
      </div>
    );
  if (!podeEnviar) return null;
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) enviar.mutate(f);
        }}
      />
      <Button
        size="sm"
        variant="outline"
        className="min-h-11"
        disabled={enviar.isPending}
        onClick={() => input.current?.click()}
      >
        <Upload className="size-4" /> {enviar.isPending ? "Enviando..." : "Anexar receita assinada"}
      </Button>
    </>
  );
}
