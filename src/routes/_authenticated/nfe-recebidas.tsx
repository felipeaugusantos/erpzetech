import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Search, RefreshCw } from "lucide-react";
import { useSessionData } from "@/hooks/useSessionData";

import { NotasDaSefaz } from "@/components/app/NotasDaSefaz";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { brl, dateBR, dateTimeBR } from "@/lib/format";
import {
  buscarNotasRecebidas,
  historicoConsultasRecebidas,
  historicoManifestacoes,
  listarNotasRecebidas,
  manifestarNota,
  painelNotasRecebidas,
  salvarConfigNotasRecebidas,
} from "@/lib/nfe-recebidas.functions";
import {
  buscarChaveNaSefaz,
  buscarNaSefaz,
  listarDaSefaz,
  xmlDaSefaz,
} from "@/lib/distribuicao.functions";
import {
  PAPEIS_CONFIG_RECEBIDAS,
  PAPEIS_MANIFESTACAO,
  EVENTOS_COM_JUSTIFICATIVA,
  EVENTOS_MANIFESTACAO,
  type TipoEvento,
} from "@/lib/nfe-recebidas";

export const Route = createFileRoute("/_authenticated/nfe-recebidas")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Notas contra o CNPJ — ERP Ze Tech" },
      {
        name: "description",
        content:
          "Busque as notas fiscais emitidas contra o CNPJ da empresa e registre a ciência, a confirmação ou a recusa.",
      },
      { property: "og:title", content: "Notas contra o CNPJ — ERP Ze Tech" },
      {
        property: "og:description",
        content:
          "Consulta de NF-e contra o CNPJ, busca automática e histórico de consultas fiscais.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotasRecebidas,
});

type Nota = {
  chave: string;
  emitente: string;
  emitenteCnpj: string;
  emissao: string | null;
  valor: number;
  manifestacao?: TipoEvento | null;
};

function NotasRecebidas() {
  const navigate = useNavigate();
  const { data: sessao } = useSessionData();
  const podeConfigurar = PAPEIS_CONFIG_RECEBIDAS.some((p) => sessao?.roles.includes(p));
  const qc = useQueryClient();
  const [ambiente, setAmbiente] = useState<"producao" | "homologacao">("producao");
  const [cnpjEscolhido, setCnpjEscolhido] = useState<string | null>(null);
  const [pagina, setPagina] = useState(0);
  const [todas, setTodas] = useState(true);
  const [alvo, setAlvo] = useState<{ nota: Nota; tipo: TipoEvento } | null>(null);
  const [justificativa, setJustificativa] = useState("");

  const painel = useQuery({
    queryKey: ["nfe-recebidas-painel", ambiente],
    queryFn: () => painelNotasRecebidas({ data: { ambiente } }),
  });
  const empresas = painel.data?.empresas ?? [];
  const atual = empresas.find((e) => e.cnpj === cnpjEscolhido) ?? empresas[0];
  const cnpj = atual?.cnpj ?? "";
  const direta = atual?.origem === "sefaz";
  const podeBuscar = PAPEIS_MANIFESTACAO.some((p) => sessao?.roles.includes(p));

  const notas = useQuery({
    queryKey: ["nfe-recebidas-notas", ambiente, cnpj, pagina, todas],
    enabled: !!cnpj && !!atual?.config,
    queryFn: () => listarNotasRecebidas({ data: { cnpj, ambiente, pagina, todas } }),
  });
  const consultas = useQuery({
    queryKey: ["nfe-recebidas-consultas", ambiente, cnpj],
    enabled: !!cnpj && !!atual?.config,
    queryFn: () => historicoConsultasRecebidas({ data: { cnpj, ambiente } }),
    refetchInterval: (q) => (q.state.data?.[0]?.status === "processando" ? 5000 : false),
  });
  const ultimaConsultaId = consultas.data?.[0]?.id;
  const ultimaConsultaStatus = consultas.data?.[0]?.status;
  useEffect(() => {
    if (ultimaConsultaStatus === "concluido") {
      void qc.invalidateQueries({ queryKey: ["nfe-recebidas-notas", ambiente, cnpj] });
    }
  }, [ultimaConsultaId, ultimaConsultaStatus, ambiente, cnpj, qc]);
  const historico = useQuery({
    queryKey: ["nfe-recebidas-historico"],
    queryFn: () => historicoManifestacoes(),
  });

  const buscar = useMutation({
    mutationFn: () => buscarNotasRecebidas({ data: { cnpj, ambiente } }),
    onSuccess: (r) => {
      if (r.status === "erro") toast.error(r.mensagem ?? "A Sefaz recusou a consulta.");
      else if (r.status === "processando")
        toast.info("Consulta em processamento; aguardando o emissor fiscal.");
      else if (r.status === "concluido") toast.success(r.mensagem ?? "Consulta concluída.");
      else toast.warning(r.mensagem ?? "O emissor ainda não confirmou a consulta.");
      void qc.invalidateQueries({ queryKey: ["nfe-recebidas-notas"] });
      void qc.invalidateQueries({ queryKey: ["nfe-recebidas-consultas"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const config = useMutation({
    mutationFn: (c: {
      distribuicao_automatica: boolean;
      distribuicao_intervalo_horas: number;
      ciencia_automatica: boolean;
    }) => salvarConfigNotasRecebidas({ data: { cnpj, ambiente, config: c } }),
    onSuccess: () => {
      toast.success("Configuração salva.");
      void qc.invalidateQueries({ queryKey: ["nfe-recebidas-painel"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const manifestar = useMutation({
    mutationFn: () => {
      if (!alvo) throw new Error("Nenhuma nota selecionada.");
      return manifestarNota({
        data: {
          cnpj,
          ambiente,
          chave: alvo.nota.chave,
          tipo: alvo.tipo,
          justificativa,
          emitente: alvo.nota.emitente,
          valor: alvo.nota.valor,
        },
      });
    },
    onSuccess: (r) => {
      if (r.status === "rejeitado" || r.status === "erro") {
        toast.error(r.mensagem ?? "A Sefaz rejeitou a manifestação.");
      } else {
        toast.success("Manifestação enviada.");
      }
      if (r.registroLocalFalhou) {
        toast.warning("A Sefaz recebeu o evento, mas o histórico local não foi gravado.");
      }
      setAlvo(null);
      setJustificativa("");
      void qc.invalidateQueries({ queryKey: ["nfe-sefaz"] });
      void qc.invalidateQueries({ queryKey: ["nfe-recebidas-notas"] });
      void qc.invalidateQueries({ queryKey: ["nfe-recebidas-historico"] });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      // a tentativa fica no histórico (pendente ou erro)
      void qc.invalidateQueries({ queryKey: ["nfe-recebidas-historico"] });
    },
  });

  const cfg = atual?.config;
  const exigeJustificativa = alvo ? EVENTOS_COM_JUSTIFICATIVA.includes(alvo.tipo) : false;
  const totalPaginas = notas.data ? Math.ceil(notas.data.total / notas.data.porPagina) : 0;

  const botoesManifestacao = (n: Nota) =>
    (Object.keys(EVENTOS_MANIFESTACAO) as TipoEvento[])
      // ciência não se repete, e não cabe depois de uma manifestação
      .filter((tipo) => !(tipo === "210210" && n.manifestacao))
      .map((tipo) => (
        <Button
          key={tipo}
          size="sm"
          variant={tipo === "210200" ? "default" : "outline"}
          onClick={() => {
            setJustificativa("");
            setAlvo({ nota: n, tipo });
          }}
        >
          {tipo === "210200"
            ? "Confirmar"
            : tipo === "210210"
              ? "Ciência"
              : tipo === "210220"
                ? "Desconhecer"
                : "Não realizada"}
        </Button>
      ));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notas contra o CNPJ"
        description="Notas fiscais emitidas contra o CNPJ da empresa, para dar ciência, confirmar ou recusar."
        actions={
          <>
            <Select
              value={ambiente}
              onValueChange={(v) => {
                setAmbiente(v as "producao" | "homologacao");
                setPagina(0);
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="producao">Produção</SelectItem>
                <SelectItem value="homologacao">Homologação</SelectItem>
              </SelectContent>
            </Select>
            {!direta && (
              <Button
                onClick={() => buscar.mutate()}
                disabled={
                  !cnpj || !cfg || buscar.isPending || consultas.data?.[0]?.status === "processando"
                }
              >
                <Search className="size-4" />
                {buscar.isPending ? "Buscando…" : "Buscar notas agora"}
              </Button>
            )}
          </>
        }
      />

      {painel.isError && (
        <Alert variant="destructive">
          <AlertTitle>Não foi possível carregar</AlertTitle>
          <AlertDescription>{(painel.error as Error).message}</AlertDescription>
        </Alert>
      )}

      {!painel.isLoading && empresas.length === 0 && (
        <EmptyState
          title="Nenhuma empresa com CNPJ"
          description="Cadastre o CNPJ de 14 caracteres da empresa para receber as notas emitidas contra ele."
        />
      )}

      {empresas.length > 1 && (
        <div className="max-w-sm space-y-1">
          <Label>Empresa</Label>
          <Select
            value={cnpj}
            onValueChange={(v) => {
              setCnpjEscolhido(v);
              setPagina(0);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {empresas.map((e) => (
                <SelectItem key={e.cnpj} value={e.cnpj}>
                  {e.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {atual && direta && (
        <>
          <p className="text-sm font-medium">
            {atual.nome} · CNPJ {cnpj}
          </p>
          <NotasDaSefaz
            key={`${cnpj}-${ambiente}`}
            chave={`${cnpj}-${ambiente}`}
            podeBuscar={podeBuscar}
            fonte={{
              listar: (p) => listarDaSefaz({ data: { cnpj, ambiente, pagina: p } }),
              buscar: () => buscarNaSefaz({ data: { cnpj, ambiente } }),
              porChave: (chaveAcesso) =>
                buscarChaveNaSefaz({ data: { cnpj, ambiente, chaveAcesso } }),
              xml: async (chave) => (await xmlDaSefaz({ data: { cnpj, ambiente, chave } })).xml,
            }}
            acoes={botoesManifestacao}
            importarXml={(nota) =>
              void navigate({
                to: "/nfe-entrada",
                search: { chave: nota.chave, cnpj, ambiente },
              })
            }
            cienciaPorChave={(chave) => {
              setJustificativa("");
              const nota = { chave, emitente: "", emitenteCnpj: "", emissao: null, valor: NaN };
              setAlvo({ nota, tipo: "210210" });
            }}
          />
        </>
      )}

      {atual && !direta && (
        <div className="space-y-3 rounded-lg border p-4">
          <p className="text-sm font-medium">
            {atual.nome} · CNPJ {cnpj}
          </p>
          <h2 className="font-semibold">Busca automática</h2>
          {atual.erro && (
            <Alert>
              <AlertTitle>Configuração indisponível</AlertTitle>
              <AlertDescription>
                {atual.erro} Confira o cadastro da empresa, o certificado A1 e a liberação do
                serviço de distribuição de NF-e no emissor fiscal.
              </AlertDescription>
            </Alert>
          )}
          {cfg && (
            <div className="grid gap-4 md:grid-cols-3">
              <label className="flex items-center justify-between gap-3 text-sm">
                Buscar notas automaticamente
                <Switch
                  checked={cfg.distribuicao_automatica}
                  disabled={config.isPending || !podeConfigurar}
                  onCheckedChange={(v) => config.mutate({ ...cfg, distribuicao_automatica: v })}
                />
              </label>
              <div className="flex items-center justify-between gap-3 text-sm">
                A cada
                <Select
                  disabled={config.isPending || !podeConfigurar}
                  value={String(cfg.distribuicao_intervalo_horas)}
                  onValueChange={(v) =>
                    config.mutate({ ...cfg, distribuicao_intervalo_horas: Number(v) })
                  }
                >
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 4, 6, 12, 24].map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {h} {h === 1 ? "hora" : "horas"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <label className="flex items-center justify-between gap-3 text-sm">
                Dar ciência automaticamente
                <Switch
                  checked={cfg.ciencia_automatica}
                  disabled={config.isPending || !podeConfigurar}
                  onCheckedChange={(v) => config.mutate({ ...cfg, ciencia_automatica: v })}
                />
              </label>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            A ciência só informa à Sefaz que a nota existe e libera o XML. Confirmar e recusar nunca
            são automáticos: dependem de uma pessoa (administrador, gestor ou financeiro).
          </p>
        </div>
      )}

      {cfg && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Consultas ao CNPJ</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void consultas.refetch();
                void qc.invalidateQueries({ queryKey: ["nfe-recebidas-notas"] });
              }}
              disabled={consultas.isFetching}
            >
              <RefreshCw className="size-4" /> Atualizar resultado
            </Button>
          </div>
          {consultas.isError && (
            <Alert variant="destructive">
              <AlertTitle>Consulta indisponível</AlertTitle>
              <AlertDescription>{(consultas.error as Error).message}</AlertDescription>
            </Alert>
          )}
          {consultas.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma consulta registrada no emissor.</p>
          )}
          {!!consultas.data?.length && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead>Situação</TableHead>
                    <TableHead>Documentos no retorno</TableHead>
                    <TableHead>Resultado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {consultas.data.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="whitespace-nowrap">
                        {c.quando ? dateTimeBR(c.quando) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.status === "erro" ? "destructive" : "secondary"}>
                          {c.status === "processando"
                            ? "Em processamento"
                            : c.status === "concluido"
                              ? "Concluída"
                              : c.status === "erro"
                                ? "Erro"
                                : c.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{c.novos ?? "—"}</TableCell>
                      <TableCell>{c.mensagem ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      )}

      {!direta && (
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">
              {todas ? "Notas localizadas" : "Aguardando manifestação"}
            </h2>
            <Select
              value={todas ? "todas" : "pendentes"}
              onValueChange={(v) => {
                setTodas(v === "todas");
                setPagina(0);
              }}
            >
              <SelectTrigger className="w-60" aria-label="Filtrar notas">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as notas localizadas</SelectItem>
                <SelectItem value="pendentes">Sem manifestação conclusiva</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {notas.isError && (
            <Alert variant="destructive">
              <AlertTitle>Não foi possível listar as notas</AlertTitle>
              <AlertDescription>{(notas.error as Error).message}</AlertDescription>
            </Alert>
          )}
          {notas.data && notas.data.notas.length === 0 && (
            <EmptyState
              title={todas ? "Nenhuma nota localizada" : "Nenhuma nota pendente"}
              description="Use Buscar notas agora para consultar a Sefaz."
            />
          )}
          {notas.data && notas.data.notas.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Emitente</TableHead>
                    <TableHead>Emissão</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Chave</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notas.data.notas.map((n) => (
                    <TableRow key={n.chave}>
                      <TableCell>
                        {n.emitente}
                        <div className="text-xs text-muted-foreground">{n.emitenteCnpj}</div>
                      </TableCell>
                      <TableCell>{n.emissao ? dateBR(n.emissao) : "—"}</TableCell>
                      <TableCell className="text-right">{brl(n.valor)}</TableCell>
                      <TableCell className="min-w-48 break-all font-mono text-xs">
                        {n.chave}
                      </TableCell>
                      <TableCell className="space-x-1 text-right whitespace-nowrap">
                        {botoesManifestacao(n)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {totalPaginas > 1 && (
            <div className="flex items-center justify-end gap-2 text-sm">
              <Button
                size="sm"
                variant="outline"
                disabled={pagina === 0}
                onClick={() => setPagina((p) => p - 1)}
              >
                Anterior
              </Button>
              <span>
                {pagina + 1} / {totalPaginas}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={pagina + 1 >= totalPaginas}
                onClick={() => setPagina((p) => p + 1)}
              >
                Próxima
              </Button>
            </div>
          )}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="font-semibold">Histórico de manifestações</h2>
        {historico.data && historico.data.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma manifestação registrada ainda.</p>
        )}
        {historico.data && historico.data.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quando</TableHead>
                <TableHead>Evento</TableHead>
                <TableHead>Emitente</TableHead>
                <TableHead>Quem</TableHead>
                <TableHead>Situação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {historico.data.map((h) => (
                <TableRow key={h.id}>
                  <TableCell>{dateBR(h.created_at)}</TableCell>
                  <TableCell>
                    {EVENTOS_MANIFESTACAO[h.tipo_evento as TipoEvento] ?? h.tipo_evento}
                    {h.justificativa && (
                      <div className="text-xs text-muted-foreground">{h.justificativa}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    {h.emitente ?? "—"}
                    <div className="font-mono text-xs text-muted-foreground">{h.chave_acesso}</div>
                  </TableCell>
                  <TableCell>{h.autor ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={h.status === "registrado" ? "default" : "secondary"}>
                      {h.status}
                    </Badge>
                    {h.mensagem && h.status !== "registrado" && (
                      <div className="text-xs text-muted-foreground">{h.mensagem}</div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <Dialog open={!!alvo} onOpenChange={(o) => !o && setAlvo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{alvo ? EVENTOS_MANIFESTACAO[alvo.tipo] : ""}</DialogTitle>
            <DialogDescription>
              {alvo?.nota.emitente
                ? `${alvo.nota.emitente} — ${brl(alvo.nota.valor)}`
                : `Chave ${alvo?.nota.chave}`}
              . Este registro vai para a Sefaz e
              {exigeJustificativa || alvo?.tipo === "210200"
                ? " não pode ser desfeito"
                : " fica no histórico"}
              .
            </DialogDescription>
          </DialogHeader>
          {exigeJustificativa && (
            <div className="space-y-1">
              <Label>Justificativa (15 a 255 caracteres)</Label>
              <Textarea
                value={justificativa}
                maxLength={255}
                onChange={(e) => setJustificativa(e.target.value)}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAlvo(null)}>
              Cancelar
            </Button>
            <Button
              variant={exigeJustificativa ? "destructive" : "default"}
              disabled={
                manifestar.isPending || (exigeJustificativa && justificativa.trim().length < 15)
              }
              onClick={() => manifestar.mutate()}
            >
              {manifestar.isPending ? "Enviando…" : "Enviar à Sefaz"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
