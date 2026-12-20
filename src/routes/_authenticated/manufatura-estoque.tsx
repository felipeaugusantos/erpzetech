import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";

import { ManufaturaBloqueada } from "@/components/app/ManufaturaBloqueada";
import { PageHeader, StatCard } from "@/components/app/PageHeader";
import { useManufatura } from "@/hooks/useManufatura";
import { supabase } from "@/integrations/supabase/client";
import { brl } from "@/lib/format";
import {
  PERFIS_GESTAO_MANUFATURA,
  SITUACAO_ORDEM,
  camadaDoProduto,
  formatarQuantidadeMf,
  type SituacaoOrdem,
} from "@/lib/manufatura";

export const Route = createFileRoute("/_authenticated/manufatura-estoque")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Estoque da fábrica — ERP Ze Tech" },
      {
        name: "description",
        content: "Matéria-prima, produção em andamento e produto pronto da fábrica.",
      },
      { property: "og:title", content: "Estoque da fábrica — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Matéria-prima, produção em andamento e produto pronto da fábrica.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EstoqueFabricaModulo,
});

function EstoqueFabricaModulo() {
  const m = useManufatura();
  if (m.carregando) return <div className="panel h-40 animate-pulse" />;
  if (!m.liberada) return <ManufaturaBloqueada motivo="modulo" />;
  if (!m.temPerfil(PERFIS_GESTAO_MANUFATURA)) return <ManufaturaBloqueada motivo="perfil" />;
  return <EstoqueFabrica />;
}

type Linha = {
  produto_id: string;
  nome: string;
  unidade: string;
  deposito: string;
  quantidade: number;
  valor: number;
};

function EstoqueFabrica() {
  const [depositoId, setDepositoId] = useState("todos");
  const { data, isLoading, error } = useQuery({
    queryKey: ["mf-estoque-fabrica"],
    queryFn: async () => {
      const [boms, itens, ordens, estoques, produtos, depositos] = await Promise.all([
        supabase.from("mf_boms").select("id, produto_id").neq("situacao", "obsoleta"),
        supabase.from("mf_bom_itens").select("bom_id, insumo_id"),
        supabase
          .from("mf_ordens")
          .select(
            "id, numero, produto_id, quantidade_planejada, quantidade_produzida, situacao, custo_a_alocar, prazo, deposito_insumos_id",
          )
          .in("situacao", ["liberada", "em_producao"])
          .order("numero"),
        supabase.from("estoques").select("produto_id, deposito_id, quantidade, custo_medio"),
        supabase.from("produtos").select("id, descricao, unidade"),
        supabase.from("depositos").select("id, nome").eq("ativo", true),
      ]);
      for (const r of [boms, itens, ordens, estoques, produtos, depositos])
        if (r.error) throw r.error;
      return {
        boms: boms.data ?? [],
        itens: itens.data ?? [],
        ordens: ordens.data ?? [],
        estoques: estoques.data ?? [],
        produtos: produtos.data ?? [],
        depositos: depositos.data ?? [],
      };
    },
  });

  const visao = useMemo(() => {
    if (!data) return null;
    const ativas = new Set(data.boms.map((b) => b.id));
    const produzidos = new Set(data.boms.map((b) => b.produto_id));
    const insumos = new Set(data.itens.filter((i) => ativas.has(i.bom_id)).map((i) => i.insumo_id));
    const prod = new Map(data.produtos.map((p) => [p.id, p]));
    const dep = new Map(data.depositos.map((d) => [d.id, d.nome]));
    const mp: Linha[] = [];
    const pa: Linha[] = [];
    for (const e of data.estoques) {
      if (depositoId !== "todos" && e.deposito_id !== depositoId) continue;
      const q = Number(e.quantidade);
      if (q === 0) continue;
      const camada = camadaDoProduto(e.produto_id, produzidos, insumos);
      if (!camada) continue;
      const p = prod.get(e.produto_id);
      const linha = {
        produto_id: e.produto_id,
        nome: p?.descricao ?? "Produto",
        unidade: p?.unidade ?? "un",
        deposito: dep.get(e.deposito_id) ?? "Depósito",
        quantidade: q,
        valor: Math.round(q * Number(e.custo_medio ?? 0) * 100) / 100,
      };
      (camada === "materia_prima" ? mp : pa).push(linha);
    }
    const ord = (a: Linha, b: Linha) => a.nome.localeCompare(b.nome);
    mp.sort(ord);
    pa.sort(ord);
    const soma = (l: Linha[]) => Math.round(l.reduce((s, x) => s + x.valor, 0) * 100) / 100;
    const emProducao = data.ordens
      .filter((o) => depositoId === "todos" || o.deposito_insumos_id === depositoId)
      .map((o) => ({
        ...o,
        nome: (o.produto_id ? prod.get(o.produto_id) : undefined)?.descricao ?? "Produto",
      }));
    const valorWip =
      Math.round(emProducao.reduce((s, o) => s + Number(o.custo_a_alocar ?? 0), 0) * 100) / 100;
    return { mp, pa, emProducao, totalMp: soma(mp), totalPa: soma(pa), valorWip };
  }, [data, depositoId]);

  return (
    <>
      <PageHeader
        title="Estoque da fábrica"
        description="Matéria-prima das listas de materiais, ordens em produção e produto pronto, com o valor pelo custo médio."
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select value={depositoId} onValueChange={setDepositoId}>
          <SelectTrigger className="w-full sm:w-72" aria-label="Depósito da fábrica">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os depósitos</SelectItem>
            {(data?.depositos ?? []).map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {depositoId !== "todos" ? (
          <Button variant="outline" asChild>
            <Link to="/compras" search={{ deposito: depositoId }}>
              <ShoppingCart className="size-4" /> Compras deste depósito
            </Link>
          </Button>
        ) : (
          <Button variant="outline" asChild>
            <Link to="/compras">
              <ShoppingCart className="size-4" /> Pedidos de compra
            </Link>
          </Button>
        )}
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}
      {error && (
        <p className="text-sm text-destructive">Não foi possível carregar o estoque da fábrica.</p>
      )}
      {visao && (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <StatCard label="Matéria-prima" value={brl(visao.totalMp)} />
            <StatCard label="Em produção (insumos já consumidos)" value={brl(visao.valorWip)} />
            <StatCard label="Produto pronto" value={brl(visao.totalPa)} />
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <Bloco
              titulo="Matéria-prima"
              linhas={visao.mp}
              vazio="Nenhum insumo das listas de materiais com saldo."
            />
            <section className="rounded-xl border p-3">
              <h2 className="mb-2 font-display font-semibold">Em produção</h2>
              {visao.emProducao.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhuma ordem liberada ou em produção.
                </p>
              ) : (
                <ul className="divide-y text-sm">
                  {visao.emProducao.map((o) => (
                    <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-1.5">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          Nº {o.numero} · {o.nome}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {SITUACAO_ORDEM[o.situacao as SituacaoOrdem] ?? o.situacao} ·{" "}
                          {formatarQuantidadeMf(Number(o.quantidade_produzida))} de{" "}
                          {formatarQuantidadeMf(Number(o.quantidade_planejada))}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        {brl(Number(o.custo_a_alocar ?? 0))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <Bloco
              titulo="Produto pronto"
              linhas={visao.pa}
              vazio="Nenhum produto fabricado com saldo."
            />
          </div>
        </>
      )}
    </>
  );
}

function Bloco({ titulo, linhas, vazio }: { titulo: string; linhas: Linha[]; vazio: string }) {
  return (
    <section className="rounded-xl border p-3">
      <h2 className="mb-2 font-display font-semibold">{titulo}</h2>
      {linhas.length === 0 ? (
        <p className="text-sm text-muted-foreground">{vazio}</p>
      ) : (
        <ul className="divide-y text-sm">
          {linhas.map((l, n) => (
            <li
              key={`${l.produto_id}-${n}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-1.5"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{l.nome}</span>
                <span className="block text-xs text-muted-foreground">
                  {formatarQuantidadeMf(l.quantidade)} {l.unidade} · {l.deposito}
                </span>
              </span>
              <span className="shrink-0 text-right">{brl(l.valor)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
