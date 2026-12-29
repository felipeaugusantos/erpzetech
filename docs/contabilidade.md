# Contabilidade: XML e PDF das notas

- **Quem:** administrador e gestor em Notas Fiscais → Contabilidade; o contador na própria área.
- **O que sai:** ZIP com as notas emitidas pela empresa (XML autorizado e DANFE) e `resumo.csv`, que lista o que faltou. A devolução de venda vai em `entradas/` (CFOP de entrada); as demais, em `saidas/`.
- **Mês:** data de autorização no horário de Brasília (sem ela, a da transmissão).
- **Homologação:** aparece marcada como "Teste", começa desmarcada e o resumo diz o ambiente.
- **Limites:** NFS-e não entra; NFC-e sem PDF; das canceladas vai o XML da nota, não o do evento de cancelamento.
- **Notas de fornecedores:** ainda não entram (próxima entrega).
