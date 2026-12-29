import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const banco = vi.hoisted(() => ({ falhas: new Set<string>() }));
const caixa = vi.hoisted(
  () =>
    ({ children }: { children?: unknown }) =>
      children as never,
);

vi.mock("@/integrations/supabase/client", () => {
  // qualquer encadeamento (select, eq, order…) devolve a própria consulta; a resposta depende só da tabela
  const consulta = (tabela: string): unknown => {
    const q: unknown = new Proxy(
      {},
      {
        get: (_, nome) =>
          nome === "then"
            ? (ok: (r: unknown) => unknown) =>
                ok(
                  banco.falhas.has(tabela)
                    ? { data: null, count: null, error: { message: "falhou" } }
                    : { data: [], count: 0, error: null },
                )
            : () => q,
      },
    );
    return q;
  };
  return { supabase: { from: consulta, rpc: consulta } };
});
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (f: unknown) => f }));
vi.mock("@/lib/usuario-admin.functions", () => ({
  PERFIS: ["administrador"],
  criarUsuario: vi.fn(),
  atualizarUsuario: vi.fn(),
  redefinirSenhaUsuario: vi.fn(),
}));
vi.mock("@/hooks/useSessionData", () => ({
  useSessionData: () => ({
    data: { roles: ["administrador"], empresa: {}, filiais: [], profile: {} },
  }),
}));
vi.mock("@/lib/cnae", () => ({ useModulosCnae: () => ({ carregando: false, clinica: false }) }));
vi.mock("@/lib/ramo-clinica", () => ({ ehEmpresaPet: () => false }));
vi.mock("@/lib/dashboard-personalizado-dados", () => ({
  useDashboardPersonalizado: () => ({ data: null }),
}));
vi.mock("@/components/app/PersonalizarDashboardDialog", () => ({
  PersonalizarDashboardDialog: () => null,
}));
vi.mock("@/components/app/ContadorAcessos", () => ({ ContadorAcessos: () => null }));
vi.mock("recharts", () => {
  const nada = () => null;
  return Object.fromEntries(
    [
      "Bar",
      "BarChart",
      "CartesianGrid",
      "Cell",
      "Legend",
      "Line",
      "LineChart",
      "Pie",
      "PieChart",
      "ResponsiveContainer",
      "Tooltip",
      "XAxis",
      "YAxis",
    ].map((n) => [n, nada]),
  );
});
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

import { DashboardPet } from "../src/components/app/DashboardPet";
import { Route as RotaDashboard } from "../src/routes/_authenticated/dashboard";
import { Route as RotaUsuarios } from "../src/routes/_authenticated/usuarios";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
Object.assign(globalThis, {
  window: {
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    localStorage: { getItem: () => null, setItem: () => {} },
  },
});

const Dashboard = (RotaDashboard as unknown as { options: { component: React.FC } }).options
  .component;
const Usuarios = (RotaUsuarios as unknown as { options: { component: React.FC } }).options
  .component;

const esperar = () => act(() => new Promise<void>((ok) => setTimeout(ok, 20)));

async function montar(tela: React.ReactElement) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let r!: ReactTestRenderer;
  await act(async () => {
    r = create(<QueryClientProvider client={cliente}>{tela}</QueryClientProvider>);
  });
  await esperar();
  const texto = () => JSON.stringify(r.toJSON());
  const tentarDeNovo = async () => {
    const botao = r.root
      .findAllByType("button")
      .find((b) => b.children.includes("Tentar de novo"))!;
    await act(async () => {
      botao.props.onClick();
    });
    await esperar();
  };
  return { texto, tentarDeNovo, cliente, raiz: r.root };
}

const ERRO = "Não foi possível carregar";

beforeEach(() => banco.falhas.clear());

describe("falha de consulta não vira tela zerada", () => {
  it("dashboard de vendas", async () => {
    banco.falhas.add("contas_receber");
    const t = await montar(<Dashboard />);
    expect(t.texto()).toContain(ERRO);
    expect(t.texto()).not.toContain("Tudo em dia");
    banco.falhas.clear();
    await t.tentarDeNovo();
    expect(t.texto()).not.toContain(ERRO);
    expect(t.texto()).toContain("Tudo em dia");
  });

  it("pendências fiscais", async () => {
    banco.falhas.add("nfe_pedidos");
    const t = await montar(<Dashboard />);
    expect(t.texto()).toContain(ERRO);
    expect(t.texto()).not.toContain("Todos os pedidos têm nota");
    banco.falhas.clear();
    await t.tentarDeNovo();
    expect(t.texto()).toContain("Todos os pedidos têm nota");
  });

  it("dashboard da clínica e pet shop", async () => {
    banco.falhas.add("contas_pagar");
    const t = await montar(<DashboardPet clinica={false} />);
    expect(t.texto()).toContain(ERRO);
    expect(t.texto()).not.toContain("A pagar em aberto");
    banco.falhas.clear();
    await t.tentarDeNovo();
    expect(t.texto()).toContain("A pagar em aberto");
  });

  it("usuários e perfis", async () => {
    banco.falhas.add("user_roles");
    const t = await montar(<Usuarios />);
    expect(t.texto()).toContain(ERRO);
    expect(t.texto()).not.toContain("Nenhum usuário encontrado");
    banco.falhas.clear();
    await t.tentarDeNovo();
    expect(t.texto()).toContain("Nenhum usuário encontrado");
  });

  it("falha ao atualizar mantém o que já estava na tela e avisa", async () => {
    const t = await montar(<Usuarios />);
    banco.falhas.add("profiles");
    await act(() => t.cliente.refetchQueries());
    await esperar();
    expect(t.texto()).toContain("Nenhum usuário encontrado");
    expect(t.texto()).toContain("Não foi possível atualizar");
  });
});

describe("datas do período no painel da clínica e pet shop", () => {
  it("cada campo tem o seu rótulo ligado, para o leitor de tela dizer qual é qual", async () => {
    const { raiz } = await montar(<DashboardPet clinica={false} />);
    for (const rotulo of ["De", "Até"]) {
      const label = raiz.findAllByType("label").find((l) => l.children.includes(rotulo))!;
      const campo = raiz
        .findAllByType("input")
        .find((i) => i.props.id !== undefined && i.props.id === label.props.htmlFor);
      expect(campo?.props.type, rotulo).toBe("date");
    }
  });
});
