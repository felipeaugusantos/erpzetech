import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FileText, Printer, RefreshCw, Send, Truck, Wallet } from "lucide-react";

const NFE_SITUACAO: Record<string, string> = {
  rascunho: "Rascunho",
  pronta: "Pronta para enviar",
  transmitida: "Enviada — aguardando a Receita",
  autorizada: "Autorizada pela Receita",
  rejeitada: "Rejeitada",
  cancelada: "Cancelada",
};

function labelNfe(situacao: string): string {
  return NFE_SITUACAO[situacao] ?? situacao;
}
import { toast } from "sonner";

import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  arquivosNfe,
  cancelarNfeSefaz,
  corrigirNfeSefaz,
  consultarNfe,
  transmitirNfe,
} from "@/lib/nfe-fiscal.functions";
import { brl, dateBR, dateTimeBR, num } from "@/lib/format";
import { corSituacao, labelSituacao, proximas } from "@/lib/pedido";
import { corConta, formasPagamento, hojeISO, labelConta, labelForma } from "@/lib/financeiro";
import { PageHeader } from "@/components/app/PageHeader";
import {
  DocumentoOuCupom,
  SeletorFormato,
  type FormatoDocumento,
} from "@/components/app/DocumentoVenda";
import { useSessionData } from "@/hooks/useSessionData";
import { EstimativaIbsCbs } from "@/components/app/EstimativaIbsCbs";
import { RentabilidadeChinelo } from "@/components/app/RentabilidadeChinelo";
import { AlterarPedidoDialog } from "@/components/app/AlterarPedidoDialog";
import { NotaComplementar } from "@/components/app/NotaComplementar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { LeitorPedido } from "@/components/app/LeitorPedido";
import { PedidoAtendimento } from "@/components/app/PedidoAtendimento";
import { LotesDoPedido } from "@/components/app/LotesDoPedido";
import { aplicarLeitura, mensagemLeitura } from "@/lib/leitura-pedido";
import { planejadoPorItem, saldoItem, validaSaida } from "@/lib/saldo-pedido";
import {
  erroDoSinal,
  resumoFinanceiroPedido,
  recebidoNoCaixa,
  erroDoRecebimento,
  valorDigitado,
  valorDoAtalhoSinal,
} from "@/lib/pedido-sinal";

export const Route = createFileRoute("/_authenticated/pedidos/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Pedido — EZRA ERP" },
      {
        name: "description",
        content: "Detalhe do pedido: itens, separação, conferência, entregas e histórico.",
      },
      { property: "og:title", content: "Pedido — EZRA ERP" },
      {
        property: "og:description",
        content: "Acompanhe separação, conferência e entregas parciais do pedido.",
      },
    ],
  }),
  component: PedidoDetalhe,
});

function PedidoDetalhe() {
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const CAMPOS_NFE =
    "id, numero, serie, situacao, ambiente, valor_total, pendencias, mensagem, chave, protocolo, provider_id, provider_status";

  type NotaFiscal = {
    id: string;
    numero: number | null;
    serie: number;
    situacao: string;
    ambiente: string;
    valor_total: number;
    pendencias: string[];
    mensagem: string | null;
    chave: string | null;
    protocolo: string | null;
    provider_id: string | null;
    provider_status: string | null;
  };

  const [notaGerada, setNotaGerada] = useState<NotaFiscal | null>(null);
  const [justificativa, setJustificativa] = useState("");

  const transmitir = useServerFn(transmitirNfe);
  const consultar = useServerFn(consultarNfe);
  const cancelarSefaz = useServerFn(cancelarNfeSefaz);
  const corrigirSefaz = useServerFn(corrigirNfeSefaz);
  const [cartaOpen, setCartaOpen] = useState(false);
  const [correcao, setCorrecao] = useState("");
  const pegarArquivos = useServerFn(arquivosNfe);

  const { data: notaDoPedido } = useQuery({
    queryKey: ["nfe-do-pedido", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nfe_pedidos")
        .select(`nfe(${CAMPOS_NFE})`)
        .eq("pedido_id", id);
      if (error) throw error;
      const notas = (data ?? [])
        .map((v) => v.nfe as NotaFiscal | null)
        .filter((n): n is NotaFiscal => !!n && n.situacao !== "cancelada");
      return notas[0] ?? null;
    },
  });

  useEffect(() => {
    if (notaGerada && notaDoPedido && notaDoPedido.id === notaGerada.id) {
      setNotaGerada(notaDoPedido);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notaDoPedido]);

  const recarregarNota = async (nfeId: string) => {
    await qc.invalidateQueries({ queryKey: ["nfe-do-pedido", id] });
    await qc.invalidateQueries({ queryKey: ["nfe"] });
    const { data } = await supabase.from("nfe").select(CAMPOS_NFE).eq("id", nfeId).single();
    if (data) setNotaGerada(data as NotaFiscal);
  };

  const enviarSefaz = useMutation({
    mutationFn: async (nfeId: string) => transmitir({ data: { nfeId } }),
    onSuccess: async (
      r: { status: string; mensagem: string | null; aviso?: string | null },
      nfeId,
    ) => {
      if (r.status === "autorizado" || r.status === "autorizada") {
        toast.success("Nota autorizada pela Receita");
      } else {
        toast.info(`Nota enviada — situação: ${r.status}${r.mensagem ? ` · ${r.mensagem}` : ""}`);
      }
      if (r.aviso) toast.warning(r.aviso);
      await recarregarNota(nfeId);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const consultarSituacao = useMutation({
    mutationFn: async (nfeId: string) => consultar({ data: { nfeId } }),
    onSuccess: async (r: { status: string }, nfeId) => {
      toast.info(`Situação na Receita: ${r.status}`);
      await recarregarNota(nfeId);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancelarNota = useMutation({
    mutationFn: async (nfeId: string) => cancelarSefaz({ data: { nfeId, justificativa } }),
    onSuccess: async (_r, nfeId) => {
      toast.success("Nota cancelada na Receita");
      setJustificativa("");
      await recarregarNota(nfeId);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const enviarCarta = useMutation({
    mutationFn: async (nfeId: string) => corrigirSefaz({ data: { nfeId, correcao } }),
    onSuccess: (r: { ok: boolean; situacao: string; mensagem: string | null }) => {
      if (r.ok) {
        toast.success("Carta de correção registrada na Receita");
        setCorrecao("");
        setCartaOpen(false);
      } else if (r.situacao === "pendente") {
        toast.info("Carta enviada; a Receita ainda está processando.");
        setCartaOpen(false);
      } else {
        toast.error(r.mensagem || "A Receita recusou a carta de correção.");
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const baixarArquivos = useMutation({
    mutationFn: async (nfeId: string) => pegarArquivos({ data: { nfeId } }),
    onSuccess: (r: { pdf: string | null; xml: string | null }) => {
      if (!r.pdf && !r.xml) {
        toast.error("O emissor ainda não disponibilizou o DANFE e o XML.");
        return;
      }
      if (r.pdf) window.open(r.pdf, "_blank");
      if (r.xml) {
        const a = document.createElement("a");
        a.href = r.xml;
        a.download = "nfe.xml";
        a.click();
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const gerarNota = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("gerar_nfe", { p_pedido_id: id });
      if (error) throw error;
      const { data: nota } = await supabase
        .from("nfe")
        .select(CAMPOS_NFE)
        .eq("id", data as string)
        .single();
      return nota;
    },
    onSuccess: (nota) => {
      toast.success("NF-e emitida a partir deste pedido");
      qc.invalidateQueries({ queryKey: ["nfe"] });
      qc.invalidateQueries({ queryKey: ["nfe-do-pedido", id] });
      qc.invalidateQueries({ queryKey: ["pedidos-sem-nota"] });
      if (nota) setNotaGerada(nota as NonNullable<typeof notaGerada>);
    },
    onError: (e: Error) =>
      toast.error("Não foi possível emitir a nota", { description: e.message }),
  });

  const [separado, setSeparado] = useState<Record<string, string>>({});
  const [conferido, setConferido] = useState<Record<string, string>>({});
  const [divergencias, setDivergencias] = useState<Record<string, string>>({});
  const [entregaOpen, setEntregaOpen] = useState(false);
  const [entregaQtd, setEntregaQtd] = useState<Record<string, string>>({});
  const [recebedor, setRecebedor] = useState("");
  const [obsEntrega, setObsEntrega] = useState("");
  const [tipoSaida, setTipoSaida] = useState<"entrega" | "retirada">("entrega");
  // chave única por abertura da janela: clique duplo ou reenvio não registra a saída duas vezes
  const [chaveSaida, setChaveSaida] = useState("");
  const abrirSaida = (tipo: "entrega" | "retirada") => {
    setTipoSaida(tipo);
    setEntregaQtd({});
    setChaveSaida(crypto.randomUUID());
    setEntregaOpen(true);
  };
  const nomeDoItem = (itemId: string) =>
    (itens.find((i) => i.id === itemId)?.produtos as { descricao?: string } | null)?.descricao ??
    "Item";

  /** Leitura de código de barras somando ao campo da etapa (separado, conferido ou o que sai agora). */
  function lerNaEtapa(
    texto: string,
    valores: Record<string, string>,
    gravar: (v: Record<string, string>) => void,
    limites: Record<string, number>,
  ) {
    const contados = Object.fromEntries(itens.map((i) => [i.id, Number(valores[i.id] ?? 0) || 0]));
    const r = aplicarLeitura(
      itens as unknown as Parameters<typeof aplicarLeitura>[0],
      contados,
      limites,
      texto,
    );
    if (r.tipo === "ok") {
      gravar({
        ...valores,
        ...Object.fromEntries(Object.entries(r.alteracoes).map(([k, v]) => [k, String(v)])),
      });
    }
    return mensagemLeitura(r, nomeDoItem);
  }
  const [cancelOpen, setCancelOpen] = useState(false);
  const [alterarOpen, setAlterarOpen] = useState(false);
  const rascunhoAcao = useMutation({
    mutationFn: async (acao: "confirmar" | "descartar") => {
      const { error } = await supabase.rpc(
        acao === "confirmar" ? "pedido_confirmar_rascunho" : "pedido_descartar_rascunho",
        { p_pedido_id: id },
      );
      if (error) throw error;
      return acao;
    },
    onSuccess: async (acao) => {
      toast.success(
        acao === "confirmar" ? "Pedido confirmado e estoque reservado" : "Rascunho descartado",
      );
      await qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error("Não foi possível concluir", { description: e.message }),
  });
  const [motivo, setMotivo] = useState("");
  const [contasOpen, setContasOpen] = useState(false);
  const [parcelasReceber, setParcelasReceber] = useState("1");
  const [primeiroVencimento, setPrimeiroVencimento] = useState(hojeISO());
  const [formaReceber, setFormaReceber] = useState("pix");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutValor, setCheckoutValor] = useState("");
  const [checkoutForma, setCheckoutForma] = useState("dinheiro");
  const [checkoutParcelas, setCheckoutParcelas] = useState("1");
  const [checkoutVencimento, setCheckoutVencimento] = useState(hojeISO());
  const [sinalOpen, setSinalOpen] = useState(false);
  const [sinalValor, setSinalValor] = useState("");
  const [sinalForma, setSinalForma] = useState("pix");
  // a mesma chave vale para a mesma janela aberta: clique repetido não lança dois sinais
  const [sinalChave, setSinalChave] = useState("");
  const [viaOpen, setViaOpen] = useState(false);
  const [formato, setFormato] = useState<FormatoDocumento>("a4");
  const { data: session } = useSessionData();
  const queryClient = qc;

  // regime tributário da empresa/filial do pedido, para saber se a NF-e já leva o IBS/CBS
  const { data: configsFiscais = [] } = useQuery({
    queryKey: ["fiscal-config-regime"],
    queryFn: async () => {
      const { data: cfgs, error } = await supabase
        .from("fiscal_config")
        .select("regime_tributario, empresa_id, filial_id");
      if (error) throw error;
      return cfgs ?? [];
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["pedido", id],
    queryFn: async () => {
      const [pedido, itens, historico, entregas] = await Promise.all([
        supabase
          .from("pedidos")
          .select(
            "*, clientes(id, nome, telefone, limite_credito), obras(nome, endereco, numero, bairro, cidade), depositos(nome)",
          )
          .eq("id", id)
          .single(),
        supabase
          .from("pedido_itens")
          .select(
            "*, produtos(descricao, codigo_interno, codigo_barras, localizacao, cst_ibs_cbs, cclasstrib)",
          )
          .eq("pedido_id", id)
          .order("created_at"),
        supabase
          .from("pedido_historico")
          .select("*")
          .eq("pedido_id", id)
          .order("created_at", { ascending: false }),
        supabase
          .from("entregas")
          .select("*, entrega_itens(pedido_item_id, quantidade, produtos(descricao))")
          .eq("pedido_id", id)
          .order("created_at", { ascending: false }),
      ]);
      return {
        pedido: pedido.data,
        itens: itens.data ?? [],
        historico: historico.data ?? [],
        entregas: entregas.data ?? [],
      };
    },
  });

  const pedido = data?.pedido;
  const itens = data?.itens ?? [];
  const clienteRel = pedido?.clientes as unknown as {
    id: string;
    nome: string;
    telefone: string | null;
    limite_credito: number | null;
  } | null;

  const { data: financeiro } = useQuery({
    queryKey: ["pedido-financeiro", id, clienteRel?.id ?? ""],
    enabled: !!pedido,
    queryFn: async () => {
      const [contas, doCliente, caixa] = await Promise.all([
        supabase
          .from("contas_receber")
          .select("id, numero, parcela, parcelas, vencimento, valor, valor_recebido, situacao, sinal")
          .eq("pedido_id", id)
          .order("parcela"),
        clienteRel?.id
          ? supabase
              .from("contas_receber")
              .select("valor, valor_recebido, vencimento")
              .eq("cliente_id", clienteRel.id)
              .in("situacao", ["aberto", "parcial"])
          : Promise.resolve({
              data: [] as { valor: number; valor_recebido: number; vencimento: string }[],
            }),
        // o que entrou direto no caixa pelo pedido (à vista sem parcela, venda de balcão)
        supabase.from("caixa_movimentos").select("tipo, valor").eq("pedido_id", id),
      ]);
      const abertas = doCliente.data ?? [];
      const usado = abertas.reduce((s, c) => s + Number(c.valor) - Number(c.valor_recebido), 0);
      return { contas: contas.data ?? [], usado, caixa: recebidoNoCaixa(caixa.data ?? []) };
    },
  });

  const contasPedido = financeiro?.contas ?? [];
  const resumoFin = resumoFinanceiroPedido(
    Number(pedido?.total ?? 0),
    contasPedido,
    financeiro?.caixa ?? 0,
  );
  const limiteCliente = Number(clienteRel?.limite_credito ?? 0);
  const usadoCliente = financeiro?.usado ?? 0;
  const disponivelCliente = limiteCliente - usadoCliente;

  const gerarContas = useMutation({
    mutationFn: async () => {
      const n = Math.max(1, Number(parcelasReceber || 1));
      if (
        formaReceber === "crediario" &&
        limiteCliente > 0 &&
        resumoFin.aParcelar > disponivelCliente
      ) {
        const { error: eAut } = await supabase.rpc("solicitar_autorizacao_credito", {
          p_cliente_id: clienteRel?.id ?? "",
          p_valor: resumoFin.aParcelar,
          p_pedido_id: id,
          p_motivo: "Crediário acima do limite disponível do cliente",
        });
        if (eAut) throw eAut;
        throw new Error(
          "Valor acima do limite de crédito. Solicitação enviada para autorização do gestor.",
        );
      }
      const { error } = await supabase.rpc("gerar_contas_receber", {
        p_pedido_id: id,
        p_parcelas: n,
        p_primeiro_vencimento: primeiroVencimento,
        p_forma: formaReceber as never,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Contas a receber geradas.");
      setContasOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["pedido-financeiro"] });
      void queryClient.invalidateQueries({ queryKey: ["contas-receber"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  /** Sinal: entrada recebida antes da entrega; as parcelas geradas depois cobrem só o saldo. */
  const receberSinal = useMutation({
    mutationFn: async () => {
      const erro = erroDoSinal(sinalValor, resumoFin.aParcelar, sinalForma);
      if (erro) throw new Error(erro);
      const { error } = await supabase.rpc("pedido_receber_sinal", {
        p_pedido_id: id,
        p_valor: valorDigitado(sinalValor),
        p_forma: sinalForma as never,
        p_chave: sinalChave,
      });
      if (error) throw error;
      return valorDigitado(sinalValor);
    },
    onSuccess: (valor) => {
      toast.success("Sinal recebido", {
        description: `${brl(valor)} lançados no caixa. Falta receber ${brl(
          Math.max(0, resumoFin.saldo - valor),
        )}.`,
      });
      setSinalOpen(false);
      setSinalValor("");
      void queryClient.invalidateQueries();
    },
    onError: (e: Error) =>
      toast.error("Não foi possível receber o sinal", { description: e.message }),
  });

  /** Checkout: recebe o valor, baixa as parcelas abertas ou lança direto no caixa. */
  const checkout = useMutation({
    mutationFn: async () => {
      const valor = valorDigitado(checkoutValor);
      const erro = erroDoRecebimento(
        checkoutValor,
        resumoFin.saldo,
        checkoutForma,
        Math.max(1, Number(checkoutParcelas) || 1),
      );
      if (erro) throw new Error(erro);
      const { data, error } = await supabase.rpc("pedido_checkout", {
        p_pedido_id: id,
        p_valor: valor,
        p_forma: checkoutForma as never,
        p_parcelas: Math.max(1, Number(checkoutParcelas) || 1),
        p_primeiro_vencimento: checkoutVencimento,
      });
      if (error) throw error;
      return data as { caixa: number; contas_geradas: number };
    },
    onSuccess: (r) => {
      toast.success("Pagamento registrado", {
        description:
          Number(r?.caixa ?? 0) > 0
            ? `${brl(Number(r.caixa))} lançados no caixa.`
            : `${r?.contas_geradas ?? 0} parcela(s) em contas a receber.`,
      });
      setCheckoutOpen(false);
      setCheckoutValor("");
      void queryClient.invalidateQueries();
    },
    onError: (e: Error) => toast.error("Não foi possível receber", { description: e.message }),
  });

  useEffect(() => {
    setSeparado(
      Object.fromEntries(itens.map((i) => [i.id, String(Number(i.quantidade_separada))])),
    );
    setConferido(
      Object.fromEntries(itens.map((i) => [i.id, String(Number(i.quantidade_conferida))])),
    );
    setDivergencias(Object.fromEntries(itens.map((i) => [i.id, i.divergencia ?? ""])));
    setEntregaQtd(
      Object.fromEntries(
        itens.map((i) => [i.id, String(Number(i.quantidade) - Number(i.quantidade_entregue))]),
      ),
    );
  }, [data]);

  const avancar = useMutation({
    mutationFn: async ({ situacao, observacao }: { situacao: string; observacao?: string }) => {
      const { error } = await supabase.rpc("pedido_avancar_status", {
        p_pedido_id: id,
        p_situacao: situacao as never,
        ...(observacao ? { p_observacao: observacao } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Situação atualizada");
      setCancelOpen(false);
      setMotivo("");
      qc.invalidateQueries({ queryKey: ["pedido", id] });
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["estoque"] });
      qc.invalidateQueries({ queryKey: ["nfe-do-pedido", id] });
      qc.invalidateQueries({ queryKey: ["nfe"] });
    },
    onError: (e: Error) => toast.error("Não foi possível avançar", { description: e.message }),
  });

  const salvarSeparacao = useMutation({
    mutationFn: async () => {
      // todos os itens alterados numa transação só: não fica separação pela metade
      const alterados = itens
        .filter((i) => Number(separado[i.id] ?? 0) !== Number(i.quantidade_separada))
        .map((i) => ({ id: i.id, quantidade_separada: Number(separado[i.id] ?? 0) }));
      if (alterados.length === 0) return;
      const { error } = await supabase.rpc("separacao_salvar", {
        p_pedido_id: id,
        p_itens: alterados,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Separação salva");
      qc.invalidateQueries({ queryKey: ["pedido", id] });
    },
    onError: (e: Error) => toast.error("Erro ao salvar separação", { description: e.message }),
  });

  const salvarConferencia = useMutation({
    mutationFn: async () => {
      const alterados = itens
        .filter((i) => {
          const d = (divergencias[i.id] ?? "").trim();
          return (
            Number(conferido[i.id] ?? 0) !== Number(i.quantidade_conferida) ||
            d !== (i.divergencia ?? "")
          );
        })
        .map((i) => ({
          id: i.id,
          quantidade_conferida: Number(conferido[i.id] ?? 0),
          divergencia: (divergencias[i.id] ?? "").trim(),
        }));
      if (alterados.length === 0) return;
      const { error } = await supabase.rpc("conferencia_salvar", {
        p_pedido_id: id,
        p_itens: alterados,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Conferência salva");
      qc.invalidateQueries({ queryKey: ["pedido", id] });
    },
    onError: (e: Error) => toast.error("Erro ao salvar conferência", { description: e.message }),
  });

  const registrarEntrega = useMutation({
    mutationFn: async () => {
      const payload = itens
        .map((i) => ({ pedido_item_id: i.id, quantidade: Number(entregaQtd[i.id] ?? 0) }))
        .filter((x) => x.quantidade > 0);
      if (payload.length === 0) throw new Error("Informe a quantidade de pelo menos um item");
      for (const x of payload) {
        const it = itens.find((i) => i.id === x.pedido_item_id);
        if (!it) continue;
        const erro = validaSaida(
          saldoItem({ ...it, planejado: planejadoEntregas[it.id] ?? 0 }),
          x.quantidade,
        );
        if (erro)
          throw new Error(`${(it.produtos as { descricao?: string } | null)?.descricao}: ${erro}`);
      }
      const { error } = await supabase.rpc("pedido_registrar_saida", {
        p_pedido_id: id,
        p_itens: payload as never,
        p_tipo: tipoSaida,
        p_chave: chaveSaida,
        ...(recebedor ? { p_recebedor: recebedor } : {}),
        ...(obsEntrega ? { p_observacao: obsEntrega } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(tipoSaida === "retirada" ? "Retirada registrada" : "Entrega registrada");
      setEntregaOpen(false);
      setRecebedor("");
      setObsEntrega("");
      qc.invalidateQueries({ queryKey: ["pedido", id] });
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["estoque"] });
    },
    onError: (e: Error) => toast.error("Não foi possível registrar", { description: e.message }),
  });

  const planejadoEntregas = useMemo(
    () =>
      planejadoPorItem(
        (data?.entregas ?? []) as unknown as {
          situacao: string;
          entrega_itens?: { pedido_item_id: string; quantidade: number }[];
        }[],
      ),
    [data?.entregas],
  );

  const resumo = useMemo(() => {
    const pedidoQtd = itens.reduce((s, i) => s + Number(i.quantidade), 0);
    const entregue = itens.reduce((s, i) => s + Number(i.quantidade_entregue), 0);
    return { pedidoQtd, entregue, pendente: pedidoQtd - entregue };
  }, [itens]);

  if (isLoading) return <div className="panel h-96 animate-pulse" />;
  if (!pedido)
    return (
      <div className="panel p-8 text-center">
        <p className="font-semibold">Pedido não encontrado.</p>
        <Button asChild className="mt-3">
          <Link to="/pedidos">Voltar para pedidos</Link>
        </Button>
      </div>
    );

  const cliente = pedido.clientes as unknown as { nome: string; telefone: string | null } | null;
  const obra = pedido.obras as unknown as {
    nome: string;
    endereco: string | null;
    numero: string | null;
    bairro: string | null;
    cidade: string | null;
  } | null;
  const emSeparacao = pedido.situacao === "separacao";
  const emConferencia = pedido.situacao === "conferencia";
  const podeEntregar = ["pronto_entrega", "em_rota"].includes(pedido.situacao);

  return (
    <>
      <PageHeader
        title={`Pedido #${String(pedido.numero).padStart(4, "0")}`}
        description={`${cliente?.nome ?? ""}${obra ? ` · ${obra.nome}` : ""}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/pedidos">
                <ArrowLeft className="mr-2 size-4" /> Pedidos
              </Link>
            </Button>
            <Button variant="outline" onClick={() => setViaOpen(true)}>
              <Printer className="mr-2 size-4" /> Imprimir pedido
            </Button>
            {pedido.situacao !== "cancelado" && (
              <Button asChild variant="outline">
                <Link to="/devolucoes" search={{ pedido: pedido.id }}>
                  <ArrowLeft className="mr-2 size-4" /> Devolver itens
                </Link>
              </Button>
            )}
            {!!financeiro &&
              !resumoFin.temParcelas &&
              resumoFin.aParcelar > 0 &&
              pedido.situacao !== "cancelado" && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSinalValor("");
                    setSinalChave(crypto.randomUUID());
                    setSinalOpen(true);
                  }}
                >
                  <Wallet className="mr-2 size-4" /> Receber sinal
                </Button>
              )}
            {!!financeiro &&
              !resumoFin.temParcelas &&
              resumoFin.aParcelar > 0 &&
              pedido.situacao !== "cancelado" && (
                <Button variant="secondary" onClick={() => setContasOpen(true)}>
                  <Wallet className="mr-2 size-4" /> Gerar contas a receber
                </Button>
              )}
            {pedido.situacao !== "cancelado" && !!financeiro && resumoFin.saldo > 0 && (
              <Button
                onClick={() => {
                  setCheckoutValor(resumoFin.saldo.toFixed(2));
                  setCheckoutOpen(true);
                }}
              >
                <Wallet className="mr-2 size-4" /> Receber pagamento
              </Button>
            )}
            {pedido.situacao !== "cancelado" && !notaDoPedido && (
              <Button
                variant="secondary"
                disabled={gerarNota.isPending}
                onClick={() => gerarNota.mutate()}
              >
                <FileText className="mr-2 size-4" /> Emitir NF-e
              </Button>
            )}
            {notaDoPedido && (
              <Button variant="outline" onClick={() => setNotaGerada(notaDoPedido)}>
                <FileText className="mr-2 size-4" />
                {notaDoPedido.numero
                  ? `NF-e nº ${String(notaDoPedido.numero).padStart(6, "0")}`
                  : "NF-e em rascunho"}
              </Button>
            )}
            {podeEntregar && (
              <>
                <Button variant="outline" onClick={() => abrirSaida("retirada")}>
                  Registrar retirada
                </Button>
                <Button onClick={() => abrirSaida("entrega")}>
                  <Truck className="mr-2 size-4" /> Registrar entrega
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          {(session?.empresa as { faz_personalizacao?: boolean } | null | undefined)
            ?.faz_personalizacao && (
            <details className="panel p-4 print:hidden">
              <summary className="cursor-pointer font-semibold">
                Custo e lucro do pedido (uso interno)
              </summary>
              <div className="mt-4">
                <RentabilidadeChinelo
                  pares={resumo.pedidoQtd || undefined}
                  precoPar={
                    resumo.pedidoQtd > 0 ? Number(pedido.total) / resumo.pedidoQtd : undefined
                  }
                />
              </div>
            </details>
          )}
          <div className="panel p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`rounded-md px-2.5 py-1 text-sm font-semibold ${corSituacao(pedido.situacao)}`}
              >
                {labelSituacao(pedido.situacao)}
              </span>
              <span className="text-sm text-muted-foreground">
                Depósito: {(pedido.depositos as unknown as { nome: string } | null)?.nome ?? "—"}
              </span>
              <span className="text-sm text-muted-foreground">
                Previsão: {dateBR(pedido.previsao_entrega)}
              </span>
              <span className="ml-auto font-display text-xl font-bold">
                {brl(Number(pedido.total))}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {pedido.situacao === "rascunho" && (
                <>
                  <Button
                    disabled={rascunhoAcao.isPending}
                    onClick={() => rascunhoAcao.mutate("confirmar")}
                  >
                    Confirmar pedido
                  </Button>
                  <Button
                    variant="outline"
                    className="text-destructive"
                    disabled={rascunhoAcao.isPending}
                    onClick={() => {
                      if (window.confirm("Descartar este rascunho?"))
                        rascunhoAcao.mutate("descartar");
                    }}
                  >
                    Descartar rascunho
                  </Button>
                </>
              )}
              {["rascunho", "aguardando_pagamento", "aprovado"].includes(pedido.situacao) && (
                <Button variant="outline" onClick={() => setAlterarOpen(true)}>
                  Alterar pedido
                </Button>
              )}
              {proximas(pedido.situacao).map((s) =>
                s === "cancelado" ? (
                  <Button
                    key={s}
                    variant="outline"
                    className="text-destructive"
                    onClick={() => setCancelOpen(true)}
                  >
                    Cancelar pedido
                  </Button>
                ) : (
                  <Button
                    key={s}
                    variant={s === "separacao" || s === "concluido" ? "default" : "secondary"}
                    disabled={avancar.isPending}
                    onClick={() => avancar.mutate({ situacao: s })}
                  >
                    {labelSituacao(s)}
                  </Button>
                ),
              )}
            </div>
          </div>

          <div className="panel overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
              <p className="font-display font-semibold">Itens do pedido</p>
              <p className="text-xs text-muted-foreground">
                Pedido {num(resumo.pedidoQtd)} · Entregue {num(resumo.entregue)} · Pendente{" "}
                {num(resumo.pendente)}
              </p>
            </div>
            {(emSeparacao || emConferencia) && (
              <div className="border-b border-border px-4 py-3">
                <LeitorPedido
                  autoFocus
                  placeholder={
                    emSeparacao
                      ? "Bipe cada item que está separando (3*código para 3 unidades)"
                      : "Bipe cada item que está conferindo (3*código para 3 unidades)"
                  }
                  aoLer={(texto) =>
                    emSeparacao
                      ? lerNaEtapa(
                          texto,
                          separado,
                          setSeparado,
                          Object.fromEntries(itens.map((i) => [i.id, Number(i.quantidade)])),
                        )
                      : lerNaEtapa(
                          texto,
                          conferido,
                          setConferido,
                          Object.fromEntries(itens.map((i) => [i.id, Number(i.quantidade)])),
                        )
                  }
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  A leitura soma na coluna {emSeparacao ? "Separado" : "Conferido"}. Depois é só
                  salvar.
                </p>
              </div>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Local</TableHead>
                  <TableHead className="text-right">Pedido</TableHead>
                  <TableHead className="w-28">Separado</TableHead>
                  <TableHead className="w-28">Conferido</TableHead>
                  <TableHead className="text-right">Entregue</TableHead>
                  <TableHead className="text-right">Pendente</TableHead>
                  <TableHead className="text-right">Custo do depósito</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itens.map((i) => {
                  const prod = i.produtos as unknown as {
                    descricao: string;
                    codigo_interno: string;
                    localizacao: string | null;
                  } | null;
                  const pendente = Number(i.quantidade) - Number(i.quantidade_entregue);
                  return (
                    <TableRow key={i.id}>
                      <TableCell className="text-sm">
                        <p className="font-medium">{prod?.descricao}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {prod?.codigo_interno}
                        </p>
                        {i.divergencia && (
                          <p className="mt-1 text-xs text-destructive">
                            Divergência: {i.divergencia}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {prod?.localizacao ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {num(Number(i.quantidade))} {i.unidade}
                      </TableCell>
                      <TableCell>
                        {emSeparacao ? (
                          <Input
                            type="number"
                            min="0"
                            step="0.001"
                            value={separado[i.id] ?? ""}
                            onChange={(e) => setSeparado((p) => ({ ...p, [i.id]: e.target.value }))}
                          />
                        ) : (
                          num(Number(i.quantidade_separada))
                        )}
                      </TableCell>
                      <TableCell>
                        {emConferencia ? (
                          <div className="space-y-1">
                            <Input
                              type="number"
                              min="0"
                              step="0.001"
                              value={conferido[i.id] ?? ""}
                              onChange={(e) =>
                                setConferido((p) => ({ ...p, [i.id]: e.target.value }))
                              }
                            />
                            <Input
                              placeholder="Divergência"
                              value={divergencias[i.id] ?? ""}
                              onChange={(e) =>
                                setDivergencias((p) => ({ ...p, [i.id]: e.target.value }))
                              }
                            />
                          </div>
                        ) : (
                          num(Number(i.quantidade_conferida))
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {num(Number(i.quantidade_entregue))}
                      </TableCell>
                      <TableCell className="text-right">
                        {pendente > 0 ? (
                          <span className="font-medium text-warning-foreground">
                            {num(pendente)}
                          </span>
                        ) : (
                          <span className="text-success">0</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {Number(i.custo_unitario) > 0 ? (
                          <>
                            <span className="text-numeric block">
                              {brl(Number(i.custo_unitario))}
                            </span>
                            <span>
                              margem{" "}
                              {num(
                                ((Number(i.preco_unitario) - Number(i.custo_unitario)) /
                                  Math.max(Number(i.preco_unitario), 0.01)) *
                                  100,
                                1,
                              )}
                              %
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {brl(Number(i.total))}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {(emSeparacao || emConferencia) && (
              <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
                {emSeparacao && (
                  <Button
                    onClick={() => salvarSeparacao.mutate()}
                    disabled={salvarSeparacao.isPending}
                  >
                    Salvar separação
                  </Button>
                )}
                {emConferencia && (
                  <Button
                    onClick={() => salvarConferencia.mutate()}
                    disabled={salvarConferencia.isPending}
                  >
                    Salvar conferência
                  </Button>
                )}
              </div>
            )}
          </div>

          {contasPedido.length === 0 && resumoFin.recebidoCaixa > 0 && (
            <div className="panel p-4">
              <p className="font-display font-semibold">Pagamento do pedido</p>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <span>
                  Total do pedido{" "}
                  <strong className="text-numeric">{brl(Number(pedido.total))}</strong>
                </span>
                <span>
                  Recebido no caixa{" "}
                  <strong className="text-numeric">{brl(resumoFin.recebidoCaixa)}</strong>
                </span>
                <span>
                  Falta receber <strong className="text-numeric">{brl(resumoFin.saldo)}</strong>
                </span>
              </div>
            </div>
          )}

          {contasPedido.length > 0 && (
            <div className="panel p-4">
              <p className="font-display font-semibold">Parcelas a receber</p>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <span>
                  Total do pedido{" "}
                  <strong className="text-numeric">{brl(Number(pedido.total))}</strong>
                </span>
                {resumoFin.sinal > 0 && (
                  <span>
                    Sinal recebido{" "}
                    <strong className="text-numeric">{brl(resumoFin.sinalRecebido)}</strong>
                  </span>
                )}
                {resumoFin.recebidoCaixa > 0 && (
                  <span>
                    Recebido no caixa{" "}
                    <strong className="text-numeric">{brl(resumoFin.recebidoCaixa)}</strong>
                  </span>
                )}
                <span>
                  Já recebido <strong className="text-numeric">{brl(resumoFin.recebido)}</strong>
                </span>
                <span>
                  Falta receber <strong className="text-numeric">{brl(resumoFin.saldo)}</strong>
                </span>
              </div>
              <div className="mt-3 overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parcela</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Forma</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="text-right">Recebido</TableHead>
                      <TableHead>Situação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contasPedido.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="text-numeric">
                          {c.sinal ? "Sinal" : `${c.parcela}/${c.parcelas}`}
                        </TableCell>
                        <TableCell className="text-sm">{dateBR(c.vencimento)}</TableCell>
                        <TableCell className="text-sm">{labelForma(formaReceber)}</TableCell>
                        <TableCell className="text-right text-numeric">
                          {brl(Number(c.valor))}
                        </TableCell>
                        <TableCell className="text-right text-numeric">
                          {brl(Number(c.valor_recebido))}
                        </TableCell>
                        <TableCell>
                          <Badge className={corConta(c.situacao, c.vencimento)}>
                            {labelConta(c.situacao, c.vencimento)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          <LotesDoPedido
            pedidoId={id}
            editavel={!["entregue", "concluido", "cancelado"].includes(pedido.situacao)}
          />

          <PedidoAtendimento
            pedidoId={id}
            itens={itens}
            entregas={(data?.entregas ?? []) as never}
            enderecoObra={
              obra
                ? [obra.endereco, obra.numero, obra.bairro, obra.cidade].filter(Boolean).join(", ")
                : null
            }
            faturado={notaDoPedido?.situacao === "autorizada"}
            pedidoNumero={pedido.numero}
            clienteNome={cliente?.nome ?? null}
            obraNome={obra?.nome ?? null}
          />
        </div>

        <div className="space-y-4">
          <div className="panel p-4 text-sm">
            <p className="font-display font-semibold">Cliente e entrega</p>
            <p className="mt-2 font-medium">{cliente?.nome}</p>
            <p className="text-muted-foreground">{cliente?.telefone ?? "—"}</p>
            {obra && (
              <p className="mt-2 text-muted-foreground">
                {obra.nome}
                <br />
                {[obra.endereco, obra.numero, obra.bairro, obra.cidade].filter(Boolean).join(", ")}
              </p>
            )}
            <div className="mt-3 space-y-1 border-t border-border pt-3">
              <p className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{brl(Number(pedido.subtotal))}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-muted-foreground">Desconto</span>
                <span>{brl(Number(pedido.desconto))}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-muted-foreground">Frete</span>
                <span>{brl(Number(pedido.frete))}</span>
              </p>
              <p className="flex justify-between font-semibold">
                <span>Total</span>
                <span>{brl(Number(pedido.total))}</span>
              </p>
            </div>
          </div>

          <EstimativaIbsCbs
            regime={
              (
                configsFiscais.find(
                  (c) => c.filial_id === pedido.filial_id && c.empresa_id === pedido.empresa_id,
                ) ??
                configsFiscais.find((c) => c.empresa_id === pedido.empresa_id) ??
                configsFiscais[0]
              )?.regime_tributario
            }
            itens={itens.map((i) => ({
              id: i.id,
              descricao: i.produtos?.descricao ?? "Produto",
              total: Number(i.total),
              cst: i.produtos?.cst_ibs_cbs ?? null,
              cClassTrib: i.produtos?.cclasstrib ?? null,
            }))}
          />

          <div className="panel p-4">
            <p className="font-display font-semibold">Histórico</p>
            <ol className="mt-3 space-y-3 text-sm">
              {(data?.historico ?? []).map((h) => (
                <li key={h.id} className="border-l-2 border-primary/40 pl-3">
                  <p className="font-medium">{labelSituacao(h.situacao_nova)}</p>
                  <p className="text-xs text-muted-foreground">{dateTimeBR(h.created_at)}</p>
                  {h.observacao && <p className="text-xs text-muted-foreground">{h.observacao}</p>}
                </li>
              ))}
              {(data?.historico ?? []).length === 0 && (
                <li className="text-sm text-muted-foreground">Sem movimentos ainda.</li>
              )}
            </ol>
          </div>
        </div>
      </div>

      {/* ENTREGA */}
      <Dialog open={entregaOpen} onOpenChange={setEntregaOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {tipoSaida === "retirada" ? "Registrar retirada no balcão" : "Registrar entrega"}
            </DialogTitle>
            <DialogDescription>
              Pode ser parcial: informe a quantidade que saiu agora. O que já está agendado em outra
              entrega não aparece como disponível.
            </DialogDescription>
          </DialogHeader>
          <LeitorPedido
            autoFocus
            placeholder={
              tipoSaida === "retirada"
                ? "Bipe o que o cliente está levando (3*código para 3 unidades)"
                : "Bipe o que está saindo na entrega (3*código para 3 unidades)"
            }
            aoLer={(texto) =>
              lerNaEtapa(
                texto,
                entregaQtd,
                setEntregaQtd,
                Object.fromEntries(
                  itens.map((i) => [
                    i.id,
                    saldoItem({ ...i, planejado: planejadoEntregas[i.id] ?? 0 })
                      .disponivelParaSaida,
                  ]),
                ),
              )
            }
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Pendente</TableHead>
                <TableHead className="w-32">
                  {tipoSaida === "retirada" ? "Retirar" : "Entregar"}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {itens.map((i) => {
                const pendente = saldoItem({
                  ...i,
                  planejado: planejadoEntregas[i.id] ?? 0,
                }).disponivelParaSaida;
                return (
                  <TableRow key={i.id}>
                    <TableCell className="text-sm">
                      {(i.produtos as unknown as { descricao: string } | null)?.descricao}
                    </TableCell>
                    <TableCell className="text-right">{num(pendente)}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max={pendente}
                        step="0.001"
                        value={entregaQtd[i.id] ?? ""}
                        onChange={(e) => setEntregaQtd((p) => ({ ...p, [i.id]: e.target.value }))}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="ent-rec">Quem recebeu</Label>
              <Input
                id="ent-rec"
                value={recebedor}
                onChange={(e) => setRecebedor(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ent-obs">Observação</Label>
              <Input
                id="ent-obs"
                value={obsEntrega}
                onChange={(e) => setObsEntrega(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEntregaOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => registrarEntrega.mutate()} disabled={registrarEntrega.isPending}>
              {tipoSaida === "retirada" ? "Confirmar retirada" : "Confirmar entrega"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CANCELAMENTO */}
      <Dialog open={!!notaGerada} onOpenChange={(o) => !o && setNotaGerada(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {notaGerada?.numero
                ? `NF-e nº ${String(notaGerada.numero).padStart(6, "0")}`
                : "NF-e em rascunho"}
            </DialogTitle>
            <DialogDescription>
              Série {notaGerada?.serie} ·{" "}
              {notaGerada?.ambiente === "producao" ? "produção" : "teste (homologação)"} ·{" "}
              {brl(Number(notaGerada?.valor_total ?? 0))}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline">{labelNfe(notaGerada?.situacao ?? "")}</Badge>
              {notaGerada?.provider_status && (
                <span className="text-muted-foreground">
                  Retorno do emissor: {notaGerada.provider_status}
                </span>
              )}
            </div>
            {notaGerada?.chave && (
              <p className="break-all text-xs text-muted-foreground">
                Chave de acesso: {notaGerada.chave}
                {notaGerada.protocolo ? ` · protocolo ${notaGerada.protocolo}` : ""}
              </p>
            )}
            {(notaGerada?.pendencias ?? []).length > 0 ? (
              <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
                <p className="font-medium">Falta isto para transmitir à Sefaz</p>
                <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                  {(notaGerada?.pendencias ?? []).map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ) : (
              notaGerada?.mensagem && (
                <p className="text-sm text-muted-foreground">{notaGerada.mensagem}</p>
              )
            )}
            {notaGerada?.situacao === "autorizada" && (
              <div>
                <Label htmlFor="nfe-just">Justificativa para cancelar (mín. 15 caracteres)</Label>
                <Textarea
                  id="nfe-just"
                  value={justificativa}
                  onChange={(e) => setJustificativa(e.target.value)}
                  placeholder="Ex.: pedido cancelado pelo cliente antes da entrega"
                />
              </div>
            )}
          </div>
          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" onClick={() => setNotaGerada(null)}>
              Fechar
            </Button>
            {notaGerada &&
              notaGerada.situacao !== "autorizada" &&
              notaGerada.situacao !== "cancelada" && (
                <Button
                  disabled={enviarSefaz.isPending}
                  onClick={() => enviarSefaz.mutate(notaGerada.id)}
                >
                  <Send className="mr-2 size-4" /> Enviar à Receita
                </Button>
              )}
            {notaGerada?.provider_id && (
              <Button
                variant="secondary"
                disabled={consultarSituacao.isPending}
                onClick={() => consultarSituacao.mutate(notaGerada.id)}
              >
                <RefreshCw className="mr-2 size-4" /> Consultar situação
              </Button>
            )}
            {notaGerada?.situacao === "autorizada" && (
              <>
                <Button
                  variant="secondary"
                  disabled={baixarArquivos.isPending}
                  onClick={() => baixarArquivos.mutate(notaGerada.id)}
                >
                  <FileText className="mr-2 size-4" /> DANFE e XML
                </Button>
                <NotaComplementar nfeId={notaGerada.id} />
                <Button variant="secondary" onClick={() => setCartaOpen(true)}>
                  Carta de correção
                </Button>
                <Button
                  variant="destructive"
                  disabled={cancelarNota.isPending || justificativa.trim().length < 15}
                  onClick={() => cancelarNota.mutate(notaGerada.id)}
                >
                  Cancelar na Receita
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cartaOpen} onOpenChange={setCartaOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Carta de correção da nota</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              A carta corrige só dados informativos (endereço, transportadora, observações…). Ela
              NÃO corrige valores, impostos, quantidades, destinatário nem data de emissão: nesses
              casos cancele a nota e emita outra. Cada nota aceita até 20 cartas.
            </p>
            <Label htmlFor="nfe-carta">Correção (15 a 1000 caracteres)</Label>
            <Textarea
              id="nfe-carta"
              value={correcao}
              maxLength={1000}
              onChange={(e) => setCorrecao(e.target.value)}
              placeholder="Ex.: Onde se lê 'Rua A, 10', leia-se 'Rua B, 20'"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCartaOpen(false)}>
              Fechar
            </Button>
            <Button
              disabled={
                enviarCarta.isPending ||
                !notaGerada ||
                correcao.replace(/\s+/g, " ").trim().length < 15
              }
              onClick={() => notaGerada && enviarCarta.mutate(notaGerada.id)}
            >
              Enviar carta à Receita
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlterarPedidoDialog
        open={alterarOpen}
        onOpenChange={setAlterarOpen}
        pedidoId={id}
        itens={itens as never}
        desconto={Number(pedido.desconto)}
        frete={Number(pedido.frete)}
        rascunho={pedido.situacao === "rascunho"}
      />

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar pedido</DialogTitle>
            <DialogDescription>
              A reserva de estoque dos itens não entregues é liberada e as parcelas em aberto são
              canceladas. A nota fiscal ainda não autorizada é cancelada junto. Se já houve
              pagamento recebido ou NF-e autorizada, estorne o recebimento ou cancele a nota antes.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="canc-mot">Motivo</Label>
            <Textarea id="canc-mot" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              disabled={!motivo.trim() || avancar.isPending}
              onClick={() => avancar.mutate({ situacao: "cancelado", observacao: motivo })}
            >
              Cancelar pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* CONTAS A RECEBER */}
      <Dialog open={contasOpen} onOpenChange={setContasOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gerar contas a receber</DialogTitle>
            <DialogDescription>
              Total do pedido: {brl(Number(pedido.total))}
              {resumoFin.sinal > 0 &&
                ` · Sinal: ${brl(resumoFin.sinal)} · A parcelar: ${brl(resumoFin.aParcelar)}`}
              {limiteCliente > 0 && ` · Crédito disponível do cliente: ${brl(disponivelCliente)}`}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="cr-parc">Parcelas</Label>
                <Input
                  id="cr-parc"
                  inputMode="numeric"
                  value={parcelasReceber}
                  onChange={(e) => setParcelasReceber(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="cr-venc">1º vencimento</Label>
                <Input
                  id="cr-venc"
                  type="date"
                  value={primeiroVencimento}
                  onChange={(e) => setPrimeiroVencimento(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Forma de pagamento</Label>
              <Select value={formaReceber} onValueChange={setFormaReceber}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {formasPagamento.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {formaReceber === "crediario" &&
              limiteCliente > 0 &&
              Number(pedido.total) > disponivelCliente && (
                <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                  O valor passa do limite de crédito do cliente. Ao confirmar, será criada uma
                  solicitação de autorização para o gestor liberar.
                </p>
              )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setContasOpen(false)}>
              Voltar
            </Button>
            <Button onClick={() => gerarContas.mutate()} disabled={gerarContas.isPending}>
              Gerar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* SINAL / ADIANTAMENTO */}
      <Dialog open={sinalOpen} onOpenChange={setSinalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Receber sinal</DialogTitle>
            <DialogDescription>
              Total do pedido: {brl(Number(pedido.total))}
              {resumoFin.sinal > 0 && ` · sinal já recebido: ${brl(resumoFin.sinalRecebido)}`}
              {` · cabe até ${brl(resumoFin.aParcelar)}`}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label htmlFor="sn-valor">Valor do sinal (R$)</Label>
              <Input
                id="sn-valor"
                inputMode="decimal"
                value={sinalValor}
                onChange={(e) => setSinalValor(e.target.value)}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {[30, 50].map((pct) => (
                  <Button
                    key={pct}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setSinalValor(
                        valorDoAtalhoSinal(Number(pedido.total), pct, resumoFin.aParcelar)
                          .toFixed(2)
                          .replace(".", ","),
                      )
                    }
                  >
                    {pct}%
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <Label>Forma de pagamento</Label>
              <Select value={sinalForma} onValueChange={setSinalForma}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {formasPagamento
                    .filter((f) => f.value !== "crediario" && f.value !== "boleto")
                    .map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              O sinal entra no caixa aberto e fica registrado neste pedido. Ao gerar as parcelas ou
              receber o restante, o sistema cobra só o que falta.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSinalOpen(false)}>
              Voltar
            </Button>
            <Button onClick={() => receberSinal.mutate()} disabled={receberSinal.isPending}>
              Confirmar sinal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CHECKOUT DE PAGAMENTO */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Receber pagamento</DialogTitle>
            <DialogDescription>
              Total do pedido: {brl(Number(pedido.total))}
              {resumoFin.recebido > 0 &&
                ` · já recebido ${brl(resumoFin.recebido)} · falta ${brl(resumoFin.saldo)}`}
              {resumoFin.temParcelas && " · há parcelas geradas neste pedido"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label htmlFor="ck-valor">Valor recebido (R$)</Label>
              <Input
                id="ck-valor"
                inputMode="decimal"
                value={checkoutValor}
                onChange={(e) => setCheckoutValor(e.target.value)}
              />
            </div>
            <div>
              <Label>Forma de pagamento</Label>
              <Select value={checkoutForma} onValueChange={setCheckoutForma}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {formasPagamento.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="ck-parc">Parcelas</Label>
                <Input
                  id="ck-parc"
                  inputMode="numeric"
                  value={checkoutParcelas}
                  onChange={(e) => setCheckoutParcelas(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="ck-venc">1º vencimento</Label>
                <Input
                  id="ck-venc"
                  type="date"
                  value={checkoutVencimento}
                  onChange={(e) => setCheckoutVencimento(e.target.value)}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              À vista, o valor entra no caixa aberto e dá baixa nas parcelas deste pedido. A prazo,
              gera as parcelas em contas a receber.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutOpen(false)}>
              Voltar
            </Button>
            <Button onClick={() => checkout.mutate()} disabled={checkout.isPending}>
              Confirmar recebimento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* VIA DO PEDIDO: A4, MEIA FOLHA OU 80 MM */}
      <Dialog open={viaOpen} onOpenChange={setViaOpen}>
        <DialogContent
          className={`max-h-[90vh] overflow-y-auto ${formato === "80mm" ? "max-w-sm" : "max-w-4xl"}`}
        >
          <DialogHeader>
            <DialogTitle>Via do pedido</DialogTitle>
            <DialogDescription>
              Escolha o papel: folha A4, meia folha na horizontal ou a impressora térmica de 80 mm.
            </DialogDescription>
          </DialogHeader>
          <SeletorFormato valor={formato} onChange={setFormato} />
          <DocumentoOuCupom
            formato={formato}
            dados={{
              tipo: "Pedido",
              numero: String(pedido.numero).padStart(4, "0"),
              emitidoEm: dateTimeBR(pedido.created_at),
              loja: session?.empresa?.nome_fantasia ?? session?.empresa?.razao_social ?? "EZRA ERP",
              deposito: (pedido.depositos as unknown as { nome: string } | null)?.nome ?? null,
              cliente: cliente?.nome ?? "Consumidor final",
              obra: obra?.nome ?? null,
              situacao: labelSituacao(pedido.situacao),
              prazo: pedido.previsao_entrega ? dateBR(pedido.previsao_entrega) : null,
              observacoes: pedido.observacoes ?? null,
              itens: itens.map((i) => ({
                descricao:
                  (i.produtos as unknown as { descricao: string } | null)?.descricao ?? "Item",
                unidade: i.unidade ?? "un",
                quantidade: Number(i.quantidade),
                preco: Number(i.preco_unitario),
              })),
              subtotal: Number(pedido.subtotal),
              desconto: Number(pedido.desconto),
              frete: Number(pedido.frete),
              total: Number(pedido.total),
              rodape: "Confira os itens na entrega.",
            }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setViaOpen(false)}>
              Fechar
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="mr-2 size-4" /> Imprimir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
