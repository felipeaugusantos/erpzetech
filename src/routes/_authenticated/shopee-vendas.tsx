import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { brl, dateTimeBR } from "@/lib/format";
import { ROTULO_STATUS_SHOPEE } from "@/lib/shopee-api";
import { listarVendasShopee, reprocessarVendaShopee } from "@/lib/shopee.functions";

const vendasQuery = queryOptions({
  queryKey: ["shopee-vendas"],
  queryFn: () => listarVendasShopee({ data: {} }),
  refetchInterval: 60_000,
});

export const Route = createFileRoute("/_authenticated/shopee-vendas")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(vendasQuery),
  head: () => ({
    meta: [
      { title: "Vendas Shopee — ERP Ze Tech" },
      {
        name: "description",
        content: "Pedidos recebidos da Shopee com status, venda e nota fiscal.",
      },
    ],
  }),
  errorComponent: ({ error }) => (
    <p className="text-destructive">
      {error instanceof Error ? error.message : "Erro ao carregar."}
    </p>
  ),
  notFoundComponent: () => <p>Não encontrado.</p>,
  component: VendasShopee,
});

const SITUACAO: Record<
  string,
  { rotulo: string; variante: "default" | "secondary" | "destructive" | "outline" }
> = {
  recebido: { rotulo: "Recebido", variante: "secondary" },
  processado: { rotulo: "Venda gerada", variante: "default" },
  erro: { rotulo: "Com problema", variante: "destructive" },
  cancelado: { rotulo: "Cancelado", variante: "outline" },
};

function VendasShopee() {
  const { data } = useSuspenseQuery(vendasQuery);
  const qc = useQueryClient();
  const reprocessar = useServerFn(reprocessarVendaShopee);
  const m = useMutation({
    mutationFn: (id: string) => reprocessar({ data: { id } }),
    onSuccess: () => {
      toast.success("Pedido processado novamente.");
      void qc.invalidateQueries({ queryKey: vendasQuery.queryKey });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const total = data
    .filter((v) => v.situacao === "processado")
    .reduce((s, v) => s + Number(v.total ?? 0), 0);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendas Shopee"
        description="Pedidos pagos viram venda, baixa de estoque e nota automaticamente."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Resumo titulo="Pedidos recebidos" valor={String(data.length)} />
        <Resumo titulo="Vendas geradas" valor={brl(total)} />
        <Resumo
          titulo="Com problema"
          valor={String(data.filter((v) => v.situacao === "erro").length)}
        />
      </div>
      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum pedido recebido ainda. Os pedidos aparecem aqui assim que a loja estiver conectada
          e a Shopee avisar o pagamento.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recebido</TableHead>
                <TableHead>Pedido Shopee</TableHead>
                <TableHead>Comprador</TableHead>
                <TableHead>Status na Shopee</TableHead>
                <TableHead>No ERP</TableHead>
                <TableHead>Venda</TableHead>
                <TableHead>NF-e</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((v) => {
                const s = SITUACAO[v.situacao] ?? {
                  rotulo: v.situacao,
                  variante: "secondary" as const,
                };
                return (
                  <TableRow key={v.id}>
                    <TableCell className="whitespace-nowrap">{dateTimeBR(v.recebidoEm)}</TableCell>
                    <TableCell className="font-mono text-xs">{v.orderSn}</TableCell>
                    <TableCell>{v.comprador ?? "—"}</TableCell>
                    <TableCell>{ROTULO_STATUS_SHOPEE[v.statusShopee] ?? v.statusShopee}</TableCell>
                    <TableCell>
                      <Badge variant={s.variante}>{s.rotulo}</Badge>
                      {v.erro && <p className="mt-1 max-w-xs text-xs text-destructive">{v.erro}</p>}
                    </TableCell>
                    <TableCell>
                      {v.pedidoId ? (
                        <Link
                          to="/pedidos/$id"
                          params={{ id: v.pedidoId }}
                          className="text-primary underline"
                        >
                          #{v.pedidoNumero}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {v.nfeSituacao ? (
                        <span>
                          {v.nfeNumero ? `Nº ${v.nfeNumero} · ` : ""}
                          {v.nfeSituacao}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {v.total == null ? "—" : brl(Number(v.total))}
                    </TableCell>
                    <TableCell>
                      {v.situacao === "erro" && !v.pedidoId && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={m.isPending}
                          onClick={() => m.mutate(v.id)}
                        >
                          <RefreshCw className="size-4" />
                          Tentar de novo
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function Resumo({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-md border border-border p-4">
      <p className="text-sm text-muted-foreground">{titulo}</p>
      <p className="mt-1 text-2xl font-semibold">{valor}</p>
    </div>
  );
}
