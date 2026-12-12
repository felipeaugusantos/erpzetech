# Controle interno de prescrições veterinárias

O botão **Medicamentos controlados**, nos Documentos do prontuário, registra a prescrição com pet, tutor, endereço, veterinário, CRMV, MAPA, medicamentos, quantidades e informações adicionais. O próprio veterinário pode guardar seu MAPA no formulário; a gestão também pode preenchê-lo em Profissionais.

## Rastreabilidade

- A sequência é por empresa e ano, compartilhada com os documentos clínicos existentes, no formato `00001/2026`. Não é uma numeração oficial de notificação.
- Cancelamentos mantêm o número e o histórico. Receitas controladas não podem ser excluídas. O contador conserva o maior número inclusive após exclusão de documentos comuns.
- MAPA, nomes do paciente/veterinário e endereço do tutor são preservados na emissão. Mudanças nos cadastros não reescrevem receitas novas.
- Número e órgão da notificação oficial podem ser informados juntos como referência, sem geração nem validação automática pelo sistema.
- A tela Receitas permite filtrar controlados e consultar o ano, mantendo canceladas visíveis.
- Impressão e PDF oferecem duas cópias explicitamente identificadas como registro interno. Não há assinatura digital, dispensação automática, movimento de estoque nem integração com SIPEAGRO/SNCR.

## Limites regulatórios

O registro MAPA do veterinário não equivale ao número da notificação. Não há garantia universal de aceitação de duas vias ou de assinatura manuscrita: medicamento veterinário sob MAPA e medicamento sujeito ao regime sanitário da Anvisa seguem regras diferentes. O profissional deve usar a notificação/receituário e assinatura aplicáveis; esta impressão não os substitui.

Referências oficiais consultadas em 12/12/2026:

- [MAPA — cadastro de médicos veterinários e SIPEAGRO](https://www.gov.br/agricultura/pt-br/assuntos/insumos-agropecuarios/insumos-pecuarios/produtos-veterinarios/cadastro-de-medicos-veterinarios)
- [MAPA — emissão de notificação de receita ou aquisição](https://www.gov.br/agricultura/pt-br/assuntos/insumos-agropecuarios/insumos-pecuarios/produtos-veterinarios/cadastro-de-medicos-veterinarios/quero-emitir-notificacao-de-receita-veterinaria-ou-de-aquisicao-por-medico-veterinario)
- [Anvisa — SNCR para prescritores](https://www.gov.br/anvisa/pt-br/assuntos/medicamentos/controlados/sncr/prescritores)
- [CFMV — normas de prescrição de medicamentos controlados](https://www.cfmv.gov.br/cfmv-acompanha-tratativas-da-anvisa-sobre-normas-de-prescricao-de-medicamentos-controlados/comunicacao/noticias/2026/02/14/)
