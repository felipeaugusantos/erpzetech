import assert from "node:assert/strict";
import { test } from "node:test";
import { lerIdentificacaoLaudo } from "../src/lib/laudo-exame-pdf.ts";

// Trecho do laudo de ultrassom da Amora (com os espaços invisíveis que o PDF traz).
const ultrassom = `Animal: Amora\u200B               Espécie: Felina          Raça: SRD
Sexo: Fêmea              Idade: 2 anos
Proprietário: Marli\u200B               \u200B        Vet. solicitante: Dra Bruna
Relatório Ultrassonográfico
Fígado: de contornos definidos, ducto biliar mensurando 0,38cm.`;

test("laudo descritivo identifica paciente e espécie para guardar só o PDF", () => {
  const laudo = lerIdentificacaoLaudo(ultrassom);
  assert.equal(laudo?.paciente, "Amora");
  assert.equal(laudo?.especie, "gato");
  assert.deepEqual(laudo?.itens, []);
});

test("sem espécie reconhecível não identifica", () => {
  assert.equal(lerIdentificacaoLaudo("Animal: Amora\nEspécie: Ave"), null);
});
