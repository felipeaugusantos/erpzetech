import React from "react";
import { act, create } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, expect, it, vi } from "vitest";
import { Button } from "../src/components/ui/button";
import type { AnexoClinico } from "../src/lib/anexos";

const rpc = vi.hoisted(() =>
  vi.fn(async (nome: string) => ({
    data: nome === "clinica_exames_do_pet" ? { exames: [] } : [],
    error: null,
  })),
);
const createSignedUrl = vi.hoisted(() =>
  vi.fn(async () => ({ data: { signedUrl: "https://example.com/arquivo.pdf" }, error: null })),
);
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc, storage: { from: () => ({ createSignedUrl }) } },
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
import { AvisoExamesConsulta } from "../src/components/app/AvisoExamesConsulta";
import { ExamesProntuario } from "../src/components/app/ExamesProntuario";
import { AnexosClinicos } from "../src/components/app/AnexosClinicos";
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

beforeEach(() => vi.clearAllMocks());

it("lê somente os anexos da consulta e relê quando o envio invalida sua chave", async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let tela: ReturnType<typeof create> | undefined;
  await act(async () => {
    tela = create(
      <QueryClientProvider client={qc}>
        <AvisoExamesConsulta
          atendimentoId="consulta-18"
          petId="pet"
          dia="2026-11-18"
          consultasNoDia={1}
        />
      </QueryClientProvider>,
    );
    await new Promise((r) => setTimeout(r, 30));
  });
  expect(rpc).toHaveBeenCalledWith("clinica_anexos", {
    p_atendimento_id: "consulta-18",
  });
  await act(async () => {
    await qc.invalidateQueries({ queryKey: ["clinica-anexos", "consulta-18"] });
  });
  expect(rpc).toHaveBeenCalledTimes(3);
  await act(async () => tela?.unmount());
  qc.clear();
});

it("abre o arquivo ativo da consulta mesmo sem exames com resultados, sem oferecer o cancelado", async () => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  const arquivo: AnexoClinico = {
    id: "arquivo-ativo",
    categoria: "imagem",
    descricao: "Ultrassom",
    nome_arquivo: "ultrassom.pdf",
    mime: "application/pdf",
    tamanho: 1024,
    situacao: "ativo",
    created_at: "2026-12-03T11:13:00Z",
    veterinario: "Vet",
    crmv: "1",
    crmv_uf: "SP",
    cancelado_em: null,
    cancelado_motivo: null,
    pode_cancelar: true,
  };
  qc.setQueryData(["clinica-exames-pet", "pet"], { exames: [] });
  qc.setQueryData(
    ["clinica-anexos", "consulta-01"],
    [arquivo, { ...arquivo, id: "arquivo-cancelado", situacao: "cancelado" }],
  );
  const janela = { location: { href: "about:blank" }, close: vi.fn() };
  vi.stubGlobal("window", { open: vi.fn(() => janela) });
  rpc.mockResolvedValueOnce({ data: { caminho: "privado/ultrassom.pdf" } as never, error: null });
  let tela: ReturnType<typeof create> | undefined;
  try {
    await act(async () => {
      tela = create(
        <QueryClientProvider client={qc}>
          <ExamesProntuario
            petId="pet"
            consulta={{ id: "consulta-01", dia: "2026-12-01", consultasNoDia: 1 }}
            aoVerTodos={() => {}}
          />
        </QueryClientProvider>,
      );
    });
    const anexos = tela?.root.findByType(AnexosClinicos);
    expect(anexos?.props.atendimentoId).toBe("consulta-01");
    const acoes = anexos?.findAllByType(Button) ?? [];
    expect(acoes).toHaveLength(1);
    await act(async () => {
      acoes[0]?.props.onClick();
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(rpc).toHaveBeenCalledWith("clinica_anexo_abrir", { p_id: "arquivo-ativo" });
    expect(createSignedUrl).toHaveBeenCalledWith("privado/ultrassom.pdf", 120);
    expect(janela.location.href).toBe("https://example.com/arquivo.pdf");
  } finally {
    await act(async () => tela?.unmount());
    qc.clear();
    vi.unstubAllGlobals();
  }
});
