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
