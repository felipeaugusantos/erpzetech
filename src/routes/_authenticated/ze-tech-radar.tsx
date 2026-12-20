import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, ExternalLink, EyeOff, Radar, RefreshCw, Send, Ticket } from "lucide-react";
import { toast } from "sonner";

import { dateBR, dateTimeBR, num } from "@/lib/format";
import { FONTES_RADAR, ROTULO_AREA, type AreaRadar } from "@/lib/radar-legislacao";
import {
  abrirChamadoRadar,
  consultarRadar,
  dispensarRadar,
  salvarAvisosRadar,
  testarAvisosRadar,
  verificarRadarAgora,
} from "@/lib/radar-legislacao.functions";
import { useSaasOperador } from "@/lib/saas";
import { EmptyState, PageHeader, StatCard } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/ze-tech-radar")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Radar de legislação — EZRA" },
      { property: "og:title", content: "Radar de legislação — EZRA" },
      {
        property: "og:description",
        content: "Painel da equipe EZRA com as publicações novas do MAPA e da NF-e.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Painel da equipe EZRA com as publicações oficiais novas do MAPA e da NF-e e os chamados abertos para cada uma.",
      },
    ],
  }),
  component: RadarZeTech,
});

const SITUACOES: Record<string, string> = {
  base: "Já existia",
  pendente: "Aguardando chamado",
  chamado_aberto: "Chamado aberto",
  falha: "Chamado não abriu",
  dispensado: "Dispensado",
};

type Avisos = {
  whatsappAtivo: boolean;
  emailAtivo: boolean;
  telefones: string[];
  whatsappConectado: boolean;
};
type Canal = { situacao: string; erro: string | null };

const mostrarNumero = (n: string) => n.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

function resultadoDoCanal(nome: string, c: Canal) {
  if (c.situacao === "enviado") toast.success(`${nome}: aviso de teste enviado.`);
  else if (c.situacao === "desligado") toast.info(`${nome}: desligado, nada foi enviado.`);
  else toast.error(`${nome}: ${c.erro ?? "o aviso não saiu."}`);
}

function AvisosDaEquipe({ avisos, aoSalvar }: { avisos: Avisos; aoSalvar: () => void }) {
  const salvar = useServerFn(salvarAvisosRadar);
  const testar = useServerFn(testarAvisosRadar);
  const [whatsappAtivo, setWhatsappAtivo] = useState(avisos.whatsappAtivo);
  const [emailAtivo, setEmailAtivo] = useState(avisos.emailAtivo);
  const [telefones, setTelefones] = useState(avisos.telefones.map(mostrarNumero).join("\n"));
  const salvos = avisos.telefones.join(",");
  useEffect(() => {
    setWhatsappAtivo(avisos.whatsappAtivo);
    setEmailAtivo(avisos.emailAtivo);
    setTelefones(avisos.telefones.map(mostrarNumero).join("\n"));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recarrega só quando o que está salvo muda
  }, [avisos.whatsappAtivo, avisos.emailAtivo, salvos]);

  const gravar = useMutation({
    mutationFn: () => salvar({ data: { whatsappAtivo, emailAtivo, telefones } }),
    onSuccess: () => {
      toast.success("Avisos salvos.");
      aoSalvar();
    },
    onError: (e) =>
      toast.error(
        /Número inválido|no máximo/.test(e.message)
          ? "Confira os números: use DDD e número, um por linha, no máximo 10."
          : /administrador da Ze Tech/.test(e.message)
            ? e.message
            : "Não foi possível salvar os avisos.",
      ),
  });
  const teste = useMutation({
    mutationFn: () => testar(),
    onSuccess: (r) => {
      resultadoDoCanal("WhatsApp", r.whatsapp);
      resultadoDoCanal("E-mail", r.email);
    },
    onError: (e) =>
      toast.error(
        /administrador da Ze Tech/.test(e.message)
          ? e.message
          : "Não foi possível enviar o aviso de teste.",
      ),
  });

  return (
    <div className="panel mb-5 p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <BellRing className="size-4" /> Avisos à equipe
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Quando o chamado de uma publicação nova é aberto, a equipe recebe o título, o link oficial e
        o número do chamado. Se o chamado não abrir, o aviso sai com o alerta.
      </p>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-2">
            <Switch
              id="aviso-whatsapp"
              checked={whatsappAtivo}
              onCheckedChange={setWhatsappAtivo}
            />
            <Label htmlFor="aviso-whatsapp">Avisar por WhatsApp</Label>
          </div>
          <Label htmlFor="aviso-telefones" className="text-xs text-muted-foreground">
            Números que recebem (com DDD, um por linha)
          </Label>
          <Textarea
            id="aviso-telefones"
            rows={3}
            value={telefones}
            onChange={(e) => setTelefones(e.target.value)}
            placeholder="(16) 90000-0000"
          />
          <p
            className={`text-xs ${avisos.whatsappConectado ? "text-muted-foreground" : "text-destructive"}`}
          >
            {avisos.whatsappConectado
              ? "O aviso sai pelo WhatsApp conectado da empresa da equipe."
              : "O WhatsApp da empresa da equipe não está conectado no sistema. Enquanto não conectar, o aviso por WhatsApp não sai."}
          </p>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-2">
            <Switch id="aviso-email" checked={emailAtivo} onCheckedChange={setEmailAtivo} />
            <Label htmlFor="aviso-email">Avisar por e-mail</Label>
          </div>
          <p className="text-xs text-muted-foreground">
            O e-mail vai para o responsável pelo projeto, no endereço que ele usa para entrar no
            Lovable, como aviso simples enviado pelo Lovable. Para avisar outros endereços da equipe
            é preciso configurar um domínio de e-mail próprio.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => gravar.mutate()} disabled={gravar.isPending}>
          {gravar.isPending ? "Salvando…" : "Salvar avisos"}
        </Button>
        <Button
          variant="outline"
          onClick={() => teste.mutate()}
          disabled={teste.isPending || gravar.isPending}
        >
          <Send className="mr-1 size-4" />
          {teste.isPending ? "Enviando…" : "Enviar aviso de teste"}
        </Button>
      </div>
    </div>
  );
}

function RadarZeTech() {
  const { data: operador, isLoading: carregandoAcesso } = useSaasOperador();
  const [mostrarBase, setMostrarBase] = useState(false);
  const qc = useQueryClient();
  const consultar = useServerFn(consultarRadar);
  const verificar = useServerFn(verificarRadarAgora);
  const abrir = useServerFn(abrirChamadoRadar);
  const dispensar = useServerFn(dispensarRadar);
  const atualizar = () => qc.invalidateQueries({ queryKey: ["ze-tech-radar"] });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["ze-tech-radar", mostrarBase],
    enabled: operador === true,
    queryFn: () => consultar({ data: { mostrarBase } }),
  });

  const rodar = useMutation({
    mutationFn: () => verificar(),
    onSuccess: (r) => {
      const novos = r.fontes.reduce((a, f) => a + f.novos, 0);
      const comErro = r.fontes.filter((f) => f.erro).length;
      toast.success(
        `Verificação concluída: ${novos} publicação(ões) nova(s), ${r.chamadosAbertos} chamado(s) aberto(s).`,
      );
      for (const [nome, c] of [
        ["WhatsApp", r.avisos?.whatsapp],
        ["E-mail", r.avisos?.email],
      ] as const)
        if (c?.situacao === "falha") toast.warning(`Aviso por ${nome} não saiu: ${c.erro ?? ""}`);
      if (comErro > 0) toast.warning(`${comErro} fonte(s) não puderam ser lidas. Veja abaixo.`);
      void atualizar();
    },
    onError: () => toast.error("Não foi possível verificar as fontes agora."),
  });
  const abrirChamado = useMutation({
    mutationFn: (id: string) => abrir({ data: { id } }),
    onSuccess: (r) => {
      if (r.ok) toast.success("Chamado aberto na central.");
      else toast.error(r.erro ?? "Não foi possível abrir o chamado.");
      void atualizar();
    },
    onError: () => toast.error("Não foi possível abrir o chamado."),
  });
  const dispensarItem = useMutation({
    mutationFn: (id: string) => dispensar({ data: { id } }),
    onSuccess: () => void atualizar(),
    onError: () => toast.error("Não foi possível dispensar a publicação."),
  });

  if (carregandoAcesso) {
    return <div className="panel p-6 text-sm text-muted-foreground">Carregando…</div>;
  }
  if (operador !== true) {
    return (
      <EmptyState
        title="Área exclusiva da equipe EZRA."
        description="Entre com um acesso da equipe para ver o radar de legislação."
      />
    );
  }

  const itens = data?.itens ?? [];
  const novidades = itens.filter((i) => i.situacao !== "base");
  const fontesDaUltima =
    data?.ultima && "fontes" in data.ultima.resumo ? data.ultima.resumo.fontes : [];
  const ocupado = abrirChamado.isPending || dispensarItem.isPending;

  return (
    <div>
      <PageHeader
        title="Radar de legislação"
        description="Uma vez por dia o sistema consulta as páginas oficiais do MAPA e da NF-e. Cada publicação nova vira um chamado na central para a equipe técnica avaliar. O radar só avisa: não interpreta a norma nem altera o sistema."
        actions={
          <Button onClick={() => rodar.mutate()} disabled={rodar.isPending}>
            <RefreshCw className={`mr-1 size-4 ${rodar.isPending ? "animate-spin" : ""}`} />
            {rodar.isPending ? "Verificando…" : "Verificar agora"}
          </Button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Publicações novas"
          value={num(novidades.length, 0)}
          icon={Radar}
          tone="accent"
        />
        <StatCard
          label="Chamados abertos"
          value={num(novidades.filter((i) => i.situacao === "chamado_aberto").length, 0)}
        />
        <StatCard
          label="Já existiam na primeira leitura"
          value={num(data?.totalBase ?? 0, 0)}
          hint="Não geram chamado"
        />
      </div>

      <div className="panel mb-5 p-4">
        <h2 className="text-sm font-semibold">Fontes acompanhadas</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {data?.ultima
            ? `Última verificação: ${dateTimeBR(data.ultima.iniciadoEm)} (${data.ultima.origem === "manual" ? "pedida pela equipe" : "automática"})${data.ultima.concluidoEm ? "" : " — não terminou"}.`
            : "Nenhuma verificação registrada ainda."}
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {FONTES_RADAR.map((f) => {
            const r = fontesDaUltima.find((x) => x.id === f.id);
            return (
              <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {f.nome}
                  </a>
                  {r?.erro && <p className="text-xs text-destructive">{r.erro}</p>}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {r ? `${num(r.lidos, 0)} lidas · ${num(r.novos, 0)} novas` : "—"}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {data?.avisos && <AvisosDaEquipe avisos={data.avisos} aoSalvar={() => void atualizar()} />}

      <div className="mb-3 flex items-center gap-2">
        <Switch id="radar-base" checked={mostrarBase} onCheckedChange={setMostrarBase} />
        <Label htmlFor="radar-base">Mostrar também o que já existia na primeira leitura</Label>
      </div>

      {isLoading ? (
        <div className="panel p-6 text-sm text-muted-foreground">Carregando…</div>
      ) : isError ? (
        <EmptyState
          title="Não foi possível consultar o radar."
          description="Tente de novo em instantes."
        />
      ) : itens.length === 0 ? (
        <EmptyState
          title="Nenhuma publicação nova até agora."
          description="Quando o MAPA ou o portal da NF-e publicar algo novo, a publicação aparece aqui com o chamado aberto."
        />
      ) : (
        <div className="panel overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Publicação</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Encontrada em</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {itens.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="max-w-xl">
                    <a
                      href={i.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-1 font-medium underline-offset-4 hover:underline"
                    >
                      <span>{i.titulo}</span>
                      <ExternalLink className="mt-0.5 size-3.5 shrink-0" />
                    </a>
                    {i.resumo && (
                      <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{i.resumo}</p>
                    )}
                    <div className="mt-1">
                      <Badge variant="outline">{ROTULO_AREA[i.area as AreaRadar] ?? i.area}</Badge>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {dateBR(i.publicado_em)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {dateTimeBR(i.created_at)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={i.situacao === "falha" ? "destructive" : "secondary"}>
                      {SITUACOES[i.situacao] ?? i.situacao}
                    </Badge>
                    {i.chamado_numero && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Chamado nº {i.chamado_numero}
                      </p>
                    )}
                    {i.erro && <p className="mt-1 max-w-xs text-xs text-destructive">{i.erro}</p>}
                    {(i.aviso_whatsapp_em || i.aviso_email_em) && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Avisado por{" "}
                        {[i.aviso_whatsapp_em && "WhatsApp", i.aviso_email_em && "e-mail"]
                          .filter(Boolean)
                          .join(" e ")}
                      </p>
                    )}
                    {i.aviso_erro && !(i.aviso_whatsapp_em && i.aviso_email_em) && (
                      <p className="mt-1 max-w-xs text-xs text-destructive">
                        Aviso: {i.aviso_erro}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {i.situacao !== "chamado_aberto" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={ocupado}
                        onClick={() => abrirChamado.mutate(i.id)}
                      >
                        <Ticket className="mr-1 size-4" /> Abrir chamado
                      </Button>
                    )}
                    {(i.situacao === "pendente" || i.situacao === "falha") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={ocupado}
                        onClick={() => dispensarItem.mutate(i.id)}
                      >
                        <EyeOff className="mr-1 size-4" /> Dispensar
                      </Button>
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
