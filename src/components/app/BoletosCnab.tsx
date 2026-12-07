import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { invalidarFinanceiro } from "@/lib/financeiro-query";
import { hojeISO } from "@/lib/financeiro";
import { brl, dateBR } from "@/lib/format";
import {
  chaveDoRetorno, gerarRemessa, itemBaixa, lerRetorno, MOVIMENTOS, seuNumeroDoTitulo, type LinhaRetorno,
} from "@/lib/cnab240";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Titulo = {
  id: string; descricao: string; vencimento: string; created_at: string; saldo: number;
  cliente: { nome: string; cpf: string | null; cnpj: string | null; endereco: string | null; numero: string | null;
    bairro: string | null; cep: string | null; cidade: string | null; estado: string | null } | null;
};

export function BoletosCnab() {
  const qc = useQueryClient();
  const { data: session } = useSessionData();
  const [aberto, setAberto] = useState(false);
  const [contaId, setContaId] = useState("");
  const [convenio, setConvenio] = useState("");
  const [nsa, setNsa] = useState("1");
  const [marcados, setMarcados] = useState<string[]>([]);
  const [arquivo, setArquivo] = useState<{ texto: string; linhas: LinhaRetorno[] } | null>(null);

  const contas = useQuery({
    queryKey: ["cnab-contas"], enabled: aberto,
    queryFn: async () => {
      const { data, error } = await supabase.from("contas_bancarias")
        .select("id, apelido, banco_codigo, banco_nome, agencia, agencia_digito, conta, conta_digito, padrao, cnab_convenio, cnab_carteira, cnab_especie, cnab_aceite, cnab_juros_mes, cnab_dias_protesto, cnab_dias_baixa, cnab_proximo_nsa").eq("ativa", true).order("apelido");
      if (error) throw error;
      return data ?? [];
    },
  });
  const conta = contas.data?.find((c) => c.id === (contaId || contas.data?.find((x) => x.padrao)?.id));
  // Convênio e sequência vêm da configuração da conta (Configurações → Boletos); podem ser ajustados aqui.
  useEffect(() => {
    if (!conta) return;
    setConvenio(conta.cnab_convenio ?? "");
    setNsa(String(conta.cnab_proximo_nsa ?? 1));
  }, [conta?.id, conta?.cnab_convenio, conta?.cnab_proximo_nsa]);

  const titulos = useQuery({
    queryKey: ["cnab-titulos"], enabled: aberto,
    queryFn: async () => {
      const { data, error } = await supabase.from("contas_receber")
        .select("id, descricao, vencimento, created_at, valor, valor_recebido, clientes(nome, cpf, cnpj, endereco, numero, bairro, cep, cidade, estado)")
        .in("situacao", ["aberto", "parcial"]).order("vencimento").limit(1000);
      if (error) throw error;
      return (data ?? []).map((t) => ({ ...t, saldo: Number(t.valor) - Number(t.valor_recebido), cliente: t.clientes })) as Titulo[];
    },
  });
  const porSeuNumero = useMemo(() => new Map((titulos.data ?? []).map((t) => [seuNumeroDoTitulo(t.id), t])), [titulos.data]);

  function baixarRemessa() {
    try {
      if (!conta) throw new Error("Selecione a conta bancária");
      const sel = (titulos.data ?? []).filter((t) => marcados.includes(t.id));
      const texto = gerarRemessa({
        bancoCodigo: conta.banco_codigo ?? "", bancoNome: conta.banco_nome ?? "", agencia: conta.agencia ?? "",
        agenciaDv: conta.agencia_digito ?? "", conta: conta.conta ?? "", contaDv: conta.conta_digito ?? "", convenio, nsa: Number(nsa) || 1,
        carteira: conta.cnab_carteira, especie: conta.cnab_especie, aceite: conta.cnab_aceite === "A" ? "A" : "N",
        jurosMes: Number(conta.cnab_juros_mes) || 0, diasProtesto: conta.cnab_dias_protesto, diasBaixa: conta.cnab_dias_baixa,
        cnpj: session?.empresa?.cnpj ?? "", nome: session?.empresa?.razao_social ?? "",
      }, sel.map((t) => ({
        id: t.id, vencimento: t.vencimento, emissao: t.created_at.slice(0, 10), valor: t.saldo,
        sacado: { nome: t.cliente?.nome ?? "", documento: t.cliente?.cnpj || t.cliente?.cpf || "",
          endereco: [t.cliente?.endereco, t.cliente?.numero].filter(Boolean).join(", "), bairro: t.cliente?.bairro ?? "",
          cep: t.cliente?.cep ?? "", cidade: t.cliente?.cidade ?? "", uf: t.cliente?.estado ?? "" },
      })));
      const url = URL.createObjectURL(new Blob([texto], { type: "text/plain" }));
      const a = document.createElement("a");
      a.href = url; a.download = `remessa-${hojeISO()}-${nsa}.rem`; a.click();
      URL.revokeObjectURL(url);
      toast.success(`Remessa com ${sel.length} boleto(s) gerada. Envie o arquivo pelo site do banco.`);
      const prox = (Number(nsa) || 1) + 1;
      setNsa(String(prox));
      void supabase.from("contas_bancarias").update({ cnab_proximo_nsa: prox }).eq("id", conta.id)
        .then(({ error }) => { if (!error) void contas.refetch(); });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível gerar a remessa");
    }
  }

  async function abrirRetorno(f: File | undefined) {
    if (!f) return;
    try {
      const texto = await f.text();
      setArquivo({ texto, linhas: lerRetorno(texto) });
    } catch (e) {
      setArquivo(null);
      toast.error(e instanceof Error ? e.message : "Arquivo inválido");
    }
  }

  const pagos = (arquivo?.linhas ?? []).filter((l) => l.liquidado && porSeuNumero.has(l.seuNumero) && l.valorPago > 0);

  const confirmar = useMutation({
    mutationFn: async () => {
      if (!conta) throw new Error("Selecione a conta bancária onde o dinheiro caiu");
      if (!arquivo || !pagos.length) throw new Error("Nenhum pagamento a baixar");
      const porData = new Map<string, LinhaRetorno[]>();
      for (const l of pagos) { const d = l.dataCredito ?? hojeISO(); porData.set(d, [...(porData.get(d) ?? []), l]); }
      for (const [data, ls] of porData) {
        const { error } = await supabase.rpc("financeiro_baixar_lote", {
          p_chave: await chaveDoRetorno(arquivo.texto + data, conta.id), p_tipo: "receber", p_forma: "boleto",
          p_data: data, p_banco_id: conta.id, p_observacao: "Retorno CNAB 240",
          p_itens: ls.map((l) => ({ id: porSeuNumero.get(l.seuNumero)!.id, ...itemBaixa(l, porSeuNumero.get(l.seuNumero)!.saldo) })),
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      invalidarFinanceiro(qc); qc.invalidateQueries({ queryKey: ["cnab-titulos"] });
      toast.success(`${pagos.length} boleto(s) baixado(s).`); setArquivo(null);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível baixar"),
  });

  return (
    <>
      <Button variant="outline" onClick={() => setAberto(true)}><FileText className="size-4" /> Boletos (CNAB)</Button>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Boletos por arquivo (CNAB 240)</DialogTitle>
            <DialogDescription>Gere a remessa para registrar os boletos no banco e importe o retorno para baixar os pagos.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-1">
              <Label>Conta bancária</Label>
              <Select value={conta?.id ?? ""} onValueChange={setContaId}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{(contas.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.apelido}{c.banco_codigo ? ` (${c.banco_codigo})` : ""}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label htmlFor="cnab-convenio">Convênio / código do beneficiário</Label>
              <Input id="cnab-convenio" value={convenio} onChange={(e) => setConvenio(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="cnab-nsa">Nº sequencial da remessa</Label>
              <Input id="cnab-nsa" inputMode="numeric" value={nsa} onChange={(e) => setNsa(e.target.value.replace(/\D/g, ""))} /></div>
          </div>
          <Tabs defaultValue="remessa">
            <TabsList><TabsTrigger value="remessa">Gerar remessa</TabsTrigger><TabsTrigger value="retorno">Importar retorno</TabsTrigger></TabsList>
            <TabsContent value="remessa" className="space-y-3">
              <div className="max-h-72 divide-y overflow-y-auto rounded-md border">
                {(titulos.data ?? []).map((t) => {
                  const semDoc = !(t.cliente?.cnpj || t.cliente?.cpf);
                  return (
                    <label key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 text-sm">
                      <Checkbox disabled={semDoc} checked={marcados.includes(t.id)}
                        onCheckedChange={(v) => setMarcados((m) => (v ? [...m, t.id] : m.filter((x) => x !== t.id)))} />
                      <span className="min-w-0"><span className="block truncate font-medium">{t.cliente?.nome ?? "Sem cliente"}</span>
                        <span className="block truncate text-xs text-muted-foreground">{t.descricao} · vence {dateBR(t.vencimento)}{semDoc ? " · cliente sem CPF/CNPJ" : ""}</span></span>
                      <span className="shrink-0 tabular-nums">{brl(t.saldo)}</span>
                    </label>
                  );
                })}
                {!titulos.data?.length && <p className="p-4 text-sm text-muted-foreground">Nenhuma conta em aberto.</p>}
              </div>
              <Button onClick={baixarRemessa} disabled={!marcados.length}><Download className="size-4" /> Baixar remessa ({marcados.length})</Button>
              <p className="text-xs text-muted-foreground">O nosso número fica a cargo do banco. Confira com seu gerente se o convênio aceita remessa no padrão FEBRABAN 240.</p>
            </TabsContent>
            <TabsContent value="retorno" className="space-y-3">
              <Label htmlFor="cnab-retorno" className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed p-4 text-sm">
                <Upload className="size-4" /> Escolher arquivo de retorno (.ret)
              </Label>
              <input id="cnab-retorno" type="file" accept=".ret,.txt,.RET" className="sr-only" onChange={(e) => { abrirRetorno(e.target.files?.[0]); e.target.value = ""; }} />
              {arquivo && (
                <div className="divide-y rounded-md border text-sm">
                  {arquivo.linhas.map((l, i) => {
                    const t = porSeuNumero.get(l.seuNumero);
                    return (
                      <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-3 py-2">
                        <span className="min-w-0"><span className="block truncate font-medium">{t ? `${t.cliente?.nome ?? "Sem cliente"} · ${t.descricao}` : `Título ${l.seuNumero || "?"} não encontrado em aberto`}</span>
                          <span className="block text-xs text-muted-foreground">{MOVIMENTOS[l.movimento] ?? `Ocorrência ${l.movimento}`}{l.dataCredito ? ` · crédito ${dateBR(l.dataCredito)}` : ""}{l.motivo && !l.liquidado ? ` · motivo ${l.motivo}` : ""}</span></span>
                        <span className="shrink-0 text-right">{l.liquidado ? <span className="tabular-nums">{brl(l.valorPago)}</span> : <Badge variant="secondary">sem baixa</Badge>}</span>
                      </div>
                    );
                  })}
                  {!arquivo.linhas.length && <p className="p-3 text-muted-foreground">O arquivo não tem títulos.</p>}
                </div>
              )}
              <Button onClick={() => confirmar.mutate()} disabled={!pagos.length || confirmar.isPending}>
                Baixar {pagos.length} pagamento(s) {pagos.length ? `· ${brl(pagos.reduce((s, l) => s + l.valorPago, 0))}` : ""}
              </Button>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
