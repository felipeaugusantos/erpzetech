import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "sonner";

import { montarPacote, nomeBase, type ArquivosDaNota, type NotaContabil } from "@/lib/contabil";
import { montarDanfe } from "@/lib/danfe";
import { brl } from "@/lib/format";
import { isoBrasilia } from "@/lib/fuso";
import { EmptyState } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type AbaContabil = NotaContabil["tipo"];

/** De onde vêm as notas: cada perfil (empresa ou contador) usa as próprias funções de servidor. */
export type FonteContabil = {
  listar: (mes: string, aba: AbaContabil) => Promise<NotaContabil[]>;
  xml: (n: NotaContabil) => Promise<string>;
  /** Só quem pode gravar (a empresa): anexa o XML de uma entrada antiga. */
  anexar?: (n: NotaContabil, xml: string) => Promise<void>;
};

type Salvar = (nome: string, conteudo: Uint8Array | string, mime: string) => void;

const baixarNoNavegador: Salvar = (nome, conteudo, mime) => {
  const url = URL.createObjectURL(new Blob([conteudo as BlobPart], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
};

const NOME_ABA: Record<AbaContabil, string> = { saida: "Emitidas", entrada: "Recebidas" };

/** DANFE desenhado do próprio XML autorizado; só existe o layout da NF-e. */
function pdfDaNota(n: NotaContabil, xml: string): Uint8Array {
  if (n.modelo !== "nfe") throw new Error("PDF disponível só para NF-e");
  return new Uint8Array(montarDanfe(xml).output("arraybuffer"));
}

export function PainelContabil({
  fonte,
  chave,
  abas,
  salvar = baixarNoNavegador,
}: {
  fonte: FonteContabil;
  chave: string;
  abas: AbaContabil[];
  salvar?: Salvar;
}) {
  const [mes, setMes] = useState(() => isoBrasilia().slice(0, 7));
  const [aba, setAba] = useState<AbaContabil>(abas[0] ?? "saida");
  // guarda o que a pessoa trocou: nota real começa marcada, nota de teste começa fora
  const [trocadas, setTrocadas] = useState<Set<string>>(new Set());
  const [progresso, setProgresso] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const mesValido = /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);

  const consulta = useQuery({
    queryKey: ["painel-contabil", chave, aba, mes],
    enabled: mesValido,
    queryFn: () => fonte.listar(mes, aba),
  });
  const notas = consulta.data ?? [];
  const marcada = (n: NotaContabil) => trocadas.has(n.id) === n.teste;
  const marcadas = notas.filter(marcada);
  const ocupado = progresso !== null;

  function limpar() {
    setTrocadas(new Set());
    setAviso(null);
  }

  async function buscar(n: NotaContabil): Promise<ArquivosDaNota> {
    if (n.tipo === "entrada" && !n.temXml) {
      const motivo = !n.semEntrada
        ? "XML não anexado"
        : n.situacao === "cancelada"
          ? "nota cancelada"
          : "falta ciência";
      return { xml: null, pdf: null, motivo };
    }
    const xml = await fonte.xml(n);
    try {
      return { xml, pdf: pdfDaNota(n, xml) };
    } catch (e) {
      return { xml, pdf: null, motivo: e instanceof Error ? e.message : "PDF não gerado" };
    }
  }

  async function baixarPacote() {
    setAviso(null);
    setProgresso(`0/${marcadas.length}`);
    try {
      const { zip, faltas } = await montarPacote(marcadas, buscar, (f, t) =>
        setProgresso(`${f}/${t}`),
      );
      const nome = aba === "entrada" ? "notas-recebidas" : "notas";
      salvar(`${nome}-${mes}.zip`, zip, "application/zip");
      if (faltas)
        setAviso(
          `${faltas} ${faltas === 1 ? "nota" : "notas"} sem arquivo — veja o resumo.csv dentro do ZIP.`,
        );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível montar o ZIP");
    } finally {
      setProgresso(null);
    }
  }

  async function baixarUm(n: NotaContabil, tipo: "xml" | "pdf") {
    setProgresso("");
    try {
      const xml = await fonte.xml(n);
      if (tipo === "xml") salvar(`${nomeBase(n)}.xml`, xml, "application/xml");
      else salvar(`${nomeBase(n)}.pdf`, pdfDaNota(n, xml), "application/pdf");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível baixar");
    } finally {
      setProgresso(null);
    }
  }

  async function anexar(n: NotaContabil, campo: HTMLInputElement) {
    const arquivo = campo.files?.[0];
    campo.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo || !fonte.anexar) return;
    setAviso(null);
    setProgresso("");
    try {
      if (arquivo.size > 5_000_000) throw new Error("O XML passa de 5 MB");
      await fonte.anexar(n, await arquivo.text());
      await consulta.refetch();
    } catch (e) {
      // fica na tela: a recusa diz o que há de errado com o arquivo
      setAviso(e instanceof Error ? e.message : "Não foi possível anexar o XML");
    } finally {
      setProgresso(null);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mes">Mês</Label>
          <Input
            id="mes"
            type="month"
            value={mes}
            disabled={ocupado}
            onChange={(e) => {
              setMes(e.target.value);
              limpar();
            }}
          />
        </div>
        {abas.length > 1 &&
          abas.map((a) => (
            <Button
              key={a}
              variant={a === aba ? "default" : "outline"}
              disabled={ocupado}
              onClick={() => {
                setAba(a);
                limpar();
              }}
            >
              {NOME_ABA[a]}
            </Button>
          ))}
        <Button
          className="ml-auto"
          disabled={ocupado || marcadas.length === 0}
          onClick={() => void baixarPacote()}
        >
          <Download className="mr-2 size-4" />
          {progresso ? `Baixando ${progresso}…` : `Baixar selecionadas (${marcadas.length})`}
        </Button>
      </div>
      {aviso && (
        <p className="mb-3 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
          {aviso}
        </p>
      )}
      {consulta.isError ? (
        <EmptyState
          title="Não foi possível abrir as notas"
          description={consulta.error instanceof Error ? consulta.error.message : "Tente de novo."}
        />
      ) : consulta.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : notas.length === 0 ? (
        <EmptyState title="Nenhuma nota neste mês" description="Escolha outro mês." />
      ) : (
        <div className="panel overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>Nota</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="hidden sm:table-cell">
                  {aba === "saida" ? "Cliente" : "Fornecedor"}
                </TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="w-40" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {notas.map((n) => (
                <TableRow key={n.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      aria-label={`Selecionar nota ${n.numero ?? ""}`}
                      checked={marcada(n)}
                      disabled={ocupado}
                      onChange={() =>
                        setTrocadas((antes) => {
                          const novo = new Set(antes);
                          if (!novo.delete(n.id)) novo.add(n.id);
                          return novo;
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    {n.numero ?? "—"}
                    {n.serie ? ` / ${n.serie}` : ""}
                    {n.situacao === "cancelada" && (
                      <Badge variant="secondary" className="ml-2">
                        Cancelada
                      </Badge>
                    )}
                    {aba === "saida" && n.tipo === "entrada" && (
                      <Badge variant="outline" className="ml-2">
                        Entrada
                      </Badge>
                    )}
                    {n.situacao === "compra cancelada" && (
                      <Badge variant="secondary" className="ml-2">
                        Compra cancelada
                      </Badge>
                    )}
                    {n.semEntrada && (
                      <Badge variant="outline" className="ml-2">
                        Sem entrada
                      </Badge>
                    )}
                    {n.semEmpresa && (
                      <Badge variant="outline" className="ml-2">
                        Sem empresa
                      </Badge>
                    )}
                    {n.teste && (
                      <Badge variant="outline" className="ml-2">
                        Teste
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{n.data.split("-").reverse().join("/")}</TableCell>
                  <TableCell className="hidden max-w-[16rem] truncate sm:table-cell">
                    {n.parte ?? "—"}
                  </TableCell>
                  <TableCell className="text-right">{brl(n.valor)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {n.temXml ? (
                      (["xml", "pdf"] as const).map((t) => (
                        <Button
                          key={t}
                          size="sm"
                          variant="outline"
                          className="ml-1"
                          disabled={ocupado || (t === "pdf" && n.modelo !== "nfe")}
                          onClick={() => void baixarUm(n, t)}
                        >
                          {t.toUpperCase()}
                        </Button>
                      ))
                    ) : (
                      <>
                        <span className="text-sm text-muted-foreground">
                          {!n.semEntrada
                            ? "falta XML"
                            : n.situacao === "cancelada"
                              ? "sem XML"
                              : "falta ciência"}
                        </span>
                        {fonte.anexar && n.chave && !n.semEntrada && (
                          <label className="ml-2 cursor-pointer text-sm font-medium text-primary underline">
                            Anexar XML
                            <input
                              type="file"
                              accept=".xml,text/xml,application/xml"
                              className="sr-only"
                              disabled={ocupado}
                              onChange={(e) => void anexar(n, e.target)}
                            />
                          </label>
                        )}
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
