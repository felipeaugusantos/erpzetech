# Teste: a função de borda do Lovable consegue falar com a Sefaz?

Objetivo: descobrir se uma função de borda (Deno, Lovable Cloud) apresenta o certificado A1
à Sefaz (mTLS). Se sim, o serviço de envio externo (VPS) deixa de ser necessário.

Função temporária: `supabase/functions/sefaz-status-teste/index.ts`. Só consulta o status
do serviço da Sefaz-SP em **homologação**. Não grava nada e não emite nota.

Verificado aqui: a função roda sob Deno 2 contra um servidor mTLS local (cStat 107 com a
cadeia confiável; falha com `UnknownIssuer` sem ela; o servidor só aceita quem apresenta
certificado). **Não verificado:** o comportamento no ambiente do Lovable.

## Passo a passo

1. Publicar a função: faça merge desta branch (o Lovable sincroniza o repositório) ou peça
   no chat do Lovable: "publique a função de borda `sefaz-status-teste` que está em
   `supabase/functions`". Se o Lovable não implantar sozinho, anote o que ele responder.
2. Criar o segredo `SEFAZ_TESTE_TOKEN` (mínimo 32 caracteres): gere com `openssl rand -hex 32`
   e cadastre em segredos do Lovable Cloud. Não cole o valor no chat.
3. Chamar (bash; a senha do certificado é lida sem eco e não aparece em comando):

```bash
read -rs SENHA; export SENHA
read -rs TOKEN; export TOKEN
jq -n --rawfile pfx <(base64 -w0 certificado.pfx) '{pfx:$pfx, senha:$ENV.SENHA}' |
curl -s -X POST "$VITE_SUPABASE_URL/functions/v1/sefaz-status-teste" \
  -H "Authorization: Bearer $VITE_SUPABASE_PUBLISHABLE_KEY" \
  -H "x-teste-token: $TOKEN" --data @-
```

(`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` estão no `.env`.)

4. Se vier `UnknownIssuer`, o Deno não confia na cadeia ICP-Brasil da Sefaz. Extraia a cadeia
   com `openssl s_client -showcerts -connect homologacao.nfe.fazenda.sp.gov.br:443` e envie os
   PEMs no campo `ca` do corpo.

## Como ler o resultado

| `etapa`                 | Significado                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `sefaz` com `cStat 107` | **Funciona.** Dá para emitir pela função de borda, sem VPS.                                      |
| `abrir-certificado`     | senha errada ou .pfx ilegível                                                                    |
| `cliente-tls`           | o ambiente não oferece `Deno.createHttpClient`: não serve, usar servidor externo                 |
| `conexao`               | erro de TLS/rede; veja `tentativas[].erro` (cadeia não confiável ou cert de cliente não enviado) |

## Depois

Apague a função e o segredo. Se funcionou, o próximo passo é trocar o envio do emissor
próprio por uma função de borda definitiva; se não, seguir com servidor externo.
