import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AnexosClinicos } from "@/components/app/AnexosClinicos";
import { compararExames, datasDosExames } from "@/lib/comparar-exames";
import { SITUACOES_EXAME, rotuloFaixa, valorDoResultado, type ExameClinico } from "@/lib/exames";
import { dateBR } from "@/lib/format";
import { rotulo } from "@/lib/pet";

export function CompararExames({
  exames,
  petId,
}: {
  exames: readonly ExameClinico[];
  petId: string;
}) {
  const datas = datasDosExames(exames);
  const [selecionadas, setSelecionadas] = useState<[string, string]>([
    datas.at(-2) ?? "",
    datas.at(-1) ?? "",
  ]);
  const esquerda = datas.includes(selecionadas[0]) ? selecionadas[0] : (datas.at(-2) ?? "");
  const direita = datas.includes(selecionadas[1]) ? selecionadas[1] : (datas.at(-1) ?? "");
  if (datas.length < 2)
    return (
      <p className="py-6 text-sm text-muted-foreground">
        Ainda não há exames em duas datas diferentes.
      </p>
    );
  const linhas = compararExames(exames, esquerda, direita);
  return (
    <section className="min-w-0" aria-label="Comparação de exames">
      <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
        {[esquerda, direita].map((dia, indice) => (
          <div
            key={indice}
            className={indice === 1 ? "col-start-3 row-start-1 min-w-0" : "min-w-0"}
          >
            <p className="mb-2 text-sm font-medium">
              {indice === 0 ? "Primeira coleta" : "Segunda coleta"}
            </p>
            <Select
              value={dia}
              onValueChange={(valor) =>
                setSelecionadas(indice === 0 ? [valor, direita] : [esquerda, valor])
              }
            >
              <SelectTrigger
                aria-label={indice === 0 ? "Primeira data de coleta" : "Segunda data de coleta"}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {datas.map((data) => (
                  <SelectItem
                    key={data}
                    value={data}
                    disabled={data === (indice === 0 ? direita : esquerda)}
                  >
                    {dateBR(data)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
        <Button
          variant="ghost"
          size="icon"
          className="col-start-2 row-start-1"
          aria-label="Trocar datas"
          title="Trocar datas"
          onClick={() => setSelecionadas([direita, esquerda])}
        >
          <ArrowLeftRight className="size-4" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 border-b border-border pb-3 text-center font-semibold">
        <time dateTime={esquerda}>{dateBR(esquerda)}</time>
        <time dateTime={direita}>{dateBR(direita)}</time>
      </div>
      {linhas.map((linha) => (
        <div key={linha.chave} className="border-b border-border py-4">
          <h3 className="break-words font-semibold">
            {linha.campo}
            {linha.unidade ? ` (${linha.unidade})` : ""}
          </h3>
          <p className="mb-3 text-xs text-muted-foreground">{linha.exame}</p>
          <div className="grid grid-cols-2 gap-3">
            {[linha.esquerda, linha.direita].map((valores, coluna) => (
              <div key={coluna} className="min-w-0 space-y-3">
                {!valores.length && <p className="text-sm text-muted-foreground">Não registrado</p>}
                {valores.map(({ exameId, resultado }, indice) => (
                  <div key={`${exameId}-${indice}`} className="min-w-0">
                    <p className="break-words text-lg font-semibold tabular-nums">
                      {valorDoResultado(resultado)}
                    </p>
                    <p className="break-words text-xs text-muted-foreground">
                      Referência:{" "}
                      {rotuloFaixa({ minimo: resultado.faixa_min, maximo: resultado.faixa_max })}
                    </p>
                    {resultado.nota && <p className="mt-1 break-words text-sm">{resultado.nota}</p>}
                    <Link
                      to="/clinica-exames"
                      search={{ pet: petId, exame: exameId, atendimento: undefined }}
                      className="text-xs text-primary underline"
                    >
                      Abrir exame{valores.length > 1 ? ` ${indice + 1}` : ""}
                    </Link>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="mt-5 grid grid-cols-2 gap-3">
        {[esquerda, direita].map((dia) => (
          <div key={dia} className="min-w-0 space-y-5">
            {exames
              .filter((e) => e.data_coleta === dia && e.situacao !== "cancelado")
              .map((e) => (
                <section key={e.id} className="min-w-0 border-b border-border pb-4">
                  <h3 className="break-words font-semibold">{e.nome}</h3>
                  <Badge variant={e.situacao === "fechado" ? "default" : "outline"}>
                    {rotulo(SITUACOES_EXAME, e.situacao)}
                  </Badge>
                  {e.laboratorio && (
                    <p className="mt-2 break-words text-xs text-muted-foreground">
                      {e.laboratorio}
                    </p>
                  )}
                  {e.observacoes && (
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm">{e.observacoes}</p>
                  )}
                  {e.adendos.map((a) => (
                    <p key={a.id} className="mt-2 whitespace-pre-wrap break-words text-sm">
                      Adendo · {a.veterinario}: {a.texto}
                    </p>
                  ))}
                  <Button asChild variant="outline" size="sm" className="my-3 w-full">
                    <Link
                      to="/clinica-exames"
                      search={{ pet: petId, exame: e.id, atendimento: undefined }}
                    >
                      <FileText className="size-4" /> Abrir laudo
                    </Link>
                  </Button>
                  <AnexosClinicos exameId={e.id} podeEnviar={false} semMoldura />
                </section>
              ))}
          </div>
        ))}
      </div>
    </section>
  );
}
