import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, EmptyState } from "@/components/app/PageHeader";
import { ModuloBloqueado } from "@/components/app/ModuloCnae";
import { RacaCadastroDialog } from "@/components/app/RacaCadastroDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRacas } from "@/hooks/useRacas";
import { useSessionData } from "@/hooks/useSessionData";
import { useModulosCnae } from "@/lib/cnae";
import { ESPECIES, rotulo } from "@/lib/pet";
import { normalizarBuscaRaca, podeCadastrarRaca } from "@/lib/pet-racas";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/pet-racas")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Raças — ERP Ze Tech" },
      { name: "description", content: "Cadastro de raças por espécie da clínica e do pet shop." },
      { property: "og:title", content: "Raças — ERP Ze Tech" },
      {
        property: "og:description",
        content: "Raças cadastradas para animais, atendimentos e preços da empresa.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RacasModulo,
});

function RacasModulo() {
  const modulos = useModulosCnae();
  if (modulos.carregando) return <div className="panel h-40 animate-pulse" />;
  if (!modulos.petShopOuClinica) return <ModuloBloqueado modulo="petshop" />;
  return <Racas />;
}

function Racas() {
  const [busca, setBusca] = useState("");
  const [especie, setEspecie] = useState("todas");
  const [situacao, setSituacao] = useState("ativas");
  const [cadastro, setCadastro] = useState(false);
  const { data: session } = useSessionData();
  const { data: racas = [], isLoading, error, refetch } = useRacas();
  const qc = useQueryClient();
  const gestao = (session?.roles ?? []).some((r) => ["administrador", "gestor"].includes(r));
  const alterar = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { error } = await supabase.rpc("pet_raca_situacao", { p_id: id, p_ativo: ativo });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["pet-racas"] });
      toast.success("Situação atualizada.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const lista = racas.filter(
    (r) =>
      (especie === "todas" || r.especie === especie) &&
      (situacao === "todas" || r.ativo === (situacao === "ativas")) &&
      normalizarBuscaRaca(r.nome).includes(normalizarBuscaRaca(busca)),
  );
  return (
    <div>
      <PageHeader
        title="Raças"
        actions={
          podeCadastrarRaca(session?.roles ?? []) ? (
            <Button onClick={() => setCadastro(true)}>
              <Plus className="size-4" />
              Nova raça
            </Button>
          ) : undefined
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
        <Input
          aria-label="Buscar raça"
          placeholder="Buscar raça…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <Select value={especie} onValueChange={setEspecie}>
          <SelectTrigger aria-label="Filtrar espécie">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as espécies</SelectItem>
            {ESPECIES.map((e) => (
              <SelectItem key={e.value} value={e.value}>
                {e.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={situacao} onValueChange={setSituacao}>
          <SelectTrigger aria-label="Filtrar situação">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ativas">Ativas</SelectItem>
            <SelectItem value="inativas">Inativas</SelectItem>
            <SelectItem value="todas">Todas as situações</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {error ? (
        <div role="alert" className="text-destructive">
          Não foi possível carregar as raças.{" "}
          <Button variant="outline" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : isLoading ? (
        <div className="panel h-40 animate-pulse" />
      ) : lista.length === 0 ? (
        <EmptyState title="Nenhuma raça encontrada" />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Raça</TableHead>
                <TableHead>Espécie</TableHead>
                <TableHead>Situação</TableHead>
                {gestao && <TableHead className="text-right">Ativa</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.nome}</TableCell>
                  <TableCell>{rotulo(ESPECIES, r.especie)}</TableCell>
                  <TableCell>
                    <Badge variant={r.ativo ? "secondary" : "outline"}>
                      {r.ativo ? "Ativa" : "Inativa"}
                    </Badge>
                  </TableCell>
                  {gestao && (
                    <TableCell className="text-right">
                      <Switch
                        aria-label={`Raça ${r.nome} ativa`}
                        checked={r.ativo}
                        disabled={alterar.isPending}
                        onCheckedChange={(ativo) => alterar.mutate({ id: r.id, ativo })}
                      />
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {cadastro && (
        <RacaCadastroDialog
          especieInicial={especie === "todas" ? "cao" : especie}
          onFechar={() => setCadastro(false)}
          onSalva={() => {
            setCadastro(false);
            setBusca("");
            setSituacao("ativas");
          }}
        />
      )}
    </div>
  );
}
