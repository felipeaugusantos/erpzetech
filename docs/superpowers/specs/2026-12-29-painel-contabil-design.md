# Painel contábil: PDF e XML das notas de entrada e saída

## Para quê
Fechar o mês com a contabilidade: baixar de uma vez os arquivos das notas de um período.
(Objetivo presumido; a proposta e o público foram aprovados.)

## Quem usa
- Contador, pelo acesso próprio que já existe (`/contador`), só na empresa que o liberou.
- Administrador e gestor da empresa, numa tela "Contabilidade" no menu.
As duas telas usam o mesmo painel.

## Como é
```text
Contabilidade   Mês: [ 2026-12 ]   Empresa: [ ... ]
[ Saídas (42) ]  [ Entradas (18) ]
[x] Nº   Data    Cliente/Fornecedor  Valor   XML     PDF
[x] 101  02/12   Cliente A           250,00  ok      ok
[ ] 877  05/12   Fornecedor B        980,00  falta   falta   [Anexar XML]
[ Baixar selecionadas (.zip) ]
```

## O ZIP
- `saidas/` e `entradas/`, arquivos nomeados pela chave; canceladas com `-cancelada` no nome.
- `resumo.csv`: uma linha por nota (tipo, número, série, data, parte, CNPJ/CPF, valor, situação, chave) e o
  que faltou, com o motivo. Nenhuma nota selecionada some sem aparecer no resumo.

## Regras
- O XML entregue é o original autorizado. Nunca remontar XML a partir do banco.
- PDF (DANFE) é desenhado no navegador a partir do XML autorizado (`src/lib/danfe.ts`).
- Saídas: notas autorizadas e canceladas, dos dois emissores (ACBr e próprio). Hoje o contador só atende o ACBr.
- Entradas: passar a guardar o XML original na importação; permitir anexar o das antigas. O anexo só é
  aceito se a chave de dentro do XML for a da compra. Administrador e gestor anexam; o contador só lê.
- Isolamento: cada leitura confere empresa e acesso no banco; revogar o contador vale na hora.

## Decisões minhas (conferir)
- Data que define o mês: saída pela autorização (Brasília); entrada pela emissão da nota.
- NFC-e: só XML na primeira versão (o DANFE atual é o da NF-e).
- NFS-e fica fora: o XML que o sistema gera não é o documento oficial.
- Canceladas: vai o XML da nota; o XML do evento de cancelamento fica para depois.
- Buscar o XML de entradas antigas na Sefaz (Distribuição DF-e) fica para depois.
- Compras sem empresa definida aparecem só para a empresa, marcadas; o contador não as vê.
  Exceção (aprovada depois): em conta com uma só empresa cadastrada, essas compras são dela e o contador as vê.

## Formas consideradas
1. **ZIP montado no navegador, uma nota por vez (escolhida).** Reaproveita o gerador de DANFE e não guarda
   arquivos novos. Meses muito grandes demoram; mostra o progresso. Pede uma biblioteca de ZIP.
2. ZIP montado no servidor: exigiria gerar PDF no servidor e estoura tempo em meses grandes.
3. Pacote mensal gerado em segundo plano e guardado: bom para volume alto, mas cria armazenamento,
   fila e limpeza antes de haver necessidade.

## Entregas
1. Saídas em lote (XML + PDF + resumo) para contador e empresa.
2. Entradas: guardar e anexar o XML; incluir no painel.

## Fora do escopo
Envio automático por e-mail, lançamentos contábeis, integração com sistema do escritório.

## A cargo de quem implementa
Nomes das funções e da tabela do XML de entrada, limite por download e o texto das telas.
