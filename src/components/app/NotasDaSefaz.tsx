import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Search } from "lucide-react";

import { EmptyState } from "@/components/app/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { brl, dateBR, dateTimeBR } from "@/lib/format";
import type { TipoEvento } from "@/lib/nfe-recebidas";

export type NotaDaSefaz = {
  chave: string;
  emitente: string;
  emitenteCnpj: string;
  emissao: string | null;
  valor: number;
  resumo: boolean;
  cancelada: boolean;
  manifestacao: TipoEvento | null;
};

const JA_MANIFESTADA: Record<TipoEvento, string> = {
  "210210": "Ciência dada",
  "210200": "Confirmada",
  "210220": "Desconhecida",
  "210240": "Não realizada",
};

export type FonteSefaz = {
  listar: (pagina: number) => Promise<{
    notas: NotaDaSefaz[];
    total: number;
    porPagina: number;
    ultimaConsulta: string | null;
    bloqueadoAte: string | null;
    mensagem: string | null;
  }>;
  buscar: () => Promise<{ novos: number; bloqueadoAte: string | null; mensagem: string }>;
  porChave?: (
    chave: string,
  ) => Promise<{ encontrada: boolean; mensagem: string; cStat?: string | null }>;
  xml: (chave: string) => Promise<string>;
};

/** Verdadeiro até o horário chegar; a tela se atualiza sozinha nesse momento. */
function useEspera(ate: string | null): boolean {
  const [, atualizar] = useState(0);
  const falta = ate ? Date.parse(ate) - Date.now() : 0;
  useEffect(() => {
    if (falta <= 0) return;
    const t = setTimeout(() => atualizar((n) => n + 1), falta + 10);
    return () => clearTimeout(t);
  }, [ate, falta]);
  return falta > 0;
}

/** Notas contra o CNPJ recebidas direto da Sefaz. `chave` separa o cache por empresa e ambiente. */
export function NotasDaSefaz({
  chave,
  fonte,
  podeBuscar,
  acoes,
  cienciaPorChave,
  importarXml,
}: {
  chave: string;
  fonte: FonteSefaz;
  podeBuscar: boolean;
  acoes: (nota: NotaDaSefaz) => ReactNode;
  cienciaPorChave?: (chave: string) => void;
  importarXml?: (nota: NotaDaSefaz) => void;
}) {
  const qc = useQueryClient();
  const [pagina, setPagina] = useState(0);
  const notas = useQuery({
    queryKey: ["nfe-sefaz", chave, pagina],
    queryFn: () => fonte.listar(pagina),
  });
  const buscar = useMutation({
    mutationFn: fonte.buscar,
    onSuccess: (r) => void toast.success(r.mensagem),
    onError: (e: Error) => void toast.error(e.message),
    onSettled: () => qc.invalidateQueries({ queryKey: ["nfe-sefaz", chave] }),
  });
  const baixar = useMutation({
    mutationFn: async ({ chave, formato }: { chave: string; formato: "xml" | "pdf" }) => {
      const xml = await fonte.xml(chave);
      if (formato === "pdf") {
        const { baixarDanfe } = await import("@/lib/danfe");
        baixarDanfe(xml, `NFe${chave}.pdf`);
        return;
      }
      const url = URL.createObjectURL(new Blob([xml], { type: "application/xml" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `NFe${chave}.xml`;
      a.click();
      URL.revokeObjectURL(url);
    },
    onError: (e: Error) => void toast.error(e.message),
  });
  const [digitada, setDigitada] = useState("");
  const porChave = useMutation({
    mutationFn: async (chaveDaNota: string) => {
      if (chaveDaNota.length !== 44) throw new Error("A chave tem 44 números (está no DANFE).");
      return fonte.porChave!(chaveDaNota);
    },
    onSuccess: (r) => {
      if (!r.encontrada) return;
      toast.success(r.mensagem);
      setDigitada("");
      setPagina(0);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["nfe-sefaz", chave] }),
  });
  const recusa =
    porChave.error?.message ?? (porChave.data?.encontrada ? null : porChave.data?.mensagem);
  const ate = notas.data?.bloqueadoAte ?? null;
  const esperando = useEspera(ate);
  const paginas = notas.data ? Math.ceil(notas.data.total / notas.data.porPagina) : 0;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Notas recebidas da Sefaz</h2>
          <p className="text-xs text-muted-foreground">
            {notas.data?.ultimaConsulta
              ? `Última consulta em ${dateTimeBR(notas.data.ultimaConsulta)}. ${notas.data.mensagem ?? ""}`
              : "Ainda não houve consulta."}
          </p>
          {esperando && ate && (
            <p className="text-xs text-muted-foreground">
              {`Nova consulta a partir de ${dateTimeBR(ate)} (regra da Sefaz).`}
            </p>
          )}
        </div>
        {podeBuscar && (
          <Button onClick={() => buscar.mutate()} disabled={esperando || buscar.isPending}>
            <Search className="size-4" />
            {buscar.isPending ? "Buscando…" : "Buscar na Sefaz"}
          </Button>
        )}
      </div>

      {podeBuscar && fonte.porChave && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            porChave.mutate(digitada.replace(/\s/g, ""));
          }}
        >
          <Input
            aria-label="Chave de acesso da nota"
            placeholder="Chave de acesso (44 números)"
            className="max-w-md"
            value={digitada}
            onChange={(e) => setDigitada(e.target.value)}
          />
          <Button type="submit" variant="outline" disabled={!digitada || porChave.isPending}>
            {porChave.isPending ? "Consultando…" : "Buscar pela chave"}
          </Button>
        </form>
      )}
      {recusa && (
        <Alert variant="destructive">
          <AlertTitle>A nota não veio</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{recusa}</p>
            {cienciaPorChave && porChave.data?.cStat === "137" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => cienciaPorChave(porChave.variables!)}
              >
                Dar ciência nesta nota
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {buscar.isError && (
        <Alert variant="destructive">
          <AlertTitle>A consulta não terminou</AlertTitle>
          <AlertDescription>{buscar.error.message}</AlertDescription>
        </Alert>
      )}
      {notas.isError && (
        <Alert variant="destructive">
          <AlertTitle>Não foi possível listar as notas</AlertTitle>
          <AlertDescription>{notas.error.message}</AlertDescription>
        </Alert>
      )}
      {notas.data?.notas.length === 0 && (
        <EmptyState
          title="Nenhuma nota recebida"
          description="Use Buscar na Sefaz. A Sefaz entrega os últimos 3 meses."
        />
      )}

      {!!notas.data?.notas.length && (
        <ul className="divide-y rounded-lg border">
          {notas.data.notas.map((n) => (
            <li key={n.chave} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <div className="min-w-60 flex-1">
                <p className="font-medium">{n.emitente}</p>
                <p className="text-xs text-muted-foreground">
                  {`${n.emitenteCnpj} · ${n.emissao ? dateBR(n.emissao) : "sem data"}`}
                </p>
                <p className="break-all font-mono text-xs text-muted-foreground">{n.chave}</p>
              </div>
              <p className="tabular-nums">{brl(n.valor)}</p>
              <Badge variant={n.cancelada ? "destructive" : n.resumo ? "secondary" : "default"}>
                {n.cancelada ? "Cancelada" : n.resumo ? "Só resumo" : "Completa"}
              </Badge>
              {!n.cancelada && n.manifestacao && (
                <Badge variant="outline">{JA_MANIFESTADA[n.manifestacao]}</Badge>
              )}
              {!n.cancelada && (
                <div className="flex flex-wrap gap-1">
                  {!n.resumo &&
                    podeBuscar &&
                    (["xml", "pdf"] as const).map((formato) => (
                      <Button
                        key={formato}
                        size="sm"
                        variant="outline"
                        disabled={baixar.isPending}
                        onClick={() => baixar.mutate({ chave: n.chave, formato })}
                      >
                        {formato.toUpperCase()}
                      </Button>
                    ))}
                  {!n.resumo && podeBuscar && importarXml && (
                    <Button size="sm" variant="secondary" onClick={() => importarXml(n)}>
                      Importar XML
                    </Button>
                  )}
                  {/* o esquema do evento só aceita chave numérica (CNPJ alfanumérico ainda não) */}
                  {/^\d{44}$/.test(n.chave) ? (
                    acoes(n)
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Manifeste pelo portal da Sefaz
                    </span>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {paginas > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button
            size="sm"
            variant="outline"
            disabled={pagina === 0}
            onClick={() => setPagina(pagina - 1)}
          >
            Anterior
          </Button>
          <span>{`${pagina + 1} / ${paginas}`}</span>
          <Button
            size="sm"
            variant="outline"
            disabled={pagina + 1 >= paginas}
            onClick={() => setPagina(pagina + 1)}
          >
            Próxima
          </Button>
        </div>
      )}
    </section>
  );
}
