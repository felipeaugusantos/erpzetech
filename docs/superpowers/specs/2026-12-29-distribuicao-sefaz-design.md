# Notas recebidas direto na Sefaz (consulta por botão)

## Para quê
Consultar as NF-e emitidas contra o CNPJ sem pagar por consulta, e guardar o XML completo para a contabilidade.

## Quem usa
Administrador, gestor e financeiro, na tela "Notas recebidas". O contador só lê, pelo painel contábil.

## Como é
```text
Notas recebidas            [ Buscar na Sefaz ]     última busca: 29/12 14:02
Emitente         Emissão   Valor    Situação
Fornecedor A     28/12     980,00   só resumo    [ Dar ciência ]
Fornecedor B     27/12     250,00   completa     [ XML ] [ PDF ]
Fornecedor C     20/12     100,00   cancelada
```

## Funcionamento
- Ligado empresa por empresa, só pela equipe (como o emissor próprio). As demais continuam na ACBr, sem mudança.
- Exige certificado A1 no cofre do sistema e o programa de envio instalado. O CNPJ consultado é o do certificado.
- Ao ligar, a busca e a ciência automáticas da ACBr daquele CNPJ são desligadas: o limite da Sefaz é por CNPJ.
- **Buscar** pede os documentos a partir do último número recebido (NSU), em lotes, até alcançar o mais novo ou
  chegar a 20 lotes num clique. Cada lote é gravado antes de o número avançar: uma falha no meio não perde nota.
- Sem documento novo, ou recusa por consumo indevido (656), o botão fica bloqueado por 1 hora, com o horário.
  O bloqueio é gravado no banco e vale para todos os usuários; dois cliques juntos viram uma consulta só.
- Resumo vira XML completo depois da **ciência da operação**, sempre por clique (nunca sozinha). Depois de
  registrada, a nota completa chega numa busca seguinte.
- Confirmação, desconhecimento e operação não realizada passam a ir também pela Sefaz, na empresa ligada.
- Cancelamento recebido marca a nota como cancelada.

## No painel contábil (aba Recebidas)
- Nota com XML completo cuja chave é de uma compra sem XML: o XML é anexado à compra.
- Nota com XML completo sem compra lançada (consumo, serviço com mercadoria etc.): também aparece, marcada
  "sem entrada", para a empresa e para o contador daquele CNPJ.
- Resumo sem XML completo não entra no ZIP; aparece no resumo.csv como "falta ciência".

## O que muda por dentro
- `servicos/sefaz-relay`: dois serviços novos no Ambiente Nacional (distribuição e evento), na mesma lista
  fechada de endereços. A VPS precisa ser atualizada.
- Banco: ponto de leitura por CNPJ e ambiente; documentos recebidos. Sem acesso direto; entram no backup.
- Sistema: montar e assinar o evento de manifestação (a assinatura atual só assina a NF-e); descompactar os
  documentos; tela usando a origem (Sefaz ou ACBr) da empresa.

## Isolamento
Cada leitura e cada consulta conferem conta, empresa e papel no servidor. O CNPJ nunca vem solto da tela: tem
que ser o do certificado de uma empresa da própria conta. O certificado não sai do servidor, a não ser para o
programa de envio, como na emissão.

## Formas consideradas
1. **Por botão, depois automático (escolhida).** Valida com uma empresa antes de rodar sozinho.
2. Já automático: não perde nota, mas um erro na rotina bloquearia vários CNPJs antes de alguém ver.
3. Continuar na ACBr e só guardar o XML: menor trabalho, custo por consulta continua.

## Entregas
1. Programa de envio e busca: ligar a empresa, Buscar, lista com resumo e completa.
2. Manifestação pela Sefaz e XML/PDF na tela.
3. Painel contábil: anexar à compra e listar as notas sem entrada.

## Fora desta fase
Busca automática, ciência automática, dar entrada no estoque a partir da nota recebida, CT-e, NFS-e.

## Regras da Sefaz usadas aqui
| Regra | Situação |
|---|---|
| Documentos disponíveis por até 3 meses | resumo da NT 2014.002 por terceiro |
| Sem documento novo, esperar 1 hora; antes disso, rejeição 656 | idem |
| Consulta por chave ou NSU: 20 por hora (não usada aqui) | idem |
| Destinatário só recebe o resumo até se manifestar | idem |
| Até 50 documentos por lote; endereços do Ambiente Nacional; prazo de 10 dias para a ciência | **de memória** |

Fonte: [resumo da NT 2014.002 (Focus NFe)](https://focusnfe.com.br/notas-tecnicas/nfe/2014-002/). O portal
oficial estava fora do ar (erro 503) em 29/12/2026. **Antes de implementar, conferir a NT e os esquemas
oficiais**, sobretudo a linha "de memória".

## Riscos
- O programa de envio nunca autorizou uma nota de verdade; só a consulta de status de SP (homologação) foi provada.
- Homologação quase não devolve documentos: a validação real é uma consulta em produção com uma empresa sua.
  A consulta só lê; a manifestação é um ato fiscal e só acontece por clique.
- Empresa sem certificado no cofre precisa importá-lo de novo.

## A cargo de quem implementa
Nomes de tabelas e funções e o texto das telas.
