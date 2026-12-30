# Roadmap

## Página inicial — revisão antes da divulgação
- [x] Testes grátis abrem Criar conta e Entrar abre o acesso existente; contratação do Essencial direcionada à equipe. Destinos do WhatsApp, planos, funcionalidades, contato, termos e privacidade conferidos no computador e no celular, sem criar conta nem enviar mensagem.
- [x] Condições do teste e implantação visíveis junto dos botões e preços; disponibilidade fiscal, módulos e venda sem internet esclarecidos. Página sem rolagem lateral; compilação OK.
- [ ] Dados legais para divulgação: razão social, CNPJ e foro ainda não informados; depende do usuário.

## Radar de legislação (MAPA e NF-e)
- [x] Leitura diária (06h10 de Brasília) do portal da NF-e e das páginas de legislação de produtos veterinários do MAPA; base inicial de 281 publicações sem chamado; tela Radar de legislação na área da equipe. 6 testes; tela conferida.
- [x] Avisos à equipe por WhatsApp e e-mail depois do chamado, com quadro de configuração e aviso de teste na tela do radar. 8 testes; tela conferida; e-mail de teste enviado.
- [ ] Aviso por WhatsApp só sai depois de conectar o número da empresa da equipe no sistema (hoje desconectado e a empresa da equipe não está na lista de empresas liberadas para o WhatsApp) e de cadastrar os números que recebem: depende do usuário.
- [ ] E-mail para outros endereços da equipe: depende de configurar um domínio de e-mail próprio; hoje vai só ao responsável pelo projeto.
- [ ] Publicar: a rotina diária só roda no site publicado depois da publicação.
- [ ] Abertura real de chamado na central ainda não exercitada (evitado para não criar chamado falso); conferir no primeiro caso real ou pelo botão Abrir chamado.
- [ ] Diário Oficial da União: a busca do DOU mudou de endereço e não foi incluída; hoje o MAPA é acompanhado pela página de legislação do próprio ministério.

## Emissão de NF-e pelo ACBrMonitorPLUS (no lugar da API paga)
Decidido em 15/12: o Monitor fica no computador de cada cliente, com o certificado da própria empresa. A API do ACBr continua como está até a troca ser validada.
- [ ] Contratar a assinatura ACBr Pro e instalar o ACBrMonitorPLUS num computador de teste: depende do usuário (ainda não tem a assinatura). Sem o programa instalado não há como validar o arquivo da nota.
- [ ] Escolha do emissor por empresa (API do ACBr ou Monitor no computador da empresa), mantendo a API como padrão.
- [ ] Fila de notas a emitir por empresa e conector instalado no computador do cliente, que busca a nota, entrega ao Monitor e devolve chave, protocolo, XML e motivo de rejeição; acesso do conector por código próprio de cada empresa.
- [ ] Arquivo da nota no formato do Monitor (venda, devolução, complementar e ajuste), validado em homologação com o programa real.
- [ ] Cancelamento, carta de correção, inutilização, consulta de situação, PDF e XML pelo Monitor.
- [ ] Guia de instalação para o cliente e aviso na tela quando o computador da empresa estiver desligado.

## Emissão de NF-e sem custo (assinatura no sistema + serviço de envio externo)
Decidido em 19/12: o ACBr Pro é pago e o Cloudflare do Lovable não envia certificado de cliente; o sistema assina o XML e um serviço fora do Lovable fala com a Sefaz por TLS mútuo (`servicos/sefaz-relay`).
- [x] Assinatura XMLDSig só com `node-forge`, conferida por fora (`scripts/poc-nfe-assinatura`)
- [x] TLS mútuo com a Sefaz-SP de homologação provado: status do serviço, `cStat 107`
- [x] Função de borda do Lovable testada em 19/12 e descartada para a Sefaz-SP: o A1 abre e a raiz ICP-Brasil é aceita, mas a Sefaz-SP só pede o certificado por renegociação TLS 1.2 (HelloRequest depois do pedido HTTP), que o Deno não faz ("connection reset"). O serviço de envio externo continua sendo o caminho. A SVRS pede o certificado no início da conexão.
- [x] Remover os arquivos do teste temporário da Sefaz-SP e revogar somente `SEFAZ_TESTE_TOKEN`; 10 testes das integrações fiscais preservadas passaram.
- [ ] Excluir a função `sefaz-status-teste` implantada: ferramenta bloqueou a exclusão até publicar/verificar a versão atual e executar a remoção numa conversa posterior; endpoint sem autorização continua respondendo 401.
- [x] Serviço de envio e cliente (`src/lib/sefaz-relay.server.ts`), 7 testes; não publicado
- [ ] Publicar o serviço (VPS ou máquina própria, HTTPS na frente) e cadastrar `SEFAZ_RELAY_URL` e `SEFAZ_RELAY_TOKEN`: depende do usuário
- [x] Cofre do certificado A1 (`fiscal_certificados`, AES-256-GCM, só `service_role`; chave nos segredos; rotação por versão): importação grava cifrado, remoção apaga; migração conferida num PostgreSQL local; 6 testes. Guia em `docs/certificado-cofre.md`. Falta cadastrar `CERTIFICADO_CHAVE_V1` e aplicar a migração: depende do usuário
- [x] Gerador do XML da NF-e (`src/lib/nfe-xml-emissao.ts`) e assinatura (`src/lib/nfe-assinatura.ts`): usa o mesmo objeto `infNFe` do emissor atual; chave, cNF/DV, fuso da UF, endereço do emitente e ordem dos campos (tabela gerada do XSD por `scripts/gerar-ordem-nfe.py`). Lote `enviNFe` validado contra o XSD oficial (venda e devolução, com IBS/CBS); 8 testes
- [x] Emissão ligada ao serviço de envio, opt-in por empresa (`fiscal_config.emissor = 'proprio'`, só homologação e SP): monta, assina, grava a chave antes de enviar, lê protocolo, consulta por chave e entrega o XML autorizado (`nfeProc`); conversão dos grupos ICMS (SN103/300/400→SN102, 41/50→40) achada pela validação no XSD; 13 variações validam no schema. Guia em `docs/emissor-proprio.md`
- [x] Passo a passo de implantação do serviço de envio (`docs/implantacao-servico-envio.md`, com arquivos de systemd, nginx e ambiente em `servicos/sefaz-relay/implantacao/`); partida do serviço conferida localmente, não numa VPS
- [x] Nota AUTORIZADA em homologação pela Sefaz-SP: Firmino Brindes, nº 000244, protocolo 135260011722492 (19/12). Endereço `envionfe.zeregistra.com.br` já aponta para a VPS (conferido nos servidores de nomes em 20/12).
- [x] Painel de emissões (`/nfe-painel`): situações, movimento por dia, taxa de autorização, pendentes e últimas notas, atualizado a cada 30 s. 3 testes; tela conferida com a conta da Firmino.
- [ ] Segunda nota de teste da Firmino (pedido nº 0003, R$ 624,00): CSOSN 102 registrado e conferido nos cinco produtos e itens do rascunho, conforme resposta do usuário; Sacolinha Voil sem NCM informado, não inventar; cliente Paris Eventos e Turismo registrado e conferido como ISENTO no cadastro e no rascunho; resta somente NCM da sacolinha.
- [x] Alternativa escolhida para CBS: XML local gerado e conferido, sem envio, assinatura ou protocolo. Placa do pedido 0003: 26 × R$14 = R$364 comerciais usados como base assumida, sem deduções fiscais; CBS R$3,28 e IBS R$0,36. Emitente, destinatário e tributação fictícios, sem alterar MEI da Firmino. 24 testes passaram; 3 verificações XSD puladas (schema indisponível). Não representa nota autorizada.
- [ ] Emissão e download do DANFE no site publicado: não conferidos (a sessão de teste só entra na pré-visualização).
- [ ] Trocar o token do conector exposto no chat e desligar `SEFAZ_INSEGURO=1` na VPS: depende do usuário.
- [ ] Cancelamento, carta de correção, inutilização, DANFE em PDF, contingência SVC, NFC-e e outras UFs no emissor próprio
- [ ] Botão na tela para escolher o emissor da empresa (hoje só por SQL, pela equipe)
- [ ] Cancelamento, carta de correção, inutilização e consulta pelo serviço; demais UFs; NFC-e
- [ ] Escolha do emissor por empresa (ACBr ou serviço próprio)

## Notas da versão 2026.12.12
- [x] Incluir MAPA, controlados, receitas magistrais em três vias e histórico no aviso, preservando as notas de 10/12 e os limites de assinatura/receituário oficial. Publicação não realizada nesta tarefa; repetição do aviso não diagnosticada.

## Preparações magistrais — Portaria MAPA 837/2025
- [x] Modalidade própria com três vias, número MAPA/sequencial/ano de dois dígitos e identificação do prescritor preservada.
- [x] Formulação e forma farmacêutica explícitas; impressão/PDF e histórico sem alterar documentos anteriores.
- [x] 22 testes passaram; emissão real em conta/clínica fictícias, número 12345/00001/26, PDF e impressão A4 com três páginas, histórico e celular conferidos. Dados preservados após alterar cadastros, exclusão recusada, emissões incompletas recusadas e sequência 1→2 após cancelamento. Receitas fictícias canceladas, cadastros/empresa desativados e acessos removidos. Não publicado; sem assinatura digital ou garantia de conformidade integral. Sequência compartilhada existente preservada; arquivo da terceira via assinada permanece responsabilidade do prescritor.

## Receitas de medicamentos controlados
- [x] Registro MAPA salvo no cadastro e na emissão; botão Medicamentos controlados e informações adicionais editáveis.
- [x] Numeração anual compartilhada, contador permanente sem reutilizar excluídos, filtro de controlados e duas vias na impressão/PDF; notificação oficial separada.
- [x] 17 testes passaram; emissão 00001/2026 pela tela, PDF e impressão A4 com duas páginas, histórico anual com endereço/MAPA, identidade preservada após mudar cadastros, celular sem transbordamento, cancelamento e sequência 1/2/3/4 sem reutilizar excluído, recusa sem endereço e por administração/visitantes. Receitas fictícias canceladas e clínica/acessos de teste desativados. Não publicado; registro interno não substitui SIPEAGRO/SNCR nem certifica validade.

## Identificação e número das receitas
- [x] Nome do pet/tutor preservados; endereço do tutor na impressão e PDF; número com cinco dígitos.
- [x] Endereço capturado na emissão e imutável; leitura conferida após alterar cadastro do tutor fictício. Receita emitida pela tela, número 00001/2026 e PDF baixado/examinado; computador e celular sem transbordamento; 12 testes passaram. Clínica de teste desativada e receita fictícia cancelada; nenhuma ficha real alterada. Controlados permanecem fora desta entrega; não publicado.

## Formação de preço (parte 1)
- [x] Calculadora no produto: compra líquida com 6 descontos, preço de custo, custo real, até 7 tabelas com margem, CBS, IBS e IS; "Usar como preço de venda". 6 testes; tela conferida.
- [ ] Preencher pela última nota de entrada (custo, frete, IPI, ST rateados).
- [ ] Tabelas de preço compartilhadas pela empresa e uso no PDV/pedido; comparativo 2026 × 2027.

## Cartões de exames em PDF
- [x] Retirar “Em preenchimento” dos cartões de PDF importado aberto, preservando o status clínico e a indicação de PDF importado.
- [x] Conferir abertura na aba da consulta: o botão Exames já restaura essa aba a cada abertura.
- [x] Três testes existentes passaram; lint e compilação automática sem erros. Prontuário abriu autenticado, mas a conta administrativa não apresentou pacientes para conferir o cartão real; nenhuma ficha alterada.

## CBS — planejamento 2027
- [x] Referência aprovada de 10,5%, CBS padrão de 10,4% após ajuste transitório; simulações separadas da emissão, sem estender a 2028.
- [x] Calculadora autenticada conferiu R$ 1.000 → CBS R$ 104 e IBS R$ 1, bloqueio de 2028 e aviso; simulador autenticado com seleção de 2027. Trinta testes fiscais passaram; compilação e lint OK. Não publicado.
- [ ] Liberar referência para emissão: depende de confirmar promulgação/publicação e requisitos fiscais aplicáveis.

## Financeiro — fase 4
- [x] Bradesco CNAB 400: configuração independente por conta, remessa registrada e prévia de retorno com validação de conta e baixas idempotentes. 36 testes passaram; empresa isolada conferiu salvar/reabrir configuração, download com 400 posições, retorno sintético, baixa principal R$150,50 + juros R$5,00, histórico e recusa de reimportação; computador/celular conferidos. Título de teste estornado/cancelado e cadastros temporários desativados. Sem envio real ao banco; não publicado.
- [x] Boletos por arquivo CNAB 240 FEBRABAN no contas a receber: remessa (P/Q) e retorno (T/U) com baixa idempotente na conta bancária escolhida.
- [ ] Homologar remessa Bradesco: depende do código/carteira do contrato e da validação do banco com arquivo real.
- [ ] PIX com baixa automática e DDA: dependem das credenciais do banco.

## Financeiro — fase 3
- [x] Inadimplência por faixa de atraso (a vencer, 1–30, 31–60, 61–90, 90+) no contas a receber.
- [x] Botão Cobrar abre o WhatsApp com mensagem pronta para clientes com telefone; nada é enviado sozinho.
- DRE já existia e foi mantido.

## Financeiro — fase 2
- [x] Baixas em lote atômicas e idempotentes com revisão dos valores por título, conta bancária/caixa e isolamento de empresa/filial.
- [x] Receitas e despesas recorrentes mensais com data final, pausa/retomada sem gerar meses pausados e geração automática diária às 00h05 de Brasília.
- [x] Comprovantes e boletos PDF/JPG/PNG privados vinculados aos títulos, com envio, abertura e exclusão confirmada no histórico.
- [x] 26 testes de lógica e 35 verificações do banco, além das regressões financeiras. Empresa exclusiva de teste confirmou pagamentos/recebimentos em lote, histórico, anexos persistentes, receitas/despesas recorrentes, pausa/retomada e formulários no celular; nenhum título real alterado. Todos os títulos de teste estornados/cancelados, documentos removidos e recorrências pausadas.
- Publicação não solicitada. A rotina diária está agendada no Cloud; sua primeira execução pelo relógio ainda não ocorreu. Geração por cadastro e repetição idempotente foram verificadas.

## Financeiro — fase 1
- [x] Baixa com principal, juros, multa, desconto e conta bancária explícita, preservando estornos; relatórios de caixa usam o líquido, saldo do título usa o principal.
- [x] Vincular linha pendente do extrato ao título com baixa e conciliação atômicas; entradas e saídas, banco do extrato e recusa de repetição conferidos.
- [x] 19 testes de lógica e 25 verificações novas do banco passaram, assim como estorno, parcelas e DRE existentes. Conta administrativa e empresa exclusivas de teste confirmaram gravação/leitura, reenvio, importação OFX, conciliação e estornos; títulos de teste estornados e cancelados, nenhum título real alterado. Computador/celular conferidos; publicação não solicitada.
- A rodada completa de testes parou em uma falha anterior do bulário (busca sem acento); os testes financeiros foram executados separadamente e passaram, sem mudar o bulário.

## Importação do certificado digital
- [x] Importar A1 .pfx/.p12 com senha pela configuração fiscal, validando CNPJ, chave privada e validade; arquivo e senha ficam somente com o emissor fiscal.
- [x] Seis testes passaram; tela autenticada confirmou recusa de arquivo inválido e limpeza de senha, sem substituir certificado existente; build e lint OK.
- [ ] Conferir importação real no emissor: depende do certificado A1 da empresa e sua senha, não fornecidos nesta solicitação.

## Shopee — módulo adicional
- [x] Tela de contratação e situação do módulo por empresa, sem preço presumido nem cobrança automática.
- [x] Gestão de liberação pela equipe Ze Tech, sem alterar outros módulos ou permissões.
- [x] Preferências de integração persistidas para empresas liberadas; sem simular conexão ou sincronização.
- [x] Conferir acesso, liberação/revogação e reabertura das preferências com testes e conta autorizada: 17 testes passaram; conferido na própria empresa, liberação temporária revogada e preferências restauradas; nenhuma cobrança, produto ou pedido criado.
- [ ] Conexão e sincronização reais de produtos, estoque e pedidos: dependem do aplicativo e credenciais oficiais da Shopee; fora desta etapa de preparação comercial.

- [x] Preparar configurações do assistente WhatsApp para todos os negócios, sem preço ou ativação: nome, boas-vindas, responsável humano e preferências de orçamento/agendamento. Salvar/reabrir conferido com conta real; nome temporário restaurado, sem mensagens ou cobrança.
- [ ] Assistente WhatsApp operacional 24 horas: recepção durável, respostas de IA, orçamento pelos preços da empresa, reserva real por agenda e transferência humana; adicional pago com preço ainda indefinido. Contratação e cobrança aguardam definição comercial; respostas reais ainda não ativadas.

- [x] Serviço cobrado, lote e vencimento opcionais na vacinação; sem seleção não cria cobrança, dados preenchidos continuam validados e autorização veterinária preservada. Tela autenticada e funções instaladas conferidas; testes passaram. Nenhuma aplicação real gravada.

- [x] Lote e vencimento manuais na aplicação de vacina, sem cadastro ou baixa de estoque; preservadas aplicações antigas e operações offline vinculadas ao estoque. 25 testes passaram; campos digitados conferidos com conta real e funções instaladas verificadas.
- [ ] Conferir gravação, leitura e cancelamento de aplicação manual com conta veterinária autorizada: conta disponível é administrativa sem vínculo veterinário; nenhuma aplicação real criada. Serviço cobrado não é mais obrigatório.

- [x] Laudo FIV/FeLV no prontuário via emissão veterinária existente, com amostra, data, produto, lote, validade e resultados explícitos; pet/tutor/veterinário vêm do documento salvo e logo da clínica também no PDF.

- [x] Segurança selecionada: páginas públicas só assinam logo validado pela empresa de origem; aplicar cotação exige administrador, gestor ou comprador antes de alterar valores.
- [ ] Segurança selecionada do teste WhatsApp: limitar destinatários mudaria o teste com número digitado solicitado; aguarda confirmação do usuário. Nenhuma mensagem enviada.

- [x] Corrigir teste de WhatsApp para conferir os três papéis por has_role (executável pela sessão), sem chamar exige_papel (restrito); manter bloqueio para demais funções e para falhas de conferência.

- [x] Aviso de exames no histórico inclui laudos importados por vínculo explícito ou por data da coleta quando só existe uma consulta naquele dia; Bianca tem laudo e consulta de 12/11 sem vínculo salvo. Nenhum registro clínico alterado.

- [x] Botão de teste do WhatsApp com número digitado, modelo salvo, prévia e confirmação; registro separado e acompanhamento pela conexão existente.
- [ ] Conferir recebimento real do teste: conta disponível está desconectada e nenhum número de destino autorizado foi informado; nenhum WhatsApp enviado.

- [x] Alinhar ações das consultas e abrir anexos por atendimento; aviso de exames ativos com a última data de inclusão permanece visível no histórico recolhido e usa o mesmo cache invalidado ao enviar/cancelar.
- [ ] Conferir envio e leitura do anexo por consulta na tela com sessão veterinária autorizada: sessão atual é da administração, sem pacientes clínicos acessíveis.

- [x] Separar modelos automáticos de vacina antes, vacina vencida e retorno com os textos informados e edição autorizada; 42 testes passaram, seleção por data de Brasília conferida no banco e na lógica, três editores conferidos com sessão real; gravação e reabertura de modelo verificadas e textos temporários removidos. Nenhum WhatsApp enviado; envio real ainda não exercitado.

- [x] Editar informações e data da consulta diretamente, sem gerar adendos novos nem exigir motivo; funções instaladas conferidas, testes de validação passaram e testes comportamentais da CI atualizados; registros antigos preservados.
- [ ] Conferir edição e leitura pela tela em consulta autorizada de teste: conta atual é da administração, sem vínculo veterinário; nenhuma consulta real alterada.

- [x] Importação de PDF: preencher a data do exame pela Data de Coleta ou, na ausência, Data de Atendimento; emissão permanece independente e datas divergentes exigem conferência.

- [x] Importar referências explícitas do PDF sem alterar modelos anteriores; PDF real conferido no navegador: 32 resultados e 23 faixas exatas, sem arredondar. PDFs e emissão no prontuário ao lado das consultas, sem confundir emissão com coleta ou importação. 46 testes passaram; conferência da tela autenticada bloqueada pelo aceite dos termos, não aceitos em nome do usuário. Nenhum laudo real alterado.

- [x] Laudos por paciente: seleção direta e acesso nos dois menus clínicos, histórico com PDFs originais e datas de coleta, consulta vinculada, validação e emissão da impressão; 19 testes passaram e data de consulta conferida no banco.
- [ ] Conferir histórico e impressão com sessão veterinária autorizada: conta disponível está na tela de aceite dos termos; não aceitar em nome do usuário nem alterar exames reais.

- [x] Cobrança automática das mensalidades pelo Asaas: fatura do mês gerada pelo servidor, cobrança criada no gateway (Pix, boleto e cartão na página da fatura), webhook com token e idempotência dando baixa/estorno, suspensão com 10 dias de atraso e reativação ao pagar, aviso e tela de bloqueio para a empresa, chave por cliente na tela da equipe. Migração 20270124, seção 105 do smoke (CI do banco inteira verde), 11 testes novos de lógica e de webhook, tsc, lint e build OK. **Nunca rodou contra o Asaas** (sem chave nem sandbox nesta sessão); não publicado. Guia em docs/cobranca-asaas.md.
- [ ] Validar em sandbox do Asaas (rodada diária, webhook real, baixa e reativação) e configurar as variáveis e o agendamento diário.
- [ ] Cartão cobrado sozinho todo mês (tokenização do Asaas): exige habilitar no Asaas, decidir o escopo PCI e capturar o cartão.
- [x] Tela /planos da empresa migrada para a assinatura real: `assinatura_resumo()` (migração 20270125, seção 106 do smoke, CI do banco verde) lê saas_clientes/saas_planos/saas_faturas só para administrador e gestor; tela só de leitura com link de pagamento (gateway, boleto ou Pix), sem alterar plano, registrar pagamento nem lançar implantação. 5 testes de lógica novos, tsc e lint OK. Tela não vista no navegador com sessão real.
- [x] Escrita da empresa revogada em `assinaturas`/`assinatura_faturas` (migração 20270126, seção 107 do smoke) e função `gerar_faturas_assinatura` fechada para usuários; leitura mantida. Tabelas e funções antigas apagadas na migração 20270127 (seção 107 do smoke; a taxa inicial passou a vir de `assinatura_resumo`).

- [x] CI do banco verde de ponta a ponta (migrações + smoke + exame-exclusao + concorrência da agenda) e teste do backup: migração 0095 (política do contador no log e na fila de exclusão de exames; trava do contador em `clinica_exame_excluir` e `clinica_exame_exclusao_acesso`), listas do smoke para a agenda de exames e receitas, catálogo do backup (log de exclusões entra; fila de limpeza fica fora) e ajuste dos testes `exame-exclusao.sql` (clínica liberada na transação e RLS escondendo a linha no UPDATE). 1267 testes passaram, CI do banco local OK.

- [x] Monitoramento de erros próprio: captura no navegador (erros não tratados, promessas rejeitadas e a tela de erro) e no servidor (todo Error logado), texto limpo de e-mail, documento, telefone, token e query/fragmento de URL, agrupado por impressão digital com contador, tela `/ze-tech-erros` (equipe: resolver, ignorar, reabrir; erro resolvido que volta é reaberto), retenção de 90 dias na rotina noturna. Migração 20270123, seção 104 do smoke, 9 testes de lógica, tsc, lint e build OK. Telas não vistas no navegador com sessão real; não publicado.
- [ ] Alertas do monitoramento (e-mail/WhatsApp à equipe quando surgir erro novo): depende de domínio de envio configurado. Hoje a equipe precisa abrir /ze-tech-erros.
- [ ] Monitoramento de disponibilidade (uptime) por serviço externo e erros de consultas do navegador (react-query) ainda fora do monitor.

- [x] Termos de Uso e Política de Privacidade (LGPD): páginas públicas /termos e /privacidade, aceite obrigatório da versão vigente na primeira entrada (todos os perfis; não trava sem internet), prova em `aceites_legais` (migração 20270122, seção 103 do smoke) e texto em `src/lib/legal.ts`. Testes de texto/versão passaram, tsc e build OK, seção 103 do smoke passou num Postgres 16 local. Telas não vistas no navegador com sessão real; não publicado.
- [ ] Antes de vender: preencher razão social, CNPJ, foro e e-mail do encarregado em `DADOS_LEGAIS` e revisão jurídica do texto (docs/termos-lgpd.md).

- [x] Alterar a data da consulta pelo prontuário, com correção imutável e motivo para fichas fechadas; calendário e confirmação conferidos na conta de Bruna para Pandora, computador e celular; 15 testes passaram, build OK, nenhuma consulta real alterada.
- [ ] Conferir gravação da correção numa consulta autorizada de teste: não alterar a consulta real de Pandora durante a verificação; testes de permissões e adendo incluídos na CI.

- [x] Cadastro de paciente com tutor novo: documentos, endereço completo, contatos e preferência de mensagens no formulário compartilhado com a fila offline; 22 testes passaram, gravação conferida com conta veterinária e registros temporários removidos; celular conferido, build OK.

- [x] Alerta automático nas 24 horas anteriores à consulta, no prontuário e nas agendas da clínica, com atualização periódica; sete testes passaram e alerta conferido com agendamento temporário pela conta veterinária, removido após verificação; build OK.

- [x] Próxima consulta: agendar pelo prontuário e no fechamento, com horário de Brasília, veterinário, serviço, confirmação e atualização da agenda; gravação e leitura conferidas com Bruna, agendamento temporário removido. Doze testes passaram; computador/celular conferidos, build OK; nenhuma consulta real fechada.

- [x] Cadastro da dose habilitado no próprio formulário de vacina, sem abrir Produtos; salvamento atômico com estoque/lote e sem saldo inicial. Quatorze testes passaram; navegador autenticado confirmou salvar e reabrir com dose vinculada, computador/celular sem transbordamento. Registro temporário removido após conferência; build OK. Não publicado.

- [x] Cadastro de pet: busca de tutor existente também no cadastro rápido, campo Óbito persistido e pets falecidos em preto com texto branco. Dez testes passaram; navegador autenticado confirmou busca, gravação, reabertura e retirada de óbito em registro temporário, removido após conferência. Computador/celular conferidos; build OK. Não publicado.

- [x] Melhorias clínicas: data clínica editável nas consultas abertas, preservando abertura original e fichas fechadas; tutor junto do paciente com ação destacada; peso próprio destacado em cada consulta e no histórico; campos não cadastrados em cor de aviso; produtos de vacina sem lote disponíveis com confirmação explícita, sem aceitar serviços. Migrações 0095/0096 conferidas; 47 testes de lógica e 11 de ciclo de vida passaram. Catálogo e cadastro conjunto conferidos autenticados no computador/celular; data 15/11/2026 e peso 12,345 conferidos com resposta controlada, sem gravar pacientes reais; build OK. Não publicado.
- [ ] Conferir salvamento real da data/peso e vacina em consulta autorizada: sessão atual é da administração sem vínculo veterinário; conferência visual controlada não grava dados clínicos. Testes SQL adicionados à CI (sandbox não assume authenticated).

- [x] PDV e balcão: fila local com pagamento, recebido/troco, reenvio idempotente, sincronização automática e conciliação concorrente; PDV desconta fila do saldo disponível e mostra recusas. Migrações 0093/0094 preservam caixa original. Dezessete testes passaram; celular autenticado confirmou venda offline e reconexão com recusa controlada sem apagar pagamento, nenhuma venda real criada; build OK.
- [ ] Validar reabertura sem internet e sincronização financeira completa no publicado: depende de publicar a nova versão e conferir no celular com caixa autorizado; a prévia não registra cache de páginas por segurança. Testes SQL de idempotência/caixa/perfis adicionados à CI; sessão sandbox não pode assumir authenticated.

- [x] Completar Fase 1 do PDV: guia F2/Enter/F4/Esc visível, leitor USB e câmera, fechamento com valor contado e diferença, relatório diário imprimível por data e forma de pagamento. Seis testes passaram; bipagem simulada com produto real abriu pagamento, relatório de 20/10 mostrou R$ 188,88 em vendas; celular sem rolagem lateral. Nenhuma venda nem fechamento gravado; não publicado.
- [ ] Validar leitura com câmera/leitor físico e confirmar fechamento autorizado: requer dispositivo físico e decisão de fechar o caixa real; não alterado durante a conferência.
- [ ] Enviar resumo diário ao administrador da empresa com contas a pagar no vencimento, orçamentos sem resposta há 48 horas e exames sem laudo; bloqueado: nenhum domínio de envio configurado, depende de cadastrar e verificar um domínio próprio.

- [x] Otimizar prontuário no celular: cartões de exames/laudos e documentos, datas destacadas, sinais vitais em cartões e consulta com texto maior e separado por campo. Conta veterinária confirmou três exames de Léo, consulta e abertura do laudo correto; celular 360/390 px e computador sem rolagem lateral ou erros. Trinta testes passaram, build OK; nenhum dado clínico alterado, não publicado.

- [x] Gravar áudio na consulta com consentimento, WAV completo até 2 minutos, transcrição para revisão e escolha de campo, salvamento somente na confirmação; rascunho isolado por consulta e microfone encerrado ao sair. Transcrição real em português respondeu 200; acesso anônimo recusado. Gravação e confirmação visual conferidas com resposta controlada, sem alterar ficha real. Não publicado.
- [ ] Conferir envio e salvamento completos numa consulta aberta autorizada: Bruna só tem consultas fechadas; não foi criada visita fictícia no histórico clínico.

- [x] Mostrar exames do paciente no prontuário com data da coleta em destaque e acesso direto ao laudo. Conta veterinária confirmou três exames de Léo, datas 12/11/2026 e 03/08/2026 e abertura do exame correto; computador e celular conferidos, três testes de histórico passaram. Não publicado.

- [x] Excluir definitivamente exames pela tela, com confirmação, motivo e log imutável. Conferido com Bruna em dois exames criados somente para teste: aberto e fechado com resultado, adendo e PDF; registros removidos fisicamente e arquivo privado limpo, log preservado. Trinta testes de lógica/precisão e três de importação passaram; recusas sem motivo/confirmação e reenvio idempotente conferidos no banco via conta veterinária. Janela conferida no celular; não publicado.
- [ ] Executar testes SQL completos de exclusão/permissões na CI: sessão SQL do sandbox não pode assumir authenticated nem chamar clinica_exame_abrir; roteiro adicionado à CI inclui outra empresa, outro veterinário, portal, resultados calculados e log imutável.

- [x] Prontuário carrega cartões de todos os pacientes já atendidos da empresa, sem exigir busca; lista paginada por último atendimento, com animal, tutor, última visita e próxima consulta futura agendada/confirmada (ou sem consulta agendada), quantidade de visitas e acesso à ficha, mantendo o acesso veterinário existente.

- [x] Guardar PDF original nas duas importações usando anexos clínicos privados e reservas reutilizadas em reenvios; histórico por pet acessa arquivos e imprime datas, valores exatos, situação, adendos e minigráficos dos fechados. 28 testes de histórico/precisão e três de envio/importação passaram; A4 controlado confirmou ALT 30,5 → 26,9 e datas no PDF. Build OK; gravação real depende da sessão veterinária pendente abaixo; não publicado.

- [x] Importação do PDF por pet: conferência conjunta dos resultados reconhecidos, criação de modelos/campos faltantes e exames em rascunho numa transação idempotente. 48 testes de lógica/proteção e uma regressão de importação passaram; PDF real de Léo mostrou Hemograma e Bioquímica, ALT 26,9 e unidades editáveis, computador/celular sem transbordamento. Plaquetas ambíguas continuam avisadas, não convertidas. Build OK; não publicado.
- [ ] Conferir gravação e leitura dos exames importados com acesso veterinário real: sessão disponível é da gestão, não veterinária; prévia validada com respostas controladas, sem criar exames no paciente real.

- [x] Tela Laudos e evolução por pet, acessível em Exames e Prontuário: todos os exames com resultados e adendos, evolução dos fechados por nome/unidade e minigráfico dos quatro últimos. Trinta testes passaram; comparação controlada 30,5 → 26,9 conferida no navegador. Conta disponível não lê os exames de Léo; verificação com sessão veterinária real permanece pendente. Nenhum resultado alterado; não publicado.

- [x] Corrigir consulta automática de CEP em Clientes, reutilizando a consulta dos tutores; CEP real 01001-000 preencheu Praça da Sé, Sé, São Paulo/SP em computador e celular, preservando número e complemento. Seis testes passaram, consultas antigas canceladas, sem alterar cadastros reais; não publicado.

- [x] Incluir minigráficos na impressão com até três resultados anteriores compatíveis do paciente e o atual, mantendo valores exatos. Consulta real de Léo não tem anteriores fechados (não mostra gráfico); histórico controlado validou gráfico, valores 30,5 e 26,9, folha A4 e celular. Corrigido deslocamento da janela apenas na impressão do laudo. 42 testes passaram; nenhum resultado gravado; não publicado.

- [x] Preservar decimais dos exames sem arredondamento na tela, impressão e cálculos; 39 testes passaram, função decimal confirmada no banco, ALT 26,9 conferido no exame real de Léo pela conta de Bruna e no laudo para impressão. Nenhum resultado ou exame fechado alterado; não publicado.

- [x] Importar PDF digital de laboratório no exame aberto, com prévia, conferência de paciente/espécie, resultados compatíveis e apenas referências absolutas do leucograma deste exame; não converter plaquetas sem unidade, não modificar modelos ou exames fechados. PDF de Leo conferido na conta real: 22 campos do hemograma, confirmação obrigatória, rascunho e envio verificados com gravação interceptada, computador/celular sem transbordamento. 38 testes passaram. Leitura conservadora de tabelas digitais compatíveis; digitalizações e outros formatos não reconhecidos exigem conferência manual. Não publicado.

- [x] Registrar somente as oito referências absolutas destacadas nas observações dos campos do Hemograma da clínica da Bruna; removidas as anotações relativas e de plaquetas acrescentadas anteriormente, conforme o novo recorte. Leitura confirmou as oito faixas e seus campos; nenhum resultado de paciente registrado. Faixas automáticas permanecem desativadas: a imagem omite espécie e unidades; ativação para cães e gatos aguarda validação da veterinária/laboratório.

- [x] Preencher rua, bairro, cidade e UF automaticamente pelo CEP no cadastro do tutor, preservando número e complemento e permitindo edição manual. Consulta real do CEP 01001-000 conferida na conta da clínica; sucesso e erro controlados verificados, sem gravar registros. Treze testes passaram; não publicado.

- [x] Organizar o tutor novo pela referência: nome em destaque e abas Endereço e contatos, Documentos e Observações; apelido, e-mail, WhatsApp separado e inscrição estadual nos campos existentes. Dez testes passaram; conferido na conta da clínica em computador e celular e envio interceptado, sem criar cadastros fictícios. Sem novas regras financeiras; não publicado.

- [x] Incluir CPF ou CNPJ e endereço completo no tutor novo de Pets e tutores, reutilizando Clientes. Documentos e endereço aparecem para tutor existente, com acesso a Clientes para edição. Conta real da Bruna, formulário desktop/celular e envio PF/PJ conferidos com gravação interceptada; nenhuma pessoa fictícia cadastrada. Nove testes passaram. Não publicado.

- [x] Corrigir autorização compartilhada do WhatsApp: aceita clínica ou Lava rápido, mantendo papéis, isolamento e lista autorizada do servidor. Migração aplicada; conta real da Bruna confirmou clínica=true, Lava rápido=false e autorização para o próprio tenant; tela abriu sem o aviso indevido. 34 testes passaram e build OK. Pareamento do número não concluído nem mensagens enviadas.

- [x] Solicitação de exames: selecionar modelos ativos da clínica e adicionar à relação, sem digitar nomes; mantém observações e remoção. Conta real de Bruna/Thor conferida sem modelos cadastrados; inclusão de dois exames e remoção verificadas com resposta simulada, sem emitir documento. Nove testes de documentos passaram; não publicado.

- [x] Painel da clínica: pacientes com visitas e exames por período, busca e paginação; leitura exclusiva da gestão sem texto clínico/resultados. Thor conferido na conta real de Bruna: duas visitas e nenhum exame cadastrado, computador e celular sem transbordamento. Testes de proteção adicionados; teste SQL completo depende do papel privilegiado da CI (sandbox não permite SET ROLE). Não publicado.

- [x] Clínica: painel próprio (/clinica-painel, gestão), visão por veterinário (/clinica-veterinarios), favoritos do bulário com dose e validade (bulário e prontuário) e receita impressa com logo e cor da empresa. Typecheck e 63 testes OK; telas não vistas com sessão real (empresa de teste sem clínica). PDF baixado ainda sem logo. Não publicado.

- [x] Modernizar gráficos do Dashboard: barras arredondadas, valores exatos e linha de faturamento integrada ao período; 23 testes passaram, conta autenticada confirmou R$ 1.224,00 em 18/10 e 2 pedidos aprovados, computador e celular sem transbordamento ou erros, build OK. Não publicado.

- [x] Converter embalagens na importação da nota: campo Unidades por embalagem, fator automático quando a unidade de compra cadastrada corresponde à nota, prévia de 3 × 6 = 18 UN e custo proporcional; 14 testes passaram, prévia autenticada e celular conferidos, build OK. Nenhuma compra gravada nem estoque existente corrigido; não publicado.

- [x] Histórico Google Drive: tela própria acessível por Backup na nuvem, com data e hora do envio em Brasília, tamanho e situação; navegação autenticada e celular conferidos sem erros, quatro testes existentes passaram. Conta ainda sem execuções reais para conferir linhas de envio; não publicado.

- [x] Backup no Google Drive: tela, conexão por administrador, envio noturno e retenção implementados; 35 testes passaram, tela autenticada e cron sem autenticação recusado conferidos. Não publicado.
- [ ] Verificar envio real e retenção no Google Drive: depende de consentimento do administrador no botão Conectar Google Drive; autorização de acesso durante desenvolvimento foi recusada. Publicação necessária para o job usar a versão nova.

- [x] Isolamento do resumo de IA: ficha remontada por paciente; 3 testes de troca em cache, resposta atrasada e rascunho de alergia, mais 10 testes existentes, passaram. Prontuário aberto com sessão real sem erros; geração real de IA não exercitada (testada com resposta simulada). Não publicado.

- [x] Equipe Ze Tech criada com listagem, nova conta com confirmação por e-mail, liberação de conta existente e remoção de acesso; gestão exclusiva do administrador original, que não pode ser removido. Nove testes passaram; listagem autenticada e recusa real de conta inexistente conferidas. Nenhuma conta real criada/removida; recebimento do e-mail e entrada de novo integrante ainda não verificados. Não publicado.

- [x] Integrar central Help Ze Tech: chave compartilhada salva; tela /chamados em Ajustes, abertura/listagem com empresa derivada do acesso e reenvio com a mesma chave idempotente. Consulta real autenticada retornou lista vazia; formulário conferido sem enviar chamado, 25 testes passaram e build OK. Não publicado. A central exige CNPJ; empresas sem CNPJ precisam de alteração no Help antes de abrir chamados. Envio real e recebimento de e-mail ainda não exercitados.

- [x] Hotelaria, Fase 1, telas: Recepção (painel do dia, check-in com ficha, check-out com prévia, fechar o dia, liberar limpeza), Mapa de ocupação, Reservas, Reserva e conta do hóspede (ações de estadia, lançamentos, sinal e pagamentos, estorno, transferência, nota), Hóspedes, Acomodações, Tarifas com simulador e Configurações, mais o grupo Hotelaria no menu. Inclui a migration 20261222 (`hs_checkout_previa`) com a seção 94 do smoke. CI do banco, 648 testes, lint, typecheck e build passaram. **As telas não foram abertas no navegador**: as migrations 20261217 a 20261222 ainda não estão no banco do app, então só compilaram e passaram nos testes de lógica. Pendente: aplicar as migrations no banco do app, gerar de novo os tipos do Supabase, exercitar cada tela com sessão real e ajustar o que aparecer.

- [x] Hotelaria, Fase 1, migration 5 (leitura): mapa de ocupação (acomodação × dia, ocupações com as datas reais, bloqueios, totais por noite e quartos sem acomodação, janela de até 62 dias), painel do dia (chegadas, saídas, atrasos, hospedados, ocupação em %, acomodações sujas e contas em aberto, para hoje, dia passado e dia futuro), resumo da conta (com estornos marcados e a nota) e resumo da reserva. Só leitura, só quem opera o hotel e só do próprio hotel e da própria empresa. CI do banco com a migration 20261221 e a seção 93 do smoke, 644 testes, lint, typecheck e build passaram. O banco da Fase 1 está completo; as telas ainda não existem, nem o item de menu. Pendente: telas (recepção, mapa, reservas, conta do hóspede, hóspedes, acomodações, tarifas e configurações) e aplicar as migrations 20261217 a 20261221 no banco do app.

- [x] Hotelaria, Fase 1, migration 4 (check-out e NFS-e): check-out que lança as noites que faltam desde o check-in, encurta a saída antecipada, cobra ao menos uma noite, exige a conta zerada (pagamento até o saldo, devolução só do crédito) e deixa a acomodação suja até a recepção liberar; reserva de vários quartos com conta compartilhada (cobrança e nota no último quarto) e contas extras; NFS-e de hospedagem em rascunho por conta (hospedagem por quarto e serviços; taxa de turismo e consumo de mercadoria ficam de fora; desconto rateado e ISS sobre o líquido). CI do banco com a migration 20261220 e a seção 92 do smoke, 642 testes, lint, typecheck e build passaram. Sem telas ainda. Pendente: mapa de ocupação e painel do dia (migration 5) e as telas.

- [x] Hotelaria, Fase 1, migration 3 (estadia): conta do hóspede com razão que só cresce (corrigir é estornar, nunca mudar o valor), lançamentos de consumo, serviço e ajuste da gestão, separar contas, sinal e pagamentos pelo caixa do mesmo hotel (devolução só da gestão), check-in com a ficha de hospedagem e acompanhantes, fechar o dia (diária e taxa de turismo da noite sem duplicar, com chegadas pendentes e saídas atrasadas), estender, encurtar e trocar de quarto no meio da estadia, e cancelamento e não comparecimento tratando o sinal (devolver pelo caixa ou reter como receita, só a gestão retém). CI do banco com a migration 20261219 e a seção 91 do smoke, 640 testes, lint, typecheck e build passaram. Sem telas ainda. Pendente: check-out com NFS-e em rascunho, mapa e painel do dia (migrations 4 e 5) e as telas.

- [x] Hotelaria, Fase 1, migration 2 (reservas): reserva de um ou mais quartos, atômica e idempotente pela chave; calendário de ocupação com restrição `EXCLUDE` no banco (duas reservas da mesma acomodação não se cruzam, nem com duas pessoas reservando juntas; saída de uma é entrada da outra); preço de cada noite guardado na reserva (mudar a tarifa depois não muda o que já foi vendido), cotação com adulto extra, criança e mínimo de noites; disponibilidade por tipo e acomodações livres; alterar datas e pessoas, trocar de acomodação (upgrade com preço mantido só pela gestão), cancelar por reserva ou por quarto, não comparecimento e interdição por período. CI do banco com a migration 20261218 e a seção 90 do smoke, 636 testes, lint, typecheck e build passaram. Sem telas ainda. Pendente: sinal e conta do hóspede, check-in, check-out com NFS-e, mapa e painel do dia, e as telas.

- [x] Hotelaria, Fase 1, migration 1 (base): módulo liberado por ramo Hotelaria, liberação explícita, escolha sem CNPJ ou CNAE 55.10-8 e 55.90-6; configuração por hotel (hotel = filial), tipos de acomodação, acomodações (UH), tarifas com vigência, dia da semana e prioridade, e hóspedes com os campos da ficha nacional (CPF conferido, estrangeiro sem CPF aceito). Escrita só por funções (`hs_*`), cadastros só da gestão, recepção cadastra hóspede, salão sem acesso e isolamento por empresa e por hotel. CI do banco com a migration 20261217 e a seção 89 do smoke, 633 testes, lint, typecheck e build passaram. Sem telas e sem item de menu ainda. Pendente: reservas e mapa (migration 2), check-in, conta do hóspede e check-out (migrations 3 e 4), leitura do painel (migration 5) e as telas. Escopo em `docs/hotelaria-fase-1.md`.

- [x] Módulos do sistema: cada empresa tem um módulo principal (Material de Construção, Pet Shop, Clínica Veterinária ou Lava-Rápido, no campo ramo de atividade) e o cadastro de produto muda conforme ele. Campos comuns seguem nas colunas de sempre e os próprios do módulo ficam em `produtos.dados_modulo` (lista única em `src/lib/modulos-produto.ts`, igual à do banco e conferida por teste). Outros ramos seguem com o cadastro padrão. CI do banco com a migration 20261126 e a seção 75 do smoke, 572 testes, lint, typecheck e build passaram. Telas não exercitadas no navegador com sessão real. Pendente: importação por planilha e nota de entrada ainda não preenchem os campos do módulo, e a fila offline do Lava-Rápido.

- [x] Lava rápido, Fase 3: checklist de avarias na entrada (exigência opcional por empresa e imutável depois de concluído), fotos de antes e depois (armazenamento privado, caminho reservado pelo banco, cancelar sem apagar, foto reduzida no navegador) e painel Ze Tech por cliente (`/ze-tech-lava-rapido`). CI do banco com migrations 20261122 a 20261124 e seções 71 a 73 do smoke, 562 testes, typecheck e build passaram. Telas e envio real de foto não exercitados no navegador com sessão real. Pendente: envio automático do WhatsApp (exige a API oficial contratada), cobrança recorrente no cartão, comissão nas lavagens cobertas e fila offline para o lava rápido.

- [x] Lava rápido, Fase 2: planos mensais por veículo (vendidos no caixa, com saldo e validade), fidelidade (a N-ésima lavagem é brinde), avisos ao cliente pelo WhatsApp (veículo pronto, plano vencendo, retorno; envio assistido pela recepção) e insumos no estoque por serviço (baixa na entrega que nunca trava a cobrança). CI do banco com migrations 20261119 a 20261121 e seções 68 a 70 do smoke, 559 testes, typecheck e build passaram. Telas não exercitadas no navegador com sessão real. Pendente: envio automático do WhatsApp (exige a API oficial contratada), cobrança recorrente no cartão e fila offline para o lava rápido.

- [x] Lava rápido, Fase 1 (carro, moto, caminhonete, avião e helicóptero): módulo liberado pelo CNAE 45.20-0/06, por liberação explícita ou por escolha sem CNPJ; veículos (placa ou prefixo da aeronave), serviços com preço por tipo de veículo, lavadores com comissão, pátio com aguardando/lavando/secando/pronto e "Entregar e cobrar" pela frente de caixa com NFS-e em rascunho. CI do banco (migrations + 57 conferências novas de permissão, preço, cobrança e venda cancelada), 11 testes novos, typecheck e build passaram. Telas não exercitadas no navegador com sessão real. Fica para a Fase 2: planos mensais, WhatsApp automático, fidelidade e insumos no estoque.

- [x] Acesso por usuário sem link: /auth aceita código estável da empresa, exibido ao administrador e ao criar acessos; 21 testes passaram e senha incorreta recusada no servidor. Entrada com senha real de operador sem link não exercitada.
- [x] Tempo Real corrigido para pedidos.total; tela autenticada mostrou 4 pedidos e R$ 2.036,88, consulta real conferida e prévia sem erros.

- [x] Liberar todos os módulos para empresa-modelo, incluindo Personalização e Obras, preservando cadastro fiscal e permissões; liberações conferidas no banco, 22 testes passaram e Obras/Personalização abriram com sessão autenticada.

- [x] Tela Módulos sem CNPJ no menu Administração, com caixinhas e prévia das opções; 17 testes passaram e tela autenticada conferida sem erros, sem alterar a empresa real. Salvamento em negócio sem CNPJ não exercitado nesta verificação.

- [x] Seleção de módulos sem CNPJ: campo salvo na empresa, regra central e clínica alinhadas, 13 testes passaram; caixinhas e ocultação com CNPJ conferidas na sessão autenticada, sem salvar alterações na empresa real.

- [x] Redefinir senha do administrador em Editar cliente assinante: cinco testes de proteção passaram e campos/confirmar/cancelar conferidos com conta autenticada; nenhuma senha real alterada na verificação.

- [x] Corrigir a leitura do PDF com dois DACTEs: quatro testes passaram e a tela reconheceu 727506 e 727538 com suas respectivas chaves; vínculo existente conferido por consulta, sem lançar novo frete.

- [x] Detalhes das notas já importadas: botão Ver nota com fornecedor, chave, produtos, recebimento e valores; conferido com a nota nº 16670, sem alterar dados.

- [x] Corrigir visibilidade e reenvio de comandas offline recusadas; 6 testes passaram e recuperação online conferida com conta autenticada e respostas de recusa/sucesso simuladas, sem movimentar dinheiro real.

- [x] Painel Ze Tech: quantidade de notas emitidas por cliente (`/ze-tech-notas` + RPC `saas_notas_por_cliente`)
- [x] Painel fiscal por loja: entradas, saídas, saldo e impostos por período (`/painel-fiscal` + RPC `painel_fiscal_loja`)
- [x] Módulo Assistência técnica: ordens de serviço com peças e mão de obra (`/assistencia`)
- [x] Módulo Locação de equipamentos: equipamentos e contratos (`/locacao-equipamentos`, `/locacoes`)
- [x] Menus novos no AppShell (Assistência técnica, Locação, Painel fiscal, Notas emitidas)

## Rodada 2

- [x] Tela de clientes da Ze Tech com histórico de cobranças, filiais e situação (`/ze-tech-clientes`)
- [x] Impostos da nota calculados pela filial emitente (interna/interestadual pela UF)
- [x] Contas a pagar no painel Ze Tech (`/ze-tech-contas-pagar`, tabela `saas_contas_pagar`)
- [x] Botões de baixar a nota em PDF e XML (`src/lib/nfe-arquivos.ts`)
- [x] Painel Ze Tech de assistência técnica (`/ze-tech-assistencia` + RPC `saas_assistencia_por_cliente`)
- [x] Cadastro de técnicos (`/tecnicos`, tabela `tecnicos`, `os_ordens.tecnico_id`)
- [x] Assistência técnica por loja (`/assistencia-lojas` + RPC `assistencia_por_filial`)
- [x] Tempo real das lojas no painel Ze Tech (`/ze-tech-tempo-real` + RPC `saas_tempo_real_por_cliente`)

## Rodada 3

- [x] Painel Ze Tech de custo por técnico (`/ze-tech-tecnicos` + RPC `saas_custo_por_tecnico`, horas em `os_ordens.horas_trabalhadas`)
- [x] Relatório de assistência por loja com exportação em PDF (`/relatorio-assistencia` + RPC `assistencia_ordens_relatorio`)
- [x] Módulos de assistência e locação liberados pelo CNAE principal/secundários (`src/lib/cnae.ts`, `empresas.cnae_secundarios`)

## Rodada 4 — Balcão de locação e NFS-e (concluída)

- [x] Balcão de locação (/locacao-balcao): vários equipamentos, período, pagamento à vista ou parcelado
- [x] Tabela locacao_itens e RPC locacao_balcao_registrar
- [x] Nota fiscal de serviço (NFS-e) da locação: RPC locacao_gerar_nfse, modelo/código do serviço/ISS na nfe
- [ ] Configurar inscrição municipal, código do serviço e alíquota de ISS reais para a NFS-e sair pronta

## Rodada 5 — Frente de caixa

- [x] Frente de caixa em tela cheia com atalhos (`/frente-caixa`)
- [x] Sugestão de produtos por IA a partir de texto livre
- [x] Caixa por operador, troca de operador, senha do gestor (cancelar, desconto acima do limite, sangria)
- [x] Relatório de fechamento por operador (`/fechamento-operador`)

## Rodada 6 — Segurança, qualidade e paridade com ERPs de mercado

Origem: auditoria de segurança e comparativo com ERPs de mercado (Bling, Tiny/Olist, Omie, Conta Azul, TOTVS, Linx, Sankhya). O comparativo vem de conhecimento geral dos produtos; confirmar antes de investir. O que consta como ausente é o que não foi encontrado no código.

### Segurança e qualidade (concluído)

- [x] Cadastro público deixa de dar administrador do primeiro tenant; perfil nasce sem tenant e sem papel
- [x] Onboarding de quem se cadastra sozinho (`/boas-vindas` + RPC `onboarding_criar_espaco`)
- [x] `has_role` considera o tenant do perfil; papéis sem tenant herdam o do perfil
- [x] `recalcular_*` e `banco_conta_padrao` sem acesso entre tenants; `anon` fora das funções SECURITY DEFINER
- [x] `caixas`, `caixa_movimentos`, `auditoria` e `estoque_movimentacoes` sem escrita direta pelo cliente
- [x] CI no GitHub Actions: migrations com testes de segurança (`supabase/ci`), typecheck, build e lint bloqueante
- [x] Lint limpo (0 erros)

### Prioridade alta — recebimento e fiscal no balcão

- [ ] NFC-e no PDV e na frente de caixa (hoje só NF-e modelo 55 e NFS-e; o cupom do PDV não é fiscal)
- [ ] Boleto registrado e Pix com cobrança automática e baixa automática (hoje boleto é só forma de pagamento; a cobrança Ze Tech usa link e linha digitável informados à mão)
- [x] Importação de extrato bancário (OFX) na conciliação: lê o arquivo, concilia sozinho o que bate (valor, sentido, até 3 dias) e deixa o resto em "Pendências do extrato" para lançar ou ignorar (`banco_extrato_importar`, `src/lib/ofx.ts`). Pendente: API bancária (Open Finance) e vínculo manual com lançamento existente
- [ ] TEF integrado à maquininha (hoje há cadastro de credenciadora e painel, sem integração com a maquininha)

### Prioridade média

- [ ] SPED Fiscal e Contribuições e exportação de arquivos para a contabilidade
- [ ] Importação em massa por planilha: produtos, clientes e saldos de estoque (hoje só cotações)
- [ ] Integrações: e-commerce e marketplaces, WhatsApp automático, API pública e webhooks
- [x] Trabalho sem internet: frente de caixa, salão e delivery abrem sem conexão (páginas guardadas no aparelho), vendas e comandas ficam salvas e são enviadas ao voltar; venda recusada fica guardada para resolver; tela "Conferência sem internet" com saldo de estoque e caixa
- [ ] CT-e e MDF-e para clientes com frota e transporte de terceiros
- [ ] Configurar inscrição municipal, código do serviço e alíquota de ISS reais para a NFS-e (item pendente da Rodada 4)

### Prioridade baixa

- [ ] Auditoria ligada: registrar quem alterou preço, desconto e estoque (a tabela `auditoria` existe, mas nada grava nela)
- [ ] Relatórios: filtros salvos, exportação para planilha em todas as telas e painéis por meta
- [ ] Diferenciais de construção: cálculo de quantidade (m² de piso, sacos de cimento) e lista de materiais por obra

### Dívida técnica

- [ ] Testes automatizados do front, começando pelo cálculo de impostos, XML da NF-e e fluxo de caixa
- [ ] Lockfile reproduzível na CI (o `bun.lock` aponta para um registro privado do Lovable; a CI instala sem trava de versões)
- [ ] Quebrar as telas maiores (`pedidos.$id.tsx` e `compras.$id.tsx`) em componentes
- [ ] 60 avisos de lint (`react-hooks/exhaustive-deps`, `react-refresh/only-export-components`)
- [ ] Medir o custo de `has_role` nas policies com dados reais

## Rodada 7 — Restaurante e lanchonete (novo ramo)

Decisão: o restaurante entra como ramo da mesma plataforma (mesmos login, empresa, estoque, financeiro e fiscal), com telas próprias para salão e cozinha. Primeira versão: à la carte e lanchonete com mesas e comandas, sem delivery.

### Etapa R1 — Salão

- [x] Banco: cardápio (categorias, itens, grupos de opções com obrigatório e máximo, opções com acréscimo), mesas e comandas
- [x] Perfis `garcom` e `cozinha` no banco; ramo "Restaurante e lanchonete". **Ainda não atribuíveis pela tela de usuários**: hoje as políticas das demais tabelas (clientes, produtos, contas...) valem para qualquer usuário da empresa, então um garçom ou cozinheiro veria dados que não deve
- [x] Isolamento dos perfis do salão: política restritiva `salao_restrito` em toda tabela com RLS (fora da lista liberada: sessão, cardápio, mesas e comandas), trava `exige_nao_salao()` nas funções chamáveis, menu e redirecionamento próprios; `garcom` e `cozinha` liberados em `PERFIS`. O `smoke.sql` falha se surgir tabela ou função nova sem a proteção
- [x] Regras no banco (RPCs): abrir comanda, lançar item com opções, enviar à cozinha, andamento do preparo, cancelar item (garçom antes do envio; gestão depois, com motivo), transferir de mesa, cancelar comanda, fechar com serviço, couvert, desconto só da gestão, pagamento dividido e lançamento no caixa
- [x] Testes de segurança do banco (permissões por perfil, isolamento entre empresas, escrita direta negada, numeração sequencial)
- [x] Tela de cadastro do cardápio, das opções dos pratos e das mesas (`/cardapio`, só gestão)
- [x] Tela do salão (`/salao`): mesas, comandas, lançamento de itens com opções, envio à cozinha, entrega, troca de mesa e cancelamento. Falta validar no celular e no uso real
- [x] Tela da cozinha em tempo real (`/cozinha`), com filtro cozinha/bar e alerta de atraso
- [x] Fechamento de conta (serviço, couvert, desconto da gestão, divisão entre pagantes, vários pagamentos e caixa)
- [x] Baixa parcial da mesa: quem vai embora paga a própria parte e a comanda segue aberta. Por itens (unidades já entregues, serviço proporcional e couvert de quem sai) ou por valor livre; o fechamento cobra só o saldo. Item pago não é cancelado e comanda com recebimento não é cancelada. Pendente: estorno de baixa parcial
- [x] PDV do restaurante: leitor de comanda (código de barras `C123` da etiqueta impressa, ou número da mesa digitado), mesas vermelhas (ocupadas) e verdes (livres) e configuração da quantidade de mesas (`Cardápio e mesas`, cria de 1 até N e desativa as que sobram, sem mexer em mesa ocupada). Falta leitura por câmera do celular
- [x] Módulo liberado pelo ramo "restaurante" ou CNAE 56.xx, com menu "Restaurante"

### Etapas seguintes

- [x] R2 — Ficha técnica: insumos por prato e por opção (ex.: bacon extra), com perda de preparo; custo, lucro e CMV de cada prato; baixa de estoque ao enviar à cozinha (depósito da cozinha configurável); bebida de revenda ligada a um produto baixa 1 unidade; cancelar na fila devolve os insumos, depois de iniciado o preparo não volta. Pendente: conversão de unidades (g ↔ kg), produção de preparos (molhos, bases) e relatório de perdas
- [x] R3 — Delivery próprio: pedido com cliente, endereço, zona/taxa e pagamento previsto; painel por etapa (montando, cozinha, pronto, em rota, entregue); impressão do pedido
- [x] Mapa de mesas com status e praças de produção: mesa livre/ocupada/reservada/bloqueada com filtro no `/salao`; bloqueio (só mesa sem comanda aberta, trava por gatilho também na transferência) e reserva de mesa (nome, telefone, pessoas, data/hora; vale 30 min antes a 2 h depois e vira "atendida" ao abrir a comanda; escrita só por RPC). Praças cadastráveis (churrascaria, lanches, pizzaria…) além de cozinha e bar, escolhidas no item do cardápio e filtradas na `/cozinha`. Migration 20261209 e seção 20b do smoke, testes de status e rótulo. Telas não exercitadas no navegador com sessão real. Pendente: impressão por praça (R4), confirmação de reserva por WhatsApp.
- [x] Foto do item e cardápio online: foto do prato no cadastro (envio reduzido no navegador, bucket público `cardapio-fotos` com pasta da empresa; só a gestão envia), miniatura no lançamento da comanda, ordem do item no cadastro e página pública só de leitura `/menu/<link da empresa>` (categorias, itens ativos, preço, foto, descrição e adicionais; desligada por padrão, liga em Cardápio e mesas > Cardápio online, com link e QR code). Migration 20261210 e seção 20c do smoke. Telas e envio real de foto não exercitados no navegador com sessão real. Pendente: foto no app de autoatendimento (não existe), vários cardápios por empresa.
- [x] Crédito na mesa/conta cliente e juntar contas: crédito recebido adiantado (entra no caixa na hora e abate a conta no fechamento, sem mudar o fechamento nem a baixa parcial; só caixa e gestão), devolução da sobra pela gestão (saída no caixa, com motivo; cancelar comanda só depois de devolver o crédito) e "Juntar contas" na comanda (itens, pagamentos e pessoas das contas escolhidas vão para a conta atual; origens ficam canceladas como "unidas"; serviço/couvert diferentes só com autorização da gestão). Migration 20261211 e seção 17b do smoke. Telas não exercitadas no navegador com sessão real. Pendente: importar parcialmente itens de outra conta, crédito vinculado ao cliente cadastrado.
- [x] Balança, tara e buffet livre: item "vendido por peso" (preço por KG, só entra na comanda pela pesagem; o banco recusa o lançamento comum), cadastro de taras (prato, vasilhame) com tara padrão por item, tela `/balanca` (bipa a comanda ou abre uma nova, peso digitado ou vindo de balança com saída de teclado, prévia do valor, ticket impresso com peso, tara, valor e código da comanda) e teto do buffet livre (o prato pesado custa no máximo o preço do buffet livre, por prato). Cálculo no banco, prévia igual na tela, pesagem gravada no item. Migration 20261212 e seção 17c do smoke, testes do cálculo e do ticket. Telas e impressão não exercitadas no navegador com sessão real. Pendente: leitura direta da balança por porta serial/USB (hoje só teclado ou digitação), baixa de estoque dos itens por peso (ficha técnica por KG), teto do buffet livre por pessoa (hoje por prato), autoatendimento do cliente sem operador logado.
- [x] Senha do pedido de balcão e painel de senhas (lojas de shopping): na comanda avulsa, "Emitir senha e enviar à produção" numera a senha do dia (recomeça em 1 a cada dia, por loja), envia os itens pendentes à produção e imprime o ticket (senha grande, itens, código da comanda para o caixa); a cozinha e as comandas avulsas mostram "Senha N"; tela `/painel-senhas` para TV com "Em preparo" e "Pronto — retire no balcão" (usa o andamento dos itens que já existe e some quando tudo é entregue). Migration 20261214 e seção 17e do smoke, testes do ticket e da etapa. Telas e impressão não exercitadas no navegador com sessão real. Pendente: chamada por voz/som no painel, painel público sem login (hoje a TV usa um usuário logado), senha também para pedido do iFood.
- [x] Vários cardápios: cada cardápio (almoço, jantar, delivery, iFood...) lista os itens que vendem nele, com preço e ordem próprios (o preço base vale onde o cardápio não define um); uso por canal (salão e balcão, delivery, cardápio online, iFood), horário que sugere o cardápio na comanda, cardápio padrão (itens novos entram nele). Na comanda há seletor de cardápio quando existe mais de um e o banco cobra o preço do cardápio escolhido (`restaurante_lancar_item_no_cardapio`); a página pública mostra um bloco por cardápio online. O que já existia vira "Cardápio principal" e os itens com preço do iFood viram o cardápio "iFood". Migration 20261215 e seção 17f do smoke, testes de horário, preço e ordem. Telas não exercitadas no navegador com sessão real. Pendente: lançamento sem internet cobra o preço base (a fila offline não leva o cardápio), conector do iFood publicar o cardápio "iFood" (o campo "Preço no iFood" do item fica só como legado).
- [x] Chamar garçom pelo QR da mesa: a gestão liga o recurso, cadastra os motivos ("Chamar garçom", "Pedir a conta", "Pedir água"...) e imprime o QR de cada mesa (Cardápio e mesas > Chamar garçom); o cliente lê o QR (`/chamar/<link>/<mesa>`, sem login, sem instalar nada), escolhe o motivo e o chamado aparece numa faixa no PDV do restaurante, em tempo real, até alguém marcar "Atendi". O QR leva o id da mesa (não adivinhável), há um chamado aberto por mesa e motivo (toque repetido ou outro chamado da mesa em 20 s volta o mesmo) e um limite de 200 chamados abertos por empresa. Migration 20261216 e seção 17g do smoke, teste do endereço do QR. Telas, QR impresso e leitura no celular não exercitados no navegador. Pendente: aviso sonoro, aviso no celular do garçom, estatística de tempo de atendimento.
- [x] Revisão do PR: a pesagem passa a baixar os insumos do estoque pela ficha técnica (migration 20261217, seção 17h do smoke) e o crédito acima da conta pode ser devolvido também quando o cliente dispensa o serviço (botão "Devolver" no fechamento da conta, com a mesma escolha de serviço no banco).
- [ ] R3b — Integração iFood. **Feito (base interna, sem falar com o iFood):** caixa de entrada de pedidos externos na tela Delivery (aceitar abre o delivery do canal com itens, adicionais e taxa do pedido, sem duplicar pelo código; recusar com motivo), ligação dos itens do iFood ao cardápio (guardada no item), código e preço do iFood no cadastro do item. Pedido entra pelo formato interno descrito na migration 20261213 (função `restaurante_externo_receber`, só com a chave de serviço). Migration 20261213 e seção 17d do smoke. **Falta (precisa da credencial de parceiro e da documentação oficial):** conector (login, polling e confirmação de eventos, converter o pedido do iFood para o formato interno, avisar o iFood da aceitação/recusa/despacho), envio do cardápio e dos preços, atualização de preços, vários cardápios por empresa e conciliação do desconto do canal.

- [ ] R4 — Impressão térmica, balcão e garçom em tablet
- [ ] NFC-e (depende da Fase 2): obrigatória para operar restaurante

## Maquininha simulada (teste antes da ponte real)

- [x] Modo `simulado` na configuração do TEF: a frente de caixa mostra o painel "MODO DE TESTE" com "Simular aprovação" (NSU `SIM-…`, autorização e bandeira de exemplo) e "Simular recusa"; a venda segue o mesmo caminho do TEF real (`frente_venda` + `frente_registrar_tef`) e o cupom sai marcado como simulado
- [x] Teste de segurança do banco com a venda completa (transação, caixa, estoque, recusa, isolamento entre empresas, cancelamento e estorno)
- [x] Correção: cancelar venda de balcão com lançamento no caixa falhava por tipo de `forma_pagamento`

## Rodada 7 — Especialização em materiais de construção (em sequência, com conferência entre etapas)

- [x] P0 Segurança: notas fiscais exigem administrador/gestor/financeiro e conferem empresa da nota; status do emissor só para administrador e só da própria empresa; filial validada na gestão de usuários; criação de usuário e login de motorista desfazem a conta se uma etapa falhar e evitam vínculo duplicado
- [x] P1 Venda e entrega: retirada/entrega parcial com trava de saldo e chave contra reenvio, ocorrências (falta/sobra/avaria/substituição), agendamento/reagendamento com motivo, visão por item no pedido (orçamento→pedido já existia)
- [x] P1 resto: romaneio impresso por entrega (`/entregas` e pedido: quantidade, item, data, saldo e assinaturas), leitura de código de barras no novo pedido, na separação, na conferência e na saída (`3*código`), histórico unificado da obra (`/obra-historico`)
- [x] Teste de banco com pedido real de obra: retirada parcial, saldo por item, trava de saída, agendado contra o saldo, reagendamento com motivo e ocorrências (`supabase/ci/smoke.sql`, bloco 21); o CI passa a aplicar também as migrations que o Lovable grava só em `drizzle/migrations`
- [x] P2 Sugestão de reposição revisável por fornecedor (`/sugestao-compra`, RPC `compra_criar_de_sugestao`), considerando vendas, reservado, já pedido, mín/máx, prazo e embalagem de compra. Compras, cotações, XML da NF-e e estoque físico/reservado/disponível já existiam
- [ ] P2 resto: lote/tonalidade de pisos (precisa de modelo de lote no estoque), motivo obrigatório em ajustes de inventário/transferência
- [ ] P3 Logística no celular com fila offline
- [ ] P4 Painéis e indicadores com origem do valor
- [ ] P5 Financeiro e estrutura de conciliação/CNAB (sem banco real até haver credenciais)
- [ ] P6 Catálogo, API versionada e integrações
- [ ] Implantação: importação por planilha e passos iniciais

## Etapa 2/3 — complemento

- [x] Lotes, tonalidade e calibre por depósito (`/estoque-lotes`, RPC `estoque_lote_lancar`, histórico permanente)
- [x] Conferência sem internet mostra mínimo e o que falta
- [x] App do motorista no celular (`/motorista`) já atualiza entregas e histórico da obra
- [ ] Teste real: cotação com fornecedor → XML → entrada no estoque após venda (precisa de fornecedor e XML reais)
- [ ] Ligar lote à venda/separação e à importação do XML
- [x] Lote/tonalidade escolhido no item do pedido e visível na separação (RPC `pedido_item_definir_lote`)
- [x] Tela "Lotes sem internet" (`/lotes-offline`) com saldo e histórico
- [ ] Baixar o saldo do lote automaticamente na saída do pedido e preencher lote na importação do XML
- [ ] Teste do app do motorista "não entregue" (nenhum motorista tem login e nenhuma entrega está em rota)

## Fase 0 — Diagnóstico e estabilização

- [x] Mapa dos fluxos, núcleo compartilhado, revisão de papéis, empresa e filial, gravações em etapas e trabalho sem internet: `docs/diagnostico-fase-0.md`
- [x] Script que repete a verificação de papéis e de isolamento entre empresas: `docs/fase-0/verificacao-papeis-e-tenant.sql`
- [x] P0: papéis no banco (R1) e papel na nota fiscal e nos dados do emitente (R2), pela tabela de papéis aprovada
- [x] P0: comissão entre empresas (R3), venda offline duplicada (R4), nota fiscal protegida no servidor e no banco (parte de R2)
- [x] Importação do XML de entrada que não trava: limite de 45 s com "Cancelar importação", outra nota pode ser importada em seguida, lotes do XML na mesma transação da compra, nota repetida recusada com atalho para a compra já criada; duplicidade conferida pela chave ou por número + série + fornecedor, com aviso já ao escolher o XML e mensagem de "em processo de importação" quando outra chamada da mesma nota está em andamento
- [x] CAPTCHA (Cloudflare Turnstile) no formulário de contato: o envio passa pelo servidor, que confere o desafio; só o servidor chama a função do banco. Liga ao cadastrar as chaves (`docs/captcha-turnstile.md`); sem elas o formulário segue como antes
- [x] P3: formulário público de contato com limite de envios (R14): 5 por hora por origem, 100 por hora no total, campo escondido anti-robô, tamanho e formato validados
- [x] Salvar empresa numa transação só (`empresa_salvar`): empresa, vínculo do administrador no primeiro cadastro e regime da configuração fiscal; só administrador
- [x] Aviso na frente de caixa quando uma venda guardada sem internet já estava registrada (a resposta tinha se perdido): a venda não é lançada de novo e o aviso fica na tela até ser fechado
- [x] Tela de auditoria (`/auditoria`, só administrador e gestor): filtros por o que mudou, tipo, usuário e período; mostra o valor de antes e o de depois; filtro "Sistema" para o que o servidor alterou; índices por empresa e data
- [x] P2: auditoria ampliada (R12): financeiro, notas fiscais, empresa, filiais, configuração fiscal, comissões e papéis, com exclusões e segredos mascarados
- [x] P2: peças da ordem de serviço baixam o estoque ao aprovar e devolvem ao cancelar (R11)
- [x] P2: gravações em etapas viram transação (R10): filial extra, orçamento, separação e conferência; total da compra por gatilho
- [x] P2 (decisão do dono): acesso por filial (R13); NF-e do balcão por vendedor e caixa
- [x] P1: referências entre empresas (R5), criação de cliente SaaS e troca de papéis sem desfazer (R6, R7), regime tributário ao salvar a empresa (R8)

## Fase 2 — Recebimento e fiscal no balcão

- [x] Base da NFC-e no banco (migration `20261016000000_nfce_base.sql`): configuração com CSC secreto e numeração própria (`nfce_config`, só administrador e gestor), nota modelo 65 criada pelo pedido (`nfce_criar`, idempotente, com CPF opcional e lista de pendências), número reservado só quando a nota está pronta, campos de contingência e tentativas protegidos como o andamento da nota, auditoria sem o token
- [x] Tela de pendências fiscais (`/pendencias-fiscais`): notas rejeitadas, em contingência, sem retorno há mais de 15 minutos e NFC-e em rascunho; eventos de pagamento que falharam, foram ignorados ou ficaram sem resposta (só administrador, gestor e financeiro)
- [ ] Transmissão da NFC-e pela ACBr, com contingência e nova tentativa (depende de liberar `dev.acbr.api.br` ou da documentação da API de NFC-e)
- [x] Tela para cadastrar o CSC e a série da NFC-e (`/nfce-config`, só administrador e gestor): o token fica guardado e não volta para a tela; série e contingência manual; o contador é do sistema
- [x] Botão de emitir NFC-e na frente de caixa (no cupom da venda e na lista de vendas do caixa): CPF opcional validado, mostra o número ou o que falta resolver; a venda guardada sem internet só libera o botão depois de enviada. A transmissão à Sefaz continua pendente
- [ ] Botão de emitir NFC-e no PDV (pedido) e nas vendas do restaurante
- [ ] Pix com cobrança automática e boleto registrado (depende do provedor escolhido)
- [x] Importar nota de entrada pelo PDF digital (DANFE), com conferência antes de gravar
- [x] Produção baixa o saldo por tamanho quando o pedido sai de "Aguardando arte" (cancelamento devolve)

## Fase 1 — Entrada de dados

- [x] Importação por planilha de produtos, clientes e saldos de estoque (`/importacao`, migration `20261017000000_importacao_planilha.sql`): CSV (separador `;`, `,` ou tabulação, UTF-8 ou Latin-1), modelo para baixar, colunas por apelido, pré-visualização com erro por linha e conferência no banco antes de gravar (código já existente, depósito, saldo reservado); entra tudo ou nada, até 5000 linhas por vez, uma importação por vez por empresa e tipo; categorias novas são criadas; "atualizar os que já existem" muda só os campos preenchidos; saldos entram como ajuste de estoque com histórico; histórico das importações; relatório de erros em CSV
- [ ] Importação direta de arquivo `.xlsx` (hoje salvar como CSV no Excel)
- [ ] Importar fornecedores, obras e preços por tabela; limite por plano de assinatura
- [ ] Passos iniciais de implantação (checklist guiado depois do cadastro da empresa)

## Rodada 8 — Pet shop e veterinária (`docs/pet-shop-fase-1.md`)

- [x] Base: módulo liberado por CNAE (`7500`, `4789004`, `9609208`, a confirmar com a contabilidade) ou pelo ramo "Pet shop e veterinária"; produto marcado como serviço (`produtos.controla_estoque = false`) não tem saldo nem movimento (venda, cancelamento, reserva e importação ignoram), fora de reposição e giro
- [x] Pets e tutores (`/pets`), serviços e preço por porte/raça/pelagem (`/pet-servicos`, com simulação "quanto custa para este pet") e profissionais com comissão (`/pet-profissionais`); grupo de menu "Pet shop" (`pet_salvar`, `pet_servico_salvar`, `pet_preco_salvar`, `pet_preco_calcular`, `pet_profissional_salvar`)
- [x] Agenda de banho e tosa (`/pet-agenda`): agendamento só pela recepção, profissional sem dois atendimentos ao mesmo tempo, preço e duração congelados, situações agendado → confirmado → em atendimento → pronto, cancelar/faltar com motivo, remarcar (`pet_agendar`, `pet_agenda_situacao`, `pet_reagendar`). "Retirado" sai da cobrança (próximo PR)
- [x] Cobrança pela frente de caixa ("Retirar e cobrar" abre o caixa com os serviços; o operador escolhe a forma de pagamento) com NFS-e em rascunho, comissão do profissional sobre os serviços (aprovar/pagar em `/pet-comissoes`) e relatório "Serviços por profissional"; NFC-e leva só a mercadoria; venda cancelada devolve o atendimento a "pronto" e cancela a comissão não paga (`pet_agenda_retirar`). A cobrança do pet shop exige internet
- [ ] Clínica veterinária (escopo próprio)

## Rodada 9 — Pet shop, Fase 2 (`docs/pet-shop-fase-2.md`)

- [x] PR 5 — Contatos com o tutor (`/pet-contatos`): aniversário do pet e retorno de banho, com link do WhatsApp e mensagem editável; quem foi chamado sai da lista (`pet_contatos_pendentes`, `pet_contato_registrar`). Sem envio automático
- [x] PR 6 — Pacotes de banho (`/pet-pacotes`): um pacote por pet, validade de 30/60/90 dias, vendido adiantado no caixa; o banho sai do pacote na retirada (sem cobrar de novo); agenda e cobrança avisam no penúltimo banho que resta só mais um; NFS-e na venda do pacote; comissão pelo valor de cada uso (`pet_pacote_vender`, `pet_agenda_retirar` com `p_usar_pacote`, `pet_agenda_cobertura`). Confirmar com a contabilidade quando a NFS-e do pacote deve sair
- [x] PR 7 — Venda a granel (`/granel`, grupo Estoque): o saco guarda o produto vendido por kg e os kg do saco (`produtos.granel_produto_id`/`granel_fator`, informados no cadastro do produto); "abrir saco" baixa o saco e dá entrada dos kg no granel pelo custo proporcional, com histórico (`granel_abrir_saco`, `granel_aberturas`). A venda por kg segue o caixa normal
- [x] PR 8 — Agenda própria do profissional (`/pet-minha-agenda`): perfil novo **Profissional** (mesmo isolamento do salão: não lê nada da loja), conta ligada ao cadastro (`pet_profissionais.profile_id`, `pet_profissional_vincular`), vê só os atendimentos dele (sem preço, telefone nem documento) e avança Começar/Pronto (`pet_minha_agenda`, `pet_minha_situacao`)
- [ ] Lembretes automáticos (depende da integração oficial do WhatsApp)

## Rodada 10 — Pet shop, Fase 3: clínica (`docs/pet-shop-fase-3.md`)

- [ ] Escopo desenhado; decisões registradas (só o veterinário lê o prontuário; guarda do prontuário segue em aberto com o responsável técnico — nada é apagado)
- [x] PR 1 — Base da clínica: módulo `clinica` (CNAE 7500 ou ramo "Clínica veterinária"), perfil **Veterinário** (mesmo isolamento do Profissional; agenda própria vale para os dois), CRMV e UF obrigatórios para a função veterinário, conta ligada precisa combinar com a função, categorias de serviço consulta/vacina/exame. O isolamento do texto clínico em si vem com as tabelas, no PR 2
- [x] PR 2 — Consulta e prontuário (`/clinica-prontuario`, `/clinica-atendimento`): só o perfil Veterinário lê e escreve o texto clínico, sempre por funções (as tabelas não têm acesso direto, nem para administrador); atendimento aberto pela consulta agendada, fechado fica imutável (nem o dono do banco altera) e a consulta vai para pronto; correção só por adendo com nome e CRMV; histórico do paciente, busca, alergia do pet e registro de quem abriu cada ficha; tudo exige a clínica liberada
- [x] PR 3 — Vacinas e vermífugos (`/clinica-catalogo`, `/clinica-vacinas`, `/clinica-cartao`): catálogo com série de doses e reforço (a gestão cadastra; sugestões marcadas para o veterinário conferir); aplicação dentro do atendimento de vacina, com lote e validade, baixando 1 dose do lote e do estoque; série e reforço calculados; auxiliar como aplicador sob o veterinário; cancelamento com motivo devolve a dose; vacina aplicada em outro local entra no cartão sem baixa; cartão imprimível para recepção, gestão e veterinário. O item cobrável é o serviço da agenda
- [x] PR 4 — Reforços (`/clinica-reforcos`): pets com vacina ou vermífugo para tomar (padrão 15 dias à frente) ou atrasado (até 180 dias), uma linha por pet e data, com os itens; "Chamar no WhatsApp" (mensagem editável, guardada no navegador) e "Já falei" tiram o pet da lista naquela data; vale a aplicação mais recente de cada item (cancelada não conta, sem próxima dose e item inativo saem, pet com vacina já agendada não aparece); só nome do item e data, nada do prontuário (`clinica_reforcos_pendentes`, contatos do tipo `reforco`)
- [ ] PR 5 — Cobrança clínica (caixa, NFS-e em rascunho, comissão do veterinário)
- [x] Ficha rápida do pet: microchip e foto do animal (miniatura JPEG, `pets.microchip`/`pets.foto`), histórico de pesagens com variação (`pet_pesagens`, `pet_pesagem_registrar`/`pet_pesagem_excluir`; o peso do cadastro acompanha a mais recente), farmacêutico com CRF no cadastro de profissionais (responsável pelo SNGPC; o envio em si ainda não existe), atestados de vacinação e de trânsito (modelos revisáveis) e ficha clínica imprimível (`/clinica-ficha`). Typecheck, lint, 631 testes e o smoke do banco (seção 89, Postgres 16) passaram; as telas não foram exercitadas no navegador
- [x] Campos personalizados do animal e do tutor (`/pet-campos`, administrador e gestor): texto, número, data, sim/não e lista de opções, obrigatório, ordem e desativar sem perder os valores; aparecem no cadastro de `/pets` e na ficha clínica impressa (`pet_campos`, `pet_campos_valores`, `pet_campo_salvar`, `pet_campos_valores_salvar`). Typecheck, lint, 637 testes e smoke do banco (seção 90) passaram; telas não exercitadas no navegador
- [x] Ordem de serviço do pet (`/pet-os`, impressão em `/pet-os-documento`): usa as tabelas da assistência (`os_ordens`, `os_itens`) com `pet_id` e um retrato do animal e do tutor guardado na ordem (refeito até a aprovação, congelado depois); itens de produto (peça: baixa o estoque na aprovação, devolve ao cancelar ou remover) e de serviço (produto sem estoque ou item livre); andamento aberta → orçamento → aprovada → em atendimento → pronta → entregue, cancelável até a entrega; a assistência técnica comum não lista estas ordens (`pet_os_salvar`, `pet_os_item_adicionar`, `pet_os_item_remover`, `pet_os_situacao`). Typecheck, lint, 641 testes e smoke do banco (seção 91) passaram; telas não exercitadas no navegador. Pendente: cobrança da OS pela frente de caixa
- [x] Internação, fase 1 (`/clinica-internacao`, boxes em `/clinica-boxes`): admissão com box (um animal por box, um box por animal), mapa dos internados com dia da internação, último peso, alergia e ocorrências, pesagem (entra no histórico de pesagens do pet), relato médico e ocorrências (não se alteram nem se apagam), troca de box registrada como ocorrência, alta e óbito (óbito inativa o cadastro do animal e guarda a data); internação encerrada é imutável. Mesmo modelo do prontuário: tabelas sem acesso direto, só funções; texto clínico (motivo, relatos, resumo de alta/óbito) só do veterinário; o auxiliar (perfil Profissional ligado a um cadastro de função auxiliar) vê o mapa, as ocorrências e as pesagens e registra ocorrência e pesagem; cada abertura de ficha fica na auditoria de acessos (`clinica_internacao_admitir`, `clinica_internacoes`, `clinica_internacao_obter`, `clinica_internacao_pesagem`, `clinica_internacao_relato`, `clinica_internacao_ocorrencia`, `clinica_internacao_box_trocar`, `clinica_internacao_encerrar`, `pet_box_salvar`, `clinica_boxes`). Typecheck, lint, 644 testes e smoke do banco (seção 92) passaram; telas não exercitadas no navegador. Pendente (fase 2): prescrição médica, mapa de execuções com cores, itens cobráveis da internação e impressão do histórico
- [x] Internação, fase 2: prescrição médica (medicamento, dose, via, a cada N horas por N dias ou dose única; só o veterinário prescreve e suspende, com o CRMV da hora), mapa de execuções (`/clinica-execucoes`) com as doses programadas e aviso de cor (azul programada, amarelo na hora, vermelho atrasada há mais de 15 min, verde feita, laranja não feita com motivo, cinza cancelada; atualiza a cada minuto; não adianta dose em mais de 2 horas), produtos e serviços da internação (produto com estoque sai do depósito ao lançar e volta ao cancelar com motivo; serviço e item avulso não mexem no estoque; o auxiliar lança, só o veterinário cancela), histórico completo e impresso (`/clinica-internacao-historico`); a alta e o óbito cancelam as doses que faltam (`clinica_internacao_prescrever`, `clinica_prescricao_suspender`, `clinica_execucao_registrar`, `clinica_execucoes_mapa`, `clinica_internacao_catalogo`, `clinica_internacao_item_lancar`, `clinica_internacao_item_cancelar`). Typecheck, lint, 647 testes e smoke do banco (seção 93) passaram; telas não exercitadas no navegador. Pendente: cobrança dos itens da internação pelo caixa e receita de controle especial (SNGPC)
- [x] SNGPC para medicamentos controlados de uso veterinário (`/sngpc`, escopo e pontos em aberto em `docs/sngpc.md`): cadastro do medicamento controlado (produto + registro na Anvisa de 13 números + lista da Portaria 344 + caixa/frasco), livro próprio com saldo por medicamento e lote (saldo inicial, entrada com nota fiscal, dispensação por receita/notificação com prescritor CRMV, tutor e animal, e perda com motivo; nenhum lote fica negativo em nenhuma data; lançamento só se cancela, com motivo), geração dos XMLs de movimentação e de inventário no layout do Guia Anvisa v2.3 (`usoMedicamento` 2, só CRMV, CPF do farmacêutico no cabeçalho) compactados em .zip e guardados com hash, e o ciclo do arquivo (gerado, transmitido com protocolo, cancelado) — transmitido fecha o período. O farmacêutico passa a exigir CPF (`sngpc_*`, `pet_profissional_salvar`). Typecheck, lint, 657 testes e smoke do banco (seção 94) passaram; XML e ZIP conferidos com parser de XML, `zipfile` e `unzip`. Pendente: validar um arquivo no validador oficial da Anvisa (o XSD não estava disponível), confirmar com o responsável técnico se a clínica deve enviar ao SNGPC, e os códigos de tipo de documento do comprador além do 1
- [x] Cobrança no caixa da ordem de serviço do pet e da internação (`/frente-caixa?os=` e `?internacao=`, lista da recepção em `/clinica-cobrancas`), no molde do banho e tosa e do lava rápido: a venda é feita na frente de caixa de sempre, com as linhas da ordem ou da internação já preenchidas (serviço avulso vai num produto de apoio `PET-AVULSO`; o desconto combinado na ordem entra na venda), e depois o vínculo (`pet_os_cobrar`, `clinica_internacao_cobrar`) confere que a venda traz cada item na quantidade e pelo valor combinados, liga as duas pontas e entrega a ordem. Como a ordem e a internação já baixaram o estoque, o vínculo devolve a baixa delas (fica só a da venda) e a venda cancelada refaz a baixa e devolve a cobrança a aberta. Ordem com valor só sai pela cobrança (a tabela não deixa marcar como entregue), e os itens da ordem do pet só mudam pelas funções. Internação só se cobra depois da alta, por recepção/gestão, e a tela dela mostra só itens e total, nunca texto clínico. Typecheck, lint, 661 testes e smoke do banco (seção 95) passaram; telas não exercitadas no navegador. Pendente: NFS-e em rascunho e comissão do profissional/veterinário nessas cobranças (esperam o contador, PR 5), e cobrança parcial da internação ainda internada

## Rodada 11 — Pet shop, Fase 4: exames, lembretes e trabalho sem internet (`docs/pet-shop-fase-4.md`)

- [x] Escopo desenhado; decisões respondidas: só cães e gatos, offline cobre cadastro, atendimento, vacina e exame. Em aberto: outras fichas do sistema atual e 3 pontos do PR 5 (quem leva o notebook, validade da cópia, bloqueio e senha)
- [x] PR 1 — Atalhos da próxima dose (21 dias, 30 dias, 1 ano)
- [x] PR 2 — Exames: modelos de hemograma (com VCM, HCM, CHCM e RDW), bioquímica e urina, com unidade e faixa por espécie; faixa guardada no resultado
- [x] PR 3 — Exames: resultados só com número, cálculo do hemograma, valor fora da faixa, evolução e laudo
- [x] PR 4 — Exames: anexos (ultrassom, raio-x, laudos) em armazenamento privado
- [ ] PR 5 — Trabalho sem internet (cães e gatos; cadastro, atendimento, vacina e exame): 5a base segura (cofre criptografado, fila, pendências, preparar visita) ✔ · 5b cadastros ✔ · 5c atendimento ✔ · 5d vacina e exame ✔ · 5e anexos ✔

## Ajustes do prontuário (nov/2026)
- [x] Contato WhatsApp do tutor na ficha
- [x] Botão Exames no histórico (saiu do topo)
- [x] Nome do PDF importado digitado pelo veterinário
- [x] Próxima dose da vacina a partir da data de aplicação; lote com saldo e dentro da validade; campos obrigatórios
- [x] Próxima consulta sem data padrão; ligar/desligar em Configurações → Clínica
- [x] Recolher/expandir consultas; escolher seções da ficha em Configurações

- [x] Incorporar cartão vacinal e aplicação no prontuário usando a mesma aplicação da tela de vacinas; mostrar doses, lote/validade, intervalo efetivo e prazos salvos; protocolos cadastrados por espécie. 20 testes passaram e build OK.
- [ ] Conferir aplicação e leitura no prontuário com conta veterinária: conta do solicitante é administrativa, sem vínculo ativo com CRMV; nenhum registro clínico real alterado.

- [x] Reformular carteirinha digital e impressa ligada ao prontuário, com doses, intervalos efetivos e próximas datas; computador, celular, PDF e retorno ao prontuário conferidos com sessão real (paciente sem doses); 20 testes passaram.

## Solicitação de 26/11/2026
- [x] Aparecido: consulta fechada, retorno 25/11, paciente/tutora ativos, WhatsApp conectado e regra de 2 dias ligada; não havia mensagem nem rotina agendada. Rotina instalada sem reenviar retorno vencido.
- [x] Botão Voltar no topo da ficha; clique autenticado conferido retorna à lista de prontuários.
- [x] Dose explícita 1ª, 2ª, 3ª ou reforço na aplicação da agenda/prontuário e externa; também em visita offline. Seleção e retorno conferidos na tela; 72 testes de vacinação/envio passaram; funções instaladas preservam datas do catálogo e registros anteriores.
- [x] Rotina automática autorizada ativa a cada 5 minutos. Rodada real respondeu 200, criou e enviou dois lembretes sem erro e com identificadores salvos; recebimento final ainda não confirmado pelos retornos do WhatsApp.
- [ ] Conferir gravação e releitura da dose explícita com conta veterinária e paciente de teste: sessão disponível é administrativa sem vínculo veterinário; nenhuma aplicação real criada.

## Histórico de lembretes
- [x] Tela Lembretes enviados no menu Clínica e no WhatsApp da clínica, com datas e horários de Brasília, estados reais, confirmação de entrega separada, resumo por período e paginação. Conferidos os dois registros reais com a conta autorizada da Bruna, filtros e atualização; computador e celular sem erro. 25 testes passaram; nenhum envio realizado. Publicação ainda necessária para a tela chegar ao site publicado.

## Horários e avisos de retorno
- [x] Agendar Aparecido em 30/11/2026 às 14h Brasília com Bruna e aviso de 60 minutos ao WhatsApp cadastrado da tutora autorizado. Conta da Bruna autorizada pelo usuário; gravação feita por clinica_proxima_consulta_agendar com sessão normal e chave idempotente. Agendamento be75a6b5-990e-47f3-b360-42fcefdd8646 relido no banco e na ficha: 14h, aviso previsto 13h.
- [x] Corrigir diferença de fuso descoberta na agenda: exibição, intervalo do dia, criação e remarcação usam Brasília; agenda e formulário de remarcação conferidos em navegador UTC com 14h preservadas, sem remarcar de fato. 39 testes passaram, build OK.
- [ ] Conferir envio e entrega do lembrete de Aparecido após 13h Brasília: ainda eram 11h durante esta execução; rotina existente ativa a cada 5 minutos e WhatsApp da clínica conectado. Não antecipar o envio nem prometer entrega antes dos retornos do WhatsApp. Correções de tela e texto com horário precisam de publicação para chegar ao site publicado.
- [x] Integrar o horário já disponível na próxima consulta à fila automática; antecedências 60/90/120 minutos e opção de desligar. Funções e campos instalados conferidos, 52 testes de horários/envio passaram e seleção conferida com sessão real.
- [ ] Conferir recebimento real dos lembretes por horário: agendamento e releitura verificados com a conta da Bruna, envio de Aparecido previsto para 13h; ainda não ocorreu durante esta execução. O retorno do dia 7 não foi identificado pelo usuário.

Regras verificadas nesta solicitação: retorno deve gerar lembrete dentro da janela configurada; ficha deve oferecer volta à lista; dose informada deve ser preservada em todo caminho de aplicação e leitura.
Caminhos lidos: prontuário, atendimento (já tem volta), carteirinha (já tem volta e lê dose salva), tela de vacinas compartilhada, aplicação externa, visita offline, executor da fila, clinica_vacina_aplicar, clinica_vacina_registrar_externa, clinica_vacina_offline, clinica_cartao_vacinacao, wa_auto_varrer, _wa_enfileirar, wa_reservar, rodadaDeEnvio, despachar e rota de envio. Apenas os formulários e funções sem seleção explícita foram alterados; agendamento ausente foi ativado com autorização. Histórico, permissões e preferências existentes preservados.

## Shopee
- [ ] Cadastrar as credenciais do aplicativo Shopee (Partner ID e Partner Key) e conectar a primeira loja
- [ ] Testar um pedido pago real de ponta a ponta

## Compras da fábrica e cozinha
- [x] Vincular a tela de compras existente ao depósito escolhido na fábrica e ao depósito salvo da cozinha.
- [x] Atualizar as consultas de saldo e custo após o recebimento, sem entrada de estoque no pedido em rascunho.
- [x] 22 testes passaram, lint e build OK; duas compras temporárias receberam 1,25 KG em depósitos distintos e o saldo foi relido na tela. Saldos estornados e produto desativado; histórico imutável de teste preservado e identificado. Acesso da fábrica e formulário no celular conferidos.
- [ ] Definir o depósito da cozinha: empresa atual não tem depósito salvo; aguarda resposta do usuário. A fábrica também não tem fichas/ordens, por isso o painel foi conferido vazio, sem fabricar dados de produção.

## Cadastro de raças — clínica e pet shop
- [x] Cadastro de raças compartilhado pela clínica e pet shop, com espécie e ativação; raças anteriores dos pets aproveitadas sem alterar animais ou preços. Seletores em Pets, cadastro rápido clínico e preços permitem cadastrar e selecionar sem fechar o formulário; modo sem conexão preservado.
- [x] Salvamento e releitura de raça temporária confirmados com sessão real, sem salvar o pet nem perder seu rascunho; desativação conferida e raça de teste removida. 48 testes passaram; computador/celular sem erros nem rolagem lateral; publicação não solicitada.

## Alteração de adendos
- [x] Permitir ao veterinário autor editar adendos de consultas e exames, mantendo o texto original e todas as revisões.
- [x] Gravação, releitura, recusa de edição antiga e histórico conferidos com o autor real em teste desfeito; 33 testes, lint e build OK.

## Consulta de NF-e contra o CNPJ
- [x] Consulta existente ampliada: todas as notas ou pendentes, histórico por CNPJ e ambiente, acompanhamento de processamento sem iniciar outra consulta nem anunciar conclusão antecipada; rotina automática reutiliza o emissor.
- [x] 17 testes passaram; tela autenticada e recusa de configuração conferidas. Nenhuma distribuição paga, ciência ou manifestação enviada.
- [x] Empresa escolhida: Firmino Brindes. Busca automática em produção ativada a cada 24 horas; PUT e releitura GET confirmados (200), com ciência automática desligada. O 404 anterior era configuração inexistente, criada com autorização. Nenhuma distribuição manual, manifestação, compra ou movimento de estoque enviado.
- [x] Corrigir autorização das consultas: adicionado `distribuicao-nfe` ao token; leitura real do histórico e dos documentos da Firmino autorizada (200), ambas com listas vazias. Teste de regressão do escopo incluído; ZE REGISTRA não foi alterada.
- [ ] Conferir execução automática e chegada de notas da Firmino: histórico e documentos ainda vazios; depende da próxima rodada do emissor e de documentos disponíveis, sem forçar distribuição manual.

## Telefone do tutor
- [x] Mostrar o telefone salvo no resumo do tutor ao editar o pet e na carteirinha digital/impressa, preservando endereço, dados clínicos e permissões existentes.
- [x] Telas conferidas com sessão real, sem alterar cadastros; 19 testes de vacinação/tutor passaram. Publicação não solicitada.

## Exames por consulta
- [x] Botão Exames abre a consulta selecionada usando o vínculo explícito ou a data da coleta quando existe uma única consulta naquele dia; opção de ver todos e voltar, sem alterar exames salvos.
- [x] Testes de datas, vínculos e avisos passaram; prontuário abriu autenticado como administrador, sem pacientes clínicos disponíveis. Telas gerais Exames/Laudos continuam mostrando o histórico completo por escolha explícita; nenhum exame salvo alterado.
- [ ] Conferir abertura por consulta com paciente real: sessão disponível é administrativa, sem vínculo veterinário ou prontuários acessíveis.

## Comparação de exames entre datas
- [x] Comparação lado a lado por coleta, com resultados exatos, referências próprias, laudos e acesso aos anexos, sem alterar registros; acesso pela lista de exames do prontuário e aba Comparar datas em Laudos.
- [x] 32 testes de lógica/precisão e regressão do prontuário passaram; computador, celular sem transbordamento e troca de datas conferidos com respostas controladas 18/11 e 30/11, 26,9 e 30,5 preservados. Nenhum registro clínico alterado.
- [ ] Conferir comparação com exames reais: sessão disponível é administrativa sem vínculo veterinário; publicação não solicitada.

## Inclusão de exames simplificada
- [x] Destacar tipo, coleta, laboratório e resultados; notas, material, observações e ajustes de referência recolhidos. Conferência de PDF organizada por exame, preservando avisos e confirmação.
- [x] 45 testes de resultados/importação passaram; formulário manual e rascunho de referências conferidos com respostas controladas, computador/celular sem transbordamento. PDF real de Léo abriu prévia com Hemograma e Bioquímica recolhidos, 27 resultados e aviso de plaquetas preservados; nenhuma importação ou exame salvo.
- [ ] Conferir salvamento com conta veterinária: sessão disponível é administrativa, sem vínculo veterinário; publicação não solicitada.

## Protótipo de navegação superior e lateral
- [x] Áreas na barra superior com Mais para excedentes e submenus em coluna única de 224 px, recolhível; no celular a lateral abre sobre a tela e fecha ao navegar.
- [x] Preservar filtros de acesso, menus restritos, configuração da empresa e busca; 45 testes de menu/personalização passaram, navegação autenticada e editor conferidos em computador e celular sem transbordamento nem erros de tela. Publicação não solicitada.

## Posição do menu por empresa
- [x] Salvar escolha lateral/superior nas configurações da empresa, mantendo lateral como padrão.
- [x] Aplicar escolha compartilhada sem mudar personalização ou acessos; 47 testes passaram, gravação/releitura e restauração da escolha original conferidas com sessão autorizada, computador/celular sem transbordamento. Publicação não solicitada.

## Ações rápidas e favoritos
- [x] Ações rápidas no topo para nova venda, produto, cliente e pet/tutor, filtradas pelos acessos existentes.
- [x] Favoritos pessoais por usuário/empresa neste navegador, sem dados de registros e sem liberar telas ocultas; persistência após recarregar, navegação e abertura dos três cadastros conferidas com sessão autorizada em computador/celular, sem salvar registros e sem erros de tela. Publicação não solicitada.

## SEO — mapa de páginas públicas
- [x] Manter a marca EZRA ERP na página inicial e no app instalável, conforme escolha do usuário; preferência registrada, sem renomear o site.
- [x] Sitemap automático com início, funcionalidades, contato, termos e privacidade; áreas internas excluídas por ancestral, portais/acessos/endpoints fora. Três testes passaram; sitemap e robots conferidos no servidor atualizado, cinco páginas respondem 200; sem datas de alteração inventadas. Publicação não realizada nesta tarefa.
- [x] Correção do aviso de sitemap registrada após conferir a resposta; aguarda reavaliação do scanner.

## Melhorias no módulo de Compras (30/12)
- [x] Pedidos com entrega atrasada: aba "Atrasadas", cartão "Entrega atrasada" e aviso no pedido. Tela conferida.
- [x] Envio do pedido ao fornecedor por WhatsApp e e-mail (abre a conversa ou o e-mail com o texto pronto; nada sai sozinho). Texto e links com teste; botões não conferidos na tela por falta de pedido aprovado.
- [x] Último preço pago em cada item do pedido. Tela conferida.
- [x] Aviso de diferença de custo (5% ou mais) em cada item na entrada da nota, contra o último custo do produto. Regra com teste; aviso não visto na tela com nota real.
- [x] Vincular a NF-e de entrada a um pedido de compra já emitido: a entrada oferece os pedidos a caminho do mesmo fornecedor, mostra as diferenças antes de confirmar, a nota entra inteira e o pedido recebe a baixa total ou parcial. Rotina testada no banco (sem gravar) e regra com teste; a ligação não foi feita na tela com nota nova para não mexer no estoque real.
- [x] Dividir a cotação em um pedido por fornecedor com o menor preço de cada item (botão em Cotações). Rotina testada no banco (sem gravar); botão não clicado na tela por falta de cotação com preços de dois fornecedores.

## Sinal do cliente no pedido de venda (30/12)
- [x] Botão "Receber sinal" no pedido (valor livre ou 30%/50%, à vista, no caixa aberto), resumo com sinal, recebido e saldo, e parcelas/recebimento final cobrando só o que falta. Rotina testada no banco (sem gravar) e tela conferida até antes de confirmar.
- [ ] Adiantamento a fornecedor (entrada em pedido de compra, abatida na nota): aguarda o usuário pedir.
