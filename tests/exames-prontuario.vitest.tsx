import React from "react";
import { act, create } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));
vi.mock("@tanstack/react-router", () => ({ Link: () => null }));
vi.mock("@/components/app/AnexosClinicos", () => ({ AnexosClinicos: () => null }));
vi.mock("@/components/app/ExcluirExame", () => ({ ExcluirExame: () => null }));
import { ExamesProntuario } from "../src/components/app/ExamesProntuario";
import { ExcluirExame } from "../src/components/app/ExcluirExame";
import type { ResumoExame } from "../src/lib/exames";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

it("troca a consulta em cache, permite todos e restaura só os exames da consulta", async () => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  const exames: ResumoExame[] = [18, 30].map((dia) => ({
    id: `exame-${dia}`,
    nome: "Hemograma",
    tipo: "laboratorial",
    situacao: "fechado",
    data_coleta: `2026-11-${dia}`,
    laboratorio: null,
    atendimento_id: null,
    aberto_em: "2026-12-02T12:00:00Z",
    veterinario: "Veterinária",
    preenchidos: 1,
    total: 1,
  }));
  qc.setQueryData(["clinica-exames-pet", "pet"], { exames });
  const renderizar = (dia?: number) => (
    <QueryClientProvider client={qc}>
      <ExamesProntuario
        petId="pet"
        {...(dia
          ? { consulta: { id: `consulta-${dia}`, dia: `2026-11-${dia}`, consultasNoDia: 1 } }
          : {})}
      />
    </QueryClientProvider>
  );
  let tela: ReturnType<typeof create> | undefined;
  await act(async () => {
    tela = create(renderizar(18));
  });
  const ids = () =>
    tela?.root
      .findAllByType(ExcluirExame)
      .map((item) => (item.props as { exame: ResumoExame }).exame.id);
  expect(ids()).toEqual(["exame-18"]);
  await act(async () => {
    tela?.update(renderizar(30));
  });
  expect(ids()).toEqual(["exame-30"]);
  await act(async () => {
    tela?.update(renderizar());
  });
  expect(ids()).toEqual(["exame-30", "exame-18"]);
  await act(async () => {
    tela?.update(renderizar(18));
  });
  expect(ids()).toEqual(["exame-18"]);
  expect(qc.getQueryData(["clinica-exames-pet", "pet"])).toEqual({ exames });
  await act(async () => {
    tela?.unmount();
  });
  qc.clear();
});
