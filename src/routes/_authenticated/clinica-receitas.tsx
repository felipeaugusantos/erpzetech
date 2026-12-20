import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Pill, Printer } from "lucide-react";

import { ModuloBloqueado } from "@/components/app/ModuloCnae";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { SeletorPeriodo } from "@/components/app/SeletorPeriodo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useModulosCnae } from "@/lib/cnae";
import {
  enderecoDoTutor,
  numeroDoDocumento,
  receitaControlada,
  type DocumentoClinico,
} from "@/lib/documentos-clinica";
import { dateTimeBR } from "@/lib/format";
import { periodoDoAtalho, type Periodo } from "@/lib/periodo";

export const Route = createFileRoute("/_authenticated/clinica-receitas")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Receitas — ERP Ze Tech" },
      {
        name: "description",
        content: "Receitas emitidas com data, remédios e doses de cada paciente.",
      },
      { property: "og:title", content: "Receitas — ERP Ze Tech" },
      { property: "og:description", content: "Acompanhe o tratamento de cada paciente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReceitasModulo,
});

type ItemReceita = {
  medicamento: string;
  posologia: string;
  via?: string;
  duracao?: string;
  quantidade?: string;
  controlado?: boolean;
};
type Receita = {
  id: string;
  ano: number;
  numero: number;
  titulo: string;
  situacao: "emitido" | "cancelado";
  emitido_em: string;
  pet_id: string;
  pet: string;
  tutor: string | null;
  veterinario: string | null;
  itens: ItemReceita[];
  controlado?: boolean;
  registro_mapa?: string | null;
  modalidade_receita?: "interno" | "magistral";
  endereco_tutor?: DocumentoClinico["tutor"] | null;
};

function ReceitasModulo() {
  const modulos = useModulosCnae();
  if (modulos.carregando) return <div className="panel h-40 animate-pulse" />;
  if (!modulos.clinica) return <ModuloBloqueado modulo="clinica" />;
  return <Receitas />;
}

function Receitas() {
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDoAtalho("30d"));
  const [soControlados, setSoControlados] = useState(false);
  const [filtro, setFiltro] = useState("");
  const [relatorio, setRelatorio] = useState(false);
  const valido = /^\d{4}-\d{2}-\d{2}$/.test(periodo.de) && /^\d{4}-\d{2}-\d{2}$/.test(periodo.ate);

  const lista = useQuery({
    queryKey: ["clinica-receitas", periodo.de, periodo.ate],
    enabled: valido,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("clinica_receitas", {
        p_de: periodo.de,
        p_ate: periodo.ate,
      });
      if (error) throw error;
      return (data ?? []) as unknown as Receita[];
    },
  });

  const visiveis = useMemo(() => {
    const t = filtro.trim().toLowerCase();
    const todas = (lista.data ?? []).filter((r) => !soControlados || receitaControlada(r));
    if (!t) return todas;
    return todas.filter(
      (r) =>
        r.pet.toLowerCase().includes(t) ||
        (r.tutor ?? "").toLowerCase().includes(t) ||
        r.itens.some((i) => i.medicamento.toLowerCase().includes(t)),
    );
  }, [lista.data, filtro, soControlados]);

  const relatorioLinhas = useMemo(
    () =>
      (lista.data ?? [])
        .filter((r) => receitaControlada(r))
        .sort((a, b) => a.ano - b.ano || a.numero - b.numero),
    [lista.data],
  );

  function linhaRelatorio(r: Receita) {
    return {
      numero: numeroDoDocumento(r),
      data: dateTimeBR(r.emitido_em),
      pet: r.pet,
      tutor: r.tutor ?? "",
      endereco: r.endereco_tutor ? enderecoDoTutor(r.endereco_tutor) : "Não registrado",
      medicamentos: r.itens
        .map((i) => [i.medicamento, i.quantidade].filter(Boolean).join(" — "))
        .join("; "),
      veterinario: [r.veterinario, r.registro_mapa ? `MAPA ${r.registro_mapa}` : ""]
        .filter(Boolean)
        .join(" · "),
      situacao: r.situacao === "cancelado" ? "Cancelada" : "Emitida",
    };
  }

  function baixarPlanilha() {
    const cab = [
      "Número",
      "Data",
      "Pet",
      "Tutor",
      "Endereço do tutor",
      "Medicamentos",
      "Veterinário",
      "Situação",
    ];
    const esc = (v: string) => {
      // neutraliza fórmula de planilha (=, +, -, @, tab, CR) com apóstrofo
      const t = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
      return `"${t.replace(/"/g, '""')}"`;
    };
    const linhas = relatorioLinhas.map((r) => Object.values(linhaRelatorio(r)).map(esc).join(";"));
    const blob = new Blob(["\ufeff" + [cab.map(esc).join(";"), ...linhas].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `relatorio-controlados-${periodo.de}-a-${periodo.ate}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (relatorio)
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button variant="outline" onClick={() => setRelatorio(false)}>
            Voltar
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="size-4" /> Imprimir
          </Button>
          <Button variant="outline" onClick={baixarPlanilha} disabled={!relatorioLinhas.length}>
            <Download className="size-4" /> Baixar planilha
          </Button>
        </div>
        <div>
          <h1 className="font-display text-xl font-semibold">
            Relatório de medicamentos controlados
          </h1>
          <p className="text-sm text-muted-foreground">
            Período de {periodo.de.split("-").reverse().join("/")} a{" "}
            {periodo.ate.split("-").reverse().join("/")} · {relatorioLinhas.length} receita(s) em
            ordem numérica. A numeração recomeça em 00001 a cada ano.
          </p>
        </div>
        {relatorioLinhas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma receita controlada no período.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b text-left">
                  {[
                    "Número",
                    "Data",
                    "Pet",
                    "Tutor",
                    "Endereço do tutor",
                    "Medicamentos",
                    "Veterinário",
                    "Situação",
                  ].map((h) => (
                    <th key={h} className="p-1.5 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {relatorioLinhas.map((r) => {
                  const l = linhaRelatorio(r);
                  return (
                    <tr key={r.id} className="border-b align-top break-inside-avoid">
                      <td className="p-1.5 whitespace-nowrap font-medium">{l.numero}</td>
                      <td className="p-1.5 whitespace-nowrap">{l.data}</td>
                      <td className="p-1.5">{l.pet}</td>
                      <td className="p-1.5">{l.tutor}</td>
                      <td className="p-1.5">{l.endereco}</td>
                      <td className="p-1.5">{l.medicamentos}</td>
                      <td className="p-1.5">{l.veterinario}</td>
                      <td className="p-1.5">{l.situacao}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Receitas"
        description="Receitas emitidas, com os remédios e as doses, para acompanhar o tratamento de cada paciente."
      />
      <SeletorPeriodo periodo={periodo} aoMudar={setPeriodo} />
      <div className="flex flex-wrap items-center gap-3">
        <Switch
          id="receitas-controlados"
          checked={soControlados}
          onCheckedChange={setSoControlados}
        />
        <Label htmlFor="receitas-controlados">Somente medicamentos controlados</Label>
        {soControlados && (
          <Button
            variant="outline"
            onClick={() => {
              const ano = new Date().getFullYear();
              setPeriodo({ de: `${ano}-01-01`, ate: `${ano}-12-31` });
            }}
          >
            Ano atual
          </Button>
        )}
        <Button variant="outline" onClick={() => setRelatorio(true)} disabled={!valido}>
          <FileText className="size-4" /> Relatório de controlados
        </Button>
      </div>
      <Input
        placeholder="Filtrar por pet, tutor ou remédio"
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        className="max-w-md"
      />

      {lista.isLoading ? (
        <div className="panel h-40 animate-pulse" />
      ) : lista.error ? (
        <p className="text-sm text-destructive">{(lista.error as Error).message}</p>
      ) : visiveis.length === 0 ? (
        <EmptyState
          title="Nenhuma receita no período"
          description="As receitas emitidas no prontuário ou no atendimento aparecem aqui."
        />
      ) : (
        <div className="space-y-3">
          {visiveis.map((r) => (
            <div key={r.id} className="panel p-4">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-display font-semibold">
                    <Link
                      to="/clinica-prontuario"
                      search={{ pet: r.pet_id }}
                      className="underline-offset-2 hover:underline"
                    >
                      {r.pet}
                    </Link>
                    {r.tutor && (
                      <span className="font-normal text-muted-foreground"> · {r.tutor}</span>
                    )}
                    {receitaControlada(r) && (
                      <Badge variant="secondary" className="ml-2">
                        {r.modalidade_receita === "magistral"
                          ? "Magistral · 3 vias"
                          : "Controlada · registro interno"}
                      </Badge>
                    )}
                    {r.situacao === "cancelado" && (
                      <Badge variant="destructive" className="ml-2">
                        Cancelada
                      </Badge>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    nº {numeroDoDocumento(r)} · {dateTimeBR(r.emitido_em)}
                    {r.veterinario ? ` · ${r.veterinario}` : ""}
                  </p>
                </div>
                {receitaControlada(r) && (
                  <div className="w-full break-words text-xs text-muted-foreground">
                    {r.registro_mapa && <p>MAPA do veterinário: {r.registro_mapa}</p>}
                    <p>
                      Endereço do tutor:{" "}
                      {r.endereco_tutor
                        ? enderecoDoTutor(r.endereco_tutor)
                        : "Não registrado nesta emissão"}
                    </p>
                  </div>
                )}
                <Button asChild size="sm" variant="outline">
                  <Link to="/clinica-documento" search={{ id: r.id }}>
                    <Printer className="size-4" /> Abrir / imprimir
                  </Link>
                </Button>
              </div>
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1 font-medium">Remédio</th>
                    <th className="py-1 font-medium">Dose / modo de usar</th>
                    <th className="hidden py-1 font-medium sm:table-cell">Duração</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {r.itens.map((i, k) => (
                    <tr key={k} className={r.situacao === "cancelado" ? "opacity-60" : ""}>
                      <td className="py-1.5 pr-3 font-medium">
                        {i.medicamento}
                        {i.quantidade ? (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            · {i.quantidade}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-1.5 pr-3">
                        {i.posologia}
                        {i.via ? <span className="text-muted-foreground"> · {i.via}</span> : null}
                      </td>
                      <td className="hidden py-1.5 sm:table-cell">{i.duracao || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
