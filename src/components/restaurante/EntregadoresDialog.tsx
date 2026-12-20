import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEntregadores } from "@/hooks/useEntregadores";
import { saldoAcerto, type Entregador, type LinhaAcerto } from "@/lib/entregadores";
import { brl } from "@/lib/format";
import { CHAVE_REST, rpcRestaurante, tabela } from "@/lib/restaurante-dados";

const numero = (v: string) => Number(v.replace(",", ".")) || 0;
const hojeSP = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

/** Cadastro dos entregadores (diária + valor por entrega) e acerto do dia. */
export function EntregadoresDialog({ roles, onFechar }: { roles: string[]; onFechar: () => void }) {
  const gestao = roles.some((r) => r === "administrador" || r === "gestor");
  const acerto = gestao || roles.includes("caixa");
  return (
    <Dialog open onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Entregadores</DialogTitle>
          <DialogDescription>
            Diária fixa e valor por entrega de cada motoqueiro, e o acerto das entregas do dia.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue={acerto ? "acerto" : "cadastro"}>
          <TabsList>
            {acerto && <TabsTrigger value="acerto">Acerto do dia</TabsTrigger>}
            <TabsTrigger value="cadastro">Cadastro</TabsTrigger>
          </TabsList>
          {acerto && (
            <TabsContent value="acerto">
              <Acerto />
            </TabsContent>
          )}
          <TabsContent value="cadastro">
            <Cadastro gestao={gestao} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function Acerto() {
  const [data, setData] = useState(hojeSP());
  const {
    data: linhas = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: [CHAVE_REST, "entregadores-acerto", data],
    queryFn: () =>
      rpcRestaurante<LinhaAcerto[]>("restaurante_entregadores_acerto", { p_data: data }),
  });
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2">
        <div>
          <Label htmlFor="acerto-data">Dia</Label>
          <Input
            id="acerto-data"
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
          />
        </div>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}
      {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
      {!isLoading && linhas.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhuma entrega concluída por entregador cadastrado neste dia.
        </p>
      )}
      {linhas.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-1">Entregador</th>
                <th className="py-1 text-right">Entregas</th>
                <th className="py-1 text-right">Corridas</th>
                <th className="py-1 text-right">Diária</th>
                <th className="py-1 text-right">A receber</th>
                <th className="py-1 text-right">Dinheiro com ele</th>
                <th className="py-1 text-right">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => {
                const saldo = saldoAcerto(l);
                return (
                  <tr key={l.entregador_id} className="border-t">
                    <td className="py-1.5 font-medium">{l.nome}</td>
                    <td className="py-1.5 text-right">{l.entregas}</td>
                    <td className="py-1.5 text-right">{brl(Number(l.repasse_entregas))}</td>
                    <td className="py-1.5 text-right">{brl(Number(l.diaria))}</td>
                    <td className="py-1.5 text-right">{brl(Number(l.total_a_pagar))}</td>
                    <td className="py-1.5 text-right">{brl(Number(l.dinheiro_recebido))}</td>
                    <td className="py-1.5 text-right font-semibold">
                      {saldo >= 0 ? `Pagar ${brl(saldo)}` : `Devolver ${brl(-saldo)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Contam só as entregas concluídas no dia. A diária entra para quem fez ao menos uma entrega.
        "Dinheiro com ele" soma os pedidos pagos em dinheiro na entrega; confira com o caixa.
      </p>
    </div>
  );
}

function Cadastro({ gestao }: { gestao: boolean }) {
  const qc = useQueryClient();
  const { data: lista = [] } = useEntregadores(true);
  const [edit, setEdit] = useState<Partial<Entregador> | null>(null);

  const salvar = useMutation({
    mutationFn: async (e: Partial<Entregador>) => {
      const dados = {
        nome: (e.nome ?? "").trim(),
        telefone: e.telefone?.trim() || null,
        diaria: Number(e.diaria ?? 0),
        taxa_por_entrega: Number(e.taxa_por_entrega ?? 0),
        ativo: e.ativo ?? true,
      };
      const r = e.id
        ? await tabela("restaurante_entregadores")
            .update(dados as never)
            .eq("id", e.id)
        : await tabela("restaurante_entregadores").insert(dados as never);
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: () => {
      toast.success("Entregador salvo");
      setEdit(null);
      void qc.invalidateQueries({ queryKey: [CHAVE_REST, "entregadores"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-3">
      {gestao && !edit && (
        <Button size="sm" onClick={() => setEdit({ ativo: true, diaria: 0, taxa_por_entrega: 0 })}>
          Novo entregador
        </Button>
      )}
      {edit && (
        <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="ent-nome">Nome</Label>
            <Input
              id="ent-nome"
              value={edit.nome ?? ""}
              maxLength={80}
              onChange={(e) => setEdit({ ...edit, nome: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="ent-fone">Telefone</Label>
            <Input
              id="ent-fone"
              value={edit.telefone ?? ""}
              onChange={(e) => setEdit({ ...edit, telefone: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="ent-diaria">Diária fixa (R$)</Label>
            <Input
              id="ent-diaria"
              inputMode="decimal"
              defaultValue={String(edit.diaria ?? 0).replace(".", ",")}
              onChange={(e) => setEdit({ ...edit, diaria: numero(e.target.value) })}
            />
          </div>
          <div>
            <Label htmlFor="ent-taxa">Valor por entrega (R$)</Label>
            <Input
              id="ent-taxa"
              inputMode="decimal"
              defaultValue={String(edit.taxa_por_entrega ?? 0).replace(".", ",")}
              onChange={(e) => setEdit({ ...edit, taxa_por_entrega: numero(e.target.value) })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={edit.ativo ?? true}
              onChange={(e) => setEdit({ ...edit, ativo: e.target.checked })}
            />
            Ativo
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="outline" size="sm" onClick={() => setEdit(null)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={(edit.nome ?? "").trim().length < 2 || salvar.isPending}
              onClick={() => salvar.mutate(edit)}
            >
              Salvar
            </Button>
          </div>
        </div>
      )}
      {lista.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum entregador cadastrado.</p>
      ) : (
        <ul className="divide-y rounded-lg border text-sm">
          {lista.map((e) => (
            <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-2">
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {e.nome}{" "}
                  {!e.ativo && <span className="text-xs text-muted-foreground">(inativo)</span>}
                </span>
                <span className="block text-xs text-muted-foreground">
                  Diária {brl(Number(e.diaria))} · por entrega {brl(Number(e.taxa_por_entrega))}
                </span>
              </span>
              {gestao && (
                <Button size="sm" variant="outline" onClick={() => setEdit(e)}>
                  Editar
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
