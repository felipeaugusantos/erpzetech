# Cofre do certificado digital A1

O certificado A1 (.pfx) e a senha de cada empresa ficam guardados **cifrados** no banco, para o sistema assinar e enviar
a NF-e por conta própria (sem emissor pago). Sem a chave do servidor, o que está no banco não abre.

## O que fica onde
| Dado | Onde | Observação |
|---|---|---|
| `.pfx` e senha | `fiscal_certificados` (cifrados, AES-256-GCM) | Nenhum usuário logado lê ou grava a tabela; só o servidor (`service_role`) |
| Titular, validade, nome do arquivo | `fiscal_config` | É o que a tela mostra |
| Chave de cifragem | Segredos do servidor (`CERTIFICADO_CHAVE_V1`) | **Nunca** no banco nem no código |

Cada valor é amarrado à empresa e ao campo: uma linha copiada para outra empresa, ou a senha no lugar do `.pfx`, não abre.
Apagar a configuração fiscal da empresa apaga o certificado guardado.

## Ligar (uma vez)
1. Gere a chave (32 bytes aleatórios) e cadastre como segredo `CERTIFICADO_CHAVE_V1` no Lovable:
```bash
openssl rand -base64 32
```
2. **Guarde uma cópia da chave fora do sistema** (gerenciador de senhas). Se ela se perder, nenhum certificado guardado abre
   e cada empresa precisa importar o certificado de novo.
3. Aplique a migração `20270202000000_fiscal_certificados.sql`.
4. A empresa importa o certificado em Notas fiscais > Certificado digital, como já fazia. Sem a chave configurada a importação
   é recusada (a menos que o ACBr ainda esteja configurado: nesse caso o certificado vai só para ele, como antes).

## Trocar a chave (rotação)
Cadastre `CERTIFICADO_CHAVE_V2`, ponha `CERTIFICADO_CHAVE_ATUAL=2` e **mantenha a V1**: o que foi gravado com a V1 continua
abrindo e as próximas importações usam a V2. Só retire a V1 depois de reimportar todos os certificados (ainda não existe
rotina que recifre o que já está gravado).

## Para a emissão
`carregarCertificadoDaEmpresa(tenantId, fiscalConfigId)` (em `src/lib/certificado-cofre.server.ts`) devolve o `.pfx` e a senha
em memória, só no servidor. Quem chama precisa já ter conferido que a configuração fiscal é do tenant do usuário. Nunca
registre o retorno em log nem o devolva à tela.

## O que isto protege, e o que não protege
- Protege contra: vazamento ou cópia do banco (sem a chave, os dados não abrem), leitura por outro usuário ou empresa, e troca
  de linhas entre empresas.
- Não protege contra: quem tiver ao mesmo tempo acesso ao banco (`service_role`) **e** aos segredos do servidor, ou quem
  conseguir executar código no servidor. O certificado dá poder de emitir nota em nome da empresa: trate a chave como segredo crítico.
- Remover o certificado pelo sistema apaga o guardado aqui, mas não o que o ACBr já tenha recebido.
