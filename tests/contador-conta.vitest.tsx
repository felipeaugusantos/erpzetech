import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const servidor = vi.hoisted(() => ({
  criarContador: vi.fn(),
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
    rpc: async () => ({ data: [], error: null }),
    from: (tabela: string) => {
      const linhas =
        tabela === "profiles"
          ? [{ id: "u1", nome: "Carla", usuario: "carla", ativo: true }]
          : tabela === "user_roles"
            ? [{ user_id: "u1", role: "contador" }]
            : tabela === "empresas"
              ? [{ id: "e1", razao_social: "Loja Um", ativo: true }]
              : [];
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
  Select: ({ children, onValueChange }: { children: React.ReactNode; onValueChange?: unknown }) => (
    <select-falso onValueChange={onValueChange}>{children}</select-falso>
  ),
  SelectContent: caixa,
  SelectItem: caixa,
  SelectTrigger: caixa,
  SelectValue: () => null,
}));
vi.mock("@/components/ui/checkbox", () => ({ Checkbox: () => null }));
vi.mock("@/components/ui/switch", () => ({ Switch: () => null }));
vi.mock("@/components/ui/avatar", () => ({ Avatar: caixa, AvatarFallback: caixa }));

import { Route } from "../src/routes/_authenticated/usuarios";
import { ContadorAcessos } from "../src/components/app/ContadorAcessos";

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- elemento de mentira do teste
  namespace JSX {
    interface IntrinsicElements {
      "select-falso": { children?: React.ReactNode; onValueChange?: unknown };
    }
  }
}

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const Usuarios = (Route as unknown as { options: { component: React.FC } }).options.component;
const esperar = () => act(() => new Promise<void>((ok) => setTimeout(ok, 20)));

async function montar(tela: React.ReactElement) {
  let r!: ReactTestRenderer;
  await act(async () => {
    r = create(<QueryClientProvider client={new QueryClient()}>{tela}</QueryClientProvider>);
  });
  await esperar();
  return r.root;
}

beforeEach(() => {
  for (const f of Object.values(servidor)) f.mockReset().mockResolvedValue({ ok: true });
});

describe("conta do contador na tela", () => {
  it("a aba Contador cria a conta já liberada para a empresa", async () => {
    const raiz = await montar(<ContadorAcessos />);
    expect(JSON.stringify(raiz.findAllByType("p").map((p) => p.children))).not.toContain(
      "sem marcar nenhum perfil",
    );
    const botao = raiz
      .findAllByType("button")
      .find((b) => b.children.includes("Nova conta de contador"))!;
    await act(async () => botao.props.onClick());
    const digitar = (id: string, value: string) =>
      act(async () =>
        raiz
          .find((n) => n.type === "input" && n.props.id === id)
          .props.onChange({ target: { value } }),
      );
    await digitar("c-nome", "Carla Contábil");
    await digitar("c-usuario", "carla");
    await digitar("c-senha", "12345678");
    await act(async () => raiz.findByType("form").props.onSubmit({ preventDefault: () => {} }));
    await esperar();
    expect(servidor.criarContador).toHaveBeenCalledWith({
      data: {
        nome: "Carla Contábil",
        usuario: "carla",
        email: "",
        senha: "12345678",
        empresaId: "e1",
        editaTributos: false,
      },
    });
  });

  it("editar um contador não oferece perfis nem filial, e salva mantendo o perfil", async () => {
    const raiz = await montar(<Usuarios />);
    const editar = raiz.find(
      (n) => n.type === "button" && n.props["aria-label"] === "Editar Carla",
    );
    await act(async () => editar.props.onClick());
    expect(raiz.findAll((n) => n.props.id === "e-perfis")).toHaveLength(0);
    const form = raiz.find(
      (n) => n.type === "form" && n.findAll((c) => c.props.id === "e-nome").length > 0,
    );
    await act(async () => form.props.onSubmit({ preventDefault: () => {} }));
    await esperar();
    expect(servidor.atualizarUsuario.mock.calls[0]![0].data.perfis).toEqual(["contador"]);
  });
});
