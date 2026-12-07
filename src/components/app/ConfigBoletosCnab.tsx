import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CARTEIRAS = [
  ["1", "1 – Cobrança simples"], ["2", "2 – Cobrança vinculada"], ["3", "3 – Cobrança caucionada"],
  ["4", "4 – Cobrança descontada"], ["5", "5 – Cobrança vendor"],
] as const;
const ESPECIES = [
  ["02", "02 – Duplicata mercantil (DM)"], ["04", "04 – Duplicata de serviço (DS)"], ["12", "12 – Nota promissória (NP)"],
  ["17", "17 – Recibo (RC)"], ["99", "99 – Outros"],
] as const;

type Form = {
  banco_codigo: string; agencia: string; agencia_digito: string; conta: string; conta_digito: string;
  cnab_convenio: string; cnab_carteira: string; cnab_especie: string; cnab_aceite: string;
  cnab_juros_mes: string; cnab_dias_protesto: string; cnab_dias_baixa: string; cnab_proximo_nsa: string;
};
const so = (v: string) => v.replace(/\D/g, "");

export function ConfigBoletosCnab({ podeEditar }: { podeEditar: boolean }) {
  const qc = useQueryClient();
  const [contaId, setContaId] = useState("");
  const [f, setF] = useState<Form | null>(null);
  const contas = useQuery({
    queryKey: ["cnab-config-contas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contas_bancarias")
        .select("id, apelido, padrao, banco_codigo, agencia, agencia_digito, conta, conta_digito, cnab_convenio, cnab_carteira, cnab_especie, cnab_aceite, cnab_juros_mes, cnab_dias_protesto, cnab_dias_baixa, cnab_proximo_nsa")
        .eq("ativa", true).order("apelido");
      if (error) throw error; return data ?? [];
    },
  });
  const conta = contas.data?.find((c) => c.id === (contaId || contas.data?.find((x) => x.padrao)?.id || contas.data?.[0]?.id));
  useEffect(() => {
    if (!conta) return;
    setF({
      banco_codigo: conta.banco_codigo ?? "", agencia: conta.agencia ?? "", agencia_digito: conta.agencia_digito ?? "",
      conta: conta.conta ?? "", conta_digito: conta.conta_digito ?? "", cnab_convenio: conta.cnab_convenio ?? "",
      cnab_carteira: conta.cnab_carteira, cnab_especie: conta.cnab_especie, cnab_aceite: conta.cnab_aceite,
      cnab_juros_mes: String(conta.cnab_juros_mes ?? 0), cnab_dias_protesto: String(conta.cnab_dias_protesto),
      cnab_dias_baixa: String(conta.cnab_dias_baixa), cnab_proximo_nsa: String(conta.cnab_proximo_nsa),
    });
  }, [conta]);

  const salvar = useMutation({
    mutationFn: async () => {
      if (!conta || !f) throw new Error("Selecione a conta");
      if (!/^\d{3}$/.test(f.banco_codigo)) throw new Error("O código do banco tem 3 dígitos (ex.: 001, 237, 341, 756)");
      if (!so(f.agencia) || !so(f.conta)) throw new Error("Informe agência e conta");
      if (!f.cnab_convenio.trim()) throw new Error("Informe o convênio / código do beneficiário");
      const juros = Number(f.cnab_juros_mes.replace(",", "."));
      if (!(juros >= 0 && juros <= 100)) throw new Error("Juros ao mês deve ficar entre 0 e 100%");
      const nsa = Number(f.cnab_proximo_nsa);
      if (!(nsa >= 1 && nsa <= 999999)) throw new Error("Próxima remessa deve ser de 1 a 999999");
      const { error } = await supabase.from("contas_bancarias").update({
        banco_codigo: f.banco_codigo, agencia: so(f.agencia), agencia_digito: f.agencia_digito.trim().toUpperCase() || null,
        conta: so(f.conta), conta_digito: f.conta_digito.trim().toUpperCase() || null, cnab_convenio: f.cnab_convenio.trim(),
        cnab_carteira: f.cnab_carteira, cnab_especie: f.cnab_especie, cnab_aceite: f.cnab_aceite, cnab_juros_mes: juros,
        cnab_dias_protesto: Number(f.cnab_dias_protesto) || 0, cnab_dias_baixa: Number(f.cnab_dias_baixa) || 0, cnab_proximo_nsa: nsa,
      }).eq("id", conta.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Configuração de boletos salva");
      void qc.invalidateQueries({ queryKey: ["cnab-config-contas"] });
      void qc.invalidateQueries({ queryKey: ["cnab-contas"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível salvar"),
  });

  const set = (k: keyof Form) => (v: string) => setF((o) => (o ? { ...o, [k]: v } : o));
  const campo = (k: keyof Form, rotulo: string, extra?: { dica?: string; max?: number; num?: boolean }) => (
    <div className="space-y-1">
      <Label htmlFor={`cnab-${k}`}>{rotulo}</Label>
      <Input id={`cnab-${k}`} value={f?.[k] ?? ""} disabled={!podeEditar} maxLength={extra?.max}
        inputMode={extra?.num ? "numeric" : undefined}
        onChange={(e) => set(k)(extra?.num ? so(e.target.value) : e.target.value)} />
      {extra?.dica && <p className="text-xs text-muted-foreground">{extra.dica}</p>}
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Boletos – remessa e retorno (CNAB 240)</CardTitle>
        <CardDescription>
          Dados da cobrança registrada combinados com o banco. Use exatamente o que consta no contrato de cobrança
          ou peça ao gerente. Estes dados são usados no botão Boletos (CNAB) do Contas a receber.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {contas.isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p>
          : !contas.data?.length ? <p className="text-sm text-muted-foreground">Cadastre uma conta bancária ativa no financeiro para configurar os boletos.</p>
          : f && (<>
          <div className="max-w-sm space-y-1">
            <Label>Conta bancária</Label>
            <Select value={conta?.id ?? ""} onValueChange={setContaId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{contas.data.map((c) => <SelectItem key={c.id} value={c.id}>{c.apelido}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Dados da conta</h3>
            <div className="grid gap-3 sm:grid-cols-5">
              {campo("banco_codigo", "Código do banco", { max: 3, num: true, dica: "Ex.: 001, 237, 341, 756" })}
              {campo("agencia", "Agência", { max: 5, num: true })}
              {campo("agencia_digito", "Dígito agência", { max: 1 })}
              {campo("conta", "Conta", { max: 12, num: true })}
              {campo("conta_digito", "Dígito conta", { max: 1 })}
            </div>
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Cobrança</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {campo("cnab_convenio", "Convênio / código do beneficiário", { max: 20 })}
              <div className="space-y-1"><Label>Carteira</Label>
                <Select value={f.cnab_carteira} onValueChange={set("cnab_carteira")} disabled={!podeEditar}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CARTEIRAS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select></div>
              <div className="space-y-1"><Label>Espécie do título</Label>
                <Select value={f.cnab_especie} onValueChange={set("cnab_especie")} disabled={!podeEditar}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ESPECIES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select></div>
              <div className="space-y-1"><Label>Aceite</Label>
                <Select value={f.cnab_aceite} onValueChange={set("cnab_aceite")} disabled={!podeEditar}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="N">N – Não aceite</SelectItem><SelectItem value="A">A – Aceite</SelectItem></SelectContent>
                </Select></div>
            </div>
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Instruções do boleto</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {campo("cnab_juros_mes", "Juros ao mês (%)", { max: 6, dica: "0 = sem juros" })}
              {campo("cnab_dias_protesto", "Protestar após (dias)", { max: 2, num: true, dica: "0 = não protestar" })}
              {campo("cnab_dias_baixa", "Baixar/devolver após (dias)", { max: 3, num: true, dica: "0 = conforme o banco" })}
              {campo("cnab_proximo_nsa", "Próxima remessa (nº)", { max: 6, num: true, dica: "Sobe sozinho a cada remessa gerada" })}
            </div>
          </section>
          <section className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
            <strong className="text-foreground">Retorno:</strong> o arquivo que o banco devolve é importado no Contas a receber,
            escolhendo esta mesma conta. Os boletos pagos são baixados na data do crédito, sem baixar duas vezes.
          </section>
          {podeEditar ? <Button onClick={() => salvar.mutate()} disabled={salvar.isPending}>{salvar.isPending ? "Salvando…" : "Salvar configuração"}</Button>
            : <p className="text-sm text-muted-foreground">Somente administrador, gestor ou financeiro altera esta configuração.</p>}
        </>)}
      </CardContent>
    </Card>
  );
}
