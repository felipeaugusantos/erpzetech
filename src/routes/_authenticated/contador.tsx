import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import {
  contadorEntradas,
  contadorNotas,
  contadorXml,
  contadorXmlEntrada,
  contadorXmlSemEntrada,
} from "@/lib/contador.functions";
import { xmlPelaOrigem, type NotaContabil } from "@/lib/contabil";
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

  const listarRecebidas = useServerFn(contadorEntradas);
  const pegarXmlRecebida = useServerFn(contadorXmlEntrada);
  const pegarXmlSemEntrada = useServerFn(contadorXmlSemEntrada);
  // sem `anexar`: o contador nunca grava
  const fonte: FonteContabil = {
    listar: async (mes, aba) => {
      const pedir = aba === "saida" ? listar : listarRecebidas;
      const r = (await pedir({ data: { mes } })) as { empresa: Empresa; notas: NotaContabil[] };
      setEmpresa(r.empresa);
      return r.notas;
    },
    xml: (n) =>
      xmlPelaOrigem(n, {
        daCompra: async (compraId) =>
          ((await pegarXmlRecebida({ data: { compraId } })) as { xml: string }).xml,
        daSefaz: async (chave, ambiente) =>
          ((await pegarXmlSemEntrada({ data: { chave, ambiente } })) as { xml: string }).xml,
        daNota: async (nfeId) => ((await pegarXml({ data: { nfeId } })) as { xml: string }).xml,
      }),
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
      <PainelContabil fonte={fonte} chave="contador" abas={["saida", "entrada"]} />
    </div>
  );
}
