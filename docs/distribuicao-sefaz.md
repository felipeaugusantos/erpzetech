# Notas contra o CNPJ direto na Sefaz

Consulta própria das NF-e emitidas contra o CNPJ (Distribuição de DF-e), sem custo por consulta. Vale só para as
empresas que a equipe ligar; as demais continuam pelo emissor contratado. Desenho em
`docs/superpowers/specs/2026-12-29-distribuicao-sefaz-design.md`.

## Antes de ligar

1. Migração `supabase/migrations/20270204000000_nfe_distribuicao.sql` aplicada.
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
- A nota chega como resumo. A ciência, a confirmação e as recusas continuam pelo emissor contratado até a
  próxima entrega, e o XML completo aparece numa busca seguinte à manifestação.

## O que ainda não foi conferido

A consulta nunca foi feita contra a Sefaz de verdade: o leiaute foi conferido nos esquemas e os testes simulam a
resposta. Faça a primeira busca em homologação, com o certificado real.
