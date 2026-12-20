import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { MessageCircle, Package, ShoppingBag, Save, Link2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { contatoShopee } from "@/lib/shopee";
import {
  conectarLojaShopee,
  lerLojaShopee,
  lerShopee,
  salvarLojaShopee,
  salvarShopee,
} from "@/lib/shopee.functions";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const shopeeQuery = queryOptions({
  queryKey: ["shopee-empresa"],
  queryFn: () => lerShopee(),
  staleTime: 0,
});

export const Route = createFileRoute("/_authenticated/shopee")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(shopeeQuery),
  head: () => ({
    meta: [
      { title: "Shopee — ERP Ze Tech" },
      {
        name: "description",
        content: "Contratação e preferências do adicional Shopee da sua empresa no ERP Ze Tech.",
      },
      { property: "og:title", content: "Shopee — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Acompanhe a liberação e preparação da integração Shopee da empresa.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Shopee,
});

function Shopee() {
  const { data } = useSuspenseQuery(shopeeQuery);
  return (
    <PainelShopee
      key={`${data.empresaId}-${data.liberado}-${JSON.stringify(data.preferencias)}`}
      data={data}
    />
  );
}

function PainelShopee({ data }: { data: Awaited<ReturnType<typeof lerShopee>> }) {
  const [preferencias, setPreferencias] = useState(data.preferencias);
  const qc = useQueryClient();
  const salvar = useServerFn(salvarShopee);
  const mutation = useMutation({
    mutationFn: () => salvar({ data: preferencias }),
    onSuccess: () => {
      toast.success("Preferências salvas. A sincronização ainda não está ativa.");
      void qc.invalidateQueries({ queryKey: shopeeQuery.queryKey });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="space-y-6">
      <PageHeader
        title="Shopee"
        actions={
          <Badge variant={data.liberado ? "default" : "secondary"}>
            {data.liberado ? "Adicional liberado" : "Adicional não contratado"}
          </Badge>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-4">
        <div>
          <p className="font-semibold">{data.nome}</p>
          <p className="text-sm text-muted-foreground">
            Adicional à assinatura · Valor sob consulta
          </p>
        </div>
        <Button asChild variant={data.liberado ? "outline" : "default"}>
          <a href={contatoShopee(data.nome)} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-4" />
            {data.liberado ? "Falar com a Ze Tech" : "Quero contratar"}
          </a>
        </Button>
      </div>
      {!data.liberado ? (
        <section className="space-y-5">
          <h2 className="font-display text-xl font-semibold">Sua loja física e sua loja Shopee</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Package,
                titulo: "Produtos",
                texto: "Publicação do catálogo com fotos, categorias e variações.",
              },
              {
                icon: RefreshCw,
                titulo: "Estoque",
                texto: "Atualização do saldo disponível para venda online.",
              },
              {
                icon: ShoppingBag,
                titulo: "Pedidos",
                texto: "Recebimento dos pedidos para acompanhamento no ERP.",
              },
            ].map(({ icon: Icon, titulo, texto }) => (
              <div key={titulo} className="border-l-2 border-primary pl-4">
                <Icon className="mb-3 size-6 text-primary" />
                <h3 className="font-semibold">{titulo}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{texto}</p>
              </div>
            ))}
          </div>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Integração em preparação. Contratação, valor e disponibilidade sujeitos à confirmação da
            Ze Tech e à autorização oficial da Shopee. Nenhuma cobrança é gerada por esta tela.
          </p>
        </section>
      ) : (
        <>
          <LojaShopee />
          <form
            className="max-w-2xl space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate();
            }}
          >
            <h2 className="font-display text-lg font-semibold">Preferências após a conexão</h2>
            <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
              <Label htmlFor="shopee-estoque">Sincronizar estoque após a ativação</Label>
              <Switch
                id="shopee-estoque"
                checked={preferencias.estoque}
                onCheckedChange={(estoque) => setPreferencias({ ...preferencias, estoque })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
              <Label htmlFor="shopee-pedidos">Receber pedidos após a ativação</Label>
              <Switch
                id="shopee-pedidos"
                checked={preferencias.pedidos}
                onCheckedChange={(pedidos) => setPreferencias({ ...preferencias, pedidos })}
              />
            </div>
            <Button type="submit" disabled={mutation.isPending}>
              <Save className="size-4" />
              {mutation.isPending ? "Salvando…" : "Salvar preferências"}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}

function LojaShopee() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["shopee-loja"], queryFn: () => lerLojaShopee() });
  const conectar = useServerFn(conectarLojaShopee);
  const salvar = useServerFn(salvarLojaShopee);
  const c = useMutation({
    mutationFn: () => conectar(),
    onSuccess: (r) => {
      window.location.href = r.url;
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const s = useMutation({
    mutationFn: (v: { depositoId: string | null; emitirNfe: boolean }) => salvar({ data: v }),
    onSuccess: () => {
      toast.success("Loja atualizada.");
      void qc.invalidateQueries({ queryKey: ["shopee-loja"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const loja = data?.loja;
  return (
    <section className="space-y-4 border-b border-border pb-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link2 className="size-5 text-primary" />
        <h2 className="font-display text-lg font-semibold">Loja Shopee</h2>
        <Badge variant={loja ? "default" : "secondary"}>
          {loja ? `Conectada · loja ${loja.shopId}` : "Não conectada"}
        </Badge>
      </div>
      {data && !data.configurado && (
        <p className="text-sm text-muted-foreground">
          Aguardando a Ze Tech configurar o aplicativo oficial da Shopee.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={!data?.configurado || c.isPending}
          onClick={() => c.mutate()}
        >
          <Link2 className="size-4" />
          {loja ? "Reconectar loja" : "Conectar loja Shopee"}
        </Button>
        <Button asChild variant="outline">
          <Link to="/shopee-vendas">
            <ShoppingBag className="size-4" />
            Vendas Shopee
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/shopee-produtos">
            <Package className="size-4" />
            Produtos Shopee
          </Link>
        </Button>
      </div>
      {loja && (
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Depósito que atende a Shopee</Label>
            <Select
              value={loja.depositoId ?? "auto"}
              onValueChange={(v) =>
                s.mutate({ depositoId: v === "auto" ? null : v, emitirNfe: loja.emitirNfe })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Primeiro depósito ativo</SelectItem>
                {data.depositos.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-3 pt-6">
            <Label htmlFor="shopee-nfe">Gerar NF-e de cada venda</Label>
            <Switch
              id="shopee-nfe"
              checked={loja.emitirNfe}
              onCheckedChange={(emitirNfe) => s.mutate({ depositoId: loja.depositoId, emitirNfe })}
            />
          </div>
        </div>
      )}
    </section>
  );
}
