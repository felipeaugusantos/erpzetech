import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  entradaTesteWhatsApp,
  limiteTesteWhatsApp,
  textoTesteWhatsApp,
} from "../src/lib/whatsapp-teste.ts";
import { MENSAGEM_PADRAO, montarMensagem } from "../src/lib/contato-pet.ts";
import { RODAPE_SAIR } from "../src/lib/whatsapp-despacho.ts";

const dados = {
  numero: "(16) 99999-0000",
  modelo: "vacina_antes",
  tutor: "Ana Silva",
  pet: "Thor",
  data: "2026-11-20",
  itens: "V10",
};
describe("teste do lembrete da clínica", () => {
  it("normaliza o número digitado com DDD", () => {
    assert.equal(entradaTesteWhatsApp.parse(dados).numero, "5516999990000");
    assert.equal(entradaTesteWhatsApp.safeParse({ ...dados, numero: "999" }).success, false);
  });
  for (const modelo of ["vacina_antes", "vacina_atrasada", "consulta_antes"] as const) {
    it(`envia o texto real do modelo ${modelo}`, () => {
      const entrada = entradaTesteWhatsApp.parse({ ...dados, modelo });
      assert.equal(
        textoTesteWhatsApp(entrada, "Minha clínica"),
        montarMensagem(MENSAGEM_PADRAO[modelo], {
          tutor: "Ana Silva",
          pet: "Thor",
          loja: "Minha clínica",
          data: "20/11/2026",
          itens: "V10",
        }) + RODAPE_SAIR,
      );
    });
  }
  it("prefere o modelo salvo pela empresa e preenche todas as datas", () => {
    assert.equal(
      textoTesteWhatsApp(
        entradaTesteWhatsApp.parse(dados),
        "Clínica",
        "{tutor}, {pet}: {data} / {data} · {itens}",
      ),
      "Ana, Thor: 20/11/2026 / 20/11/2026 · V10",
    );
  });
});

describe("teste do lembrete: limites por pessoa", () => {
  const agora = new Date("2027-01-10T12:00:00Z");
  const em = (iso: string, numero = "5516999990000") => ({ numero, created_at: iso });
  it("aceita até 10 testes em 24 horas e recusa o seguinte", () => {
    const nove = Array.from({ length: 9 }, () => em("2027-01-10T08:00:00Z"));
    assert.equal(limiteTesteWhatsApp(nove, "5516999990000", agora), null);
    assert.match(
      limiteTesteWhatsApp([...nove, em("2027-01-10T09:00:00Z")], "5516999990000", agora) ?? "",
      /10 testes por dia/,
    );
    const ontem = Array.from({ length: 10 }, () => em("2027-01-09T11:00:00Z"));
    assert.equal(limiteTesteWhatsApp(ontem, "5516999990000", agora), null);
  });
  it("recusa um terceiro número diferente em 30 dias", () => {
    const dois = [em("2027-01-02T08:00:00Z", "5516911110000"), em("2027-01-05T08:00:00Z", "5516922220000")];
    assert.match(limiteTesteWhatsApp(dois, "5516933330000", agora) ?? "", /2 números diferentes/);
    assert.equal(limiteTesteWhatsApp(dois, "5516922220000", agora), null);
    assert.equal(limiteTesteWhatsApp(dois.slice(0, 1), "5516933330000", agora), null);
    const antigos = [em("2026-12-01T08:00:00Z", "5516911110000"), em("2026-12-02T08:00:00Z", "5516922220000")];
    assert.equal(limiteTesteWhatsApp(antigos, "5516933330000", agora), null);
  });
});
