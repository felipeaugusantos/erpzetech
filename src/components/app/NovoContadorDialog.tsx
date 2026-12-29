import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { aria } from "@/lib/aria-campo";
import { criarContador } from "@/lib/usuario-admin.functions";
import { errosDoFormulario, type ErrosUsuario } from "@/lib/usuario-validacao";
import { ErroDoCampo, Obrigatorio } from "@/components/app/ErroDoCampo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CAMPOS = [
  { campo: "nome", rotulo: "Nome", obrigatorio: true },
  { campo: "usuario", rotulo: "Usuário de acesso", obrigatorio: true },
  { campo: "email", rotulo: "E-mail de contato (opcional)", obrigatorio: false },
  { campo: "senha", rotulo: "Senha provisória", obrigatorio: true },
] as const;

const VAZIO = { nome: "", usuario: "", email: "", senha: "" };

/** Cadastro da conta própria do contador: nasce sem perfil operacional e já ligada à empresa escolhida. */
export function NovoContadorDialog({
  empresas,
  aoFechar,
  aoCriar,
}: {
  empresas: { id: string; razao_social: string | null; nome_fantasia: string | null }[];
  aoFechar: () => void;
  aoCriar: () => void;
}) {
  const fnCriar = useServerFn(criarContador);
  const [form, setForm] = useState(VAZIO);
  const [empresaId, setEmpresaId] = useState("");
  const [edita, setEdita] = useState(false);
  const [tentou, setTentou] = useState(false);

  const umaEmpresa = empresas.length === 1;
  // com uma empresa só não há o que escolher
  const empresa = empresaId || (umaEmpresa ? empresas[0]!.id : "");
  const conferir = () => errosDoFormulario({ ...form, perfis: ["contador"] }, { novo: true });
  const erros: ErrosUsuario = tentou ? conferir() : {};
  const erroEmpresa = tentou && !empresa ? "Escolha a empresa" : undefined;

  const criar = useMutation({
    mutationFn: () =>
      fnCriar({ data: { ...form, empresaId: empresa, editaTributos: edita && umaEmpresa } }),
    onSuccess: () => {
      toast.success("Conta do contador criada e liberada");
      aoCriar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (criar.isPending) return;
    setTentou(true);
    if (Object.keys(conferir()).length > 0 || !empresa) return;
    criar.mutate();
  };

  return (
    <Dialog open onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova conta de contador</DialogTitle>
        </DialogHeader>
        <form className="grid gap-4" noValidate onSubmit={enviar}>
          {CAMPOS.map(({ campo, rotulo, obrigatorio }) => (
            <div key={campo}>
              <Label htmlFor={`c-${campo}`}>
                {rotulo}
                {obrigatorio && <Obrigatorio />}
              </Label>
              <Input
                id={`c-${campo}`}
                {...aria(`c-${campo}`, erros[campo], obrigatorio)}
                value={form[campo]}
                onChange={(e) => setForm({ ...form, [campo]: e.target.value })}
              />
              <ErroDoCampo id={`c-${campo}`} erro={erros[campo]} />
            </div>
          ))}
          <div>
            <Label>
              Empresa autorizada (XMLs)
              <Obrigatorio />
            </Label>
            <Select value={empresa} onValueChange={setEmpresaId}>
              <SelectTrigger
                aria-label="Empresa autorizada"
                {...aria("c-empresa", erroEmpresa, true)}
              >
                <SelectValue placeholder="Escolha a empresa" />
              </SelectTrigger>
              <SelectContent>
                {empresas.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.nome_fantasia || e.razao_social}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ErroDoCampo id="c-empresa" erro={erroEmpresa} />
          </div>
          {umaEmpresa && (
            <div className="flex items-start gap-2">
              <Checkbox
                id="c-edita-tributos"
                checked={edita}
                onCheckedChange={(v) => setEdita(v === true)}
              />
              <Label htmlFor="c-edita-tributos">Permitir alterar a parte tributária da conta</Label>
            </div>
          )}
          {criar.error && (
            <p role="alert" className="text-sm text-destructive">
              {criar.error.message}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={criar.isPending}>
              Criar e liberar acesso
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
