import React from "react";
import { act, create } from "react-test-renderer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { strFromU8, unzipSync } from "fflate";
import { expect, it, vi } from "vitest";

vi.mock("@/lib/danfe", () => ({
  montarDanfe: () => ({ output: () => new Uint8Array([37, 80]).buffer }),
}));
import { PainelContabil, type FonteContabil } from "../src/components/app/PainelContabil";
import type { NotaContabil } from "../src/lib/contabil";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const nota = (id: string, chave: string): NotaContabil => ({
  id,
  tipo: "saida",
  modelo: "nfe",
  numero: id,
  serie: "1",
  data: "2026-12-02",
  parte: "Cliente",
  documento: null,
  valor: 10,
  situacao: "autorizada",
  chave,
  temXml: true,
  teste: false,
});

type Arvore = ReturnType<typeof create>;
const texto = (r: Arvore) => JSON.stringify(r.toJSON());
const botao = (r: Arvore, rotulo: RegExp) =>
  r.root
    .findAll((n) => n.type === "button")
    .find((b) => rotulo.test([b.props.children].flat(3).join("")))!;
const caixas = (r: Arvore) =>
  r.root.findAll((n) => n.type === "input" && n.props.type === "checkbox");
const esperar = () => act(async () => new Promise((ok) => setTimeout(ok, 20)));

async function montar(fonte: FonteContabil, salvar = vi.fn()) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let r!: Arvore;
  await act(async () => {
    r = create(
      <QueryClientProvider client={cliente}>
        <PainelContabil fonte={fonte} chave="e1" abas={["saida"]} salvar={salvar} />
      </QueryClientProvider>,
    );
  });
  await esperar();
  return { r, salvar };
}

it("baixa só as marcadas, avisa o que faltou e limpa a seleção ao trocar o mês", async () => {
  const listar = vi.fn(async () => [nota("1", "K1"), nota("2", "K2"), nota("3", "K3")]);
  const xml = vi.fn(async (n: NotaContabil) => {
    if (n.id === "2") throw new Error("emissor fora do ar");
    return "<x/>";
  });
  const { r, salvar } = await montar({ listar, xml });
  expect(caixas(r)).toHaveLength(3);
  expect(botao(r, /Baixar selecionadas \(3\)/)).toBeTruthy();

  await act(async () => caixas(r)[2]!.props.onChange());
  await act(async () => botao(r, /Baixar selecionadas \(2\)/).props.onClick());
  await esperar();
  expect(xml).toHaveBeenCalledTimes(2);
  expect(texto(r)).toContain("1 nota sem arquivo — veja o resumo.csv");
  const [nome, zip] = salvar.mock.calls[0]!;
  expect(nome).toMatch(/^notas-\d{4}-\d{2}\.zip$/);
  const arquivos = unzipSync(zip as Uint8Array);
  expect(Object.keys(arquivos).sort()).toEqual(["resumo.csv", "saidas/K1.pdf", "saidas/K1.xml"]);
  expect(strFromU8(arquivos["resumo.csv"]!)).toContain("emissor fora do ar");

  const mes = r.root.findAll((n) => n.type === "input" && n.props.type === "month")[0]!;
  await act(async () => mes.props.onChange({ target: { value: "2026-11" } }));
  await esperar();
  expect(listar).toHaveBeenLastCalledWith("2026-11", "saida");
  expect(botao(r, /Baixar selecionadas \(3\)/)).toBeTruthy();
  expect(texto(r)).not.toContain("sem arquivo");
});

it("sem seleção o botão fica desabilitado", async () => {
  const { r } = await montar({ listar: async () => [nota("1", "K1")], xml: async () => "<x/>" });
  await act(async () => caixas(r)[0]!.props.onChange());
  expect(botao(r, /Baixar selecionadas \(0\)/).props.disabled).toBe(true);
});

it("nota de homologação aparece marcada como teste e começa fora do pacote", async () => {
  const { r } = await montar({
    listar: async () => [nota("1", "K1"), { ...nota("2", "K2"), teste: true }],
    xml: async () => "<x/>",
  });
  expect(texto(r)).toContain("Teste");
  expect(caixas(r).map((c) => c.props.checked)).toEqual([true, false]);
  await act(async () => caixas(r)[1]!.props.onChange());
  expect(botao(r, /Baixar selecionadas \(2\)/)).toBeTruthy();
});

const recebida = (extra: Partial<NotaContabil> = {}): NotaContabil => ({
  ...nota("9", "E9"),
  tipo: "entrada",
  temXml: false,
  ...extra,
});

async function abrirRecebidas(fonte: FonteContabil, salvar = vi.fn()) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let r!: Arvore;
  await act(async () => {
    r = create(
      <QueryClientProvider client={cliente}>
        <PainelContabil fonte={fonte} chave="e1" abas={["entrada"]} salvar={salvar} />
      </QueryClientProvider>,
    );
  });
  await esperar();
  return r;
}
const arquivoInput = (r: Arvore) =>
  r.root.findAll((n) => n.type === "input" && n.props.type === "file");
const escolher = (r: Arvore, conteudo: string) =>
  act(async () =>
    arquivoInput(r)[0]!.props.onChange({
      target: { files: [{ size: conteudo.length, text: async () => conteudo }], value: "x" },
    }),
  );

it("entrada sem XML mostra falta; sem permissão de anexar não há o botão", async () => {
  const r = await abrirRecebidas({
    listar: async () => [recebida({ semEmpresa: true })],
    xml: async () => "<x/>",
  });
  expect(texto(r)).toContain("falta XML");
  expect(texto(r)).toContain("Sem empresa");
  expect(texto(r)).not.toContain("Anexar XML");
  expect(arquivoInput(r)).toHaveLength(0);
});

it("anexa o XML e recarrega a lista", async () => {
  let tem = false;
  const listar = vi.fn(async () => [recebida({ temXml: tem })]);
  const anexar = vi.fn(async () => {
    tem = true;
  });
  const r = await abrirRecebidas({ listar, xml: async () => "<x/>", anexar });
  expect(texto(r)).toContain("Anexar XML");
  await escolher(r, "<nfeProc/>");
  await esperar();
  expect(anexar).toHaveBeenCalledWith(expect.objectContaining({ id: "9" }), "<nfeProc/>");
  expect(listar).toHaveBeenCalledTimes(2);
  expect(texto(r)).not.toContain("falta XML");
});

it("recusa do banco aparece na tela", async () => {
  const r = await abrirRecebidas({
    listar: async () => [recebida()],
    xml: async () => "<x/>",
    anexar: async () => {
      throw new Error("Este XML é de outra nota");
    },
  });
  await escolher(r, "<nfeProc/>");
  await esperar();
  expect(texto(r)).toContain("Este XML é de outra nota");
  expect(texto(r)).toContain("falta XML");
});

it("entrada sem XML vai para o resumo do ZIP sem pedir nada ao servidor", async () => {
  const xml = vi.fn(async () => "<x/>");
  const salvar = vi.fn();
  const r = await abrirRecebidas({ listar: async () => [recebida()], xml }, salvar);
  await act(async () => botao(r, /Baixar selecionadas \(1\)/).props.onClick());
  await esperar();
  expect(xml).not.toHaveBeenCalled();
  const [nome, zip] = salvar.mock.calls[0]!;
  expect(nome).toMatch(/^notas-recebidas-\d{4}-\d{2}\.zip$/);
  const arquivos = unzipSync(zip as Uint8Array);
  expect(Object.keys(arquivos)).toEqual(["resumo.csv"]);
  expect(strFromU8(arquivos["resumo.csv"]!)).toContain("XML não anexado");
});

const semEntrada = (id: string, extra: Partial<NotaContabil> = {}) =>
  recebida({
    id,
    numero: id,
    chave: `S${id}`,
    semEntrada: { ambiente: "producao" },
    ...extra,
  });

it("nota sem entrada sem XML mostra falta ciência e nunca oferece anexar", async () => {
  const r = await abrirRecebidas({
    listar: async () => [semEntrada("1")],
    xml: async () => "<x/>",
    anexar: async () => {},
  });
  expect(texto(r)).toContain("Sem entrada");
  expect(texto(r)).toContain("falta ciência");
  expect(texto(r)).not.toContain("Anexar XML");
  expect(arquivoInput(r)).toHaveLength(0);
});

it("no ZIP, o resumo vai como falta ciência (ou cancelada) e a completa baixa", async () => {
  const xml = vi.fn(async () => "<x/>");
  const salvar = vi.fn();
  const r = await abrirRecebidas(
    {
      listar: async () => [
        semEntrada("1"),
        semEntrada("2", { situacao: "cancelada" }),
        semEntrada("3", { temXml: true }),
      ],
      xml,
    },
    salvar,
  );
  await act(async () => botao(r, /Baixar selecionadas \(3\)/).props.onClick());
  await esperar();
  expect(xml).toHaveBeenCalledTimes(1);
  const arquivos = unzipSync(salvar.mock.calls[0]![1] as Uint8Array);
  expect(Object.keys(arquivos).sort()).toEqual([
    "entradas/S3.pdf",
    "entradas/S3.xml",
    "resumo.csv",
  ]);
  const resumo = strFromU8(arquivos["resumo.csv"]!);
  expect(resumo).toContain("autorizada (sem entrada)");
  expect(resumo).toContain("xml e pdf: falta ciência");
  expect(resumo).toContain("xml e pdf: nota cancelada");
});
