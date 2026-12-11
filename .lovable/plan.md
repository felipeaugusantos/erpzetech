# Formação de preço do produto (parte 1)

Nova aba "Formação de preço" no cadastro do produto, inspirada na tela do Autcom.

## O que o cliente verá
1. **Preço de compra líquido**: preço de compra menos até 6 descontos (% ou R$).
2. **Preço de custo**: − ICMS de entrada, − impostos federais (PIS/COFINS a recuperar), + IPI, + frete (% ou R$), + acréscimo financeiro, + substituição tributária, − descontos de boleto.
3. **Custo real**: + "boca de caixa", + ICMS de saída, + impostos federais, + despesas operacionais.
4. **Tabelas de preço** (até 7, nome livre: Varejo, Atacado…): margem → preço de venda, com CBS, IBS e IS por cima e "Preço com impostos".
5. Botão "Usar como preço de venda" que leva o valor de uma tabela para o preço atual do produto (só ao salvar).
6. Atalho "Preencher pela última nota de entrada" puxando custo, frete, IPI e ST já rateados.

## Regras
- Valores em R$ com 2 casas na tela, cálculo sem arredondar no meio.
- Base de CBS/IBS segue o motor já existente (ano escolhido: 2026 ou simulação 2027).
- Só administrador, gestor e financeiro alteram; demais só veem.
- Nada muda nas notas fiscais nem no PDV até o cliente aplicar o preço.

## Detalhes técnicos
- Tabela `produto_formacao_preco` (1 por produto, tenant, RLS por papel) com os percentuais/valores em jsonb validado.
- Tabela `tabelas_preco` (por empresa) + `produto_precos_tabela` (produto × tabela, margem, preço).
- Cálculo puro em `src/lib/formacao-preco.ts` com testes (descontos em cascata, margem, impostos).
- Aba nova em `produtos.tsx`; `precos.tsx` passa a listar as tabelas.

## Fora desta parte
Comparativo 2026 × 2027 lado a lado e uso das tabelas no PDV/pedido.
