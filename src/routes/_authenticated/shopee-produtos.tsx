import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Send, Pencil } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { ImagemProduto, MiniaturaProduto } from "@/components/app/ImagemProduto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { brl, dateTimeBR, num } from "@/lib/format";
import {
  enviarProdutoParaShopee,
  listarProdutosShopee,
  salvarProdutoShopee,
} from "@/lib/shopee.functions";

const produtosQuery = queryOptions({
  queryKey: ["shopee-produtos"],
  queryFn: () => listarProdutosShopee({ data: {} }),
});

export const Route = createFileRoute("/_authenticated/shopee-produtos")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(produtosQuery),
  head: () => ({
    meta: [
      { title: "Produtos Shopee — ERP Ze Tech" },
      { name: "description", content: "Produtos do ERP ligados aos anúncios da loja Shopee." },
    ],
  }),
  errorComponent: ({ error }) => (
    <p className="text-destructive">
      {error instanceof Error ? error.message : "Erro ao carregar."}
    </p>
  ),
  notFoundComponent: () => <p>Não encontrado.</p>,
  component: ProdutosShopee,
});

type Produto = Awaited<ReturnType<typeof listarProdutosShopee>>["produtos"][number];

function ProdutosShopee() {
  const { data } = useSuspenseQuery(produtosQuery);
  const [busca, setBusca] = useState("");
  const [so, setSo] = useState(false);
  const [editando, setEditando] = useState<Produto | null>(null);
  const qc = useQueryClient();
  const enviar = useServerFn(enviarProdutoParaShopee);
  const envio = useMutation({
    mutationFn: (produtoId: string) => enviar({ data: { produtoId } }),
    onSuccess: (r) => {
      toast.success(`Preço e estoque (${r.estoque}) enviados à Shopee.`);
      void qc.invalidateQueries({ queryKey: produtosQuery.queryKey });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      void qc.invalidateQueries({ queryKey: produtosQuery.queryKey });
    },
  });
  const termo = busca.trim().toLowerCase();
  const lista = data.produtos
    .filter(
      (p) =>
        (!so || p.vinculo) &&
        (!termo ||
          p.descricao.toLowerCase().includes(termo) ||
          p.codigo.toLowerCase().includes(termo)),
    )
    .slice(0, 200);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Produtos Shopee"
        description="Ligue cada produto ao anúncio da Shopee e envie preço e estoque do ERP."
      />
      {!data.conectada && (
        <p className="rounded-md border border-border bg-muted p-3 text-sm">
          A loja Shopee ainda não está conectada. Você já pode vincular os produtos; o envio fica
          disponível após a conexão.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Input
          className="max-w-sm"
          placeholder="Buscar por descrição ou código"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <div className="flex items-center gap-2">
          <Switch id="so-vinc" checked={so} onCheckedChange={setSo} />
          <Label htmlFor="so-vinc">Só vinculados</Label>
        </div>
      </div>
      <ul className="divide-y divide-border rounded-md border border-border">
        {lista.map((p) => (
          <li
            key={p.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 sm:flex"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="size-12 shrink-0">
                <MiniaturaProduto caminho={p.imagem} alt={p.descricao} />
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{p.descricao}</p>
                <p className="text-xs text-muted-foreground">
                  {p.codigo} · ERP {brl(p.precoErp)} · Disponível {num(p.disponivel, 0)}
                </p>
                {p.vinculo ? (
                  <p className="text-xs">
                    Anúncio {p.vinculo.itemId}
                    {p.vinculo.modelId !== "0" ? ` / variação ${p.vinculo.modelId}` : ""} · Shopee{" "}
                    {brl(p.vinculo.preco)}
                    {" · "}
                    {p.vinculo.enviadoEm
                      ? `enviado ${dateTimeBR(p.vinculo.enviadoEm)}`
                      : "ainda não enviado"}
                  </p>
                ) : (
                  <Badge variant="outline" className="mt-1">
                    Sem vínculo
                  </Badge>
                )}
                {p.vinculo?.erro && <p className="text-xs text-destructive">{p.vinculo.erro}</p>}
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button size="sm" variant="outline" onClick={() => setEditando(p)}>
                <Pencil className="size-4" />
                {p.vinculo ? "Editar" : "Vincular"}
              </Button>
              {p.vinculo && (
                <Button
                  size="sm"
                  disabled={!data.conectada || envio.isPending}
                  onClick={() => envio.mutate(p.id)}
                >
                  <Send className="size-4" />
                  Enviar
                </Button>
              )}
            </div>
          </li>
        ))}
        {lista.length === 0 && (
          <li className="p-4 text-sm text-muted-foreground">Nenhum produto encontrado.</li>
        )}
      </ul>
      {editando && (
        <EditarVinculo
          produto={editando}
          tenantId={data.tenantId}
          onClose={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function EditarVinculo({
  produto,
  tenantId,
  onClose,
}: {
  produto: Produto;
  tenantId: string | null;
  onClose: () => void;
}) {
  const [itemId, setItemId] = useState(produto.vinculo?.itemId ?? "");
  const [modelId, setModelId] = useState(
    produto.vinculo?.modelId === "0" ? "" : (produto.vinculo?.modelId ?? ""),
  );
  const [preco, setPreco] = useState(
    String(produto.vinculo?.preco ?? produto.precoErp).replace(".", ","),
  );
  const [ativo, setAtivo] = useState(produto.vinculo?.ativo ?? true);
  const [imagem, setImagem] = useState(produto.imagem);
  const qc = useQueryClient();
  const salvar = useServerFn(salvarProdutoShopee);
  const m = useMutation({
    mutationFn: () =>
      salvar({
        data: {
          produtoId: produto.id,
          itemId: itemId.trim(),
          modelId: modelId.trim(),
          preco: Number(preco.replace(",", ".")),
          ativo,
          imagem,
        },
      }),
    onSuccess: () => {
      toast.success("Produto salvo.");
      void qc.invalidateQueries({ queryKey: produtosQuery.queryKey });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{produto.descricao}</DialogTitle>
        </DialogHeader>
        <form
          id="vinculo"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            m.mutate();
          }}
        >
          <ImagemProduto caminho={imagem} onChange={setImagem} tenantId={tenantId} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="item">Código do anúncio (item_id)</Label>
              <Input
                id="item"
                inputMode="numeric"
                required
                value={itemId}
                onChange={(e) => setItemId(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="model">Variação (opcional)</Label>
              <Input
                id="model"
                inputMode="numeric"
                value={modelId}
                onChange={(e) => setModelId(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="preco">Preço na Shopee</Label>
              <Input
                id="preco"
                inputMode="decimal"
                required
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Estoque enviado</Label>
              <p className="pt-2 text-sm">{num(produto.disponivel, 0)} (saldo disponível do ERP)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="ativo" checked={ativo} onCheckedChange={setAtivo} />
            <Label htmlFor="ativo">À venda na Shopee (desligado envia estoque zero)</Label>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="vinculo" disabled={m.isPending}>
            {m.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
