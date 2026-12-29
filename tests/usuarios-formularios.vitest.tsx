import React from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const servidor = vi.hoisted(() => ({
  criarUsuario: vi.fn(),
  atualizarUsuario: vi.fn(),
  redefinirSenhaUsuario: vi.fn(),
}));
const caixa = vi.hoisted(
  () =>
    ({ children }: { children?: unknown }) =>
      children as never,
);

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (tabela: string) => {
      const linhas =
        tabela === "profiles"
          ? [{ id: "u1", nome: "Ana", usuario: "ana", ativo: true }]
          : [{ user_id: "u1", role: "vendedor" }];
      const q: unknown = new Proxy(
        {},
        {
          get: (_, nome) =>
            nome === "then"
              ? (ok: (r: unknown) => unknown) => ok({ data: linhas, error: null })
              : () => q,
        },
      );
      return q;
    },
  },
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (f: unknown) => f }));
vi.mock("@/lib/usuario-admin.functions", () => ({ PERFIS: ["vendedor"], ...servidor }));
vi.mock("@/hooks/useSessionData", () => ({
  useSessionData: () => ({ data: { roles: ["administrador"], filiais: [], profile: {} } }),
}));
vi.mock("@/components/app/ContadorAcessos", () => ({ ContadorAcessos: () => null }));
vi.mock("@/components/ui/tabs", () => ({
  Tabs: caixa,
  TabsList: caixa,
  TabsTrigger: caixa,
  TabsContent: caixa,
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? children : null,
  DialogContent: caixa,
  DialogFooter: caixa,
  DialogHeader: caixa,
  DialogTitle: caixa,
}));
vi.mock("@/components/ui/select", () => ({
  Select: () => null,
  SelectContent: caixa,
  SelectItem: caixa,
  SelectTrigger: caixa,
  SelectValue: caixa,
}));
vi.mock("@/components/ui/checkbox", () => ({
  Checkbox: (p: { checked: boolean; onCheckedChange: () => void }) => (
    <input type="checkbox" checked={p.checked} onChange={p.onCheckedChange} />
  ),
}));
vi.mock("@/components/ui/switch", () => ({ Switch: () => null }));
vi.mock("@/components/ui/avatar", () => ({ Avatar: caixa, AvatarFallback: caixa }));

import { Route } from "../src/routes/_authenticated/usuarios";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const Usuarios = (Route as unknown as { options: { component: React.FC } }).options.component;

const esperar = () => act(() => new Promise<void>((ok) => setTimeout(ok, 20)));

async function montar() {
  let r!: ReactTestRenderer;
  await act(async () => {
    r = create(
      <QueryClientProvider client={new QueryClient()}>
        <Usuarios />
      </QueryClientProvider>,
    );
  });
  await esperar();
  const texto = () => JSON.stringify(r.toJSON());
  const campo = (id: string) => r.root.find((n) => n.type === "input" && n.props.id === id);
  const botao = (filtro: (b: ReactTestInstance) => boolean) =>
    r.root.findAllByType("button").find(filtro)!;
  const clicar = (b: ReactTestInstance) => act(async () => b.props.onClick());
  const digitar = (id: string, value: string) =>
    act(async () => campo(id).props.onChange({ target: { value } }));
  // é o que a tecla Enter em qualquer campo dispara
  const enviar = async () => {
    await act(async () => r.root.findByType("form").props.onSubmit({ preventDefault: () => {} }));
    await esperar();
  };
  return { texto, campo, botao, clicar, digitar, enviar, raiz: r.root };
}

beforeEach(() => {
  for (const f of Object.values(servidor)) f.mockReset().mockResolvedValue({ ok: true });
});

describe("formulários de usuário", () => {
  it("cadastro: Enter com campos vazios mostra os erros junto deles e não envia", async () => {
    const t = await montar();
    await t.clicar(t.botao((b) => b.children.includes(" Novo usuário")));
    expect(t.texto()).not.toContain("Informe o nome");
    await t.enviar();
    expect(servidor.criarUsuario).not.toHaveBeenCalled();
    expect(t.texto()).toContain("Informe o nome");
    expect(t.campo("n-nome").props["aria-invalid"]).toBe(true);
    expect(t.campo("n-nome").props["aria-describedby"]).toBe("n-nome-erro");
    expect(t.campo("n-nome").props["aria-required"]).toBe(true);
    expect(t.campo("n-email").props["aria-required"]).toBeUndefined();
  });

  it("cadastro: preenchido, Enter envia; o erro do servidor aparece no diálogo", async () => {
    servidor.criarUsuario.mockRejectedValue(new Error("Já existe um usuário com esse nome"));
    const t = await montar();
    await t.clicar(t.botao((b) => b.children.includes(" Novo usuário")));
    await t.digitar("n-nome", "Bia Lima");
    await t.digitar("n-usuario", "bia.lima");
    await t.digitar("n-senha", "12345678");
    expect(t.botao((b) => b.children.includes("Cadastrar usuário")).props.type).toBe("submit");
    await t.enviar();
    expect(servidor.criarUsuario).toHaveBeenCalledTimes(1);
    expect(t.texto()).toContain("Já existe um usuário com esse nome");
  });

  it("edição: Enter salva; nome apagado é recusado com aviso no campo", async () => {
    const t = await montar();
    await t.clicar(t.botao((b) => b.props["aria-label"] === "Editar Ana"));
    await t.digitar("e-nome", "");
    await t.enviar();
    expect(servidor.atualizarUsuario).not.toHaveBeenCalled();
    expect(t.campo("e-nome").props["aria-invalid"]).toBe(true);
    await t.digitar("e-nome", "Ana Souza");
    await t.enviar();
    expect(servidor.atualizarUsuario).toHaveBeenCalledTimes(1);
  });

  it("senha: curta mostra o erro; válida, Enter redefine", async () => {
    const t = await montar();
    await t.clicar(t.botao((b) => b.props["aria-label"] === "Redefinir senha de Ana"));
    await t.digitar("s-nova", "123");
    await t.enviar();
    expect(servidor.redefinirSenhaUsuario).not.toHaveBeenCalled();
    expect(t.campo("s-nova").props["aria-invalid"]).toBe(true);
    await t.digitar("s-nova", "12345678");
    await t.enviar();
    expect(servidor.redefinirSenhaUsuario).toHaveBeenCalledTimes(1);
  });
});
