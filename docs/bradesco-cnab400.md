# Bradesco — cobrança CNAB 400

Implementação baseada no manual Bradesco fornecido, versão março/2023.

## Configuração

Em Configurações → Boletos, selecione a conta e o layout CNAB 400 — Bradesco (237).
Preencha o código da empresa fornecido pelo banco, a carteira contratada, a espécie do título,
agência, conta e dígito. Código, carteira e espécie são independentes das configurações CNAB 240,
que permanecem preservadas. Não presume carteira nem converte códigos FEBRABAN em códigos Bradesco.

## Remessa

- Cobrança registrada: header 0, detalhe 1 por título e trailer 9, ASCII com 400 posições e CRLF.
- Emissão pelo banco (posição 93 = 1); nosso número enviado com zeros e atribuído pelo Bradesco.
- Controle do participante usa os primeiros 15 caracteres hexadecimais do título, como CNAB 240.
- CPF/CNPJ, nome, endereço e CEP do pagador são obrigatórios. Controle duplicado é recusado.
- Juros mensal convertido em valor diário: valor × taxa mensal ÷ 100 ÷ 30, arredondado em centavos.
- Protesto: instrução 06 e de 3 a 99 dias. Baixa por prazo: instrução 18 e de 1 a 99 dias.
  São alternativas, pois usam as mesmas posições; configurações simultâneas são recusadas.
- Sequência só é incrementada se a conta mantiver a sequência lida, antes de liberar download.
- Até 100 títulos por remessa. O arquivo não é enviado automaticamente ao banco.

## Retorno

Lê detalhes tipo 1 e ignora complementos QR Code tipo 4. Valida tamanho exato, header de retorno,
banco 237, trailer, sequência, código da empresa, CNPJ, carteira e conta. Não inventa data de crédito.
Retorno com rateio é recusado, para não baixar o valor inteiro na conta de um beneficiário.

Somente ocorrências 06, 15 e 17 são pagamentos elegíveis; cheque vinculado (16), cancelamento (22),
tarifas (28), rejeições e baixas bancárias não quitam contas. Códigos desconhecidos aparecem como
ocorrência sem baixa. Motivos são mostrados pelos códigos originais (posições 319–328), sem descrição
presumida. Pagamentos repetidos no arquivo são recusados.

A prévia exige confirmação. Reutiliza `financeiro_baixar_lote`, com chave por arquivo, conta e data,
principal limitado ao saldo e líquido preservado. Um lote é atômico por data de crédito; arquivos com
várias datas são processados por data, não em uma única transação global. Mais de um pagamento do
mesmo título exige conciliação individual. Títulos que já não estão abertos não são elegíveis.

## Limites e homologação

Não inclui impressão de boleto pelo ERP, rateio, débito automático, envio ao banco, multa ou desconto
na remessa, nem pedido de QR Code Pix. Não aplica cancelamento financeiro automaticamente.
O layout e a conta precisam de homologação pelo Bradesco antes de uso real; testes locais e retorno
sintético não equivalem à aceitação bancária.