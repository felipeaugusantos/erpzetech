import assert from "node:assert/strict";
import { test } from "node:test";
import {
  receitaControlada,
  viasDoDocumento,
  faltaControleReceita,
  numeroDoDocumento,
  faltaMagistral,
} from "../src/lib/documentos-clinica.ts";

test("preparação magistral tem três vias sem mudar controlados anteriores", () => {
  assert.deepEqual(
    viasDoDocumento({ modalidade_receita: "magistral", controlado: true }),
    [1, 2, 3],
  );
  assert.deepEqual(viasDoDocumento({ controlado: true }), [1, 2]);
});
test("número magistral combina cadastro MAPA, sequencial e dois dígitos do ano", () => {
  assert.equal(
    numeroDoDocumento({
      numero: 1,
      ano: 2026,
      modalidade_receita: "magistral",
      registro_mapa: "12345",
    }),
    "12345/00001/26",
  );
  assert.equal(
    numeroDoDocumento({
      numero: 42,
      ano: 2027,
      modalidade_receita: "magistral",
      registro_mapa: "12345",
    }),
    "12345/00042/27",
  );
  assert.equal(numeroDoDocumento({ numero: 1, ano: 2026 }), "00001/2026");
});
test("magistral exige forma farmacêutica e substâncias com concentrações", () => {
  const p = {
    endereco: "Rua A, 1",
    email: "teste@example.com",
    telefone: "16999999999",
    local: "Ribeirão Preto/SP",
  };
  assert.deepEqual(
    faltaMagistral([{ medicamento: "Teste", posologia: "Teste", quantidade: "1 frasco" }], p),
    ["forma farmacêutica, substâncias ativas e concentrações de cada preparação"],
  );
  assert.deepEqual(
    faltaMagistral(
      [
        {
          medicamento: "Teste",
          posologia: "Teste",
          quantidade: "1 frasco",
          forma_farmaceutica: "Solução",
          formulacao: "Substância fictícia 1 mg/ml",
        },
      ],
      p,
    ),
    [],
  );
});
test("magistral exige endereço, e-mail, telefone e local do prescritor", () => {
  assert.deepEqual(faltaMagistral([], { endereco: "", email: "", telefone: "", local: "" }), [
    "endereço, e-mail, telefone e local do prescritor",
  ]);
});
test("quantidade magistral deve iniciar em algarismo arábico", () => {
  assert.deepEqual(
    faltaMagistral(
      [
        {
          medicamento: "Teste",
          posologia: "Teste",
          quantidade: "um frasco",
          forma_farmaceutica: "Solução",
          formulacao: "Teste 1 mg/ml",
        },
      ],
      { endereco: "Rua A", email: "teste@example.com", telefone: "123", local: "SP" },
    ),
    ["quantidade em algarismos arábicos"],
  );
});

test("controlados geram duas vias, receita comum apenas uma", () => {
  assert.deepEqual(viasDoDocumento({ controlado: true }), [1, 2]);
  assert.deepEqual(viasDoDocumento({ itens: [{ controlado: true }] }), [1, 2]);
  assert.deepEqual(viasDoDocumento({ controlado: false }), [1]);
});
test("indicação de controlado é explícita, nunca inferida pelo medicamento", () => {
  assert.equal(receitaControlada({ itens: [{ controlado: false }] }), false);
  assert.equal(receitaControlada({ controlado: true }), true);
  assert.equal(receitaControlada({}), false);
});
test("controlado requer registro MAPA do veterinário", () => {
  assert.deepEqual(faltaControleReceita("", [], "", ""), ["o registro MAPA do veterinário"]);
  assert.deepEqual(faltaControleReceita("MAPA-123", [], "", ""), []);
});
test("quantidade é obrigatória para cada medicamento do controlado", () => {
  assert.deepEqual(
    faltaControleReceita("123", [{ medicamento: "Teste", posologia: "Teste" }], "", ""),
    ["a quantidade de cada medicamento"],
  );
  assert.deepEqual(
    faltaControleReceita(
      "123",
      [{ medicamento: "Teste", posologia: "Teste", quantidade: "1 frasco (um frasco)" }],
      "",
      "",
    ),
    [],
  );
});
test("referência de notificação exige número e órgão juntos sem gerar número oficial", () => {
  assert.deepEqual(faltaControleReceita("123", [], "ABC-42", ""), [
    "número e órgão da notificação juntos",
  ]);
  assert.deepEqual(faltaControleReceita("123", [], "", "MAPA/SIPEAGRO"), [
    "número e órgão da notificação juntos",
  ]);
  assert.deepEqual(faltaControleReceita("123", [], "ABC-42", "MAPA/SIPEAGRO"), []);
  assert.equal(numeroDoDocumento({ numero: 1, ano: 2026 }), "00001/2026");
});
