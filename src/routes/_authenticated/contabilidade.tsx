import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import {
  contabilAnexarXml,
  contabilEmpresas,
  contabilEntradas,
  contabilSaidas,
  contabilXmlEntrada,
  contabilXmlSaida,
} from "@/lib/contabil.functions";
import type { NotaContabil } from "@/lib/contabil";
import { PainelContabil, type FonteContabil } from "@/components/app/PainelContabil";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/contabilidade")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Contabilidade — EZRA ERP" }] }),
  component: Contabilidade,
});

type Empresa = { id: string; nome: string; cnpj: string | null };

function Contabilidade() {
  const listarEmpresas = useServerFn(contabilEmpresas);
  const listar = useServerFn(contabilSaidas);
  const pegarXml = useServerFn(contabilXmlSaida);
  const listarRecebidas = useServerFn(contabilEntradas);
  const pegarXmlRecebida = useServerFn(contabilXmlEntrada);
  const anexarXml = useServerFn(contabilAnexarXml);
  const [escolhida, setEscolhida] = useState("");

  const empresas = useQuery({
    queryKey: ["contabil-empresas"],
    queryFn: () => listarEmpresas() as Promise<Empresa[]>,
  });
  const empresaId = escolhida || empresas.data?.[0]?.id || "";

  // a aba decide de onde vem; o XML é pedido pela origem da linha (a devolução emitida é "entrada" sem ser compra)
  const compras = useRef(new Set<string>());
  const fonte: FonteContabil = {
    listar: async (mes, aba) => {
      if (aba === "saida") return (await listar({ data: { mes, empresaId } })) as NotaContabil[];
      const notas = (await listarRecebidas({ data: { mes, empresaId } })) as NotaContabil[];
      for (const n of notas) compras.current.add(n.id);
      return notas;
    },
    xml: async (n) => {
      const r = compras.current.has(n.id)
        ? await pegarXmlRecebida({ data: { compraId: n.id } })
        : await pegarXml({ data: { nfeId: n.id } });
      return (r as { xml: string }).xml;
    },
    anexar: async (n, xml) => {
      await anexarXml({ data: { compraId: n.id, xml } });
    },
  };

  return (
    <div>
      <PageHeader
        title="Contabilidade"
        description="XML e PDF das notas emitidas e recebidas no mês, para enviar ao contador."
      />
      {(empresas.data?.length ?? 0) > 1 && (
        <div className="mb-4 flex max-w-sm flex-col gap-1.5">
          <Label htmlFor="empresa">Empresa</Label>
          <select
            id="empresa"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value={empresaId}
            onChange={(e) => setEscolhida(e.target.value)}
          >
            {empresas.data!.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
                {e.cnpj ? ` · ${e.cnpj}` : ""}
              </option>
            ))}
          </select>
        </div>
      )}
      {empresas.isError ? (
        <EmptyState
          title="Não foi possível abrir a contabilidade"
          description={empresas.error instanceof Error ? empresas.error.message : "Tente de novo."}
        />
      ) : empresaId ? (
        // a chave remonta o painel: seleção e avisos de uma empresa não passam para outra
        <PainelContabil
          key={empresaId}
          fonte={fonte}
          chave={empresaId}
          abas={["saida", "entrada"]}
        />
      ) : (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      )}
    </div>
  );
}
