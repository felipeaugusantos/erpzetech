# Serviço de envio à Sefaz

O Lovable roda no Cloudflare, que não apresenta certificado de cliente (TLS mútuo) à Sefaz. Este serviço roda **fora**
do Lovable e só faz essa ponte: recebe a mensagem já assinada, embrulha em SOAP, conecta na Sefaz com o A1 da empresa
e devolve a resposta. Sem custo por nota; só a máquina onde roda.

Estado: o canal foi provado com a Sefaz-SP de homologação (status do serviço, `cStat 107`, de um computador comum,
ver `scripts/poc-nfe-assinatura/`). Os testes automáticos cobrem o serviço sem falar com a Sefaz. **Ainda não foi
publicado nem ligado à emissão**, e só `SP / homologacao / status` foi conferido de verdade.

## Como funciona

`POST /v1/sefaz` com `Authorization: Bearer <SEFAZ_RELAY_TOKEN>` e JSON
`{ uf, ambiente, servico, xml, pfx (base64), senha }`. Resposta: `{ httpStatus, cStat, xMotivo, corpo }`.
`GET /saude` responde `{ ok: true }`.

- Serviços: `status`, `autorizacao`, `retautorizacao`, `consulta`, `evento`, `inutilizacao` e `distribuicao`
  (notas emitidas contra o CNPJ; só com `uf: "AN"`). `evento` com
  `uf: "AN"` é a manifestação do destinatário.
- O destino vem de uma lista fechada em `relay.ts` (UF × ambiente), nunca do pedido. Hoje só SP; outras UFs entram uma
  a uma, conferidas em homologação.
- O `.pfx` e a senha vivem só na memória de cada chamada: não são gravados nem entram em log ou erro. O log tem
  apenas UF, serviço, status HTTP, `cStat` e tempo. Na distribuição, também o motivo, a numeração (NSU) e quantos documentos
  de cada tipo vieram, sem CNPJ nem conteúdo.
- O serviço **não assina** nada: o sistema assina o XML antes de enviar.

## Colocar no ar (VPS ou máquina sua, Node 22.18 ou mais novo)

```bash
export SEFAZ_RELAY_TOKEN="$(openssl rand -hex 32)"   # guarde: o sistema usa o mesmo valor
export SEFAZ_CA_FILE=/caminho/cadeia-icp-brasil.pem  # cadeia que valida os servidores da Sefaz
node --openssl-legacy-provider --experimental-strip-types servicos/sefaz-relay/servidor.ts
```

- `--openssl-legacy-provider`: muitos A1 usam criptografia antiga (RC2/3DES) que o OpenSSL 3 recusa.
- `SEFAZ_INSEGURO=1` no lugar de `SEFAZ_CA_FILE` pula a validação do servidor e **só vale em homologação** (o
  serviço ignora a opção em produção). Prefira informar a cadeia.
- Porta `PORT` (padrão 8787), endereço `HOST` (padrão `127.0.0.1`).
- **Ponha um proxy HTTPS na frente** (nginx ou Caddy com certificado válido), porque cada pedido carrega o certificado
  e a senha. Nunca exponha a porta em HTTP puro na internet. Restrinja por firewall ao que for possível.

No Lovable, cadastre os segredos `SEFAZ_RELAY_URL` (endereço HTTPS do serviço) e `SEFAZ_RELAY_TOKEN`. O cliente está em
`src/lib/sefaz-relay.server.ts` (`enviarSefaz`).

## O que falta para emitir de verdade

1. Guardar o A1 de cada empresa de forma criptografada (hoje o sistema não guarda o certificado: só metadados).
2. (feito) O gerador de XML está ligado à emissão por empresa; ver `docs/emissor-proprio.md`.
3. Tratar lote/recibo (`autorizacao` e `retautorizacao`), contingência, cancelamento e demais eventos.
4. Confirmar em homologação os endereços de cada serviço e incluir as demais UFs.
5. Provar o fluxo completo (assinatura no Lovable, envio por aqui) com uma nota de homologação autorizada.
