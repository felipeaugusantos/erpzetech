# Notas contra o CNPJ direto na Sefaz

Consulta própria das NF-e emitidas contra o CNPJ (Distribuição de DF-e), sem custo por consulta. Vale só para as
empresas que a equipe ligar; as demais continuam pelo emissor contratado. Desenho em
`docs/superpowers/specs/2026-12-29-distribuicao-sefaz-design.md`.

## Antes de ligar

1. Migrações `20270204000000_nfe_distribuicao.sql` e `20270205000000_nfe_distribuicao_recusa.sql` (em
   `supabase/migrations`) aplicadas, nesta ordem.
2. Certificado A1 da empresa guardado no sistema (o CNPJ consultado é o do certificado) e UF no cadastro da empresa.
3. Serviço de envio à Sefaz atualizado na VPS (a consulta usa o serviço novo `distribuicao`):

```bash
sudo -u sefaz git -C /opt/sefaz-relay/app pull
```

```bash
sudo systemctl restart sefaz-relay
```

4. Segredos `SEFAZ_RELAY_URL`, `SEFAZ_RELAY_TOKEN` e `CERTIFICADO_CHAVE_V1` cadastrados no sistema.

## Ligar uma empresa (só a equipe, pelo editor de SQL)

```sql
update public.fiscal_config set distribuicao = 'sefaz'
 where empresa_id = (select id from public.empresas
                      where regexp_replace(upper(cnpj), '[^0-9A-Z]', '', 'g') = '00000000000000');
```

Confira que a atualização atingiu a empresa certa. Para voltar ao emissor contratado, use `distribuicao = null`.
Ao voltar, a busca automática do emissor fica desligada: religue na tela se quiser.

## Como funciona

- Cada clique busca até 20 lotes (50 documentos por lote), do último NSU recebido em diante. A Sefaz entrega os
  últimos 3 meses.
- Sem documento novo, ou se a Sefaz responder "consumo indevido" (656), a próxima consulta só depois de 1 hora.
- Antes de consultar, o sistema desliga a busca e a ciência automáticas do emissor para o CNPJ; se não conseguir
  confirmar, não consulta. Outro programa que consulte o mesmo CNPJ (contador, ERP antigo) também disputa o NSU.
- A nota chega como resumo. Ciência, confirmação, desconhecimento e operação não realizada vão direto à Sefaz,
  sempre por clique (administrador, gestor ou financeiro). O XML completo chega numa busca seguinte à
  manifestação; a partir daí a tela mostra os botões XML e PDF.
- Se a resposta da manifestação não voltar, o histórico fica "pendente": envie de novo o mesmo evento. O sistema
  usa o mesmo registro e o marca como registrado. Se o serviço da VPS recusar antes de falar com a Sefaz, o
  histórico mostra "erro" com o motivo.
- Nota de fornecedor com CNPJ alfanumérico (chave com letras) é manifestada pelo portal da Sefaz.
- A manifestação em produção é um ato fiscal de verdade. O serviço da VPS precisa ser atualizado (`pull` e
  reinício, como acima) antes do primeiro envio.

## Buscar pela chave

Traz uma nota específica (NF-e, modelo 55) pelos 44 números do DANFE, sem mexer na numeração da busca normal.
A Sefaz permite 20 consultas por hora. Quando ela não entrega, a tela mostra o código e o motivo dela. Exige a
migração `20270208000000_nfe_distribuicao_chave.sql`.

## Aviso "documentos não foram recebidos aqui"

Na rejeição 656 a Sefaz informa o NSU da última consulta do CNPJ. Se ele estiver à frente do nosso (outro programa
consultou, ou uma resposta se perdeu), o sistema mantém o nosso e tenta de novo depois de 1 hora. Só se a Sefaz
recusar o mesmo ponto pela segunda vez ele segue do NSU dela, e avisa o intervalo que não veio. A equipe pode tentar
buscar de novo desde o começo (a Sefaz pode recusar outra vez):

```sql
update public.nfe_dist_estado set ult_nsu = '000000000000000', bloqueado_ate = null
 where cnpj = '00000000000000' and ambiente = 'producao';
```

Espere 1 hora desde a última consulta antes de fazer isso.

## O que ainda não foi conferido

A consulta nunca foi feita contra a Sefaz de verdade: o leiaute foi conferido nos esquemas e os testes simulam a
resposta. Faça a primeira busca em homologação, com o certificado real.

## No painel contábil

A aba **Recebidas** (Contabilidade e área do contador) mostra:

- as compras; a que não tem XML anexado usa o que veio da Sefaz (só produção);
- as notas **sem entrada**: recebidas para o CNPJ da empresa e sem compra lançada. Sem o XML completo aparecem
  como "falta ciência" e ficam fora do ZIP (vão para o `resumo.csv`).

Exige as migrações `20270206000000_contabil_notas_sefaz.sql` e `20270207000000_contabil_notas_sefaz_empresa.sql`,
nessa ordem e depois das da distribuição (`20270204` e `20270205`); antes disso o painel abre como antes.
