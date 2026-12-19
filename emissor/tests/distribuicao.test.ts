import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { montarChave } from "../src/chave.ts";
import { rodarAgendador } from "../src/agendador.ts";
import { Distribuicao } from "../src/distribuicao.ts";
import type { DocumentoDistribuido } from "../src/motor.ts";
import { MotorSimulado } from "../src/motor-simulado.ts";
import { interpretarDistribuicao } from "../src/resposta.ts";
import { criarServidor } from "../src/servidor.ts";

const CNPJ = "11222333000181";
const chaveDe = (n: number) =>
  montarChave({
    cUF: 35,
    dataEmissao: new Date("2026-12-10T12:00:00Z"),
    cnpj: "99888777000166",
    mod: 55,
    serie: 1,
    nNF: n,
    tpEmis: 1,
    cNF: String(10000000 + n),
  }).chave;

function doc(
  n: number,
  resumo = true,
  emissao = "2026-12-1" + (n % 9) + "T10:00:00-03:00",
): DocumentoDistribuido {
  return {
    chave: chaveDe(n),
    nsu: n,
    emitente_cpf_cnpj: "99888777000166",
    emitente_nome_razao_social: `FORNECEDOR ${n}`,
    data_emissao: emissao,
    valor_nfe: 100 + n,
    tipo_nfe: 1,
    resumo,
  };
}

function novo(agoraInicial = new Date("2026-12-19T12:00:00Z")) {
  const motor = new MotorSimulado();
  const relogio = { agora: agoraInicial };
  const d = new Distribuicao({
    pasta: join(mkdtempSync(join(tmpdir(), "emissor-dist-")), "d"),
    motor,
    agora: () => relogio.agora,
  });
  return { motor, d, relogio };
}

test("busca guarda as notas, avança o NSU e continua enquanto houver documentos", async () => {
  const { motor, d } = novo();
  motor.respostasDistribuicao = [
    {
      cStat: 138,
      motivo: "Documento localizado",
      ultNSU: 2,
      maxNSU: 4,
      documentos: [doc(1), doc(2)],
    },
    {
      cStat: 138,
      motivo: "Documento localizado",
      ultNSU: 4,
      maxNSU: 4,
      documentos: [doc(3), doc(4)],
    },
  ];
  const c = await d.buscar(CNPJ, "SP", "homologacao");
  assert.equal(c.status, "concluido");
  assert.equal(c.documentos.length, 4);
  assert.deepEqual(motor.pedidosDistribuicao, [0, 2]);
  assert.equal(
    d.listar(CNPJ, "homologacao", { semConclusiva: false, top: 25, skip: 0 })["@count"],
    4,
  );
  assert.equal(d.consulta(CNPJ, "homologacao", c.id)?.ultimo_nsu, 4);
});

test("espera de 1 hora depois de 'sem documentos novos': a SEFAZ não é consultada de novo", async () => {
  const { motor, d, relogio } = novo();
  await d.buscar(CNPJ, "SP", "homologacao"); // padrão do simulado: 137
  assert.equal(motor.pedidosDistribuicao.length, 1);
  relogio.agora = new Date(relogio.agora.getTime() + 30 * 60_000);
  const cedo = await d.buscar(CNPJ, "SP", "homologacao");
  assert.equal(cedo.status, "aguardando");
  assert.equal(motor.pedidosDistribuicao.length, 1, "não pode consultar dentro da espera");
  relogio.agora = new Date(relogio.agora.getTime() + 31 * 60_000);
  await d.buscar(CNPJ, "SP", "homologacao");
  assert.equal(motor.pedidosDistribuicao.length, 2);
});

test("656 (consumo indevido) também trava por 1 hora, e erro de rede só por 15 minutos", async () => {
  const { motor, d, relogio } = novo();
  motor.respostasDistribuicao = [
    { cStat: 656, motivo: "Consumo Indevido", ultNSU: 0, maxNSU: 0, documentos: [] },
  ];
  await d.buscar(CNPJ, "SP", "homologacao");
  relogio.agora = new Date(relogio.agora.getTime() + 59 * 60_000);
  assert.equal((await d.buscar(CNPJ, "SP", "homologacao")).status, "aguardando");

  const outro = novo();
  outro.motor.distribuicao = async () => {
    throw new Error("sem rede");
  };
  const falha = await outro.d.buscar(CNPJ, "SP", "homologacao");
  assert.equal(falha.status, "erro");
  outro.relogio.agora = new Date(outro.relogio.agora.getTime() + 16 * 60_000);
  assert.notEqual((await outro.d.buscar(CNPJ, "SP", "homologacao")).status, "aguardando");
});

test("a nota completa não é trocada pelo resumo que chega depois, e a manifestação não se perde", async () => {
  const { motor, d } = novo();
  motor.respostasDistribuicao = [
    { cStat: 138, motivo: "ok", ultNSU: 1, maxNSU: 1, documentos: [doc(1, false)] },
  ];
  await d.buscar(CNPJ, "SP", "homologacao");
  const chave = doc(1).chave;
  await d.manifestar(CNPJ, "SP", "homologacao", chave, "210210", null);
  const { d: _x, relogio } = { d, relogio: { agora: new Date() } };
  void relogio;
  motor.respostasDistribuicao = [
    { cStat: 138, motivo: "ok", ultNSU: 2, maxNSU: 2, documentos: [doc(1, true)] },
  ];
  // libera a espera para uma segunda busca
  const dir = (d as unknown as { dir(c: string, a: string): string }).dir(CNPJ, "homologacao");
  const { writeFileSync, readFileSync } = await import("node:fs");
  const estado = JSON.parse(readFileSync(join(dir, "estado.json"), "utf8"));
  estado.proximaConsulta = null;
  writeFileSync(join(dir, "estado.json"), JSON.stringify(estado));
  await d.buscar(CNPJ, "SP", "homologacao");
  const lista = d.listar(CNPJ, "homologacao", { semConclusiva: false, top: 25, skip: 0 });
  assert.equal(lista.data.length, 1);
  assert.equal(lista.data[0]?.resumo, false);
});

test("notas sem manifestação conclusiva: ciência não conta, confirmação sim", async () => {
  const { motor, d } = novo();
  motor.respostasDistribuicao = [
    { cStat: 138, motivo: "ok", ultNSU: 2, maxNSU: 2, documentos: [doc(1), doc(2)] },
  ];
  await d.buscar(CNPJ, "SP", "homologacao");
  await d.manifestar(CNPJ, "SP", "homologacao", doc(1).chave, "210210", null);
  const pendentes = () =>
    d.listar(CNPJ, "homologacao", { semConclusiva: true, top: 25, skip: 0 })["@count"];
  assert.equal(pendentes(), 2);
  await d.manifestar(CNPJ, "SP", "homologacao", doc(1).chave, "210200", null);
  assert.equal(pendentes(), 1);
});

test("lista pagina e ordena da mais nova para a mais antiga", async () => {
  const { motor, d } = novo();
  motor.respostasDistribuicao = [
    {
      cStat: 138,
      motivo: "ok",
      ultNSU: 3,
      maxNSU: 3,
      documentos: [
        doc(1, true, "2026-12-01T10:00:00-03:00"),
        doc(2, true, "2026-12-03T10:00:00-03:00"),
        doc(3, true, "2026-12-02T10:00:00-03:00"),
      ],
    },
  ];
  await d.buscar(CNPJ, "SP", "homologacao");
  const p1 = d.listar(CNPJ, "homologacao", { semConclusiva: false, top: 2, skip: 0 });
  assert.equal(p1["@count"], 3);
  assert.deepEqual(
    p1.data.map((x) => x.nsu),
    [2, 3],
  );
  assert.deepEqual(
    d.listar(CNPJ, "homologacao", { semConclusiva: false, top: 2, skip: 2 }).data.map((x) => x.nsu),
    [1],
  );
});

test("agendador: só empresas com a busca ligada e dentro do intervalo; ciência automática só se ligada", async () => {
  const { motor, d, relogio } = novo();
  d.salvarConfig(CNPJ, "homologacao", {
    distribuicao_automatica: true,
    distribuicao_intervalo_horas: 2,
    ciencia_automatica: true,
  });
  motor.respostasDistribuicao = [
    { cStat: 138, motivo: "ok", ultNSU: 1, maxNSU: 1, documentos: [doc(1)] },
  ];
  await rodarAgendador(d, () => "SP", relogio.agora);
  assert.equal(motor.pedidosDistribuicao.length, 1);
  assert.ok(motor.chamadas.some((c) => c.startsWith("manifestar:") && c.endsWith(":210210")));
  // 1 h depois: ainda dentro do intervalo de 2 h
  relogio.agora = new Date(relogio.agora.getTime() + 60 * 60_000);
  await rodarAgendador(d, () => "SP", relogio.agora);
  assert.equal(motor.pedidosDistribuicao.length, 1);

  const desligada = novo();
  desligada.d.salvarConfig(CNPJ, "homologacao", {
    distribuicao_automatica: false,
    distribuicao_intervalo_horas: 1,
    ciencia_automatica: true,
  });
  await rodarAgendador(desligada.d, () => "SP", desligada.relogio.agora);
  assert.equal(desligada.motor.pedidosDistribuicao.length, 0);
  assert.throws(
    () =>
      d.salvarConfig(CNPJ, "homologacao", {
        distribuicao_automatica: true,
        distribuicao_intervalo_horas: 30,
        ciencia_automatica: false,
      }),
    /1 a 24/,
  );
});

test("interpreta a resposta da distribuição: cabeçalho, resumo, nota completa e evento ignorado", () => {
  const chave = chaveDe(7);
  const bruto = JSON.stringify({
    Retorno: { CStat: 138, XMotivo: "Documento localizado", UltNSU: 12, MaxNSU: 15 },
    resNFe001: {
      NSU: 11,
      ChNFe: chave,
      CNPJCPF: "99888777000166",
      XNome: "FORNECEDOR",
      DhEmi: "2026-12-10T10:00:00-03:00",
      VNF: 250.5,
      TpNF: 1,
    },
    procNFe002: { NSU: 12, ChNFe: chaveDe(8), XNome: "OUTRO", VNF: 10 },
    resEvento003: { ChNFe: chaveDe(9) },
  });
  const r = interpretarDistribuicao(bruto);
  assert.equal(r.cStat, 138);
  assert.equal(r.ultNSU, 12);
  assert.equal(r.maxNSU, 15);
  assert.equal(r.documentos.length, 2);
  assert.equal(r.documentos[0]?.resumo, true);
  assert.equal(r.documentos[0]?.valor_nfe, 250.5);
  assert.equal(r.documentos[1]?.resumo, false);
});

test("rotas /distribuicao no formato que o ERP já lê", async () => {
  const { motor, d } = novo();
  const servidor = criarServidor({
    motor,
    distribuicao: d,
    token: "t",
    ambientesPermitidos: ["homologacao"],
  });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const cab = { Authorization: "Bearer t", "Content-Type": "application/json" };
  try {
    motor.respostasDistribuicao = [
      { cStat: 138, motivo: "ok", ultNSU: 1, maxNSU: 1, documentos: [doc(1)] },
    ];
    const busca = (await (
      await fetch(`${base}/distribuicao/nfe`, {
        method: "POST",
        headers: cab,
        body: JSON.stringify({ cpf_cnpj: CNPJ, ambiente: "homologacao", uf: "SP" }),
      })
    ).json()) as { id: string; documentos: string[]; ultimo_nsu: number };
    assert.equal(busca.documentos.length, 1);
    assert.equal(busca.ultimo_nsu, 1);
    const q = new URLSearchParams({ cpf_cnpj: CNPJ, ambiente: "homologacao", $top: "10" });
    const hist = (await (
      await fetch(`${base}/distribuicao/nfe?${q}`, { headers: cab })
    ).json()) as { data: { id: string }[] };
    assert.equal(hist.data[0]?.id, busca.id);
    assert.equal(
      (await fetch(`${base}/distribuicao/nfe/${busca.id}?ambiente=homologacao`, { headers: cab }))
        .status,
      200,
    );
    const lista = (await (
      await fetch(
        `${base}/distribuicao/nfe/notas-sem-manifestacao?${new URLSearchParams({ cpf_cnpj: CNPJ, ambiente: "homologacao", conclusiva: "true", $top: "25", $skip: "0" })}`,
        { headers: cab },
      )
    ).json()) as {
      data: { chave_acesso: string; emitente_nome_razao_social: string }[];
      "@count": number;
    };
    assert.equal(lista["@count"], 1);
    assert.equal(lista.data[0]?.emitente_nome_razao_social, "FORNECEDOR 1");
    const man = (await (
      await fetch(`${base}/distribuicao/nfe/manifestacoes`, {
        method: "POST",
        headers: cab,
        body: JSON.stringify({
          cpf_cnpj: CNPJ,
          ambiente: "homologacao",
          uf: "SP",
          chave_acesso: doc(1).chave,
          tipo_evento: "210200",
        }),
      })
    ).json()) as { id: string; status: string; numero_protocolo: string };
    assert.equal(man.status, "registrado");
    assert.equal(man.numero_protocolo, "891000000000001");
    assert.equal(
      (
        await fetch(`${base}/distribuicao/nfe/manifestacoes/${man.id}?ambiente=homologacao`, {
          headers: cab,
        })
      ).status,
      200,
    );
    const sem = await fetch(`${base}/distribuicao/nfe/manifestacoes`, {
      method: "POST",
      headers: cab,
      body: JSON.stringify({
        cpf_cnpj: CNPJ,
        ambiente: "homologacao",
        uf: "SP",
        chave_acesso: doc(1).chave,
        tipo_evento: "210240",
        justificativa: "curta",
      }),
    });
    assert.equal(sem.status, 400);
    const cfg = await fetch(`${base}/empresas/${CNPJ}/distnfe`, {
      method: "PUT",
      headers: cab,
      body: JSON.stringify({
        ambiente: "homologacao",
        distribuicao_automatica: true,
        distribuicao_intervalo_horas: 6,
        ciencia_automatica: false,
      }),
    });
    assert.equal(
      ((await cfg.json()) as { distribuicao_intervalo_horas: number }).distribuicao_intervalo_horas,
      6,
    );
    assert.equal(
      (
        (await (
          await fetch(`${base}/empresas/${CNPJ}/distnfe?ambiente=homologacao`, { headers: cab })
        ).json()) as { distribuicao_automatica: boolean }
      ).distribuicao_automatica,
      true,
    );
  } finally {
    servidor.close();
  }
});
