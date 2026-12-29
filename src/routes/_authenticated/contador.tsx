import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { contadorNotas, contadorXml } from "@/lib/contador.functions";
import type { NotaContabil } from "@/lib/contabil";
import { PainelContabil, type FonteContabil } from "@/components/app/PainelContabil";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authenticated/contador")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Notas para a contabilidade — EZRA ERP" },
      {
        name: "description",
        content:
          "Área do contador: baixe o XML e o PDF das notas autorizadas da empresa que liberou o seu acesso.",
      },
    ],
  }),
  component: ContadorNotas,
});

type Empresa = { nome: string | null; cnpj: string | null };

function ContadorNotas() {
  const listar = useServerFn(contadorNotas);
  const pegarXml = useServerFn(contadorXml);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);

  const fonte: FonteContabil = {
    listar: async (mes) => {
      const r = (await listar({ data: { mes } })) as { empresa: Empresa; notas: NotaContabil[] };
      setEmpresa(r.empresa);
      return r.notas;
    },
    xml: async (n) => ((await pegarXml({ data: { nfeId: n.id } })) as { xml: string }).xml,
  };

  return (
    <div>
      <PageHeader
        title="Notas para a contabilidade"
        description={
          empresa?.nome
            ? `${empresa.nome}${empresa.cnpj ? ` · ${empresa.cnpj}` : ""}`
            : "Notas autorizadas e canceladas da empresa que liberou o seu acesso."
        }
      />
      <PainelContabil fonte={fonte} chave="contador" abas={["saida"]} />
    </div>
  );
}
