# Contabilidade: XML e PDF das notas

- **Quem:** administrador e gestor em Notas Fiscais → Contabilidade; o contador na própria área.
- **O que sai:** ZIP com as notas emitidas pela empresa (XML autorizado e DANFE) e `resumo.csv`, que lista o que faltou. A devolução de venda vai em `entradas/` (CFOP de entrada); as demais, em `saidas/`.
- **Mês:** data de autorização no horário de Brasília (sem ela, a da transmissão).
- **Homologação:** aparece marcada como "Teste", começa desmarcada e o resumo diz o ambiente.
- **Limites:** NFS-e não entra; NFC-e sem PDF; das canceladas vai o XML da nota, não o do evento de cancelamento.
- **Recebidas (fornecedores):** notas das compras importadas, no mês da emissão. O XML original passa a ser guardado na importação por arquivo XML; importação por PDF e notas antigas aparecem com "falta XML", e administrador ou gestor anexa o arquivo (o contador só lê). O sistema confere a chave e o protocolo de autorização antes de aceitar.
- **Compra sem empresa:** a compra ganha empresa pela filial do depósito. Sem filial, numa conta com uma só empresa cadastrada ela é dessa empresa (o contador vê). Com duas ou mais, aparece só para administrador ou gestor que não esteja preso a uma empresa, marcada.
- **Compra cancelada no sistema:** continua na lista, marcada; cancelar a compra não cancela a nota do fornecedor.
