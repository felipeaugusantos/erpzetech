import React from "react";
import { act, create } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

vi.mock("@/lib/danfe", () => ({ baixarDanfe: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
import { NotasDaSefaz, type FonteSefaz } from "../src/components/app/NotasDaSefaz";
import { toast } from "sonner";
import { baixarDanfe } from "@/lib/danfe";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const nota = (n: number, resumo: boolean, cancelada = false) => ({
  chave: String(n).repeat(44),
  emitente: `Fornecedor ${n}`,
  emitenteCnpj: "11222333000181",
  emissao: "2026-12-20T10:00:00-03:00",
  valor: 10,
  resumo,
  cancelada,
  manifestacao: null as "210210" | "210200" | "210220" | "210240" | null,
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

async function montar(
  parcial: Omit<FonteSefaz, "xml"> & Partial<FonteSefaz>,
  podeBuscar = true,
  cienciaPorChave?: (chave: string) => void,
  importarXml?: (nota: ReturnType<typeof nota>) => void,
) {
  const fonte: FonteSefaz = { xml: async () => "<nfeProc/>", ...parcial };
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let r!: Arvore;
  await act(async () => {
    r = create(
      <QueryClientProvider client={cliente}>
        <NotasDaSefaz
          chave="c1"
          fonte={fonte}
          podeBuscar={podeBuscar}
          cienciaPorChave={cienciaPorChave}
          importarXml={importarXml}
          acoes={(n) => (
            <span>{`acoes-${n.emitente}${n.manifestacao ? "-ja-" + n.manifestacao : ""}`}</span>
          )}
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

const botoes = (r: Arvore, rotulo: string) =>
  r.root
    .findAll((n) => n.type === "button")
    .filter((b) => [b.props.children].flat(3).join("") === rotulo);

it("XML e PDF só na nota completa; o PDF usa o XML da Sefaz", async () => {
  const xml = vi.fn(async () => "<nfeProc/>");
  const baixar = vi.fn();
  const clique = { click: baixar, href: "", download: "" };
  vi.stubGlobal("document", { createElement: () => clique });
  const r = await montar({ listar: async () => lista(), buscar: vi.fn(), xml });
  expect(botoes(r, "XML")).toHaveLength(1);
  expect(botoes(r, "PDF")).toHaveLength(1);
  await act(async () => botoes(r, "PDF")[0]!.props.onClick());
  await esperar();
  expect(xml).toHaveBeenCalledWith("2".repeat(44));
  expect(baixarDanfe).toHaveBeenCalledWith("<nfeProc/>", `NFe${"2".repeat(44)}.pdf`);
  await act(async () => botoes(r, "XML")[0]!.props.onClick());
  await esperar();
  expect(clique.download).toBe(`NFe${"2".repeat(44)}.xml`);
  expect(baixar).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
});

it("erro ao baixar aparece para a pessoa", async () => {
  const xml = async () => {
    throw new Error("O XML completo desta nota ainda não chegou da Sefaz.");
  };
  const r = await montar({ listar: async () => lista(), buscar: vi.fn(), xml });
  await act(async () => botoes(r, "PDF")[0]!.props.onClick());
  await esperar();
  expect(toast.error).toHaveBeenCalledWith("O XML completo desta nota ainda não chegou da Sefaz.");
});

it("mostra o que já foi manifestado", async () => {
  const notas = (["210210", "210200", "210220", "210240"] as const).map((m, i) => ({
    ...nota(i + 1, true),
    manifestacao: m,
  }));
  const r = await montar({ listar: async () => lista({ notas }), buscar: vi.fn() });
  for (const s of ["Ciência dada", "Confirmada", "Desconhecida", "Não realizada"])
    expect(texto(r)).toContain(s);
  expect(texto(r)).toContain("acoes-Fornecedor 1-ja-210210");
});

it("quem não pode manifestar não baixa XML nem PDF", async () => {
  const r = await montar({ listar: async () => lista(), buscar: vi.fn() }, false);
  expect(botoes(r, "XML")).toHaveLength(0);
  expect(botoes(r, "PDF")).toHaveLength(0);
});

it("chave com letras (CNPJ alfanumérico) manda manifestar pelo portal", async () => {
  const notas = [{ ...nota(1, true), chave: `3526AB${"1".repeat(38)}` }];
  const r = await montar({ listar: async () => lista({ notas }), buscar: vi.fn() });
  expect(texto(r)).toContain("portal da Sefaz");
  expect(texto(r)).not.toContain("acoes-Fornecedor 1");
});

it("busca pela chave colada com espaços e mostra a resposta quando a Sefaz não entrega", async () => {
  const porChave = vi.fn(async () => ({
    encontrada: false,
    mensagem: "A Sefaz não entregou (632)",
  }));
  const r = await montar({ listar: async () => lista(), buscar: vi.fn(), porChave });
  const campo = r.root.find((n) => n.type === "input");
  const form = r.root.find((n) => n.type === "form");
  const enviar = () => act(async () => form.props.onSubmit({ preventDefault: () => {} }));
  await act(async () => campo.props.onChange({ target: { value: "3526 1200" } }));
  await enviar();
  await esperar();
  expect(porChave).not.toHaveBeenCalled();
  expect(texto(r)).toContain("44 números");
  await act(async () => campo.props.onChange({ target: { value: "1111 ".repeat(11) } }));
  await enviar();
  await esperar();
  expect(porChave).toHaveBeenCalledWith("1".repeat(44));
  expect(texto(r)).toContain("A Sefaz não entregou (632)");
});

it("quem não pode buscar não vê o campo da chave", async () => {
  const r = await montar({ listar: async () => lista(), buscar: vi.fn() }, false);
  expect(r.root.findAll((n) => n.type === "input")).toHaveLength(0);
});

it("no 137 oferece dar ciência na chave digitada; em outra recusa não", async () => {
  for (const [cStat, oferece] of [
    ["137", true],
    ["656", false],
  ] as const) {
    const ciencia = vi.fn();
    const porChave = vi.fn(async () => ({ encontrada: false, mensagem: "recusa", cStat }));
    const r = await montar(
      { listar: async () => lista(), buscar: vi.fn(), porChave },
      true,
      ciencia,
    );
    await act(async () =>
      r.root.find((n) => n.type === "input").props.onChange({ target: { value: "1".repeat(44) } }),
    );
    await act(async () =>
      r.root.find((n) => n.type === "form").props.onSubmit({ preventDefault: () => {} }),
    );
    await esperar();
    const botao = r.root
      .findAll((n) => n.type === "button")
      .find((b) => [b.props.children].flat(3).join("").includes("ciência"));
    expect(Boolean(botao)).toBe(oferece);
    if (botao) {
      await act(async () => botao.props.onClick());
      expect(ciencia).toHaveBeenCalledWith("1".repeat(44));
    }
  }
});

it("oferece Importar XML apenas na nota completa não cancelada para quem pode buscar", async () => {
  const importar = vi.fn();
  const r = await montar({ listar: async () => lista(), buscar: vi.fn() }, true, undefined, importar);
  const btns = botoes(r, "Importar XML");
  expect(btns).toHaveLength(1);
  await act(async () => btns[0]!.props.onClick());
  expect(importar).toHaveBeenCalledTimes(1);
  expect(importar.mock.calls[0]?.[0]?.chave).toBe("2".repeat(44));

  const semPermissao = await montar(
    { listar: async () => lista(), buscar: vi.fn() },
    false,
    undefined,
    importar,
  );
  expect(botoes(semPermissao, "Importar XML")).toHaveLength(0);
});
