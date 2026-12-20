import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Barcode, Calculator, Pencil, Plus, Ruler, ScanSearch, Search, Wand2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { ImagemProduto, MiniaturaProduto } from "@/components/app/ImagemProduto";
import { GradeTamanhos } from "@/components/app/GradeTamanhos";
import { ClassificacaoIbsCbs } from "@/components/app/ClassificacaoIbsCbs";
import { AvisoNcm } from "@/components/app/AvisoNcm";
import { SugestaoFiscal } from "@/components/app/SugestaoFiscal";
import { consultarGtin } from "@/lib/gtin.functions";
import { gtinValido } from "@/lib/gtin";
import { lerFatorGranel } from "@/lib/granel";
import { eanInterno } from "@/lib/ean";
import { usaGradeTamanho } from "@/lib/ramo";
import { FormacaoPrecoDialog } from "@/components/app/FormacaoPrecoDialog";
import { CamposDoModulo } from "@/components/app/CamposDoModulo";
import {
  dadosParaFormulario,
  dadosParaSalvar,
  dadosVazios,
  errosDoModulo,
  exigeLote,
  moduloDoRamo,
  resumoDoModulo,
} from "@/lib/modulos-produto";
import { brl, formatConverted, num } from "@/lib/format";
import { PageHeader, EmptyState, StatCard } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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

export const Route = createFileRoute("/_authenticated/produtos")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Produtos — EZRA ERP" },
      {
        name: "description",
        content: "Cadastro de produtos com unidades de compra e venda, custo, preço e margem.",
      },
      { property: "og:title", content: "Produtos — EZRA ERP" },
      { property: "og:description", content: "Catálogo de materiais de construção da loja." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  // vindo do bulário veterinário: abre o cadastro com nome e fabricante preenchidos (a pessoa revisa e salva)
  validateSearch: (
    s: Record<string, unknown>,
  ): { novo?: string; fab?: string; criar?: boolean } => {
    const texto = (v: unknown) =>
      typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : null;
    const novo = texto(s["novo"]);
    const fab = texto(s["fab"]);
    return {
      ...(novo ? { novo } : {}),
      ...(fab ? { fab } : {}),
      ...(s["criar"] === true || s["criar"] === "true" ? { criar: true } : {}),
    };
  },
  component: Produtos,
});

type Form = {
  id?: string;
  codigo_interno: string;
  codigo_barras: string;
  descricao: string;
  descricao_resumida: string;
  categoria_id: string;
  marca: string;
  fabricante: string;
  fornecedor_id: string;
  ncm: string;
  cst_ibs_cbs: string;
  cclasstrib: string;
  unidade: string;
  unidade_compra: string;
  unidade_venda: string;
  fator_conversao: string;
  custo: string;
  preco_venda: string;
  estoque_minimo: string;
  estoque_maximo: string;
  localizacao: string;
  peso: string;
  altura: string;
  largura: string;
  comprimento: string;
  imagem_url: string | null;
  ativo: boolean;
  /** serviço (banho, consulta...) não tem saldo nem movimento de estoque */
  controla_estoque: boolean;
  controla_estoque_original: boolean;
  /** saco vendido por kg: produto do granel e kg do saco (vazio = não é saco) */
  granel_produto_id: string;
  granel_fator: string;
  granel_original: string;
  /** campos do cadastro próprios do módulo da empresa (Pet Shop, Clínica…) e o que veio do banco, para só enviar quando mudar */
  dados_modulo: Record<string, string | boolean>;
  dados_modulo_original: string;
  controla_lote: boolean;
  controla_lote_original: boolean;
};

const vazio: Form = {
  codigo_interno: "",
  codigo_barras: "",
  descricao: "",
  descricao_resumida: "",
  categoria_id: "",
  marca: "",
  fabricante: "",
  fornecedor_id: "",
  ncm: "",
  cst_ibs_cbs: "",
  cclasstrib: "",
  unidade: "UN",
  unidade_compra: "",
  unidade_venda: "",
  fator_conversao: "1",
  custo: "0",
  preco_venda: "0",
  estoque_minimo: "0",
  estoque_maximo: "0",
  localizacao: "",
  peso: "",
  altura: "",
  largura: "",
  comprimento: "",
  imagem_url: null,
  ativo: true,
  controla_estoque: true,
  controla_estoque_original: true,
  granel_produto_id: "",
  granel_fator: "",
  granel_original: "|",
  dados_modulo: {},
  dados_modulo_original: "{}",
  controla_lote: false,
  controla_lote_original: false,
};

function Produtos() {
  const qc = useQueryClient();
  const { data: session } = useSessionData();
  const [busca, setBusca] = useState("");
  const [cat, setCat] = useState("todas");
  const [open, setOpen] = useState(false);
  const [formacao, setFormacao] = useState<{
    id: string;
    descricao: string;
    custo: number;
    preco_venda: number;
  } | null>(null);
  const podeFormarPreco = !!session?.roles.some((r) =>
    ["administrador", "gestor", "financeiro"].includes(r),
  );
  const [form, setForm] = useState<Form>(vazio);
  // o módulo da empresa define os campos próprios do cadastro (sem ramo definido vale construção, como no resto do sistema)
  const ramo = session?.empresa?.ramo_atividade ?? "construcao";
  const novoForm = (): Form => ({ ...vazio, dados_modulo: dadosVazios(ramo) });
  const { novo: novoDoBulario, fab: fabDoBulario, criar } = Route.useSearch();
  const navigate = useNavigate({ from: "/produtos" });
  useEffect(() => {
    if ((!novoDoBulario && !criar) || !session) return;
    setForm({
      ...vazio,
      dados_modulo: dadosVazios(ramo),
      descricao: novoDoBulario ?? "",
      fabricante: fabDoBulario ?? "",
    });
    setOpen(true);
    void navigate({ search: {}, replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novoDoBulario, fabDoBulario, criar, session]);
  // Texto da margem enquanto o usuário digita; null = mostrar a margem calculada.
  const [margemTxt, setMargemTxt] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["produtos"],
    queryFn: async () => {
      const [prod, cats, forn, est] = await Promise.all([
        supabase
          .from("produtos")
          .select("*, categorias(nome), fornecedores(nome_fantasia)")
          .order("descricao"),
        supabase.from("categorias").select("id, nome").eq("ativo", true).order("nome"),
        supabase
          .from("fornecedores")
          .select("id, nome_fantasia, razao_social")
          .order("razao_social"),
        supabase.from("estoques").select("produto_id, quantidade, reservado"),
      ]);
      const saldo = new Map<string, { fisico: number; reservado: number }>();
      for (const e of est.data ?? []) {
        const s = saldo.get(e.produto_id) ?? { fisico: 0, reservado: 0 };
        s.fisico += Number(e.quantidade);
        s.reservado += Number(e.reservado);
        saldo.set(e.produto_id, s);
      }
      return {
        produtos: prod.data ?? [],
        categorias: cats.data ?? [],
        fornecedores: forn.data ?? [],
        saldo,
      };
    },
  });

  const buscarGtin = useServerFn(consultarGtin);
  const [buscandoGtin, setBuscandoGtin] = useState(false);
  // Identifica o formulário e o código atuais, para descartar respostas de uma consulta antiga.
  const chaveForm = `${open}|${form.id}|${form.codigo_barras.trim()}`;
  const chaveFormRef = useRef(chaveForm);
  useEffect(() => {
    chaveFormRef.current = chaveForm;
  }, [chaveForm]);

  async function gerarCodigoInterno() {
    const { data: cod, error } = await supabase.rpc("produto_proximo_codigo");
    if (error || !cod) {
      toast.error("Não foi possível gerar o código interno");
      return null;
    }
    setForm((f) => ({ ...f, codigo_interno: cod }));
    return cod;
  }

  async function gerarCodigoBarras() {
    try {
      const cod = form.codigo_interno.trim() || (await gerarCodigoInterno());
      if (!cod) return;
      const ean = eanInterno(cod);
      const igual = (data?.produtos ?? []).find((p) => p.codigo_barras === ean && p.id !== form.id);
      if (igual) {
        toast.warning(`Este código de barras já está no produto "${igual.descricao}"`);
        return;
      }
      setForm((f) => ({ ...f, codigo_barras: ean }));
      toast.success("Código de barras interno gerado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível gerar o código de barras");
    }
  }

  const codigoRepetido = (() => {
    const c = form.codigo_interno.trim().toLowerCase();
    return c
      ? (data?.produtos ?? []).find(
          (p) => p.codigo_interno?.toLowerCase() === c && p.id !== form.id,
        )
      : undefined;
  })();

  // Preenche nome, marca e NCM a partir do código de barras, sem sobrescrever o que já foi digitado.
  async function preencherPeloCodigo() {
    const cod = form.codigo_barras.trim();
    if (!cod) return;
    const igual = (data?.produtos ?? []).find((p) => p.codigo_barras === cod && p.id !== form.id);
    if (igual) {
      toast.warning(`Este código de barras já está no produto "${igual.descricao}"`);
      return;
    }
    if (!gtinValido(cod)) {
      toast.error("Código de barras inválido (confira os números)");
      return;
    }
    const chave = chaveForm;
    setBuscandoGtin(true);
    try {
      const r = await buscarGtin({ data: { gtin: cod } });
      if (chaveFormRef.current !== chave) return; // o código ou o produto mudou durante a consulta
      if (r.status === "ok") {
        setForm((f) => ({
          ...f,
          descricao: f.descricao || r.produto.descricao,
          marca: f.marca || r.produto.marca,
          ncm: f.ncm || r.produto.ncm,
        }));
        toast.success("Dados preenchidos pelo código de barras. Confira antes de salvar.");
      } else if (r.status === "nao_encontrado") toast.info("Código não encontrado na base");
      else if (r.status === "sem_token")
        toast.error("Consulta por código de barras não configurada (COSMOS_TOKEN)");
      else if (r.status === "limite") toast.error("Limite diário de consultas atingido");
      else toast.error("Não foi possível consultar agora. Tente de novo.");
    } catch {
      toast.error("Não foi possível consultar agora. Tente de novo.");
    } finally {
      setBuscandoGtin(false);
    }
  }

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (data?.produtos ?? []).filter((p) => {
      if (cat !== "todas" && p.categoria_id !== cat) return false;
      if (!termo) return true;
      return [p.descricao, p.codigo_interno, p.codigo_barras, p.marca]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(termo));
    });
  }, [data, busca, cat]);

  const [valorCompraTxt, setValorCompraTxt] = useState<string | null>(null);
  const fator = Number(form.fator_conversao) > 0 ? Number(form.fator_conversao) : 1;
  // Novo custo; com margem digitada, o preço acompanha.
  function mudarCusto(custo: string, doValorCompra = false) {
    if (!doValorCompra) setValorCompraTxt(null);
    const m = margemTxt === null ? null : Number(margemTxt.replace(",", "."));
    if (m !== null && Number.isFinite(m) && m < 100) {
      const preco = Number(custo || 0) / (1 - m / 100);
      setForm((f) => ({ ...f, custo, preco_venda: preco.toFixed(2) }));
    } else setForm((f) => ({ ...f, custo }));
  }

  const salvar = useMutation({
    mutationFn: async () => {
      const errosModulo = errosDoModulo(ramo, form.dados_modulo);
      if (errosModulo.length) throw new Error(errosModulo[0]);
      const dadosModulo = dadosParaSalvar(ramo, form.dados_modulo);
      const lote = exigeLote(ramo, form.dados_modulo) || form.controla_lote;
      const payload = {
        tenant_id: session?.profile?.tenant_id as string,
        codigo_interno: form.codigo_interno,
        codigo_barras: form.codigo_barras || null,
        descricao: form.descricao,
        descricao_resumida: form.descricao_resumida || null,
        categoria_id: form.categoria_id || null,
        marca: form.marca || null,
        fabricante: form.fabricante || null,
        fornecedor_id: form.fornecedor_id || null,
        ncm: form.ncm || null,
        cst_ibs_cbs: form.cst_ibs_cbs && form.cclasstrib ? form.cst_ibs_cbs : null,
        cclasstrib: form.cst_ibs_cbs && form.cclasstrib ? form.cclasstrib : null,
        unidade: form.unidade || "UN",
        unidade_compra: form.unidade_compra || null,
        unidade_venda: form.unidade_venda || null,
        fator_conversao: Number(form.fator_conversao || 1),
        custo: Number(form.custo || 0),
        preco_venda: Number(form.preco_venda || 0),
        estoque_minimo: Number(form.estoque_minimo || 0),
        estoque_maximo: Number(form.estoque_maximo || 0),
        localizacao: form.localizacao || null,
        peso: form.peso ? Number(form.peso) : null,
        altura: form.altura ? Number(form.altura) : null,
        largura: form.largura ? Number(form.largura) : null,
        comprimento: form.comprimento ? Number(form.comprimento) : null,
        imagem_url: form.imagem_url,
        ativo: form.ativo,
        // só vai quando mudou: o cadastro de produto não depende da coluna nova
        ...(form.controla_estoque !== form.controla_estoque_original
          ? { controla_estoque: form.controla_estoque }
          : {}),
        // só vão quando mudaram: o cadastro de produto não depende das colunas novas
        ...(JSON.stringify(dadosModulo) !== form.dados_modulo_original
          ? { dados_modulo: dadosModulo }
          : {}),
        ...(moduloDoRamo(ramo) && lote !== form.controla_lote_original
          ? { controla_lote: lote }
          : {}),
        ...(`${form.granel_produto_id}|${form.granel_fator}` !== form.granel_original
          ? {
              granel_produto_id: form.granel_produto_id || null,
              granel_fator: form.granel_produto_id
                ? (lerFatorGranel(form.granel_fator) ?? 0)
                : null,
            }
          : {}),
      };
      if (form.granel_produto_id && !lerFatorGranel(form.granel_fator))
        throw new Error("Informe quantos kg tem o saco");
      const { error } = form.id
        ? await supabase.from("produtos").update(payload).eq("id", form.id)
        : await supabase.from("produtos").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Produto salvo");
      setOpen(false);
      setForm(vazio);
      qc.invalidateQueries({ queryKey: ["produtos"] });
    },
    onError: (e: Error) => toast.error("Erro ao salvar", { description: e.message }),
  });

  const margem = (custo: number, preco: number) =>
    preco > 0 ? ((preco - custo) / preco) * 100 : 0;

  const valorEstoque = (data?.produtos ?? []).reduce(
    (s, p) => s + (data?.saldo.get(p.id)?.fisico ?? 0) * Number(p.custo),
    0,
  );

  return (
    <>
      <PageHeader
        title="Produtos"
        description="Cadastro completo com unidade de compra, unidade de venda e fator de conversão."
        actions={
          <Button
            onClick={() => {
              setForm(novoForm());
              setOpen(true);
            }}
          >
            <Plus className="mr-2 size-4" /> Novo produto
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Produtos" value={num(data?.produtos.length ?? 0, 0)} />
        <StatCard label="Categorias" value={num(data?.categorias.length ?? 0, 0)} />
        <StatCard
          label="Com conversão de unidade"
          value={num((data?.produtos ?? []).filter((p) => Number(p.fator_conversao) > 1).length, 0)}
          icon={Ruler}
          tone="accent"
        />
        <StatCard label="Valor em estoque (custo)" value={brl(valorEstoque)} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Descrição, código, código de barras…"
            className="pl-8"
          />
        </div>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as categorias</SelectItem>
            {(data?.categorias ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4">
        {isLoading ? (
          <div className="panel h-64 animate-pulse" />
        ) : lista.length === 0 ? (
          <EmptyState
            title="Nenhum produto encontrado."
            description="Cadastre produtos para controlar preço, margem e estoque."
            action={
              <Button
                onClick={() => {
                  setForm(novoForm());
                  setOpen(true);
                }}
              >
                <Plus className="mr-2 size-4" /> Novo produto
              </Button>
            }
          />
        ) : (
          <div className="panel overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Unidades</TableHead>
                  <TableHead className="text-right">Custo</TableHead>
                  <TableHead className="text-right">Preço</TableHead>
                  <TableHead className="text-right">Margem</TableHead>
                  <TableHead>Estoque</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {lista.map((p) => {
                  const s = data?.saldo.get(p.id);
                  const fisico = s?.fisico ?? 0;
                  const disponivel = fisico - (s?.reservado ?? 0);
                  const abaixo = disponivel < Number(p.estoque_minimo);
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <MiniaturaProduto caminho={p.imagem_url} alt={p.descricao} />
                          <div>
                            <p className="font-medium">{p.descricao}</p>
                            <p className="text-numeric text-xs text-muted-foreground">
                              {p.codigo_interno} • {p.marca ?? "sem marca"}
                            </p>
                            {resumoDoModulo(ramo, p.dados_modulo) && (
                              <p className="text-xs text-muted-foreground">
                                {resumoDoModulo(ramo, p.dados_modulo)}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {(p.categorias as unknown as { nome: string } | null)?.nome ?? "—"}
                      </TableCell>
                      <TableCell className="text-xs">
                        <p>
                          Estoque: <strong>{p.unidade}</strong>
                        </p>
                        {Number(p.fator_conversao) > 1 && p.unidade_compra && (
                          <p className="text-muted-foreground">
                            1 {p.unidade_compra} = {num(p.fator_conversao)} {p.unidade}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-numeric text-right">{brl(p.custo)}</TableCell>
                      <TableCell className="text-numeric text-right">
                        {brl(p.preco_venda)}
                      </TableCell>
                      <TableCell className="text-numeric text-right">
                        {num(margem(Number(p.custo), Number(p.preco_venda)), 1)}%
                      </TableCell>
                      <TableCell>
                        <p className="text-numeric text-sm">
                          {formatConverted(
                            fisico,
                            p.unidade,
                            p.unidade_compra,
                            Number(p.fator_conversao),
                          )}
                        </p>
                        <p className="text-numeric text-xs text-muted-foreground">
                          disponível {num(disponivel)} {p.unidade}
                        </p>
                        {abaixo && (
                          <Badge
                            variant={disponivel <= 0 ? "destructive" : "secondary"}
                            className="mt-1"
                          >
                            {disponivel <= 0 ? "Sem estoque" : "Abaixo do mínimo"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Formação de preço"
                          title="Formação de preço"
                          onClick={() =>
                            setFormacao({
                              id: p.id,
                              descricao: p.descricao,
                              custo: Number(p.custo),
                              preco_venda: Number(p.preco_venda),
                            })
                          }
                        >
                          <Calculator className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Editar"
                          onClick={() => {
                            setForm({
                              id: p.id,
                              codigo_interno: p.codigo_interno,
                              codigo_barras: p.codigo_barras ?? "",
                              descricao: p.descricao,
                              descricao_resumida: p.descricao_resumida ?? "",
                              categoria_id: p.categoria_id ?? "",
                              marca: p.marca ?? "",
                              fabricante: p.fabricante ?? "",
                              fornecedor_id: p.fornecedor_id ?? "",
                              ncm: p.ncm ?? "",
                              cst_ibs_cbs: p.cst_ibs_cbs ?? "",
                              cclasstrib: p.cclasstrib ?? "",
                              unidade: p.unidade,
                              unidade_compra: p.unidade_compra ?? "",
                              unidade_venda: p.unidade_venda ?? "",
                              fator_conversao: String(p.fator_conversao),
                              custo: String(p.custo),
                              preco_venda: String(p.preco_venda),
                              estoque_minimo: String(p.estoque_minimo),
                              estoque_maximo: String(p.estoque_maximo),
                              localizacao: p.localizacao ?? "",
                              peso: p.peso ? String(p.peso) : "",
                              altura: p.altura ? String(p.altura) : "",
                              largura: p.largura ? String(p.largura) : "",
                              comprimento: p.comprimento ? String(p.comprimento) : "",
                              imagem_url: p.imagem_url ?? null,
                              ativo: p.ativo,
                              controla_estoque: p.controla_estoque ?? true,
                              controla_estoque_original: p.controla_estoque ?? true,
                              granel_produto_id: p.granel_produto_id ?? "",
                              granel_fator: p.granel_fator ? String(Number(p.granel_fator)) : "",
                              granel_original: `${p.granel_produto_id ?? ""}|${
                                p.granel_fator ? String(Number(p.granel_fator)) : ""
                              }`,
                              dados_modulo: dadosParaFormulario(ramo, p.dados_modulo),
                              dados_modulo_original: JSON.stringify(
                                dadosParaSalvar(ramo, dadosParaFormulario(ramo, p.dados_modulo)),
                              ),
                              controla_lote: p.controla_lote ?? false,
                              controla_lote_original: p.controla_lote ?? false,
                            });
                            setOpen(true);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar produto" : "Novo produto"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <ImagemProduto
              caminho={form.imagem_url}
              onChange={(c) => setForm({ ...form, imagem_url: c })}
              tenantId={session?.profile?.tenant_id}
            />

            {usaGradeTamanho(session?.empresa?.ramo_atividade) && (
              <GradeTamanhos produtoId={form.id} tenantId={session?.profile?.tenant_id} />
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="p-cod">Código interno</Label>
                <div className="flex gap-2">
                  <Input
                    id="p-cod"
                    value={form.codigo_interno}
                    placeholder="Automático"
                    onChange={(e) => setForm({ ...form, codigo_interno: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    title="Gerar próximo código"
                    onClick={() => void gerarCodigoInterno()}
                  >
                    <Wand2 className="h-4 w-4" />
                  </Button>
                </div>
                {codigoRepetido ? (
                  <p className="mt-1 text-xs text-destructive">
                    Já usado em "{codigoRepetido.descricao}"
                  </p>
                ) : !form.codigo_interno.trim() ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Vazio: o sistema gera ao salvar
                  </p>
                ) : null}
              </div>
              <div>
                <Label htmlFor="p-barras">Código de barras</Label>
                <div className="flex gap-2">
                  <Input
                    id="p-barras"
                    value={form.codigo_barras}
                    placeholder="Bipe o código e tecle Enter"
                    onChange={(e) => setForm({ ...form, codigo_barras: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void preencherPeloCodigo();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    title="Buscar nome pelo código de barras"
                    disabled={buscandoGtin || !form.codigo_barras.trim()}
                    onClick={() => void preencherPeloCodigo()}
                  >
                    <ScanSearch className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    title="Gerar código de barras interno"
                    disabled={Boolean(form.codigo_barras.trim())}
                    onClick={() => void gerarCodigoBarras()}
                  >
                    <Barcode className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label htmlFor="p-ncm">NCM</Label>
                <Input
                  id="p-ncm"
                  value={form.ncm}
                  onChange={(e) => setForm({ ...form, ncm: e.target.value })}
                />
                <AvisoNcm ncm={form.ncm} />
              </div>
            </div>

            <SugestaoFiscal
              ncm={form.ncm}
              tenantId={session?.profile?.tenant_id ?? undefined}
              cstAtual={form.cst_ibs_cbs}
              cClassTribAtual={form.cclasstrib}
              onAplicarIbsCbs={(cst, cclasstrib) =>
                setForm((f) => ({ ...f, cst_ibs_cbs: cst, cclasstrib }))
              }
            />

            <ClassificacaoIbsCbs
              cst={form.cst_ibs_cbs}
              cClassTrib={form.cclasstrib}
              onChange={(cst, cclasstrib) => setForm({ ...form, cst_ibs_cbs: cst, cclasstrib })}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="p-desc">Descrição</Label>
                <Input
                  id="p-desc"
                  value={form.descricao}
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="p-resumo">Descrição resumida</Label>
                <Input
                  id="p-resumo"
                  value={form.descricao_resumida}
                  onChange={(e) => setForm({ ...form, descricao_resumida: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <Label>Categoria</Label>
                <Select
                  value={form.categoria_id}
                  onValueChange={(v) => setForm({ ...form, categoria_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {(data?.categorias ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Fornecedor principal</Label>
                <Select
                  value={form.fornecedor_id}
                  onValueChange={(v) => setForm({ ...form, fornecedor_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {(data?.fornecedores ?? []).map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.nome_fantasia ?? f.razao_social}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="p-marca">Marca</Label>
                <Input
                  id="p-marca"
                  value={form.marca}
                  onChange={(e) => setForm({ ...form, marca: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="p-fab">Fabricante</Label>
                <Input
                  id="p-fab"
                  value={form.fabricante}
                  onChange={(e) => setForm({ ...form, fabricante: e.target.value })}
                />
              </div>
            </div>

            <CamposDoModulo
              ramo={ramo}
              valores={form.dados_modulo}
              onChange={(chave, valor) =>
                setForm({ ...form, dados_modulo: { ...form.dados_modulo, [chave]: valor } })
              }
              controlaLote={form.controla_lote}
              onControlaLote={(v) => setForm({ ...form, controla_lote: v })}
              loteObrigatorio={exigeLote(ramo, form.dados_modulo)}
            />

            <div className="rounded-md border border-border p-3">
              <p className="mb-1 text-sm font-semibold">Unidades e conversão</p>
              <p className="mb-3 text-xs text-muted-foreground">
                Exemplo: compra em ROLO, estoque em M, fator 100 → 1 rolo = 100 metros.
              </p>
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <Label htmlFor="p-un">Unidade de estoque</Label>
                  <Input
                    id="p-un"
                    value={form.unidade}
                    onChange={(e) => setForm({ ...form, unidade: e.target.value.toUpperCase() })}
                  />
                </div>
                <div>
                  <Label htmlFor="p-unc">Unidade de compra</Label>
                  <Input
                    id="p-unc"
                    value={form.unidade_compra}
                    onChange={(e) =>
                      setForm({ ...form, unidade_compra: e.target.value.toUpperCase() })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="p-unv">Unidade de venda</Label>
                  <Input
                    id="p-unv"
                    value={form.unidade_venda}
                    onChange={(e) =>
                      setForm({ ...form, unidade_venda: e.target.value.toUpperCase() })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="p-fator">Fator de conversão</Label>
                  <Input
                    id="p-fator"
                    type="number"
                    step="0.0001"
                    value={form.fator_conversao}
                    onChange={(e) => setForm({ ...form, fator_conversao: e.target.value })}
                  />
                </div>
              </div>
              {Number(form.fator_conversao) > 1 && form.unidade_compra && (
                <p className="mt-2 text-xs font-medium text-accent-foreground">
                  1 {form.unidade_compra} = {num(Number(form.fator_conversao))} {form.unidade}
                </p>
              )}
            </div>

            {(() => {
              const un = form.unidade || "UN";
              const emb = fator > 1 && form.unidade_compra && form.unidade_compra !== un;
              const custoUn = Number(form.custo || 0);
              const precoUn = Number(form.preco_venda || 0);
              return (
                <div className="grid gap-3 lg:grid-cols-2">
                  <div className="rounded-md border border-border p-3">
                    <p className="mb-3 text-sm font-semibold">Compra e custo</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="p-compra" className="block truncate">
                          Valor do {emb ? form.unidade_compra : un} na compra
                        </Label>
                        <Input
                          id="p-compra"
                          type="number"
                          step="0.01"
                          disabled={!emb}
                          value={
                            valorCompraTxt ??
                            (custoUn * fator ? String(Math.round(custoUn * fator * 100) / 100) : "")
                          }
                          onChange={(e) => {
                            setValorCompraTxt(e.target.value);
                            const v = Number(e.target.value.replace(",", ".") || 0);
                            mudarCusto(String(Math.round((v / fator) * 10000) / 10000), true);
                          }}
                          onBlur={() => setValorCompraTxt(null)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="p-custo" className="block truncate">
                          Custo por {un}
                        </Label>
                        <Input
                          id="p-custo"
                          type="number"
                          step="0.0001"
                          value={form.custo}
                          onChange={(e) => mudarCusto(e.target.value)}
                        />
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {emb
                        ? `1 ${form.unidade_compra} = ${num(fator)} ${un} · ${brl(custoUn * fator)} o ${form.unidade_compra} · ${brl(custoUn)} por ${un}`
                        : "Para comprar em fardo ou caixa, informe a unidade de compra e o fator acima."}
                    </p>
                  </div>

                  <div className="rounded-md border border-border p-3">
                    <p className="mb-3 text-sm font-semibold">Venda por {un}</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="p-preco" className="block truncate">
                          Preço por {un}
                        </Label>
                        <Input
                          id="p-preco"
                          type="number"
                          step="0.0001"
                          value={form.preco_venda}
                          onChange={(e) => {
                            setMargemTxt(null);
                            setForm({ ...form, preco_venda: e.target.value });
                          }}
                        />
                      </div>
                      <div>
                        <Label htmlFor="p-margem" className="block truncate">
                          Margem (%)
                        </Label>
                        <Input
                          id="p-margem"
                          inputMode="decimal"
                          value={margemTxt ?? num(margem(custoUn, precoUn), 1)}
                          onChange={(e) => {
                            const txt = e.target.value;
                            setMargemTxt(txt);
                            const m = Number(txt.replace(",", "."));
                            if (txt.trim() === "" || !Number.isFinite(m)) return;
                            if (m >= 100) {
                              toast.error("A margem precisa ser menor que 100%");
                              return;
                            }
                            const preco = custoUn / (1 - m / 100);
                            setForm({ ...form, preco_venda: preco.toFixed(2) });
                          }}
                          onBlur={() => setMargemTxt(null)}
                        />
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {emb
                        ? `A venda é sempre por ${un}. No caixa, "+1 ${form.unidade_compra}" soma ${num(fator)} ${un} (${brl(precoUn * fator)}).`
                        : "Digite a margem e o preço é calculado."}
                    </p>
                  </div>
                </div>
              );
            })()}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="p-loc">Localização no depósito</Label>
                <Input
                  id="p-loc"
                  value={form.localizacao}
                  onChange={(e) => setForm({ ...form, localizacao: e.target.value })}
                />
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-md border p-3">
              <Switch
                id="p-servico"
                checked={!form.controla_estoque}
                onCheckedChange={(v) => setForm({ ...form, controla_estoque: !v })}
              />
              <div>
                <Label htmlFor="p-servico">É um serviço (não controla estoque)</Label>
                <p className="text-xs text-muted-foreground">
                  Banho, tosa, consulta e outros serviços: a venda não baixa estoque nem pede saldo.
                </p>
              </div>
            </div>

            {form.controla_estoque && (
              <div className="rounded-md border p-3">
                <Label htmlFor="p-granel">Venda a granel (este produto é um saco)</Label>
                <p className="mb-2 text-xs text-muted-foreground">
                  Escolha o produto vendido por kg e quantos kg tem o saco. Depois, em Estoque →
                  Venda a granel, abrir o saco baixa 1 saco e dá entrada dos kg nesse produto.
                </p>
                <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
                  <Select
                    value={form.granel_produto_id || "nenhum"}
                    onValueChange={(v) =>
                      setForm({
                        ...form,
                        granel_produto_id: v === "nenhum" ? "" : v,
                        granel_fator: v === "nenhum" ? "" : form.granel_fator,
                      })
                    }
                  >
                    <SelectTrigger id="p-granel" aria-label="Produto vendido a granel">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nenhum">Não é vendido a granel</SelectItem>
                      {(data?.produtos ?? [])
                        .filter(
                          (x) =>
                            x.id !== form.id &&
                            x.controla_estoque !== false &&
                            x.ativo &&
                            !x.granel_produto_id,
                        )
                        .map((x) => (
                          <SelectItem key={x.id} value={x.id}>
                            {x.descricao}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Input
                    aria-label="Kg por saco"
                    inputMode="decimal"
                    placeholder="Kg por saco"
                    disabled={!form.granel_produto_id}
                    value={form.granel_fator}
                    onChange={(e) => setForm({ ...form, granel_fator: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <Label htmlFor="p-min">Estoque mínimo</Label>
                <Input
                  id="p-min"
                  type="number"
                  step="0.001"
                  value={form.estoque_minimo}
                  onChange={(e) => setForm({ ...form, estoque_minimo: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="p-max">Estoque máximo</Label>
                <Input
                  id="p-max"
                  type="number"
                  step="0.001"
                  value={form.estoque_maximo}
                  onChange={(e) => setForm({ ...form, estoque_maximo: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="p-peso">Peso (kg)</Label>
                <Input
                  id="p-peso"
                  type="number"
                  step="0.001"
                  value={form.peso}
                  onChange={(e) => setForm({ ...form, peso: e.target.value })}
                />
              </div>
              <div className="flex items-end justify-between rounded-md border border-border px-3 py-2">
                <Label htmlFor="p-ativo">Ativo</Label>
                <Switch
                  id="p-ativo"
                  checked={form.ativo}
                  onCheckedChange={(v) => setForm({ ...form, ativo: v })}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="p-alt">Altura (cm)</Label>
                <Input
                  id="p-alt"
                  type="number"
                  step="0.001"
                  value={form.altura}
                  onChange={(e) => setForm({ ...form, altura: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="p-lar">Largura (cm)</Label>
                <Input
                  id="p-lar"
                  type="number"
                  step="0.001"
                  value={form.largura}
                  onChange={(e) => setForm({ ...form, largura: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="p-com">Comprimento (cm)</Label>
                <Input
                  id="p-com"
                  type="number"
                  step="0.001"
                  value={form.comprimento}
                  onChange={(e) => setForm({ ...form, comprimento: e.target.value })}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => salvar.mutate()}
              disabled={!form.descricao.trim() || Boolean(codigoRepetido) || salvar.isPending}
            >
              Salvar produto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <FormacaoPrecoDialog
        produto={formacao}
        podeEditar={podeFormarPreco}
        onClose={() => setFormacao(null)}
      />
    </>
  );
}
