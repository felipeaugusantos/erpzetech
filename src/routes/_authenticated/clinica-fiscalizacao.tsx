import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, Printer } from "lucide-react";

import { ModuloBloqueado } from "@/components/app/ModuloCnae";
import { PageHeader } from "@/components/app/PageHeader";
import { PortaisOficiais } from "@/components/app/PortaisOficiais";
import { useReceitasAssinadas } from "@/components/app/ReceitaAssinada";
import { SeletorPeriodo } from "@/components/app/SeletorPeriodo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

export const Route = createFileRoute("/_authenticated/clinica-fiscalizacao")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Fiscalização de controlados — ERP Ze Tech" },
      {
        name: "description",
        content: "Receitas controladas, magistrais e livro de medicamentos para a fiscalização.",
      },
    ],
  }),
  component: Modulo,
});

type Item = { medicamento: string; posologia: string; quantidade?: string; controlado?: boolean };
type Receita = {
  id: string;
  ano: number;
  numero: number;
  situacao: "emitido" | "cancelado";
  emitido_em: string;
  pet: string;
  tutor: string | null;
  veterinario: string | null;
  itens: Item[];
  controlado?: boolean;
  registro_mapa?: string | null;
  modalidade_receita?: "interno" | "magistral";
  endereco_tutor?: DocumentoClinico["tutor"] | null;
};
type Tabela = { cab: string[]; linhas: { id: string; v: string[] }[] };

function Modulo() {
  const modulos = useModulosCnae();
  if (modulos.carregando) return <div className="panel h-40 animate-pulse" />;
  if (!modulos.clinica) return <ModuloBloqueado modulo="clinica" />;
  return <Fiscalizacao />;
}

const esc = (v: string) => {
  const t = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${t.replace(/"/g, '""')}"`;
};

function Fiscalizacao() {
  const [periodo, setPeriodo] = useState<Periodo>(() => {
    const ate = periodoDoAtalho("hoje").ate;
    return { de: `${ate.slice(0, 4)}-01-01`, ate };
  });
  const [aba, setAba] = useState("controladas");
  const [filtro, setFiltro] = useState("");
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
  const assinadas = useReceitasAssinadas(
    (lista.data ?? []).filter((r) => receitaControlada(r)).map((r) => r.id),
  );

  const tabelas = useMemo(() => {
    const t = filtro.trim().toLowerCase();
    const ctrl = (lista.data ?? [])
      .filter((r) => receitaControlada(r))
      .filter(
        (r) =>
          !t ||
          [r.pet, r.tutor ?? "", r.veterinario ?? "", numeroDoDocumento(r)]
            .concat(r.itens.map((i) => i.medicamento))
            .some((x) => x.toLowerCase().includes(t)),
      )
      .sort((a, b) => a.ano - b.ano || a.numero - b.numero);
    const end = (r: Receita) =>
      r.endereco_tutor ? enderecoDoTutor(r.endereco_tutor) : "Não registrado";
    const vet = (r: Receita) =>
      [r.veterinario, r.registro_mapa ? `MAPA ${r.registro_mapa}` : ""].filter(Boolean).join(" · ");
    const sit = (r: Receita) =>
      (r.situacao === "cancelado" ? "Cancelada" : "Emitida") +
      (assinadas.data?.has(r.id) ? " · assinada digitalmente" : "");
    const receitas = (lista: Receita[]): Tabela => ({
      cab: [
        "Número",
        "Data",
        "Pet",
        "Tutor",
        "Endereço do tutor",
        "Medicamentos",
        "Veterinário",
        "Situação",
      ],
      linhas: lista.map((r) => ({
        id: r.id,
        v: [
          numeroDoDocumento(r),
          dateTimeBR(r.emitido_em),
          r.pet,
          r.tutor ?? "",
          end(r),
          r.itens.map((i) => [i.medicamento, i.quantidade].filter(Boolean).join(" — ")).join("; "),
          vet(r),
          sit(r),
        ],
      })),
    });
    const livro: Tabela = {
      cab: [
        "Medicamento",
        "Quantidade",
        "Posologia",
        "Receita",
        "Data",
        "Pet",
        "Tutor",
        "Veterinário",
        "Situação",
      ],
      linhas: ctrl
        .flatMap((r) =>
          r.itens
            .filter((i) => i.controlado !== false || r.modalidade_receita === "magistral")
            .map((i, n) => ({ r, i, n })),
        )
        .sort((a, b) => a.i.medicamento.localeCompare(b.i.medicamento, "pt-BR"))
        .map(({ r, i, n }) => ({
          id: `${r.id}-${n}`,
          v: [
            i.medicamento,
            i.quantidade ?? "",
            i.posologia ?? "",
            numeroDoDocumento(r),
            dateTimeBR(r.emitido_em),
            r.pet,
            r.tutor ?? "",
            vet(r),
            sit(r),
          ],
        })),
    };
    return {
      controladas: receitas(ctrl.filter((r) => r.modalidade_receita !== "magistral")),
      magistrais: receitas(ctrl.filter((r) => r.modalidade_receita === "magistral")),
      livro,
    } as Record<string, Tabela>;
  }, [lista.data, filtro, assinadas.data]);

  const titulos: Record<string, string> = {
    controladas: "Receitas controladas",
    magistrais: "Receitas magistrais",
    livro: "Livro de medicamentos controlados",
  };

  function baixar() {
    const tb = tabelas[aba]!;
    const txt = [tb.cab, ...tb.linhas.map((l) => l.v)]
      .map((l) => l.map(esc).join(";"))
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + txt], { type: "text/csv;charset=utf-8" }));
    a.download = `fiscalizacao-${aba}-${periodo.de}-a-${periodo.ate}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const br = (d: string) => d.split("-").reverse().join("/");

  return (
    <div className="space-y-4">
      <div className="print:hidden space-y-4">
        <PageHeader
          title="Fiscalização de controlados"
          description="Consulta somente leitura das receitas controladas, magistrais e do livro de medicamentos, para apresentar à fiscalização, e atalhos para a legislação e os portais oficiais."
        />
        {aba !== "portais" && <SeletorPeriodo periodo={periodo} aoMudar={setPeriodo} />}
        <div className={aba === "portais" ? "hidden" : "flex flex-wrap items-center gap-2"}>
          <Input
            className="max-w-xs"
            placeholder="Buscar pet, tutor, medicamento ou número"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
          />
          <Button onClick={() => window.print()}>
            <Printer className="size-4" /> Imprimir
          </Button>
          <Button variant="outline" onClick={baixar} disabled={!tabelas[aba]?.linhas.length}>
            <Download className="size-4" /> Baixar planilha
          </Button>
        </div>
      </div>
      <Tabs value={aba} onValueChange={setAba}>
        <TabsList className="print:hidden flex-wrap h-auto">
          {Object.keys(titulos).map((k) => (
            <TabsTrigger key={k} value={k}>
              {titulos[k]} ({tabelas[k]?.linhas.length ?? 0})
            </TabsTrigger>
          ))}
          <TabsTrigger value="portais">Legislação &amp; Portais Oficiais</TabsTrigger>
        </TabsList>
        <TabsContent value="portais">
          <PortaisOficiais />
        </TabsContent>
        {Object.keys(titulos).map((k) => {
          const tb = tabelas[k]!;
          return (
            <TabsContent key={k} value={k} className="space-y-2">
              <div>
                <h2 className="font-display text-lg font-semibold">{titulos[k]}</h2>
                <p className="text-sm text-muted-foreground">
                  Período de {br(periodo.de)} a {br(periodo.ate)} · {tb.linhas.length} registro(s).
                  A numeração recomeça em 00001 a cada ano; canceladas permanecem listadas.
                </p>
              </div>
              {lista.isLoading ? (
                <div className="panel h-32 animate-pulse" />
              ) : lista.error ? (
                <p className="text-sm text-destructive">Não foi possível carregar as receitas.</p>
              ) : tb.linhas.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum registro no período.</p>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b bg-muted/40 text-left">
                        {tb.cab.map((h) => (
                          <th key={h} className="p-1.5 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tb.linhas.map((l) => (
                        <tr key={l.id} className="border-b align-top break-inside-avoid">
                          {l.v.map((c, i) => (
                            <td key={i} className={`p-1.5 ${i === 0 ? "font-medium" : ""}`}>
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
