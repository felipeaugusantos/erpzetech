import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Paperclip, ExternalLink, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { validarDocumentoFinanceiro } from "@/lib/financeiro-fase2";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

const bucket = "financeiro-documentos";
export function DocumentosTitulo({
  tipo,
  tituloId,
}: {
  tipo: "pagar" | "receber";
  tituloId: string;
}) {
  const { data: session } = useSessionData();
  const qc = useQueryClient();
  const tenant = session?.profile?.tenant_id;
  const podeEscrever = session?.roles.some((r) =>
    ["administrador", "gestor", "financeiro"].includes(r),
  );
  const input = useRef<HTMLInputElement>(null);
  const [excluir, setExcluir] = useState<string | null>(null);
  const [limite, setLimite] = useState(100);
  const prefixo = `${tenant}/${tipo}/${tituloId}`;
  const key = ["financeiro-documentos", tenant, tipo, tituloId, limite];
  const {
    data: arquivos = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: key,
    enabled: Boolean(tenant),
    queryFn: async () => {
      const r = await supabase.storage
        .from(bucket)
        .list(prefixo, { limit: limite, sortBy: { column: "created_at", order: "desc" } });
      if (r.error) throw r.error;
      return r.data.filter((f) => f.id);
    },
  });
  const enviar = useMutation({
    mutationFn: async (file: File) => {
      validarDocumentoFinanceiro(file);
      if (!tenant) throw new Error("Empresa indisponível");
      const nome =
        file.name
          .normalize("NFKC")
          .replace(/[^a-zA-Z0-9_. -]/g, "_")
          .slice(-160) || "documento";
      const r = await supabase.storage
        .from(bucket)
        .upload(`${prefixo}/${crypto.randomUUID()}__${nome}`, file, {
          contentType: file.type,
          upsert: false,
        });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["financeiro-documentos", tenant, tipo, tituloId] });
      toast.success("Documento anexado.");
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => {
      if (input.current) input.current.value = "";
    },
  });
  const remover = useMutation({
    mutationFn: async () => {
      if (!excluir) return;
      const r = await supabase.storage.from(bucket).remove([`${prefixo}/${excluir}`]);
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["financeiro-documentos", tenant, tipo, tituloId] });
      toast.success("Documento excluído.");
      setExcluir(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  async function abrir(nome: string) {
    // Open synchronously to avoid browser pop-up blocking after signing.
    const janela = window.open("about:blank", "_blank");
    if (janela) janela.opener = null;
    const r = await supabase.storage.from(bucket).createSignedUrl(`${prefixo}/${nome}`, 60);
    if (r.error || !r.data?.signedUrl) {
      janela?.close();
      toast.error("Não foi possível abrir o documento.");
      return;
    }
    if (janela) janela.location.href = r.data.signedUrl;
    else toast.error("Permita abrir uma nova janela para ver o documento.");
  }
  return (
    <section className="min-w-0 border-t border-border pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Comprovantes e boletos</h3>
        {podeEscrever && (
          <Button
            variant="outline"
            size="sm"
            disabled={enviar.isPending}
            onClick={() => input.current?.click()}
          >
            <Paperclip className="size-4" />
            {enviar.isPending ? "Enviando…" : "Anexar documento"}
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        className="hidden"
        aria-label="Documento financeiro"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) enviar.mutate(f);
        }}
      />
      {isLoading ? (
        <p className="text-sm">Carregando documentos…</p>
      ) : isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar os documentos.</p>
      ) : !arquivos.length ? (
        <p className="text-sm text-muted-foreground">Nenhum documento anexado.</p>
      ) : (
        <ul className="divide-y divide-border">
          {arquivos.map((f) => (
            <li key={f.id} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1 break-words text-sm">
                {f.name.split("__").slice(1).join("__") || f.name}
              </span>
              <Button
                variant="ghost"
                size="icon"
                title="Abrir documento"
                aria-label={`Abrir ${f.name.split("__").slice(1).join("__")}`}
                onClick={() => void abrir(f.name)}
              >
                <ExternalLink className="size-4" />
              </Button>
              {podeEscrever && (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Excluir documento"
                  aria-label="Excluir documento"
                  onClick={() => setExcluir(f.name)}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {arquivos.length >= limite && (
        <Button variant="ghost" onClick={() => setLimite((l) => l + 100)}>
          Carregar mais
        </Button>
      )}
      <Dialog
        open={Boolean(excluir)}
        onOpenChange={(o) => !o && !remover.isPending && setExcluir(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir documento?</DialogTitle>
            <DialogDescription>{excluir?.split("__").slice(1).join("__")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={remover.isPending} onClick={() => setExcluir(null)}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              disabled={remover.isPending}
              onClick={() => remover.mutate()}
            >
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
