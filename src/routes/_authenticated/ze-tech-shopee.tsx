import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { RefreshCw, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { definirLiberacaoShopee, listarLiberacoesShopee } from "@/lib/shopee.functions";

const liberacoesQuery = queryOptions({
  queryKey: ["ze-tech-shopee"],
  queryFn: () => listarLiberacoesShopee(),
  staleTime: 0,
});
type Empresa = Awaited<ReturnType<typeof listarLiberacoesShopee>>[number];

export const Route = createFileRoute("/_authenticated/ze-tech-shopee")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(liberacoesQuery),
  head: () => ({
    meta: [
      { title: "Liberações Shopee — ERP Ze Tech" },
      {
        name: "description",
        content:
          "Gestão comercial das liberações do adicional Shopee por empresa pela equipe Ze Tech.",
      },
      { property: "og:title", content: "Liberações Shopee — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Controle das empresas com o adicional Shopee contratado.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LiberacoesShopee,
});

function LiberacoesShopee() {
  const { data } = useSuspenseQuery(liberacoesQuery);
  const qc = useQueryClient();
  const definir = useServerFn(definirLiberacaoShopee);
  const [busca, setBusca] = useState("");
  const [alvo, setAlvo] = useState<Empresa | null>(null);
  const mutation = useMutation({
    mutationFn: (empresa: Empresa) =>
      definir({ data: { empresaId: empresa.id, liberado: !empresa.liberado } }),
    onSuccess: () => {
      toast.success("Liberação Shopee atualizada");
      setAlvo(null);
      void qc.invalidateQueries({ queryKey: liberacoesQuery.queryKey });
      void qc.invalidateQueries({ queryKey: ["shopee-empresa"] });
      void qc.invalidateQueries({ queryKey: ["session-data"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const linhas = data.filter(
    (e) =>
      e.nome.toLocaleLowerCase("pt-BR").includes(termo) ||
      (e.cnpj ?? "").replace(/\D/g, "").includes(termo.replace(/\D/g, "") || "—"),
  );
  return (
    <div className="space-y-5">
      <PageHeader
        title="Adicional Shopee"
        actions={
          <Button
            variant="outline"
            size="icon"
            aria-label="Atualizar empresas"
            title="Atualizar empresas"
            onClick={() => void qc.invalidateQueries({ queryKey: liberacoesQuery.queryKey })}
          >
            <RefreshCw className="size-4" />
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-3 border-y border-border py-4">
        <ShoppingBag className="size-5 text-primary" />
        <span className="font-semibold">
          {data.filter((e) => e.liberado).length} empresas liberadas
        </span>
        <span className="text-sm text-muted-foreground">
          Venda adicional · Sem cobrança automática nesta tela
        </span>
      </div>
      <Input
        className="max-w-md"
        aria-label="Buscar empresa"
        placeholder="Buscar empresa ou CNPJ"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <div className="overflow-x-auto">
        <Table className="min-w-[600px]">
          <TableHeader>
            <TableRow>
              <TableHead>Empresa</TableHead>
              <TableHead>CNPJ</TableHead>
              <TableHead>Adicional</TableHead>
              <TableHead className="text-right">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {linhas.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  Nenhuma empresa encontrada.
                </TableCell>
              </TableRow>
            )}
            {linhas.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-medium">
                  {e.nome}
                  {!e.ativo && (
                    <Badge className="ml-2" variant="secondary">
                      Inativa
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{e.cnpj || "—"}</TableCell>
                <TableCell>
                  <Badge variant={e.liberado ? "default" : "secondary"}>
                    {e.liberado ? "Liberado" : "Não contratado"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!e.ativo && !e.liberado}
                    onClick={() => setAlvo(e)}
                  >
                    {e.liberado ? "Revogar" : "Liberar"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <AlertDialog
        open={alvo !== null}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setAlvo(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {alvo?.liberado ? "Revogar adicional Shopee?" : "Liberar adicional Shopee?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {alvo?.nome}:{" "}
              {alvo?.liberado
                ? "o acesso às preferências Shopee será bloqueado. As preferências salvas serão preservadas."
                : "confirme que a empresa contratou o adicional. A liberação permite preparar preferências, mas não conecta a loja nem inicia sincronizações."}{" "}
              Nenhuma cobrança é criada e os demais módulos não mudam.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={mutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (alvo) mutation.mutate(alvo);
              }}
            >
              {mutation.isPending ? "Salvando…" : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
