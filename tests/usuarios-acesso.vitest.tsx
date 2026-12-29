import { readFileSync } from "node:fs";
import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const estado = vi.hoisted(() => ({ roles: [] as string[], consultas: [] as string[] }));
const caixa = vi.hoisted(
  () =>
    ({ children }: { children?: unknown }) =>
      children as never,
);

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (tabela: string) => {
      estado.consultas.push(tabela);
      const q: unknown = new Proxy(
        {},
        {
          get: (_, nome) =>
            nome === "then"
              ? (ok: (r: unknown) => unknown) => ok({ data: [], error: null })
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
vi.mock("@/lib/usuario-admin.functions", () => ({
  PERFIS: ["administrador"],
  criarUsuario: vi.fn(),
  atualizarUsuario: vi.fn(),
  redefinirSenhaUsuario: vi.fn(),
}));
vi.mock("@/hooks/useSessionData", () => ({
  useSessionData: () => ({ data: { roles: estado.roles, filiais: [], profile: {} } }),
}));
vi.mock("@/components/app/ContadorAcessos", () => ({ ContadorAcessos: () => null }));
vi.mock("@/components/ui/tabs", () => ({
  Tabs: caixa,
  TabsList: caixa,
  TabsTrigger: caixa,
  TabsContent: caixa,
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: () => null,
  DialogContent: caixa,
  DialogFooter: caixa,
  DialogHeader: caixa,
  DialogTitle: caixa,
}));

import { Route } from "../src/routes/_authenticated/usuarios";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const Usuarios = (Route as unknown as { options: { component: React.FC } }).options.component;

async function abrirCom(roles: string[]) {
  estado.roles = roles;
  let r!: ReactTestRenderer;
  await act(async () => {
    r = create(
      <QueryClientProvider client={new QueryClient()}>
        <Usuarios />
      </QueryClientProvider>,
    );
  });
  await act(() => new Promise<void>((ok) => setTimeout(ok, 20)));
  return JSON.stringify(r.toJSON());
}

beforeEach(() => {
  estado.consultas = [];
});

describe("quem abre a tela Usuários e perfis", () => {
  it.each(["administrador", "gestor"])("%s vê a tela", async (perfil) => {
    const texto = await abrirCom([perfil]);
    expect(texto).not.toContain("Acesso restrito");
    expect(estado.consultas).toContain("profiles");
  });

  it.each(["vendedor", "caixa", "financeiro"])(
    "%s recebe acesso restrito e nada é consultado",
    async (perfil) => {
      const texto = await abrirCom([perfil]);
      expect(texto).toContain("Acesso restrito");
      expect(texto).not.toContain("Permissões");
      expect(estado.consultas).toEqual([]);
    },
  );

  it("não há aba de permissões: a matriz não controlava o acesso", async () => {
    const texto = await abrirCom(["administrador"]);
    expect(texto).not.toContain("Permissões");
    expect(texto).not.toContain("Nove perfis");
    expect(estado.consultas).not.toContain("role_permissoes");
  });

  it("o menu usa a mesma regra da tela", () => {
    const shell = readFileSync(
      new URL("../src/components/app/AppShell.tsx", import.meta.url),
      "utf8",
    );
    expect(shell).toMatch(/i\.to === "\/usuarios"\) return podeAbrirUsuarios\(data\?\.roles\)/);
  });
});
