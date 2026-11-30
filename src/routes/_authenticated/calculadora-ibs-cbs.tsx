import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { brl } from "@/lib/format";
import { PageHeader } from "@/components/app/PageHeader";
import { ClassificacaoIbsCbs } from "@/components/app/ClassificacaoIbsCbs";
import { simularItemIbsCbs } from "@/lib/ibs-cbs-simulacao";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/calculadora-ibs-cbs")({
  head: () => ({
    meta: [
      { title: "Calculadora IBS/CBS — ERP Ze Tech" },
      { name: "description", content: "Calcule IBS e CBS de um valor com a mesma regra da emissão de notas." },
      { property: "og:title", content: "Calculadora IBS/CBS — ERP Ze Tech" },
      { property: "og:description", content: "Estimativa de IBS e CBS pela classificação tributária e ano." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Calculadora,
});

const numero = (v: string) => {
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}%`;

function Calculadora() {
  const [valor, setValor] = useState("1000,00");
  const [desconto, setDesconto] = useState("");
  const [icms, setIcms] = useState("");
  const [pis, setPis] = useState("");
  const [cofins, setCofins] = useState("");
  const [ano, setAno] = useState("2026");
  const [cst, setCst] = useState("");
  const [cClass, setCClass] = useState("");

  const sim = useMemo(
    () =>
      simularItemIbsCbs({
        cst,
        cClassTrib: cClass,
        total: numero(valor),
        desconto: numero(desconto),
        icms: numero(icms),
        pis: numero(pis),
        cofins: numero(cofins),
        ano: Number(ano),
      }),
    [valor, desconto, icms, pis, cofins, ano, cst, cClass],
  );

  const campo = (id: string, rotulo: string, v: string, set: (s: string) => void) => (
    <div className="space-y-1">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input id={id} inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} placeholder="0,00" />
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calculadora IBS/CBS"
        description="Estimativa sem valor fiscal, com a mesma conta usada na emissão das notas."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-lg border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {campo("calc-valor", "Valor da operação (R$)", valor, setValor)}
            {campo("calc-desconto", "Desconto (R$)", desconto, setDesconto)}
            {campo("calc-icms", "ICMS (R$)", icms, setIcms)}
            {campo("calc-pis", "PIS (R$)", pis, setPis)}
            {campo("calc-cofins", "COFINS (R$)", cofins, setCofins)}
            <div className="space-y-1">
              <Label htmlFor="calc-ano">Ano da operação</Label>
              <Select value={ano} onValueChange={setAno}>
                <SelectTrigger id="calc-ano"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["2026", "2027", "2028"].map((a) => (
                    <SelectItem key={a} value={a}>{a}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Classificação tributária (em branco = tributação integral)</Label>
            <ClassificacaoIbsCbs cst={cst} cClassTrib={cClass} onChange={(c, k) => { setCst(c); setCClass(k); }} />
          </div>
        </section>

        <section className="space-y-3 rounded-lg border bg-card p-4" aria-label="Resultado">
          <h2 className="text-base font-semibold">Resultado</h2>
          <p className="text-sm text-muted-foreground">
            Base de cálculo (valor − desconto − ICMS − PIS − COFINS): <strong>{brl(sim.base)}</strong>
          </p>
          {!sim.ok ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">{sim.motivo}</p>
          ) : !sim.resultado.grupo ? (
            <p className="text-sm">CST {sim.resultado.cst}: sem IBS/CBS a recolher.</p>
          ) : (
            <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 text-sm">
              <dt>IBS estadual ({pct(sim.resultado.pIBSUF)})</dt><dd className="text-right">{brl(sim.resultado.vIBSUF)}</dd>
              <dt>IBS municipal ({pct(sim.resultado.pIBSMun)})</dt><dd className="text-right">{brl(sim.resultado.vIBSMun)}</dd>
              <dt className="font-medium">IBS total</dt><dd className="text-right font-medium">{brl(sim.resultado.vIBS)}</dd>
              <dt className="font-medium">CBS ({pct(sim.resultado.pCBS)})</dt><dd className="text-right font-medium">{brl(sim.resultado.vCBS)}</dd>
              <dt className="border-t pt-2 text-base font-semibold">IBS + CBS</dt>
              <dd className="border-t pt-2 text-right text-base font-semibold" data-testid="total-ibs-cbs">
                {brl(sim.resultado.vIBS + sim.resultado.vCBS)}
              </dd>
            </dl>
          )}
          <p className="text-xs text-muted-foreground">
            2026: CBS 0,9% e IBS 0,1% (alíquotas de teste da transição). De 2027 em diante a CBS depende da alíquota de
            referência ainda não publicada.
          </p>
        </section>
      </div>
    </div>
  );
}
