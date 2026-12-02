# Notas recebidas (manifestação do destinatário)

Tela `/nfe-recebidas` (menu Notas Fiscais). Busca as NF-e emitidas contra o CNPJ da empresa pela
Distribuição DF-e do emissor fiscal (ACBr) e registra a manifestação.

## Regra de ouro

- **Busca e ciência podem ser automáticas** (liga o administrador ou gestor, por empresa; vale a
  configuração `/empresas/{cnpj}/distnfe` do ACBr: busca a cada 1 a 24 h, ciência opcional).
- **Confirmar e recusar nunca são automáticos.** Só administrador, gestor ou financeiro.
  Desconhecimento (210220) e operação não realizada (210240) exigem justificativa de 15 a 255
  caracteres; não podem ser desfeitos na Sefaz.

## Onde fica cada coisa

- `src/lib/nfe-recebidas.ts`: regras puras (eventos, justificativa, CNPJ permitido, intervalo). Testado
  em `tests/nfe-recebidas.test.ts`.
- `src/lib/nfe-recebidas.functions.ts`: funções de servidor (painel, config, listar, buscar,
  manifestar, histórico). Conferem papel e empresa; o CNPJ pedido tem que ser de uma empresa da pessoa.
- `drizzle/migrations/0085_nfe_manifestacoes.sql`: auditoria (quem, quando, evento, protocolo). Sem
  acesso direto; o servidor lê e grava com a chave de serviço.

## Requisitos para funcionar

- CNPJ de 14 caracteres na empresa (CPF não recebe NF-e por este serviço).
- Certificado digital A1 da empresa cadastrado no emissor fiscal (o sistema guarda só os dados dele).
- A conta ACBr precisa ter o serviço de Distribuição NF-e liberado; a autenticação solicita
  `empresa nfe distribuicao-nfe` em `src/lib/acbr.server.ts`.
- A Sefaz limita a frequência das consultas: a busca manual respeita o intervalo mínimo
  (`ignorar_tempo_espera` fica sempre `false`, para não bloquear o CNPJ).

## Acompanhamento

- Todas as notas usam `/distribuicao/nfe/documentos` com `tipo_documento=nota`; pendentes usam o endpoint de notas sem manifestação conclusiva. A listagem é paginada.
- O histórico de dez consultas vem do emissor, por CNPJ autorizado e ambiente. Consultas em processamento são acompanhadas sem iniciar uma nova distribuição; a tela não anuncia conclusão antes do retorno final.
- A rotina automática é executada pelo emissor mesmo com o ERP fechado, conforme a configuração salva; não há um segundo agendador local. Ativar consulta não ativa ciência nem importa compras, estoque ou contas automaticamente.

Verificação em 02/12/2026: Firmino cadastrada e com certificado válido até 01/12/2027. Após a escolha explícita da Firmino Brindes (CNPJ 13322613000197), a configuração foi criada pelo `PUT /empresas/{cnpj}/distnfe` (200) e relida pelo GET (200): distribuição automática ligada, intervalo de 24 horas, ambiente de produção e ciência automática desligada. O 404 anterior indicava configuração ainda não criada, não falha de cadastro.

O 403 (`InsufficientPermissions`) foi diagnosticado como ausência do escopo `distribuicao-nfe` no token, não falta de liberação da conta. Após adicionar esse escopo, as leituras reais de distribuições e documentos da Firmino responderam 200, ambas com listas vazias. A execução automática e a chegada de documentos ainda não foram observadas. Nenhuma distribuição manual, ciência ou manifestação foi enviada, nem compras ou estoque alterados. ZE REGISTRA retornou 404 no cadastro e não foi alterada.
