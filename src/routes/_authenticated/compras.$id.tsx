import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Mail,
  MessageCircle,
  PackageCheck,
  Plus,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { brl, dateBR, dateTimeBR, num } from "@/lib/format";
import { CONSULTAS_APOS_RECEBIMENTO } from "@/lib/compras-depositos";
import {
  diasDeAtraso,
  linkEmailFornecedor,
  linkWhatsAppFornecedor,
  textoPedidoFornecedor,
  ultimasCompras,
} from "@/lib/compras-apoio";
import {
  corCompra,
  divergencias,
  labelCompra,
  podeReceber,
  proximasCompra,
  somaDias,
  hojeISO,
} from "@/lib/financeiro";
import { PageHeader, EmptyState } from "@/components/app/PageHeader";
import { RevisarPrecosCompra } from "@/components/app/RevisarPrecosCompra";
import { DevolucaoCompra } from "@/components/app/DevolucaoCompra";
import { NotaEntrada, type NotaEntradaDados } from "@/components/app/NotaEntrada";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/compras/$id")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { precos?: string } =>
    s["precos"] === "1" || s["precos"] === 1 ? { precos: "1" } : {},
  head: () => ({
    meta: [
      { title: "Pedido de compra — ERP Ze Tech" },
      { name: "description", content: "Itens, cotações e recebimento do pedido de compra." },
      { property: "og:title", content: "Pedido de compra — ERP Ze Tech" },
      { property: "og:description", content: "Acompanhe a compra do pedido ao recebimento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CompraDetalhe,
});

type RecebItem = {
  compra_item_id: string;
  quantidade: string;
  custo_unitario: string;
  divergencia: string;
  divergencia_obs: string;
};

function CompraDetalhe() {
  const { id } = Route.useParams();
  const { data: session } = useSessionData();
  const tenantId = session?.profile?.tenant_id ?? null;
  // compra na unidade do fornecedor só para empresas com personalização
  const compraEmUnidadeFornecedor = Boolean(
    (session?.empresa as { faz_personalizacao?: boolean } | null | undefined)?.faz_personalizacao,
  );
  const queryClient = useQueryClient();

  const [buscaProduto, setBuscaProduto] = useState("");
  const [cancelarAberto, setCancelarAberto] = useState(false);
  const [alterarAberto, setAlterarAberto] = useState(false);
  const [motivoAlterar, setMotivoAlterar] = useState("");
  const [dadosAberto, setDadosAberto] = useState(false);
  const [dPrevisao, setDPrevisao] = useState("");
  const [dCondicao, setDCondicao] = useState("");
  const [dObs, setDObs] = useState("");
  const [motivo, setMotivo] = useState("");
  const [cotacaoAberta, setCotacaoAberta] = useState(false);
  const [cotForn, setCotForn] = useState("");
  const [cotValor, setCotValor] = useState("");
  const [cotPrazo, setCotPrazo] = useState("");
  const [cotCondicao, setCotCondicao] = useState("");
  const [cotObs, setCotObs] = useState("");
  const [recebAberto, setRecebAberto] = useState(false);
  const [documento, setDocumento] = useState("");
  const [gerarConta, setGerarConta] = useState("sim");
  const [vencimento, setVencimento] = useState(somaDias(hojeISO(), 28));
  const [parcelas, setParcelas] = useState("1");
  const [recebItens, setRecebItens] = useState<RecebItem[]>([]);
  const [nota, setNota] = useState<NotaEntradaDados | null>(null);
  const { precos: abrirPrecos } = Route.useSearch();
  const [precosAberto, setPrecosAberto] = useState(abrirPrecos === "1");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["compra", id] });
    void queryClient.invalidateQueries({ queryKey: ["compra-itens", id] });
    void queryClient.invalidateQueries({ queryKey: ["compra-cotacoes", id] });
    void queryClient.invalidateQueries({ queryKey: ["compra-recebimentos", id] });
    void queryClient.invalidateQueries({ queryKey: ["compras"] });
  };

  const { data: compra, isLoading } = useQuery({
    queryKey: ["compra", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compras")
        .select("*, fornecedores(razao_social, whatsapp, telefone, email), depositos(nome)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: itens = [] } = useQuery({
    queryKey: ["compra-itens", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compra_itens")
        .select("*, produtos(codigo_interno, descricao, unidade, unidade_compra, fator_conversao)")
        .eq("compra_id", id)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  // último preço pago por produto, em recebimentos de outras compras
  const idsDosProdutos = itens
    .map((i) => i.produto_id)
    .filter((x): x is string => Boolean(x))
    .sort();
  const { data: ultimas = {} } = useQuery({
    queryKey: ["compra-ultimos-precos", id, idsDosProdutos.join(",")],
    enabled: idsDosProdutos.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compra_recebimento_itens")
        .select(
          "produto_id, custo_unitario, compra_recebimentos(data_recebimento, compra_id, compras(fornecedores(razao_social)))",
        )
        .in("produto_id", idsDosProdutos)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return ultimasCompras(
        (data ?? []).map((l) => {
          const rec = l.compra_recebimentos as {
            data_recebimento: string | null;
            compra_id: string | null;
            compras: { fornecedores: { razao_social: string } | null } | null;
          } | null;
          return {
            produto_id: l.produto_id,
            custo_unitario: l.custo_unitario,
            data: rec?.data_recebimento ?? null,
            compra_id: rec?.compra_id ?? null,
            fornecedor: rec?.compras?.fornecedores?.razao_social ?? null,
          };
        }),
        id,
      );
    },
  });

  // notas de entrada ligadas a este pedido
  const { data: notasLigadas = [] } = useQuery({
    queryKey: ["compra-notas-ligadas", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compras")
        .select("id, numero, nfe_numero, total")
        .eq("pedido_origem_id", id)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: cotacoes = [] } = useQuery({
    queryKey: ["compra-cotacoes", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compra_cotacoes")
        .select("*, fornecedores(razao_social)")
        .eq("compra_id", id)
        .order("valor_total");
      if (error) throw error;
      return data;
    },
  });

  const { data: recebimentos = [] } = useQuery({
    queryKey: ["compra-recebimentos", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compra_recebimentos")
        .select(
          "*, compra_recebimento_itens(quantidade, custo_unitario, divergencia, divergencia_obs, produtos(codigo_interno, descricao))",
        )
        .eq("compra_id", id)
        .order("data_recebimento", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: fornecedores = [] } = useQuery({
    queryKey: ["fornecedores-lista"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("fornecedores")
        .select("id, razao_social")
        .eq("ativo", true)
        .order("razao_social");
      if (error) throw error;
      return data;
    },
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ["produtos-busca-compra", buscaProduto],
    enabled: buscaProduto.trim().length >= 2,
    queryFn: async () => {
      const t = buscaProduto.trim();
      const { data, error } = await supabase
        .from("produtos")
        .select("id, codigo_interno, descricao, unidade, custo, unidade_compra, fator_conversao")
        .eq("ativo", true)
        .or(`descricao.ilike.%${t}%,codigo_interno.ilike.%${t}%,codigo_barras.ilike.%${t}%`)
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

  const editavel = compra ? ["rascunho", "cotacao"].includes(compra.situacao) : false;

  const adicionar = useMutation({
    mutationFn: async (produto: {
      id: string;
      unidade: string;
      custo: number;
      descricao: string;
      fator_conversao?: number | null;
      unidade_compra?: string | null;
    }) => {
      // produto comprado em outra unidade (ex.: metro): já entra 1 unidade de compra
      const f =
        compraEmUnidadeFornecedor && produto.unidade_compra && Number(produto.fator_conversao) > 1
          ? Number(produto.fator_conversao)
          : 1;
      if (!tenantId) throw new Error("Usuário sem empresa vinculada");
      const { error } = await supabase.from("compra_itens").insert({
        tenant_id: tenantId,
        compra_id: id,
        produto_id: produto.id,
        quantidade: f,
        unidade: produto.unidade,
        custo_unitario: produto.custo,
        total: Math.round(Number(produto.custo) * f * 100) / 100,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setBuscaProduto("");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const atualizarItem = useMutation({
    mutationFn: async (p: { itemId: string; quantidade: number; custo: number }) => {
      const { error } = await supabase
        .from("compra_itens")
        .update({
          quantidade: p.quantidade,
          custo_unitario: p.custo,
          total: Number((p.quantidade * p.custo).toFixed(2)),
        })
        .eq("id", p.itemId);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const removerItem = useMutation({
    mutationFn: async (itemId: string) => {
      const { error } = await supabase.from("compra_itens").delete().eq("id", itemId);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const definirFornecedor = useMutation({
    mutationFn: async (fornecedorId: string) => {
      const { error } = await supabase
        .from("compras")
        .update({ fornecedor_id: fornecedorId })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const salvarDados = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("compras")
        .update({
          previsao_entrega: dPrevisao || null,
          condicao_pagamento: dCondicao.trim() || null,
          observacoes: dObs.trim() || null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Dados da compra atualizados.");
      setDadosAberto(false);
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reabrir = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("compra_avancar_status", {
        p_compra_id: id,
        p_situacao: "rascunho" as never,
        p_observacao: motivoAlterar.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Compra reaberta. Altere os itens e aprove de novo.");
      setAlterarAberto(false);
      setMotivoAlterar("");
      invalidate();
    },
    onError: (e: Error) => toast.error("Não foi possível reabrir", { description: e.message }),
  });

  const avancar = useMutation({
    mutationFn: async (p: { situacao: string; observacao?: string }) => {
      const { error } = await supabase.rpc("compra_avancar_status", {
        p_compra_id: id,
        p_situacao: p.situacao as never,
        ...(p.observacao ? { p_observacao: p.observacao } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Situação atualizada.");
      setCancelarAberto(false);
      setMotivo("");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const criarCotacao = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Usuário sem empresa vinculada");
      if (!cotForn) throw new Error("Selecione o fornecedor da cotação");
      const { error } = await supabase.from("compra_cotacoes").insert({
        tenant_id: tenantId,
        compra_id: id,
        fornecedor_id: cotForn,
        valor_total: Number(cotValor.replace(",", ".") || 0),
        prazo_entrega_dias: cotPrazo ? Number(cotPrazo) : null,
        condicao_pagamento: cotCondicao || null,
        observacao: cotObs || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cotação registrada.");
      setCotacaoAberta(false);
      setCotForn("");
      setCotValor("");
      setCotPrazo("");
      setCotCondicao("");
      setCotObs("");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const escolherCotacao = useMutation({
    mutationFn: async (cotacaoId: string) => {
      const { error } = await supabase.rpc("compra_escolher_cotacao", { p_cotacao_id: cotacaoId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cotação escolhida.");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const receber = useMutation({
    mutationFn: async () => {
      const payload = recebItens
        .filter((i) => Number(i.quantidade.replace(",", ".") || 0) > 0)
        .map((i) => ({
          compra_item_id: i.compra_item_id,
          quantidade: Number(i.quantidade.replace(",", ".")),
          custo_unitario: Number(i.custo_unitario.replace(",", ".") || 0),
          divergencia: i.divergencia,
          divergencia_obs: i.divergencia_obs,
        }));
      if (payload.length === 0) throw new Error("Informe a quantidade recebida de algum item");
      const { error } = await supabase.rpc("receber_compra", {
        p_compra_id: id,
        p_itens: payload,
        p_documento: documento || "",
        p_observacao: "",
        p_gerar_conta: gerarConta === "sim",
        p_vencimento: vencimento,
        p_parcelas: Number(parcelas || 1),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Recebimento registrado e estoque atualizado.");
      setRecebAberto(false);
      setDocumento("");
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["contas-pagar"] });
      for (const chave of CONSULTAS_APOS_RECEBIMENTO) {
        void queryClient.invalidateQueries({ queryKey: [chave] });
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const pendentes = useMemo(
    () => itens.filter((i) => Number(i.quantidade) - Number(i.quantidade_recebida) > 0.001),
    [itens],
  );

  function abrirRecebimento() {
    setRecebItens(
      pendentes.map((i) => ({
        compra_item_id: i.id,
        quantidade: String(Number(i.quantidade) - Number(i.quantidade_recebida)),
        custo_unitario: String(Number(i.custo_unitario)),
        divergencia: "",
        divergencia_obs: "",
      })),
    );
    setRecebAberto(true);
  }

  if (isLoading) return <div className="panel p-6 text-sm text-muted-foreground">Carregando…</div>;
  if (!compra)
    return (
      <EmptyState
        title="Compra não encontrada."
        action={
          <Button asChild>
            <Link to="/compras">Voltar para compras</Link>
          </Button>
        }
      />
    );

  const proximas = proximasCompra(compra.situacao).filter((s) => s !== "cancelado");
  const fornecedorDaCompra = compra.fornecedores as {
    razao_social: string;
    whatsapp: string | null;
    telefone: string | null;
    email: string | null;
  } | null;
  const atraso = diasDeAtraso(compra.situacao, compra.previsao_entrega, hojeISO());
  const empresaNome =
    session?.empresa?.nome_fantasia || session?.empresa?.razao_social || "nossa empresa";
  const textoPedido = textoPedidoFornecedor({
    numero: compra.numero ?? "",
    empresa: empresaNome,
    fornecedor: fornecedorDaCompra?.razao_social ?? null,
    itens: itens.map((i) => {
      const prod = i.produtos as {
        codigo_interno: string;
        descricao: string;
        unidade: string;
        unidade_compra: string | null;
        fator_conversao: number | null;
      } | null;
      const f =
        compraEmUnidadeFornecedor && prod?.unidade_compra && Number(prod.fator_conversao) > 1
          ? Number(prod.fator_conversao)
          : 1;
      return {
        codigo: prod?.codigo_interno ?? null,
        descricao: prod?.descricao ?? "Produto",
        quantidade: num(Math.round((Number(i.quantidade) / f) * 1000) / 1000, 3),
        unidade: (f > 1 ? prod?.unidade_compra : (i.unidade ?? prod?.unidade)) ?? null,
        custo: brl(Math.round(Number(i.custo_unitario) * f * 10000) / 10000),
      };
    }),
    total: brl(Number(compra.total)),
    condicao: compra.condicao_pagamento,
    previsao: compra.previsao_entrega ? dateBR(compra.previsao_entrega) : null,
    observacoes: compra.observacoes,
  });
  const linkZap = linkWhatsAppFornecedor(
    fornecedorDaCompra?.whatsapp || fornecedorDaCompra?.telefone,
    textoPedido,
  );
  const linkMail = linkEmailFornecedor(
    fornecedorDaCompra?.email,
    `Pedido de compra nº ${compra.numero} - ${empresaNome}`,
    textoPedido,
  );
  const podeEnviarAoFornecedor =
    ["aprovado", "pedido_enviado", "parcialmente_recebido"].includes(compra.situacao) &&
    itens.length > 0 &&
    Boolean(compra.fornecedor_id);

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-3">
        <Link to="/compras">
          <ArrowLeft className="size-4" /> Compras
        </Link>
      </Button>

      <RevisarPrecosCompra
        open={precosAberto}
        onOpenChange={setPrecosAberto}
        produtoIds={itens.map((i) => i.produto_id).filter(Boolean) as string[]}
      />
      <PageHeader
        title={`Compra nº ${compra.numero}`}
        description={`${(compra.fornecedores as { razao_social: string } | null)?.razao_social ?? "Fornecedor não definido"} · entrada em ${(compra.depositos as { nome: string } | null)?.nome ?? "—"}`}
        actions={
          <>
            {proximas.map((s) => (
              <Button key={s} onClick={() => avancar.mutate({ situacao: s })}>
                {labelCompra(s)}
              </Button>
            ))}
            {["recebido", "parcialmente_recebido"].includes(compra.situacao) &&
              itens.length > 0 && (
                <Button variant="outline" onClick={() => setPrecosAberto(true)}>
                  Revisar preços de venda
                </Button>
              )}
            {["recebido", "parcialmente_recebido"].includes(compra.situacao) && (
              <DevolucaoCompra compraId={id} itens={itens as never} temChave={!!compra.nfe_chave} />
            )}
            {podeEnviarAoFornecedor &&
              (linkZap ? (
                <Button variant="outline" asChild>
                  <a href={linkZap} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" /> Enviar por WhatsApp
                  </a>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() =>
                    toast.error("Cadastre o WhatsApp ou telefone com DDD deste fornecedor.")
                  }
                >
                  <MessageCircle className="size-4" /> Enviar por WhatsApp
                </Button>
              ))}
            {podeEnviarAoFornecedor &&
              (linkMail ? (
                <Button variant="outline" asChild>
                  <a href={linkMail}>
                    <Mail className="size-4" /> Enviar por e-mail
                  </a>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => toast.error("Cadastre o e-mail deste fornecedor.")}
                >
                  <Mail className="size-4" /> Enviar por e-mail
                </Button>
              ))}
            {podeReceber(compra.situacao) && (
              <Button variant="outline" onClick={abrirRecebimento}>
                <PackageCheck className="size-4" /> Registrar recebimento
              </Button>
            )}
            {["aprovado", "pedido_enviado"].includes(compra.situacao) && (
              <Button variant="outline" onClick={() => setAlterarAberto(true)}>
                Alterar pedido
              </Button>
            )}
            {!["recebido", "cancelado"].includes(compra.situacao) && (
              <Button
                variant="outline"
                onClick={() => {
                  setDPrevisao(compra.previsao_entrega ?? "");
                  setDCondicao(compra.condicao_pagamento ?? "");
                  setDObs(compra.observacoes ?? "");
                  setDadosAberto(true);
                }}
              >
                Editar dados
              </Button>
            )}
            {!["recebido", "cancelado"].includes(compra.situacao) && (
              <Button variant="outline" onClick={() => setCancelarAberto(true)}>
                Cancelar compra
              </Button>
            )}
          </>
        }
      />

      <div className="panel mb-5 flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge className={corCompra(compra.situacao)}>{labelCompra(compra.situacao)}</Badge>
          <span className="text-sm text-muted-foreground">
            Previsão: {dateBR(compra.previsao_entrega)}
          </span>
          {atraso > 0 && (
            <Badge className="bg-destructive/15 text-destructive">
              Entrega atrasada há {atraso} dia(s)
            </Badge>
          )}
          {compra.condicao_pagamento && (
            <span className="text-sm text-muted-foreground">
              Pagamento: {compra.condicao_pagamento}
            </span>
          )}
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Total</p>
          <p className="font-display text-2xl font-bold text-numeric">
            {brl(Number(compra.total))}
          </p>
        </div>
      </div>

      {(notasLigadas.length > 0 || compra.pedido_origem_id) && (
        <div className="panel mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 p-4 text-sm">
          {notasLigadas.length > 0 && (
            <span className="text-muted-foreground">Notas de entrada ligadas a este pedido:</span>
          )}
          {notasLigadas.map((n) => (
            <Link
              key={n.id}
              to="/compras/$id"
              params={{ id: n.id }}
              className="font-medium text-primary underline"
            >
              Compra nº {n.numero}
              {n.nfe_numero ? ` (NF ${n.nfe_numero})` : ""} · {brl(Number(n.total))}
            </Link>
          ))}
          {compra.pedido_origem_id && (
            <Link
              to="/compras/$id"
              params={{ id: compra.pedido_origem_id }}
              className="font-medium text-primary underline"
            >
              Esta nota atendeu um pedido de compra: abrir o pedido
            </Link>
          )}
        </div>
      )}

      {editavel && (
        <div className="panel mb-5 p-4">
          <Label>Fornecedor</Label>
          <Select
            value={compra.fornecedor_id ?? ""}
            onValueChange={(v) => definirFornecedor.mutate(v)}
          >
            <SelectTrigger className="mt-1 max-w-md">
              <SelectValue placeholder="Selecionar fornecedor" />
            </SelectTrigger>
            <SelectContent>
              {fornecedores.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.razao_social}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="panel mb-5 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Itens</h2>
          {editavel && (
            <div className="relative min-w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Buscar produto por código ou descrição"
                value={buscaProduto}
                onChange={(e) => setBuscaProduto(e.target.value)}
              />
              {produtos.length > 0 && (
                <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-border bg-popover shadow-lg">
                  {produtos.map((p) => (
                    <button
                      key={p.id}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-secondary"
                      onClick={() =>
                        adicionar.mutate({
                          id: p.id,
                          unidade: p.unidade,
                          custo: Number(p.custo),
                          descricao: p.descricao,
                          fator_conversao: p.fator_conversao,
                          unidade_compra: p.unidade_compra,
                        })
                      }
                    >
                      <span className="truncate">
                        <span className="text-numeric text-xs text-muted-foreground">
                          {p.codigo_interno}
                        </span>{" "}
                        {p.descricao}
                      </span>
                      <span className="text-numeric text-xs">{brl(Number(p.custo))}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {itens.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhum item nesta compra. {editavel ? "Busque um produto acima." : ""}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead className="w-28 text-right">Quantidade</TableHead>
                  <TableHead className="w-28 text-right">Custo</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Recebido</TableHead>
                  {editavel && <TableHead />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {itens.map((i) => {
                  const prod = i.produtos as {
                    codigo_interno: string;
                    descricao: string;
                    unidade: string;
                    unidade_compra: string | null;
                    fator_conversao: number | null;
                  } | null;
                  // compra na unidade do fornecedor (ex.: MT); o estoque recebe na unidade do produto (UN)
                  const f =
                    compraEmUnidadeFornecedor &&
                    prod?.unidade_compra &&
                    Number(prod.fator_conversao) > 1
                      ? Number(prod.fator_conversao)
                      : 1;
                  const qtdCompra = Math.round((Number(i.quantidade) / f) * 1000) / 1000;
                  const custoCompra = Math.round(Number(i.custo_unitario) * f * 10000) / 10000;
                  return (
                    <TableRow key={i.id}>
                      <TableCell>
                        <p className="font-medium">{prod?.descricao ?? "—"}</p>
                        <p className="text-numeric text-xs text-muted-foreground">
                          {prod?.codigo_interno} ·{" "}
                          {f > 1
                            ? `compra em ${prod?.unidade_compra} · 1 ${prod?.unidade_compra} = ${num(f)} ${prod?.unidade}`
                            : (i.unidade ?? prod?.unidade)}
                        </p>
                        {f > 1 && (
                          <p className="text-xs text-muted-foreground">
                            Entra no estoque: {num(Number(i.quantidade), 3)} {prod?.unidade}
                          </p>
                        )}
                        {i.produto_id && ultimas[i.produto_id] && (
                          <p className="text-xs text-muted-foreground">
                            Última compra: {brl((ultimas[i.produto_id]?.custo ?? 0) * f)}
                            {f > 1 ? `/${prod?.unidade_compra}` : ""} em{" "}
                            {dateBR(ultimas[i.produto_id]?.data)}
                            {ultimas[i.produto_id]?.fornecedor
                              ? ` (${ultimas[i.produto_id]?.fornecedor})`
                              : ""}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {editavel ? (
                          <Input
                            className="ml-auto w-24 text-right"
                            key={`q${i.id}${i.quantidade}`}
                            defaultValue={String(qtdCompra)}
                            onBlur={(e) =>
                              atualizarItem.mutate({
                                itemId: i.id,
                                quantidade: Number(e.target.value.replace(",", ".") || 0) * f,
                                custo: Number(i.custo_unitario),
                              })
                            }
                          />
                        ) : (
                          <span className="text-numeric">
                            {num(qtdCompra, 3)}
                            {f > 1 ? ` ${prod?.unidade_compra}` : ""}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {editavel ? (
                          <Input
                            className="ml-auto w-24 text-right"
                            key={`c${i.id}${i.custo_unitario}`}
                            defaultValue={String(custoCompra)}
                            onBlur={(e) =>
                              atualizarItem.mutate({
                                itemId: i.id,
                                quantidade: Number(i.quantidade),
                                custo:
                                  Math.round(
                                    (Number(e.target.value.replace(",", ".") || 0) / f) * 1000000,
                                  ) / 1000000,
                              })
                            }
                          />
                        ) : (
                          <span className="text-numeric">
                            {brl(custoCompra)}
                            {f > 1 ? `/${prod?.unidade_compra}` : ""}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-numeric">
                        {brl(Number(i.total))}
                      </TableCell>
                      <TableCell className="text-right text-numeric">
                        {num(Number(i.quantidade_recebida), 3)}
                      </TableCell>
                      {editavel && (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removerItem.mutate(i.id)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div className="panel mb-5 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Cotações</h2>
          {editavel && (
            <Button variant="outline" size="sm" onClick={() => setCotacaoAberta(true)}>
              <Plus className="size-4" /> Nova cotação
            </Button>
          )}
        </div>
        {cotacoes.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nenhuma cotação registrada.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fornecedor</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="text-right">Prazo</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {cotacoes.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    {(c.fornecedores as { razao_social: string } | null)?.razao_social}
                    {c.escolhida && (
                      <Badge className="ml-2 bg-success/15 text-success">Escolhida</Badge>
                    )}
                    {c.observacao && (
                      <p className="text-xs text-muted-foreground">{c.observacao}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-numeric">
                    {brl(Number(c.valor_total))}
                  </TableCell>
                  <TableCell className="text-right text-numeric">
                    {c.prazo_entrega_dias ?? 0} d
                  </TableCell>
                  <TableCell className="text-sm">{c.condicao_pagamento ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    {!c.escolhida && editavel && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => escolherCotacao.mutate(c.id)}
                      >
                        Escolher
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="panel p-4">
        <h2 className="mb-3 font-display text-lg font-semibold">Recebimentos</h2>
        {recebimentos.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nenhum recebimento registrado.
          </p>
        ) : (
          <div className="space-y-3">
            {recebimentos.map((r) => (
              <div key={r.id} className="rounded-md border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    Recebimento nº {r.numero} {r.documento ? `· NF ${r.documento}` : ""}
                  </p>
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-muted-foreground">
                      {dateTimeBR(r.data_recebimento)}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setNota({
                          numero: String(r.numero),
                          compra: `#${String(compra?.numero ?? 0).padStart(4, "0")}`,
                          recebidoEm: r.data_recebimento,
                          loja:
                            session?.empresa?.nome_fantasia ??
                            session?.empresa?.razao_social ??
                            "EZRA ERP",
                          fornecedor:
                            (compra?.fornecedores as { razao_social: string } | null)
                              ?.razao_social ?? "—",
                          documento: r.documento ?? "",
                          deposito: (compra?.depositos as { nome: string } | null)?.nome ?? "—",
                          condicaoPagamento: compra?.condicao_pagamento ?? "",
                          itens: (
                            (r.compra_recebimento_itens ?? []) as {
                              quantidade: number;
                              custo_unitario: number;
                              divergencia: string | null;
                              produtos: {
                                codigo_interno: string;
                                descricao: string;
                              } | null;
                            }[]
                          ).map((it) => ({
                            descricao: it.produtos?.descricao ?? "—",
                            codigo: it.produtos?.codigo_interno ?? "",
                            unidade: "",
                            quantidade: Number(it.quantidade),
                            custo: Number(it.custo_unitario),
                            divergencia: it.divergencia
                              ? (divergencias.find((d) => d.value === it.divergencia)?.label ??
                                it.divergencia)
                              : null,
                          })),
                        });
                      }}
                    >
                      <Printer className="size-4" /> Nota de entrada
                    </Button>
                  </div>
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {(
                    (r.compra_recebimento_itens ?? []) as {
                      quantidade: number;
                      custo_unitario: number;
                      divergencia: string | null;
                      divergencia_obs: string | null;
                      produtos: { codigo_interno: string; descricao: string } | null;
                    }[]
                  ).map((it, idx) => (
                    <li key={idx} className="flex flex-wrap items-center gap-2">
                      <span className="text-numeric">{num(Number(it.quantidade), 3)}</span>
                      <span>{it.produtos?.descricao}</span>
                      <span className="text-xs text-muted-foreground">
                        {brl(Number(it.custo_unitario))}
                      </span>
                      {it.divergencia && (
                        <Badge className="bg-destructive/15 text-destructive">
                          {divergencias.find((d) => d.value === it.divergencia)?.label ??
                            it.divergencia}
                          {it.divergencia_obs ? ` — ${it.divergencia_obs}` : ""}
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {nota && (
        <div className="panel mt-5 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Nota de entrada</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setNota(null)}>
                Fechar
              </Button>
              <Button size="sm" onClick={() => window.print()}>
                <Printer className="size-4" /> Imprimir
              </Button>
            </div>
          </div>
          <NotaEntrada dados={nota} />
        </div>
      )}

      <Dialog open={cotacaoAberta} onOpenChange={setCotacaoAberta}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova cotação</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label>Fornecedor</Label>
              <Select value={cotForn} onValueChange={setCotForn}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar fornecedor" />
                </SelectTrigger>
                <SelectContent>
                  {fornecedores.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.razao_social}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Valor total</Label>
                <Input value={cotValor} onChange={(e) => setCotValor(e.target.value)} />
              </div>
              <div>
                <Label>Prazo de entrega (dias)</Label>
                <Input
                  inputMode="numeric"
                  value={cotPrazo}
                  onChange={(e) => setCotPrazo(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Condição de pagamento</Label>
              <Input value={cotCondicao} onChange={(e) => setCotCondicao(e.target.value)} />
            </div>
            <div>
              <Label>Observação</Label>
              <Textarea value={cotObs} onChange={(e) => setCotObs(e.target.value)} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCotacaoAberta(false)}>
              Cancelar
            </Button>
            <Button onClick={() => criarCotacao.mutate()} disabled={criarCotacao.isPending}>
              Salvar cotação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={recebAberto} onOpenChange={setRecebAberto}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Registrar recebimento</DialogTitle>
          </DialogHeader>
          <p className="text-sm font-medium">
            Depósito de entrada: {(compra?.depositos as { nome: string } | null)?.nome ?? "—"}
          </p>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Nota fiscal / documento</Label>
                <Input value={documento} onChange={(e) => setDocumento(e.target.value)} />
              </div>
              <div>
                <Label>Gerar conta a pagar</Label>
                <Select value={gerarConta} onValueChange={setGerarConta}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sim">Sim</SelectItem>
                    <SelectItem value="nao">Não</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {gerarConta === "sim" && (
                <>
                  <div>
                    <Label>Primeiro vencimento</Label>
                    <Input
                      type="date"
                      value={vencimento}
                      onChange={(e) => setVencimento(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Parcelas</Label>
                    <Input
                      inputMode="numeric"
                      value={parcelas}
                      onChange={(e) => setParcelas(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="max-h-72 overflow-y-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead className="w-24 text-right">Receber</TableHead>
                    <TableHead className="w-24 text-right">Custo</TableHead>
                    <TableHead className="w-56">Divergência</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recebItens.map((r, idx) => {
                    const item = pendentes.find((p) => p.id === r.compra_item_id);
                    const prod = item?.produtos as
                      { codigo_interno: string; descricao: string } | null | undefined;
                    return (
                      <TableRow key={r.compra_item_id}>
                        <TableCell>
                          <p className="text-sm font-medium">{prod?.descricao}</p>
                          <p className="text-numeric text-xs text-muted-foreground">
                            Pendente:{" "}
                            {num(
                              Number(item?.quantidade ?? 0) -
                                Number(item?.quantidade_recebida ?? 0),
                              3,
                            )}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Input
                            className="w-20 text-right"
                            value={r.quantidade}
                            onChange={(e) => {
                              const copia = [...recebItens];
                              copia[idx] = { ...r, quantidade: e.target.value };
                              setRecebItens(copia);
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            className="w-20 text-right"
                            value={r.custo_unitario}
                            onChange={(e) => {
                              const copia = [...recebItens];
                              copia[idx] = { ...r, custo_unitario: e.target.value };
                              setRecebItens(copia);
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={r.divergencia || "nenhuma"}
                            onValueChange={(v) => {
                              const copia = [...recebItens];
                              copia[idx] = { ...r, divergencia: v === "nenhuma" ? "" : v };
                              setRecebItens(copia);
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="nenhuma">Sem divergência</SelectItem>
                              {divergencias.map((d) => (
                                <SelectItem key={d.value} value={d.value}>
                                  {d.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {r.divergencia && (
                            <Input
                              className="mt-1"
                              placeholder="Observação da divergência"
                              value={r.divergencia_obs}
                              onChange={(e) => {
                                const copia = [...recebItens];
                                copia[idx] = { ...r, divergencia_obs: e.target.value };
                                setRecebItens(copia);
                              }}
                            />
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground">
              Itens marcados como “produto errado” não entram no estoque, mas ficam registrados na
              conferência do recebimento.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecebAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={() => receber.mutate()} disabled={receber.isPending}>
              Confirmar recebimento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelarAberto} onOpenChange={setCancelarAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar compra</DialogTitle>
          </DialogHeader>
          <div>
            <Label>Motivo do cancelamento</Label>
            <Textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelarAberto(false)}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              onClick={() => avancar.mutate({ situacao: "cancelado", observacao: motivo })}
            >
              Confirmar cancelamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={alterarAberto} onOpenChange={setAlterarAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alterar pedido de compra</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            A compra volta para rascunho: você poderá mudar fornecedor, itens, quantidades e custos.
            Depois precisa aprovar de novo. Só é possível enquanto nada foi recebido. O motivo fica
            registrado nas observações.
          </p>
          <div>
            <Label>Motivo da alteração</Label>
            <Textarea
              value={motivoAlterar}
              onChange={(e) => setMotivoAlterar(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAlterarAberto(false)}>
              Voltar
            </Button>
            <Button
              disabled={!motivoAlterar.trim() || reabrir.isPending}
              onClick={() => reabrir.mutate()}
            >
              Reabrir para alterar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dadosAberto} onOpenChange={setDadosAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar dados da compra</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Previsão de entrega</Label>
              <Input type="date" value={dPrevisao} onChange={(e) => setDPrevisao(e.target.value)} />
            </div>
            <div>
              <Label>Condição de pagamento</Label>
              <Input value={dCondicao} onChange={(e) => setDCondicao(e.target.value)} />
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea value={dObs} onChange={(e) => setDObs(e.target.value)} rows={4} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDadosAberto(false)}>
              Voltar
            </Button>
            <Button disabled={salvarDados.isPending} onClick={() => salvarDados.mutate()}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
