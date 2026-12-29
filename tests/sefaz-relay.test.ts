import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import {
  criarServidor,
  destino,
  enviadorSefaz,
  envelopeSoap,
  type Enviador,
  type PedidoEnvio,
} from "../servicos/sefaz-relay/relay.ts";
import { enviarSefaz } from "../src/lib/sefaz-relay.server.ts";

const TOKEN = "t".repeat(40);
const SENHA_SECRETA = "senha-super-secreta";

async function comServidor(enviar: Enviador, fn: (url: string) => Promise<void>) {
  const servidor = criarServidor({ token: TOKEN, enviar });
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  const { port } = servidor.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((ok) => servidor.close(ok));
  }
}

const pedido = (extra: Record<string, unknown> = {}) => ({
  uf: "SP",
  ambiente: "homologacao",
  servico: "status",
  xml: `<?xml version="1.0"?><consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>2</tpAmb></consStatServ>`,
  pfx: Buffer.from("pfx-falso").toString("base64"),
  senha: SENHA_SECRETA,
  ...extra,
});

async function chamar(url: string, corpo: unknown, token: string | null = TOKEN) {
  return fetch(`${url}/v1/sefaz`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(corpo),
  });
}

test("destinos vêm de lista fechada: UF desconhecida e host injetado são recusados", () => {
  assert.equal(destino("SP", "homologacao", "status")?.host, "homologacao.nfe.fazenda.sp.gov.br");
  assert.equal(destino("XX", "homologacao", "status"), null);
  assert.equal(destino("evil.com/#", "producao", "status"), null);
});

test("envelope SOAP usa o namespace do serviço e tira a declaração XML da mensagem", () => {
  const e = envelopeSoap("NFeStatusServico4", `<?xml version="1.0"?>\n<consStatServ/>`);
  assert.match(
    e,
    /<nfeDadosMsg xmlns="http:\/\/www\.portalfiscal\.inf\.br\/nfe\/wsdl\/NFeStatusServico4"><consStatServ\/><\/nfeDadosMsg>/,
  );
  assert.equal(e.match(/<\?xml/g)?.length, 1);
});

test("recusa sem token ou com token errado, sem chamar a Sefaz", async () => {
  let chamadas = 0;
  await comServidor(
    async () => (chamadas++, { httpStatus: 200, corpo: "" }),
    async (url) => {
      assert.equal((await chamar(url, pedido(), null)).status, 401);
      assert.equal((await chamar(url, pedido(), "x".repeat(40))).status, 401);
      assert.equal(chamadas, 0);
    },
  );
});

test("envia o SOAP ao host da lista, devolve cStat e xMotivo e repassa o certificado só ao enviador", async () => {
  let recebido: PedidoEnvio | null = null;
  const logs: string[] = [];
  const original = console.log;
  console.log = (...a: unknown[]) => void logs.push(a.join(" "));
  try {
    await comServidor(
      async (p) => {
        recebido = p;
        return {
          httpStatus: 200,
          corpo:
            "<retConsStatServ><cStat>107</cStat><xMotivo>Serviço em Operação</xMotivo></retConsStatServ>",
        };
      },
      async (url) => {
        const r = await chamar(url, pedido());
        assert.equal(r.status, 200);
        const j = (await r.json()) as Record<string, unknown>;
        assert.equal(j["cStat"], "107");
        assert.equal(j["xMotivo"], "Serviço em Operação");
        assert.doesNotMatch(JSON.stringify(j), new RegExp(SENHA_SECRETA));
      },
    );
  } finally {
    console.log = original;
  }
  const p = recebido as PedidoEnvio | null;
  assert.equal(p?.host, "homologacao.nfe.fazenda.sp.gov.br");
  assert.equal(p?.path, "/ws/nfestatusservico4.asmx");
  assert.equal(p?.senha, SENHA_SECRETA);
  assert.ok(logs.length > 0);
  assert.doesNotMatch(logs.join("\n"), new RegExp(SENHA_SECRETA));
});

test("pedido inválido e falha do enviador não vazam senha nem certificado", async () => {
  const logs: string[] = [];
  const original = console.log;
  console.log = (...a: unknown[]) => void logs.push(a.join(" "));
  try {
    await comServidor(
      async () => {
        throw new Error(`falha com ${SENHA_SECRETA}`);
      },
      async (url) => {
        assert.equal((await chamar(url, pedido({ ambiente: "teste" }))).status, 400);
        assert.equal((await chamar(url, pedido({ servico: "../../x" }))).status, 400);
        assert.equal((await chamar(url, pedido({ uf: "RJ" }))).status, 400);
        assert.equal((await chamar(url, pedido({ senha: "" }))).status, 400);
        const r = await chamar(url, pedido());
        assert.equal(r.status, 500);
        assert.doesNotMatch(await r.text(), new RegExp(SENHA_SECRETA));
      },
    );
  } finally {
    console.log = original;
  }
  assert.doesNotMatch(logs.join("\n"), new RegExp(SENHA_SECRETA));
});

test("certificado ilegível vira erro 422 claro, sem abrir conexão", async () => {
  const enviar = enviadorSefaz({ inseguroHomologacao: true });
  await comServidor(enviar, async (url) => {
    const r = await chamar(url, pedido());
    assert.equal(r.status, 422);
    const { erro } = (await r.json()) as { erro: string };
    assert.match(erro, /certificado/i);
    assert.doesNotMatch(erro, new RegExp(SENHA_SECRETA));
  });
});

test("cliente do sistema fala com o serviço e traduz recusas sem expor segredos", async () => {
  const ant = { u: process.env["SEFAZ_RELAY_URL"], t: process.env["SEFAZ_RELAY_TOKEN"] };
  try {
    await comServidor(
      async () => ({ httpStatus: 200, corpo: "<r><cStat>107</cStat><xMotivo>ok</xMotivo></r>" }),
      async (url) => {
        process.env["SEFAZ_RELAY_URL"] = url;
        process.env["SEFAZ_RELAY_TOKEN"] = TOKEN;
        const base = {
          uf: "SP",
          ambiente: "homologacao" as const,
          servico: "status" as const,
          xml: "<a/>",
          pfxBase64: "QQ==",
          senha: SENHA_SECRETA,
        };
        assert.equal((await enviarSefaz(base)).cStat, "107");
        await assert.rejects(enviarSefaz({ ...base, uf: "RJ" }), /ainda não é atendida/);
        process.env["SEFAZ_RELAY_TOKEN"] = "x".repeat(40);
        await assert.rejects(enviarSefaz(base), (e: Error) => !e.message.includes(SENHA_SECRETA));
      },
    );
    delete process.env["SEFAZ_RELAY_URL"];
    await assert.rejects(
      enviarSefaz({
        uf: "SP",
        ambiente: "homologacao",
        servico: "status",
        xml: "<a/>",
        pfxBase64: "QQ==",
        senha: "x",
      }),
      /não está configurado/,
    );
  } finally {
    for (const [k, v] of [
      ["SEFAZ_RELAY_URL", ant.u],
      ["SEFAZ_RELAY_TOKEN", ant.t],
    ] as const) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("distribuição de DF-e: só no Ambiente Nacional, com o embrulho próprio do web service", () => {
  const path = "/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx";
  const producao = destino("AN", "producao", "distribuicao");
  assert.equal(producao?.host, "www1.nfe.fazenda.gov.br");
  assert.equal(producao?.path, path);
  assert.equal(destino("AN", "homologacao", "distribuicao")?.host, "hom1.nfe.fazenda.gov.br");
  assert.equal(destino("SP", "producao", "distribuicao"), null);
  assert.equal(destino("AN", "producao", "status"), null);
  const ns = "http://www.portalfiscal.inf.br/nfe/wsdl/NFeDistribuicaoDFe";
  assert.ok(
    envelopeSoap(producao!.wsdl, "<distDFeInt/>", producao!.operacao).includes(
      `<soap12:Body><nfeDistDFeInteresse xmlns="${ns}"><nfeDadosMsg><distDFeInt/></nfeDadosMsg></nfeDistDFeInteresse></soap12:Body>`,
    ),
  );
  assert.ok(!envelopeSoap("NFeStatusServico4", "<x/>").includes("nfeDistDFeInteresse"));
});

test("evento no Ambiente Nacional (manifestação), sem mudar o envio de eventos por UF", () => {
  const path = "/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx";
  const producao = destino("AN", "producao", "evento");
  assert.deepEqual(producao, {
    host: "www.nfe.fazenda.gov.br",
    path,
    wsdl: "NFeRecepcaoEvento4",
  });
  assert.equal(destino("AN", "homologacao", "evento")?.host, "hom1.nfe.fazenda.gov.br");
  assert.equal(destino("SP", "homologacao", "evento")?.host, "homologacao.nfe.fazenda.sp.gov.br");
});

test("na distribuição o log diz o motivo, a numeração e quantos documentos vieram, sem CNPJ nem conteúdo", async () => {
  const logs: string[] = [];
  const original = console.log;
  console.log = (...a: unknown[]) => void logs.push(a.join(" "));
  try {
    await comServidor(
      async () => ({
        httpStatus: 200,
        corpo:
          "<retDistDFeInt><cStat>138</cStat><xMotivo>Documento(s)\nlocalizado(s)</xMotivo><ultNSU>000000000000050</ultNSU>" +
          '<maxNSU>000000000001534</maxNSU><loteDistDFeInt><docZip NSU="1" schema="resNFe_v1.01.xsd">CONTEUDO1</docZip>' +
          '<docZip NSU="2" schema="resEvento_v1.01.xsd">CONTEUDO2</docZip></loteDistDFeInt></retDistDFeInt>',
      }),
      async (url) => {
        await chamar(
          url,
          pedido({
            uf: "AN",
            servico: "distribuicao",
            xml: "<distDFeInt><CNPJ>12345678000195</CNPJ><distNSU><ultNSU>000000000000000</ultNSU></distNSU></distDFeInt>",
          }),
        );
      },
    );
  } finally {
    console.log = original;
  }
  const linha = logs.join("\n");
  assert.match(linha, /cStat=138/);
  assert.match(linha, /pedido=000000000000000 ultNSU=000000000000050 maxNSU=000000000001534/);
  assert.match(linha, /docs=resNFe:1,resEvento:1/);
  assert.match(linha, /motivo="Documento\(s\) localizado\(s\)"/);
  assert.equal(logs.length, 1);
  assert.doesNotMatch(linha, /12345678000195|CONTEUDO|senha-super-secreta/);
});
