import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { brl } from "@/lib/format";
import { aliquotasDoAno } from "@/lib/ibs-cbs";
import {
  calcularFormacao,
  formacaoVazia,
  normalizarFormacao,
  type FormacaoPreco,
} from "@/lib/formacao-preco";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Produto = { id: string; descricao: string; custo: number; preco_venda: number };
type CampoNum = Exclude<keyof FormacaoPreco, "descontos" | "tabelas">;

function Num({
  v,
  on,
  dis,
  label,
}: {
  v: number;
  on: (n: number) => void;
  dis: boolean;
  label: string;
}) {
  return (
    <Input
      aria-label={label}
      type="number"
      step="any"
      disabled={dis}
      className="h-8 w-24 text-right text-numeric"
      value={Number.isFinite(v) ? v : 0}
      onChange={(e) => on(Number(e.target.value || 0))}
    />
  );
}

function Linha({
  rotulo,
  children,
  valor,
}: {
  rotulo: string;
  children?: React.ReactNode;
  valor: number;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_6rem] items-center gap-2 py-0.5 text-sm">
      <span className="min-w-0 truncate">{rotulo}</span>
      <span>{children}</span>
      <span className="text-right text-numeric">{brl(valor)}</span>
    </div>
  );
}

export function FormacaoPrecoDialog({
  produto,
  podeEditar,
  onClose,
}: {
  produto: Produto | null;
  podeEditar: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const aliq = aliquotasDoAno(new Date().getFullYear()) ?? { ibsUF: 0, ibsMun: 0, cbs: 0 };
  const padrao = useMemo(
    () =>
      formacaoVazia(Number(produto?.custo ?? 0), {
        cbs: aliq.cbs ?? 0,
        ibs: (aliq.ibsUF ?? 0) + (aliq.ibsMun ?? 0),
      }),
    [produto?.id], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const q = useQuery({
    queryKey: ["formacao-preco", produto?.id],
    enabled: !!produto,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produto_formacao_preco")
        .select("dados")
        .eq("produto_id", produto!.id)
        .maybeSingle();
      if (error) throw error;
      return data?.dados ?? null;
    },
  });
  const [f, setF] = useState<FormacaoPreco>(padrao);
  useEffect(() => {
    if (q.isSuccess) setF(normalizarFormacao(q.data, padrao));
  }, [q.isSuccess, q.data, padrao]);
  const r = calcularFormacao(f);
  const dis = !podeEditar;
  const set = (k: CampoNum) => (v: number) => setF((x) => ({ ...x, [k]: v }));
  const pct = (k: CampoNum, rotulo: string, base: number) => (
    <Linha rotulo={rotulo} valor={(base * (f[k] as number)) / 100}>
      <Num v={f[k] as number} on={set(k)} dis={dis} label={`${rotulo} %`} />
    </Linha>
  );

  const salvar = useMutation({
    networkMode: "always",
    mutationFn: async (precoVenda?: number) => {
      const { error } = await supabase
        .from("produto_formacao_preco")
        .upsert({ produto_id: produto!.id, dados: f as never });
      if (error) throw error;
      if (precoVenda !== undefined) {
        const { error: e2 } = await supabase
          .from("produtos")
          .update({ preco_venda: Math.round(precoVenda * 100) / 100 })
          .eq("id", produto!.id);
        if (e2) throw e2;
      }
    },
    onSuccess: (_d, preco) => {
      toast.success(
        preco !== undefined
          ? "Formação salva e preço de venda atualizado"
          : "Formação de preço salva",
      );
      void qc.invalidateQueries({ queryKey: ["formacao-preco", produto?.id] });
      void qc.invalidateQueries({ queryKey: ["produtos"] });
      if (preco !== undefined) onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={!!produto} onOpenChange={(a) => !a && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Formação de preço — {produto?.descricao}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div className="space-y-4">
            <section className="rounded-lg border p-3">
              <p className="mb-2 text-sm font-semibold text-primary">Preço de compra líquido</p>
              <Linha rotulo="Preço de compra" valor={f.precoCompra}>
                <Num v={f.precoCompra} on={set("precoCompra")} dis={dis} label="Preço de compra" />
              </Linha>
              {f.descontos.map((d, i) => (
                <Linha
                  key={i}
                  rotulo={`Desconto ${i + 1} (−)`}
                  valor={
                    (f.descontos.slice(0, i).reduce((v, x) => v * (1 - x / 100), f.precoCompra) *
                      d) /
                    100
                  }
                >
                  <Num
                    v={d}
                    dis={dis}
                    label={`Desconto ${i + 1} %`}
                    on={(v) =>
                      setF((x) => ({
                        ...x,
                        descontos: x.descontos.map((y, j) => (j === i ? v : y)),
                      }))
                    }
                  />
                </Linha>
              ))}
              <p className="mt-1 flex justify-between border-t pt-1 text-sm font-semibold">
                <span>Compra líquida</span>
                <span className="text-numeric">{brl(r.compraLiquida)}</span>
              </p>
            </section>
            <section className="rounded-lg border p-3">
              <p className="mb-2 text-sm font-semibold text-primary">Preço de custo</p>
              {pct("icmsEntrada", "ICMS de entrada (−)", r.compraLiquida)}
              {pct("federaisEntrada", "Impostos federais (−)", r.compraLiquida)}
              {pct("ipi", "IPI de entrada (+)", r.compraLiquida)}
              {pct("frete", "Frete (+)", r.compraLiquida)}
              <Linha rotulo="Valor do frete (+)" valor={f.freteValor}>
                <Num v={f.freteValor} on={set("freteValor")} dis={dis} label="Valor do frete" />
              </Linha>
              {pct("acrescimo", "Acréscimo financeiro (+)", r.compraLiquida)}
              {pct("st", "Substituição tributária (+)", r.compraLiquida)}
              {pct("descBoleto", "Descontos de boleto (−)", r.compraLiquida)}
              <p className="mt-1 flex justify-between border-t pt-1 text-sm font-semibold">
                <span>Preço de custo</span>
                <span className="text-numeric">{brl(r.custo)}</span>
              </p>
            </section>
            <section className="rounded-lg border p-3">
              <p className="mb-2 text-sm font-semibold text-primary">Custo real</p>
              <Linha rotulo="Boca de caixa (+ R$)" valor={f.bocaCaixa}>
                <Num v={f.bocaCaixa} on={set("bocaCaixa")} dis={dis} label="Boca de caixa" />
              </Linha>
              {pct("icmsSaida", "ICMS de saída (+)", r.custo)}
              {pct("federaisSaida", "Impostos federais (+)", r.custo)}
              {pct("despesas", "Despesas operacionais (+)", r.custo)}
              <p className="mt-1 flex justify-between border-t pt-1 text-sm font-semibold">
                <span>Custo real</span>
                <span className="text-numeric">{brl(r.custoReal)}</span>
              </p>
            </section>
          </div>
          <div>
            <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <p className="text-sm text-muted-foreground">
                Preço atual: <strong>{brl(Number(produto?.preco_venda ?? 0))}</strong>. CBS e IBS
                sugeridos pelas alíquotas de {new Date().getFullYear()}.
              </p>
              {podeEditar && f.tabelas.length < 7 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setF((x) => ({
                      ...x,
                      tabelas: [
                        ...x.tabelas,
                        {
                          nome: `Tabela ${x.tabelas.length + 1}`,
                          margem: 0,
                          cbs: aliq.cbs ?? 0,
                          ibs: (aliq.ibsUF ?? 0) + (aliq.ibsMun ?? 0),
                          is: 0,
                        },
                      ],
                    }))
                  }
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Tabela
                </Button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {r.tabelas.map((t, i) => {
                const upd = (k: "margem" | "cbs" | "ibs" | "is") => (v: number) =>
                  setF((x) => ({
                    ...x,
                    tabelas: x.tabelas.map((y, j) => (j === i ? { ...y, [k]: v } : y)),
                  }));
                return (
                  <section key={i} className="overflow-hidden rounded-lg border">
                    <div className="flex items-center gap-2 bg-primary px-2 py-1.5">
                      <Input
                        aria-label="Nome da tabela"
                        disabled={dis}
                        value={t.nome}
                        className="h-7 border-0 bg-transparent font-semibold text-primary-foreground"
                        onChange={(e) =>
                          setF((x) => ({
                            ...x,
                            tabelas: x.tabelas.map((y, j) =>
                              j === i ? { ...y, nome: e.target.value.slice(0, 40) } : y,
                            ),
                          }))
                        }
                      />
                      {podeEditar && (
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Remover tabela"
                          className="h-7 w-7 shrink-0 text-primary-foreground"
                          onClick={() =>
                            setF((x) => ({ ...x, tabelas: x.tabelas.filter((_, j) => j !== i) }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <div className="p-2">
                      <Linha rotulo="Margem" valor={t.valorMargem}>
                        <Num v={t.margem} on={upd("margem")} dis={dis} label="Margem %" />
                      </Linha>
                      <p className="flex justify-between border-y py-1 text-sm font-semibold">
                        <span>Preço de venda</span>
                        <span className="text-numeric">{brl(t.preco)}</span>
                      </p>
                      <Linha rotulo="CBS" valor={t.valorCbs}>
                        <Num v={t.cbs} on={upd("cbs")} dis={dis} label="CBS %" />
                      </Linha>
                      <Linha rotulo="IBS" valor={t.valorIbs}>
                        <Num v={t.ibs} on={upd("ibs")} dis={dis} label="IBS %" />
                      </Linha>
                      <Linha rotulo="Imposto Seletivo" valor={t.valorIs}>
                        <Num v={t.is} on={upd("is")} dis={dis} label="Imposto Seletivo %" />
                      </Linha>
                      <p className="flex justify-between border-t pt-1 text-sm font-semibold">
                        <span>Preço com impostos</span>
                        <span className="text-numeric">{brl(t.comImpostos)}</span>
                      </p>
                      {podeEditar && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="mt-2 w-full"
                          disabled={salvar.isPending || t.preco <= 0}
                          onClick={() => salvar.mutate(t.preco)}
                        >
                          Usar como preço de venda
                        </Button>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          {podeEditar && (
            <Button
              disabled={salvar.isPending || !q.isSuccess}
              onClick={() => salvar.mutate(undefined)}
            >
              Salvar formação
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
