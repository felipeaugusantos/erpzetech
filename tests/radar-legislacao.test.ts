import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chaveDoTitulo,
  dataDoTitulo,
  lerDocumentosNfe,
  lerNormasMapa,
  montarChamadoRadar,
  separarNovidades,
} from "../src/lib/radar-legislacao.ts";

const SVRS = `
<article class="conteudo-lista__item clearfix"><header>
<time class="conteudo-lista__item__datahora" datetime=" 09/12/2026"> 09/12/2026 </time>
<h2><a href="#" onclick="download_arquivo_estatico('NFE', 3, 'NT_2025.002_v1.61_RTC.pdf');">Nota T&#233;cnica 2025.002 v1.61 - RTC</a></h2>
</header><p><p>Ajustes em Regras de Valida&#231;&#227;o.</p></p></article>
<article class="conteudo-lista__item clearfix"><header>
<time datetime=" 01/11/2026"> 01/11/2026 </time>
<h2><a href="#" onclick="download_arquivo_estatico('NFE', 3, 'NT_2025.002_v1.60_RTC.pdf');">Nota T&#233;cnica 2025.002 v1.60 - RTC</a></h2>
</header></article>`;

const MAPA = `
<a href="/agricultura/pt-br/acesso-a-informacao/institucional/atos-normativos">Atos Normativos</a>
<p><a class="internal-link" href="https://www.gov.br/agricultura/legislacao-1/portaria/PortariaMAPA837.pdf">Portaria MAPA n.º 837, de 23 de setembro de 2025</a> - Estabelece o Regime de Controle Especial.</p>
<p><a href="https://www.in.gov.br/en/web/dou/-/portaria-1600">Portaria SDA/MAPA nº 1.600, de 13 de abril de 2026</a> – Altera a lista de substâncias.</p>
<p><a href="/outra">Portaria MAPA n.º 837, de 23 de setembro de 2025</a></p>`;

test("lê as publicações da NF-e com data, resumo e link de download", () => {
  const itens = lerDocumentosNfe(SVRS, "https://dfe-portal.svrs.rs.gov.br/Nfe/Documentos");
  assert.equal(itens.length, 2);
  assert.deepEqual(itens[0], {
    chave: "3:nt_2025.002_v1.61_rtc.pdf",
    titulo: "Nota Técnica 2025.002 v1.61 - RTC",
    resumo: "Ajustes em Regras de Validação.",
    url: "https://dfe-portal.svrs.rs.gov.br/NFE/DownloadArquivoEstatico/?sistema=NFE&tipoArquivo=3&nomeArquivo=NT_2025.002_v1.61_RTC.pdf",
    publicadoEm: "2026-12-09",
  });
  assert.equal(itens[1]?.resumo, null);
});

test("lê só as normas do MAPA, sem menus nem repetidas", () => {
  const itens = lerNormasMapa(MAPA, "https://www.gov.br/agricultura/legislacao-1/portaria");
  assert.deepEqual(
    itens.map((i) => i.titulo),
    [
      "Portaria MAPA n.º 837, de 23 de setembro de 2025",
      "Portaria SDA/MAPA nº 1.600, de 13 de abril de 2026",
    ],
  );
  assert.equal(itens[0]?.resumo, "Estabelece o Regime de Controle Especial.");
  assert.equal(itens[0]?.publicadoEm, "2025-09-23");
  assert.equal(itens[1]?.resumo, "Altera a lista de substâncias.");
});

test("a mesma norma com acento ou caixa diferente tem a mesma chave", () => {
  assert.equal(
    chaveDoTitulo("PORTARIA MAPA Nº 837, DE 23 DE SETEMBRO DE 2025"),
    chaveDoTitulo("Portaria MAPA n.º 837, de 23 de setembro de 2025"),
  );
  assert.equal(dataDoTitulo("Portaria nº 45, de 1º de abril de 2014"), "2014-04-01");
  assert.equal(dataDoTitulo("Nota Técnica 2025.002"), null);
});

test("a primeira leitura de uma fonte vira base e não abre chamado", () => {
  const lidos = lerDocumentosNfe(SVRS, "https://dfe-portal.svrs.rs.gov.br/Nfe/Documentos");
  const primeira = separarNovidades(lidos, new Set(), false);
  assert.equal(primeira.base.length, 2);
  assert.equal(primeira.novos.length, 0);
});

test("depois da base, só a publicação ainda não registrada é novidade", () => {
  const lidos = lerDocumentosNfe(SVRS, "https://dfe-portal.svrs.rs.gov.br/Nfe/Documentos");
  const r = separarNovidades(lidos, new Set(["3:nt_2025.002_v1.60_rtc.pdf"]), true);
  assert.deepEqual(
    r.novos.map((i) => i.chave),
    ["3:nt_2025.002_v1.61_rtc.pdf"],
  );
  assert.equal(r.base.length, 0);
  assert.equal(separarNovidades(lidos, new Set(lidos.map((i) => i.chave)), true).novos.length, 0);
});

test("o chamado identifica a área, o documento oficial e não promete vigência", () => {
  const c = montarChamadoRadar(
    {
      titulo: "Nota Técnica 2025.002 v1.61 - RTC",
      resumo: "Ajustes em Regras de Validação.",
      url: "https://exemplo.gov.br/nt.pdf",
      publicadoEm: "2026-12-09",
    },
    { area: "nfe", nome: "Portal da NF-e", url: "https://exemplo.gov.br/docs" },
  );
  assert.equal(c.subject, "[Radar NF-e] Nota Técnica 2025.002 v1.61 - RTC");
  assert.match(c.description, /Data: 09\/12\/2026/);
  assert.match(c.description, /https:\/\/exemplo\.gov\.br\/nt\.pdf/);
  assert.match(c.description, /Ajustes em Regras de Validação\./);
  assert.equal(c.priority, "normal");
});

test("aviso à equipe: números de WhatsApp aceitos, com o 55 acrescentado e sem repetir", async () => {
  const { lerTelefonesDeAviso, telefoneDeAviso } = await import("../src/lib/radar-legislacao.ts");
  assert.equal(telefoneDeAviso("(16) 98854-7561"), "5516988547561");
  assert.equal(telefoneDeAviso("+55 16 98854-7561"), "5516988547561");
  assert.equal(telefoneDeAviso("98854-7561"), null);
  assert.deepEqual(lerTelefonesDeAviso("(16) 98854-7561\n5516988547561; 123, 1633334444"), {
    validos: ["5516988547561", "551633334444"],
    invalidos: ["123"],
  });
});

test("aviso à equipe: leva título, link oficial e o chamado, e alerta quando o chamado não abriu", async () => {
  const { montarAvisoRadar } = await import("../src/lib/radar-legislacao.ts");
  const um = montarAvisoRadar([
    {
      titulo: "Portaria X",
      url: "https://gov.br/x",
      area: "mapa",
      situacao: "chamado_aberto",
      chamadoNumero: "57",
    },
  ]);
  assert.equal(um.assunto, "Radar de legislação: 1 publicação nova (MAPA)");
  assert.match(
    um.texto,
    /1\. \[MAPA\] Portaria X\nhttps:\/\/gov\.br\/x\nChamado nº 57 aberto na central\./,
  );
  const dois = montarAvisoRadar([
    {
      titulo: "Portaria X",
      url: "https://gov.br/x",
      area: "mapa",
      situacao: "chamado_aberto",
      chamadoNumero: null,
    },
    {
      titulo: "NT 2027.001",
      url: "https://svrs/nt",
      area: "nfe",
      situacao: "falha",
      chamadoNumero: null,
    },
  ]);
  assert.equal(dois.assunto, "Radar de legislação: 2 publicações novas");
  assert.match(
    dois.texto,
    /2\. \[NF-e\] NT 2027\.001\nhttps:\/\/svrs\/nt\nATENÇÃO: o chamado não abriu/,
  );
});
