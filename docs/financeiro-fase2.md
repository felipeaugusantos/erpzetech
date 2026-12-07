# Financeiro — fase 2

## Baixas em lote

Em Contas a pagar e Contas a receber, administrador, gestor e financeiro selecionam até 100 títulos em aberto ou parciais. A confirmação usa uma data, forma e conta bancária ou caixa para o conjunto, com principal, juros, multa e desconto revisados por título.

O banco grava o conjunto em uma transação: qualquer recusa desfaz todas as baixas. Reenviar a mesma confirmação devolve as baixas originais; mudar dados com a mesma chave é recusado. O principal quita o título, enquanto o líquido movimenta o banco/caixa. Cada baixa permanece estornável pelo histórico existente. Não há conciliação automática de vários títulos com uma única linha de extrato nesta fase.

## Recorrências mensais

O botão Recorrências nas duas telas permite cadastrar descrição, valor mensal, primeiro vencimento, data final opcional, pessoa, categoria e forma. Títulos do mês são lançados imediatamente, ainda em aberto. Meses futuros entram na rodada diária, respeitando o dia original: 31 de janeiro → 28/29 de fevereiro → 31 de março.

Pausar interrompe gerações futuras, sem cancelar ou pagar títulos existentes. Retomar não gera os meses anteriores da pausa. O valor da configuração não é editado retroativamente: para mudar uma obrigação, pause a anterior e cadastre outra, conferindo os títulos do mês que já existem. Cancelar um título não o recria na rodada seguinte. Recorrências não usam crediário.

A rotina `financeiro_recorrencias_gerar()` é exclusiva do serviço. O agendamento SQL `financeiro-recorrencias-diario`, criado no Cloud, executa às 03h05 UTC (00h05 em Brasília), uma vez por dia. Uma interrupção pode atrasar novos títulos até a próxima rodada; o primeiro título também é gerado no cadastro. Empresas suspensas são puladas e falhas individuais ficam em `erro_geracao`, exibidas na lista, sem impedir outras empresas.

## Comprovantes e boletos

No Histórico de cada título, anexar PDF, JPG ou PNG de até 10 MB, abrir e excluir com confirmação. O bucket `financeiro-documentos` é privado; seus caminhos são empresa/tipo/título/arquivo. As políticas consultam o próprio título com RLS, incluindo restrições de filial, salão, contador e suspensão. Envio/exclusão exigem administrador, gestor ou financeiro; leitura nunca amplia a permissão do título. Links de leitura duram 60 segundos e não são persistidos no cache.

## Verificações

- `tests/financeiro-fase2.test.ts`, `tests/baixa-ajustes.test.ts`, `tests/financeiro.test.ts`: cálculos, datas e arquivos.
- `supabase/ci/financeiro-fase2.sql`: transação, reenvio, isolamento, autorização, geração mensal, pausa, data final e documentos; roda com rollback no PostgreSQL de teste.
- Regressões: ajustes, estornos, parcelas e DRE.
- Navegador: empresa isolada, pagamentos e recebimentos em lote, histórico, comprovante salvo/lido/excluído, recorrências de despesa e receita, pausa/retomada e celular; títulos de teste estornados/cancelados e recorrências pausadas.
