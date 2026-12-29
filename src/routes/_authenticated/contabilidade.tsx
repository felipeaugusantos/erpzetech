import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import {
  contabilAnexarXml,
  contabilEmpresas,
  contabilEntradas,
  contabilSaidas,
  contabilXmlEntrada,
  contabilXmlSemEntrada,
  contabilXmlSaida,
} from "@/lib/contabil.functions";
import { xmlPelaOrigem, type NotaContabil } from "@/lib/contabil";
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
  const pegarXmlSemEntrada = useServerFn(contabilXmlSemEntrada);
  const anexarXml = useServerFn(contabilAnexarXml);
  const [escolhida, setEscolhida] = useState("");

  const empresas = useQuery({
    queryKey: ["contabil-empresas"],
    queryFn: () => listarEmpresas() as Promise<Empresa[]>,
  });
  const empresaId = escolhida || empresas.data?.[0]?.id || "";

  const fonte: FonteContabil = {
    listar: async (mes, aba) => {
      const pedir = aba === "saida" ? listar : listarRecebidas;
      return (await pedir({ data: { mes, empresaId } })) as NotaContabil[];
    },
    xml: (n) =>
      xmlPelaOrigem(n, {
        daCompra: async (compraId) =>
          ((await pegarXmlRecebida({ data: { compraId } })) as { xml: string }).xml,
        daSefaz: async (chave, ambiente) =>
          ((await pegarXmlSemEntrada({ data: { empresaId, chave, ambiente } })) as { xml: string })
            .xml,
        daNota: async (nfeId) => ((await pegarXml({ data: { nfeId } })) as { xml: string }).xml,
      }),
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
