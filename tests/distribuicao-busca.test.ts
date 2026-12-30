import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buscarPelaChave,
  desligarBuscaDoEmissor,
  rodarBusca,
} from "../src/lib/distribuicao-busca.ts";
import type { DocumentoDist, RespostaDist } from "../src/lib/distribuicao-dfe.ts";

const AGORA = new Date("2026-12-29T12:00:00.000Z");
const EM_1H = "2026-12-29T13:00:00.000Z";
const nsu = (n: number) => String(n).padStart(15, "0");
const doc = (n: number) =>
  ({ nsu: nsu(n), tipo: "resumo", chave: "1".repeat(44) }) as DocumentoDist;
const resp = (cStat: string, ult: number | null, max: number, docs: DocumentoDist[] = []) =>
  ({
    cStat,
    motivo: `motivo ${cStat}`,
    ultNsu: ult === null ? null : nsu(ult),
    maxNsu: nsu(max),
    documentos: docs,
  }) satisfies RespostaDist;

function cenario(
  respostas: (RespostaDist | Error)[],
  reservado = true,
  nsuRecusado: string | null = null,
) {
  const recusados: (string | null)[] = [];
  const enviados: string[] = [];
  const gravados: [number, string | null][] = [];
  const encerrados: [string | null, string][] = [];
  const deps = {
    reservar: async () => ({
      reservado,
      ultNsu: nsu(0),
      bloqueadoAte: reservado ? null : EM_1H,
      nsuRecusado,
    }),
    enviar: async (ult: string) => {
      enviados.push(ult);
      const r = respostas[Math.min(enviados.length - 1, respostas.length - 1)]!;
      if (r instanceof Error) throw r;
      return r;
    },
    gravar: async (docs: DocumentoDist[], ult: string | null) => {
      gravados.push([docs.length, ult]);
    },
    encerrar: async (ate: string | null, mensagem: string, recusado: string | null = null) => {
      encerrados.push([ate, mensagem]);
      recusados.push(recusado);
    },
    agora: () => AGORA,
  };
  return { deps, enviados, gravados, encerrados, recusados };
}

test("segue pelos lotes até alcançar o maxNSU, grava cada um e bloqueia por 1 hora", async () => {
  const c = cenario([resp("138", 2, 3, [doc(1), doc(2)]), resp("138", 3, 3, [doc(3)])]);
  const r = await rodarBusca(c.deps);
  assert.deepEqual(c.enviados, [nsu(0), nsu(2)]);
  assert.deepEqual(c.gravados, [
    [2, nsu(2)],
    [1, nsu(3)],
  ]);
  assert.deepEqual([r.novos, r.bloqueadoAte], [3, EM_1H]);
  assert.equal(c.encerrados[0]![0], EM_1H);
});

test("para em 20 lotes sem bloquear, para a pessoa buscar de novo", async () => {
  let n = 0;
  const c = cenario([]);
  c.deps.enviar = async () => resp("138", ++n, 500, [doc(n)]);
  const r = await rodarBusca(c.deps);
  assert.deepEqual([n, r.novos, r.bloqueadoAte], [20, 20, null]);
  assert.match(r.mensagem, /busque de novo/i);
});

test("137 (nada novo) e 656 (consumo indevido) bloqueiam por 1 hora", async () => {
  const vazio = cenario([resp("137", 9, 9)]);
  assert.equal((await rodarBusca(vazio.deps)).bloqueadoAte, EM_1H);
  const indevido = cenario([resp("656", 42, 42)]);
  const r = await rodarBusca(indevido.deps);
  assert.equal(r.bloqueadoAte, EM_1H);
  assert.deepEqual(indevido.gravados, []);
  assert.match(r.mensagem, /motivo 656/);
});

test("falha no 3º lote mantém os dois primeiros e libera a consulta sem bloqueio", async () => {
  for (const falha of [new Error("caiu"), resp("999", null, 9)]) {
    const c = cenario([resp("138", 1, 9, [doc(1)]), resp("138", 2, 9, [doc(2)]), falha]);
    await assert.rejects(() => rodarBusca(c.deps), /caiu|999/);
    assert.equal(c.gravados.length, 2);
    assert.equal(c.encerrados[0]![0], null);
  }
});

test("não repete a consulta quando o NSU não anda", async () => {
  const c = cenario([resp("138", 0, 9)]);
  await rodarBusca(c.deps);
  assert.equal(c.enviados.length, 1);
});

test("bloqueado ou consulta já em andamento: não chama a Sefaz", async () => {
  const c = cenario([], false);
  const r = await rodarBusca(c.deps);
  assert.deepEqual([c.enviados.length, r.novos, r.bloqueadoAte], [0, 0, EM_1H]);
  assert.equal(c.encerrados.length, 0);
});

test("desliga a busca e a ciência automáticas do emissor antes de consultar", async () => {
  const gravadas: unknown[] = [];
  const desligar = async (c: unknown) => void gravadas.push(c);
  const ligada = {
    distribuicao_automatica: true,
    distribuicao_intervalo_horas: 6,
    ciencia_automatica: false,
  };
  await desligarBuscaDoEmissor({ configurado: true, ler: async () => ligada, desligar });
  assert.deepEqual(gravadas, [
    { distribuicao_automatica: false, distribuicao_intervalo_horas: 6, ciencia_automatica: false },
  ]);
  gravadas.length = 0;
  const desligada = { ...ligada, distribuicao_automatica: false };
  await desligarBuscaDoEmissor({ configurado: true, ler: async () => desligada, desligar });
  const semCadastro = async () => {
    throw Object.assign(new Error("não encontrada"), { status: 404 });
  };
  await desligarBuscaDoEmissor({ configurado: true, ler: semCadastro, desligar });
  await desligarBuscaDoEmissor({ configurado: false, ler: semCadastro, desligar });
  assert.equal(gravadas.length, 0);
});

test("se não der para confirmar que o emissor está desligado, não consulta", async () => {
  const fora = async () => {
    throw Object.assign(new Error("indisponível"), { status: 503 });
  };
  await assert.rejects(
    () => desligarBuscaDoEmissor({ configurado: true, ler: fora, desligar: async () => {} }),
    /indisponível/,
  );
});

test("656 à frente do nosso: mantém o NSU e tenta de novo depois, sem pular notas", async () => {
  const c = cenario([resp("656", 5000, 5000)]);
  const r = await rodarBusca(c.deps);
  assert.deepEqual(c.gravados, []);
  assert.equal(c.recusados[0], nsu(0));
  assert.equal(r.bloqueadoAte, EM_1H);
  assert.doesNotMatch(r.mensagem, /não foram recebidos/);
});

test("segunda recusa no mesmo ponto: segue do NSU da Sefaz e avisa o intervalo", async () => {
  const c = cenario([resp("656", 5000, 5000)], true, nsu(0));
  const r = await rodarBusca(c.deps);
  assert.deepEqual(c.gravados, [[0, nsu(5000)]]);
  assert.match(r.mensagem, /NSU 1 ao 5000 não foram recebidos/);
  assert.equal(c.encerrados[0]![1], r.mensagem);
});

// visto em produção: 137 com ultNSU 50 e maxNSU 1534 (os primeiros números não têm mais documento disponível)
test("137 com numeração ainda à frente não é o fim: segue até o maxNSU", async () => {
  const c = cenario([resp("137", 50, 120), resp("137", 100, 120), resp("138", 120, 120, [doc(1)])]);
  const r = await rodarBusca(c.deps);
  assert.deepEqual(c.enviados, [nsu(0), nsu(50), nsu(100)]);
  assert.deepEqual([r.novos, r.bloqueadoAte], [1, EM_1H]);
});

test("137 que não avança a numeração encerra e espera 1 hora, mesmo com maxNSU à frente", async () => {
  const c = cenario([resp("137", 0, 120)]);
  const r = await rodarBusca(c.deps);
  assert.equal(c.enviados.length, 1);
  assert.equal(r.bloqueadoAte, EM_1H);
});

const CHAVE = "1".repeat(44);
function porChave(resposta: RespostaDist, liberado = true) {
  const gravados: DocumentoDist[][] = [];
  let enviados = 0;
  const deps = {
    chave: CHAVE,
    reservar: async () => liberado,
    enviar: async () => (enviados++, resposta),
    gravar: async (docs: DocumentoDist[]) => void gravados.push(docs),
    pausar: async () => {},
  };
  return { deps, gravados, enviados: () => enviados };
}

test("pela chave: grava só a nota pedida", async () => {
  const outra = { ...doc(2), chave: "2".repeat(44) } as DocumentoDist;
  const c = porChave(resp("138", null, 0, [doc(1), outra]));
  const r = await buscarPelaChave(c.deps);
  assert.equal(r.encontrada, true);
  assert.deepEqual(c.gravados, [[doc(1)]]);
});

test("pela chave: recusa da Sefaz aparece com o código e o motivo, sem gravar", async () => {
  for (const cStat of ["137", "632", "656", "138"]) {
    const c = porChave(resp(cStat, null, 0));
    const r = await buscarPelaChave(c.deps);
    assert.equal(r.encontrada, false);
    assert.match(r.mensagem, new RegExp(`${cStat}.*motivo ${cStat}`));
    assert.deepEqual(c.gravados, []);
  }
});

test("pela chave: passado o limite por hora, nem consulta a Sefaz", async () => {
  const c = porChave(resp("138", null, 0, [doc(1)]), false);
  const r = await buscarPelaChave(c.deps);
  assert.deepEqual([r.encontrada, c.enviados()], [false, 0]);
  assert.match(r.mensagem, /20 consultas/);
});

test("pela chave: o 656 guarda a espera de 1 hora; outras recusas não", async () => {
  for (const [cStat, esperas] of [
    ["656", 1],
    ["632", 0],
  ] as const) {
    let pausas = 0;
    const c = porChave(resp(cStat, null, 0));
    await buscarPelaChave({ ...c.deps, pausar: async () => void pausas++ });
    assert.equal(pausas, esperas, cStat);
  }
});

test("pela chave: devolve o código da Sefaz, para a tela oferecer a ciência só no 137", async () => {
  assert.equal((await buscarPelaChave(porChave(resp("137", null, 0)).deps)).cStat, "137");
  assert.equal((await buscarPelaChave(porChave(resp("138", null, 0), false).deps)).cStat, null);
});
