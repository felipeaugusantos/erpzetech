# Emissor próprio de NF-e (sem emissor pago)

O sistema monta e assina a NF-e (`nfe-xml-emissao.ts`, `nfe-assinatura.ts`) e o **serviço de envio** (`servicos/sefaz-relay`)
conversa com a Sefaz por TLS mútuo. O certificado A1 vem do cofre cifrado (`docs/certificado-cofre.md`).
É opt-in por empresa; quem não ligou continua pelo ACBr, sem mudança.

**Estado: só homologação, só SP, só a venda normal.** Nunca autorizou uma nota de verdade: o que foi provado é o
schema oficial (XSD), a assinatura e a conversa com a Sefaz-SP de homologação (status do serviço). A primeira nota
autorizada em homologação é o teste que falta.

## Como ligar numa empresa (homologação)
1. Suba o serviço de envio e cadastre no Lovable `SEFAZ_RELAY_URL` e `SEFAZ_RELAY_TOKEN` (`servicos/sefaz-relay/README.md`).
2. Cadastre `CERTIFICADO_CHAVE_V1` e aplique a migração do cofre (`docs/certificado-cofre.md`).
3. A empresa precisa ter no cadastro: endereço, bairro, cidade, CEP, UF **SP**, CNPJ e inscrição estadual.
4. A empresa importa o certificado A1 em Certificado digital.
5. Ligue a empresa (só a equipe; a tela ainda não tem esse botão):
```sql
update fiscal_config set emissor = 'proprio', ambiente = 'homologacao' where empresa_id = '<id da empresa>';
```
6. Emita uma nota de teste. Para voltar ao ACBr: `update fiscal_config set emissor = null where ...`.

Produção só com `EMISSOR_PROPRIO_PRODUCAO=1` no servidor. **Não ligue antes de ter uma nota autorizada em homologação.**

## O que acontece ao emitir
1. O sistema monta o mesmo objeto de sempre, converte para o XML do leiaute 4.00 (ordem dos campos tirada do XSD) e assina.
2. **Grava a chave de acesso na nota antes de enviar.** Se a resposta se perder, a nota fica "transmitida" e dá para Consultar
   (a Sefaz pode ter autorizado). Emitir de novo é bloqueado até consultar, para não duplicar o número.
3. Envia pelo serviço de envio (autorização síncrona) e lê o protocolo: autorizada (100), denegada, rejeitada ou em processamento.
4. Guarda o XML enviado e o protocolo; o XML autorizado (`nfeProc`) sai em "arquivos da nota".

## O que ainda não existe no emissor próprio
- Cancelamento, carta de correção e inutilização (eventos assinados): por enquanto, no portal da Sefaz. O sistema avisa.
- DANFE em PDF (só o XML autorizado é entregue), contingência SVC, NFC-e, outras UFs, recibo de lote assíncrono.
- Devolução, complementar e ajuste usam os mesmos blocos e validam no schema, mas não foram autorizados na Sefaz.
- A Sefaz de alguns estados pode exigir o CSRT do responsável técnico (`idCSRT`/`hashCSRT`); o sistema ainda não o envia.
