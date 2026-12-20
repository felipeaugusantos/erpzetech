import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, ImageUp, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { dateBR } from "@/lib/format";
import {
  BALDE_PROPAGANDAS,
  ROTULO_SITUACAO,
  SEGUNDOS_POR_PROPAGANDA,
  TAMANHO_MAXIMO_IMAGEM,
  TIPOS_DE_IMAGEM,
  situacaoDaPropaganda,
  taxaDeCliques,
  type SituacaoPropaganda,
} from "@/lib/propagandas-login";
import {
  consultarPropagandas,
  excluirPropagandaLogin,
  ligarPropagandaLogin,
  salvarPropagandaLogin,
} from "@/lib/propagandas-login.functions";
import { useSaasOperador } from "@/lib/saas";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/ze-tech-propagandas")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Propagandas do login — EZRA" },
      { property: "og:title", content: "Propagandas do login — EZRA" },
      {
        property: "og:description",
        content: "Cadastro dos anúncios de parceiros exibidos na tela de login.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Painel da equipe EZRA para cadastrar os anúncios de parceiros da tela de login, com período e rodízio.",
      },
    ],
  }),
  component: PropagandasZeTech,
});

type Item = {
  id: string;
  titulo: string;
  link: string | null;
  imagem_caminho: string;
  inicio: string;
  fim: string | null;
  ativo: boolean;
  ordem: number;
  miniatura: string | null;
  exibicoes: number;
  cliques: number;
};

const inteiro = (n: number) => n.toLocaleString("pt-BR");
const taxa = (exibicoes: number, cliques: number) => {
  const t = taxaDeCliques(exibicoes, cliques);
  return t === null ? "—" : `${t.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}%`;
};

const COR_SITUACAO: Record<SituacaoPropaganda, "default" | "secondary" | "outline"> = {
  no_ar: "default",
  agendada: "secondary",
  encerrada: "outline",
  desligada: "outline",
};

function Formulario({
  item,
  hoje,
  aoFechar,
  aoSalvar,
}: {
  item: Item | null;
  hoje: string;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const salvar = useServerFn(salvarPropagandaLogin);
  const [titulo, setTitulo] = useState(item?.titulo ?? "");
  const [link, setLink] = useState(item?.link ?? "");
  const [inicio, setInicio] = useState(item?.inicio ?? hoje);
  const [fim, setFim] = useState(item?.fim ?? "");
  const [ordem, setOrdem] = useState(String(item?.ordem ?? 1));
  const [ativo, setAtivo] = useState(item?.ativo ?? true);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);

  useEffect(() => {
    if (!arquivo) {
      setPrevia(null);
      return;
    }
    const url = URL.createObjectURL(arquivo);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [arquivo]);

  const escolher = (f: File | undefined) => {
    if (!f) return;
    if (!TIPOS_DE_IMAGEM[f.type]) toast.error("Envie uma imagem PNG, JPG ou WebP.");
    else if (f.size > TAMANHO_MAXIMO_IMAGEM) toast.error("A imagem pode ter no máximo 2 MB.");
    else setArquivo(f);
  };

  const gravar = useMutation({
    mutationFn: async () => {
      const endereco = link.trim();
      if (!titulo.trim()) throw new Error("Informe o nome do anúncio.");
      if (endereco && !/^https:\/\/\S+$/.test(endereco))
        throw new Error("O link precisa começar com https://");
      if (!inicio) throw new Error("Informe a data de início.");
      if (fim && fim < inicio) throw new Error("A data de fim não pode ser antes do início.");
      const posicao = Number(ordem);
      if (!Number.isInteger(posicao) || posicao < 0 || posicao > 999)
        throw new Error("A ordem é um número de 0 a 999.");
      let imagemCaminho = item?.imagem_caminho ?? "";
      if (arquivo) {
        imagemCaminho = `${crypto.randomUUID()}.${TIPOS_DE_IMAGEM[arquivo.type] ?? "jpg"}`;
        const envio = await supabase.storage
          .from(BALDE_PROPAGANDAS)
          .upload(imagemCaminho, arquivo, { contentType: arquivo.type });
        if (envio.error) throw new Error("Não foi possível enviar a imagem.");
      }
      if (!imagemCaminho) throw new Error("Escolha a imagem do anúncio.");
      const r = await salvar({
        data: {
          ...(item ? { id: item.id } : {}),
          titulo: titulo.trim(),
          link: endereco || null,
          imagemCaminho,
          inicio,
          fim: fim || null,
          ativo,
          ordem: posicao,
        },
      });
      if (!r.ok) throw new Error(r.erro);
    },
    onSuccess: () => {
      toast.success("Propaganda salva.");
      aoSalvar();
      aoFechar();
    },
    onError: (e) =>
      toast.error(
        /^(Informe|O link|A data|A ordem|Escolha|Não foi possível enviar|A imagem|Propaganda)/.test(
          e.message,
        )
          ? e.message
          : "Não foi possível salvar a propaganda.",
      ),
  });

  const imagem = previa ?? item?.miniatura ?? null;
  return (
    <Dialog open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{item ? "Editar propaganda" : "Nova propaganda"}</DialogTitle>
          <DialogDescription>
            A imagem ocupa todo o espaço ao lado do login. Use uma arte na horizontal, perto de 1200
            × 900 pixels; as bordas podem ser cortadas conforme o tamanho da tela.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="prop-titulo">Nome do anúncio</Label>
            <Input
              id="prop-titulo"
              value={titulo}
              maxLength={120}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Laboratório parceiro — campanha de dezembro"
            />
            <p className="text-xs text-muted-foreground">
              Também é a descrição da imagem para quem usa leitor de tela.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prop-imagem">Imagem (PNG, JPG ou WebP, até 2 MB)</Label>
            {imagem && (
              <img
                src={imagem}
                alt="Prévia da propaganda"
                className="aspect-[4/3] w-full rounded-md border object-cover"
              />
            )}
            <Input
              id="prop-imagem"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => escolher(e.target.files?.[0])}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prop-link">Link ao clicar (opcional)</Label>
            <Input
              id="prop-link"
              value={link}
              maxLength={500}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="prop-inicio">Início</Label>
              <Input
                id="prop-inicio"
                type="date"
                value={inicio}
                onChange={(e) => setInicio(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prop-fim">Fim (opcional)</Label>
              <Input
                id="prop-fim"
                type="date"
                value={fim}
                min={inicio}
                onChange={(e) => setFim(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prop-ordem">Ordem no rodízio</Label>
              <Input
                id="prop-ordem"
                type="number"
                min={0}
                max={999}
                value={ordem}
                onChange={(e) => setOrdem(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="prop-ativo" checked={ativo} onCheckedChange={setAtivo} />
            <Label htmlFor="prop-ativo">Ligada</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={aoFechar} disabled={gravar.isPending}>
            Cancelar
          </Button>
          <Button onClick={() => gravar.mutate()} disabled={gravar.isPending}>
            <ImageUp className="mr-1 size-4" />
            {gravar.isPending ? "Salvando…" : "Salvar propaganda"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PropagandasZeTech() {
  const { data: operador, isLoading: carregandoAcesso } = useSaasOperador();
  const qc = useQueryClient();
  const consultar = useServerFn(consultarPropagandas);
  const ligar = useServerFn(ligarPropagandaLogin);
  const excluir = useServerFn(excluirPropagandaLogin);
  const [aberto, setAberto] = useState<{ item: Item | null } | null>(null);
  // Período da contagem; sem escolha, o servidor usa do primeiro dia do mês até hoje.
  const [periodo, setPeriodo] = useState<{ de: string; ate: string } | null>(null);
  const atualizar = () => {
    void qc.invalidateQueries({ queryKey: ["ze-tech-propagandas"] });
    void qc.invalidateQueries({ queryKey: ["login-propagandas"] });
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["ze-tech-propagandas", periodo?.de ?? "", periodo?.ate ?? ""],
    enabled: operador === true,
    placeholderData: keepPreviousData,
    queryFn: () => consultar(periodo ? { data: periodo } : undefined),
  });
  const alternar = useMutation({
    mutationFn: (v: { id: string; ativo: boolean }) => ligar({ data: v }),
    onSuccess: atualizar,
    onError: () => toast.error("Não foi possível alterar a propaganda."),
  });
  const remover = useMutation({
    mutationFn: (id: string) => excluir({ data: { id } }),
    onSuccess: () => {
      toast.success("Propaganda excluída.");
      atualizar();
    },
    onError: () => toast.error("Não foi possível excluir a propaganda."),
  });

  if (carregandoAcesso) {
    return <div className="panel p-6 text-sm text-muted-foreground">Carregando…</div>;
  }
  if (operador !== true) {
    return (
      <EmptyState
        title="Área exclusiva da equipe EZRA."
        description="Entre com um acesso da equipe para cadastrar as propagandas do login."
      />
    );
  }

  const itens: Item[] = data?.itens ?? [];
  const hoje = data?.hoje ?? "";
  const de = periodo?.de ?? data?.de ?? "";
  const ate = periodo?.ate ?? data?.ate ?? "";
  const mudarPeriodo = (novoDe: string, novoAte: string) => {
    if (!novoDe || !novoAte) return;
    if (novoAte < novoDe) toast.error("A data final não pode ser antes da inicial.");
    else setPeriodo({ de: novoDe, ate: novoAte });
  };
  const totalExibicoes = itens.reduce((s, i) => s + i.exibicoes, 0);
  const totalCliques = itens.reduce((s, i) => s + i.cliques, 0);
  const noAr = itens.filter((i) => situacaoDaPropaganda(i, hoje) === "no_ar").length;

  return (
    <div>
      <PageHeader
        title="Propagandas do login"
        description={`Anúncios de parceiros exibidos ao lado do formulário, na tela de login em computador. Cada anúncio aparece só entre a data de início e a de fim. Com mais de um no ar, eles se revezam a cada ${SEGUNDOS_POR_PROPAGANDA} segundos, na ordem cadastrada.`}
        actions={
          <Button onClick={() => setAberto({ item: null })} disabled={!data}>
            <Plus className="mr-1 size-4" /> Nova propaganda
          </Button>
        }
      />

      <p className="mb-4 text-sm text-muted-foreground">
        {isLoading
          ? "Carregando…"
          : noAr === 0
            ? "Nenhuma propaganda no ar hoje: a tela de login mostra o anúncio padrão dos lembretes pelo WhatsApp."
            : `${noAr} propaganda(s) no ar hoje.`}
      </p>

      {itens.length > 0 && (
        <section aria-labelledby="prop-resultado" className="panel mb-4 space-y-4 p-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="prop-resultado" className="font-semibold">
                Resultado dos anúncios
              </h2>
              <p className="text-sm text-muted-foreground">
                Exibição: o anúncio apareceu para alguém que abriu a tela de login. Clique: alguém
                abriu o link do anúncio. Cada rede de internet conta uma vez por anúncio, por dia.
              </p>
            </div>
            <div className="flex items-end gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="prop-de">De</Label>
                <Input
                  id="prop-de"
                  type="date"
                  value={de}
                  max={ate}
                  onChange={(e) => mudarPeriodo(e.target.value, ate)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-ate">Até</Label>
                <Input
                  id="prop-ate"
                  type="date"
                  value={ate}
                  min={de}
                  onChange={(e) => mudarPeriodo(de, e.target.value)}
                />
              </div>
            </div>
          </div>
          <dl className="grid gap-3 sm:grid-cols-3">
            {[
              ["Exibições no período", inteiro(totalExibicoes)],
              ["Cliques no período", inteiro(totalCliques)],
              ["Taxa de cliques", taxa(totalExibicoes, totalCliques)],
            ].map(([rotulo, valor]) => (
              <div key={rotulo} className="rounded-md border p-3">
                <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {isError ? (
        <EmptyState
          title="Não foi possível carregar as propagandas."
          description="Recarregue a página para tentar de novo."
        />
      ) : itens.length === 0 && !isLoading ? (
        <EmptyState
          title="Nenhuma propaganda cadastrada."
          description="Clique em Nova propaganda para enviar a imagem do primeiro parceiro."
        />
      ) : (
        <div className="panel overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Anúncio</TableHead>
                <TableHead>Período</TableHead>
                <TableHead>Ordem</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right">Exibições</TableHead>
                <TableHead className="text-right">Cliques</TableHead>
                <TableHead className="text-right">Taxa de cliques</TableHead>
                <TableHead>Ligada</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {itens.map((i) => {
                const situacao = situacaoDaPropaganda(i, hoje);
                return (
                  <TableRow key={i.id}>
                    <TableCell>
                      <div className="flex min-w-56 items-center gap-3">
                        {i.miniatura ? (
                          <img
                            src={i.miniatura}
                            alt=""
                            loading="lazy"
                            className="h-12 w-16 shrink-0 rounded border object-cover"
                          />
                        ) : (
                          <div className="h-12 w-16 shrink-0 rounded border bg-muted" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium">{i.titulo}</p>
                          {i.link && (
                            <a
                              href={i.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary underline"
                            >
                              Abrir link <ExternalLink className="size-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {dateBR(i.inicio)} {i.fim ? `a ${dateBR(i.fim)}` : "sem data de fim"}
                    </TableCell>
                    <TableCell>{i.ordem}</TableCell>
                    <TableCell>
                      <Badge variant={COR_SITUACAO[situacao]}>{ROTULO_SITUACAO[situacao]}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {inteiro(i.exibicoes)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {i.link ? inteiro(i.cliques) : "sem link"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {i.link ? taxa(i.exibicoes, i.cliques) : "—"}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={i.ativo}
                        disabled={alternar.isPending}
                        aria-label={`Ligar ou desligar ${i.titulo}`}
                        onCheckedChange={(ativo) => alternar.mutate({ id: i.id, ativo })}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Editar ${i.titulo}`}
                          onClick={() => setAberto({ item: i })}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Excluir ${i.titulo}`}
                          disabled={remover.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Excluir a propaganda "${i.titulo}"? A contagem de exibições e cliques dela é apagada junto. Para guardar os números, desligue em vez de excluir.`,
                              )
                            )
                              remover.mutate(i.id);
                          }}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {aberto && (
        <Formulario
          key={aberto.item?.id ?? "nova"}
          item={aberto.item}
          hoje={hoje}
          aoFechar={() => setAberto(null)}
          aoSalvar={atualizar}
        />
      )}
    </div>
  );
}
