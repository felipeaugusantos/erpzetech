import React from "react";
import { act, create } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
import { NotasDaSefaz, type FonteSefaz } from "../src/components/app/NotasDaSefaz";
import { toast } from "sonner";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const nota = (n: number, resumo: boolean, cancelada = false) => ({
  chave: String(n).repeat(44),
  emitente: `Fornecedor ${n}`,
  emitenteCnpj: "11222333000181",
  emissao: "2026-12-20T10:00:00-03:00",
  valor: 10,
  resumo,
  cancelada,
});
const lista = (extra: Partial<Awaited<ReturnType<FonteSefaz["listar"]>>> = {}) => ({
  notas: [nota(1, true), nota(2, false), nota(3, false, true)],
  total: 3,
  porPagina: 25,
  ultimaConsulta: null,
  bloqueadoAte: null,
  mensagem: null,
  ...extra,
});

type Arvore = ReturnType<typeof create>;
const texto = (r: Arvore) => JSON.stringify(r.toJSON());
const botaoBuscar = (r: Arvore) =>
  r.root
    .findAll((n) => n.type === "button")
    .find((b) => /Buscar/.test([b.props.children].flat(3).join("")))!;
const esperar = () => act(async () => new Promise((ok) => setTimeout(ok, 20)));

async function montar(fonte: FonteSefaz, podeBuscar = true) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let r!: Arvore;
  await act(async () => {
    r = create(
      <QueryClientProvider client={cliente}>
        <NotasDaSefaz
          chave="c1"
          fonte={fonte}
          podeBuscar={podeBuscar}
          acoes={(n) => <span>{`acoes-${n.emitente}`}</span>}
        />
      </QueryClientProvider>,
    );
  });
  await esperar();
  return r;
}

it("mostra a situação de cada nota e não oferece manifestação na cancelada", async () => {
  const r = await montar({ listar: async () => lista(), buscar: vi.fn() });
  for (const s of ["Só resumo", "Completa", "Cancelada", "acoes-Fornecedor 1", "Fornecedor 3"])
    expect(texto(r)).toContain(s);
  expect(texto(r)).not.toContain("acoes-Fornecedor 3");
});

it("busca, avisa o resultado e atualiza a lista", async () => {
  const listar = vi.fn(async () => lista());
  const buscar = vi.fn(async () => ({ novos: 2, bloqueadoAte: null, mensagem: "2 documentos." }));
  const r = await montar({ listar, buscar });
  await act(async () => botaoBuscar(r).props.onClick());
  await esperar();
  expect(buscar).toHaveBeenCalledTimes(1);
  expect(toast.success).toHaveBeenCalledWith("2 documentos.");
  expect(listar.mock.calls.length).toBeGreaterThan(1);
});

it("durante a espera da Sefaz o botão fica desligado e mostra o horário; depois religa", async () => {
  const ate = new Date(Date.now() + 120).toISOString();
  const r = await montar({ listar: async () => lista({ bloqueadoAte: ate }), buscar: vi.fn() });
  expect(botaoBuscar(r).props.disabled).toBe(true);
  expect(texto(r)).toContain("Nova consulta a partir de");
  await act(async () => new Promise((ok) => setTimeout(ok, 200)));
  expect(botaoBuscar(r).props.disabled).toBe(false);
});

it("mostra o erro da consulta e o da lista", async () => {
  const buscar = vi.fn(async () => {
    throw new Error("Falta o certificado A1 deste CNPJ.");
  });
  const r = await montar({ listar: async () => lista(), buscar });
  await act(async () => botaoBuscar(r).props.onClick());
  await esperar();
  expect(texto(r)).toContain("Falta o certificado A1 deste CNPJ.");
  const semLista = await montar({
    listar: async () => {
      throw new Error("banco fora");
    },
    buscar: vi.fn(),
  });
  expect(texto(semLista)).toContain("banco fora");
});

it("quem não pode buscar só vê a lista", async () => {
  const r = await montar({ listar: async () => lista(), buscar: vi.fn() }, false);
  expect(botaoBuscar(r)).toBeUndefined();
});
