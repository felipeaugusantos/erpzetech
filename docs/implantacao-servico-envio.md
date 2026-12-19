# Implantar o serviço de envio à Sefaz (passo a passo)

O serviço de envio (`servicos/sefaz-relay`) é um programa pequeno, sem dependências, que roda **fora do Lovable** e só
faz uma coisa: apresenta o certificado A1 da empresa à Sefaz (TLS mútuo) e devolve a resposta. Ele não guarda nada.
Contexto e limites: `docs/emissor-proprio.md`. Tempo estimado: 1 hora, mais a espera do DNS.

**Segurança em uma frase:** cada pedido carrega o certificado e a senha da empresa. Por isso só HTTPS, token longo,
nenhuma rota além das duas, e nenhum log do corpo do pedido.

## 0. O que você precisa

- Uma VPS Ubuntu 24.04 (pode ser a mesma do `docs/hospedagem-vps.md`; aqui entra como site adicional) com acesso root.
- Um subdomínio, por exemplo `envio.seudominio.com.br`, com registro **A** para o IP da VPS.
- Uma empresa **de SP de teste**, com certificado A1 de **homologação** (ou de uma empresa sua; a consulta de status não emite nota).
- Acesso aos segredos do projeto no Lovable e ao banco (SQL).

## 1. Preparar a VPS

Como root. O Node precisa ser o **22.18 ou mais novo** (o serviço roda TypeScript direto):

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs nginx certbot python3-certbot-nginx git jq
node -v
adduser --system --group --home /opt/sefaz-relay sefaz
```

Se a VPS já tem outro sistema, **não pare nem reinicie nada dele**; confira antes as portas e os sites do nginx
(comandos de leitura em `docs/hospedagem-vps.md`, seção 1). A porta 8787 só escuta em `127.0.0.1`.

## 2. Baixar o código

O serviço não tem dependências: **não precisa de `npm install`**.

```bash
sudo -u sefaz git clone --depth 1 -b main https://github.com/felipeaugusantos/erpzetech.git /opt/sefaz-relay/app
```

> Se a emissão própria ainda não estiver na `main`, use a branch em que ela está (`-b <nome da branch>`).

## 3. Segredo e configuração

Gere o token e crie o arquivo de ambiente **sem mostrar o valor na tela**:

```bash
install -m 600 -o root -g root /opt/sefaz-relay/app/servicos/sefaz-relay/implantacao/sefaz-relay.env.example /etc/sefaz-relay.env
TOKEN=$(openssl rand -hex 32)
sed -i "s|^SEFAZ_RELAY_TOKEN=.*|SEFAZ_RELAY_TOKEN=$TOKEN|" /etc/sefaz-relay.env
unset TOKEN
```

Para **ler o token e cadastrá-lo no Lovable** (passo 8), abra o arquivo no próprio servidor (`nano /etc/sefaz-relay.env`),
copie só aquela linha e cole no campo do segredo. Não cole o token em chat, e-mail ou commit.

O arquivo vem com `SEFAZ_INSEGURO=1`, que **dispensa validar o servidor da Sefaz** e só vale em homologação (o serviço ignora a
opção em produção). Serve para o primeiro teste; troque pela cadeia no passo 9.

## 4. Rodar como serviço

```bash
cp /opt/sefaz-relay/app/servicos/sefaz-relay/implantacao/sefaz-relay.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now sefaz-relay
systemctl status sefaz-relay --no-pager
curl -s http://127.0.0.1:8787/saude        # deve responder {"ok":true}
```

O serviço roda como o usuário `sefaz`, sem privilégios, com o sistema de arquivos somente leitura.

## 5. HTTPS com nginx

```bash
cp /opt/sefaz-relay/app/servicos/sefaz-relay/implantacao/sefaz-relay.nginx /etc/nginx/sites-available/sefaz-relay
sed -i 's/envio.seudominio.com.br/SEU-SUBDOMINIO-AQUI/' /etc/nginx/sites-available/sefaz-relay
ln -s /etc/nginx/sites-available/sefaz-relay /etc/nginx/sites-enabled/sefaz-relay
nginx -t && systemctl reload nginx
certbot --nginx -d SEU-SUBDOMINIO-AQUI
```

O arquivo só deixa passar `POST /v1/sefaz` e `GET /saude`, limita a 120 pedidos por minuto por IP e tem limite de 3 MB.
**Não acrescente** nenhum `log_format` que grave `$request_body`: o corpo tem o certificado e a senha.

Conferência de fora da VPS:

```bash
curl -s https://SEU-SUBDOMINIO-AQUI/saude                                      # {"ok":true}
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://SEU-SUBDOMINIO-AQUI/v1/sefaz -d '{}'   # 401
```

## 6. Teste real com a Sefaz-SP (homologação)

No **seu computador** ou na VPS, com o certificado de teste. A senha é digitada sem aparecer e **não vai para a linha de comando**
(não aparece em `ps` nem no histórico):

```bash
read -rs SENHA; export SENHA                       # digite a senha do certificado
read -rs TOKEN; export TOKEN                       # cole o token do passo 3
jq -n --rawfile pfx <(base64 -w0 /caminho/certificado.pfx) \
  '{uf:"SP", ambiente:"homologacao", servico:"status",
    xml:"<consStatServ xmlns=\"http://www.portalfiscal.inf.br/nfe\" versao=\"4.00\"><tpAmb>2</tpAmb><cUF>35</cUF><xServ>STATUS</xServ></consStatServ>",
    pfx:($pfx|rtrimstr("\n")), senha:$ENV.SENHA}' \
| curl -sS https://SEU-SUBDOMINIO-AQUI/v1/sefaz -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" --data @-
unset SENHA TOKEN
```

**Esperado:** `"httpStatus":200` e `"cStat":"107"` ("Serviço em Operação").

| Resposta                                   | O que significa                                                                                    |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `401 Não autorizado`                       | token diferente do que está em `/etc/sefaz-relay.env`                                              |
| `422 Não foi possível abrir o certificado` | senha errada ou arquivo inválido; o serviço já roda com `--openssl-legacy-provider`                |
| `502 Falha na conexão com a Sefaz (...)`   | sem rota de saída para a Sefaz, ou a Sefaz recusou o certificado; veja `journalctl -u sefaz-relay` |
| `504`                                      | a Sefaz não respondeu em 30 s; tente de novo                                                       |
| `400 UF ... não é atendida`                | só SP está liberada                                                                                |

## 7. Aplicar no banco e configurar a empresa (SQL)

1. Aplique a migração `supabase/migrations/20270202000000_fiscal_certificados.sql` (cofre do certificado).
2. Garanta que a empresa de teste tem endereço, bairro, cidade, CEP, UF **SP**, CNPJ e inscrição estadual.
3. Ligue o emissor próprio nessa empresa, **em homologação**:

```sql
update fiscal_config set emissor = 'proprio', ambiente = 'homologacao' where empresa_id = '<id da empresa>';
```

## 8. Segredos no Lovable

Cadastre nos segredos do projeto (os valores **não** vão em chat):

| Segredo                | Valor                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| `SEFAZ_RELAY_URL`      | `https://SEU-SUBDOMINIO-AQUI` (sem barra no fim)                                                       |
| `SEFAZ_RELAY_TOKEN`    | o mesmo token do `/etc/sefaz-relay.env`                                                                |
| `CERTIFICADO_CHAVE_V1` | resultado de `openssl rand -base64 32`; **guarde cópia fora do sistema** (`docs/certificado-cofre.md`) |

Não cadastre `EMISSOR_PROPRIO_PRODUCAO`. Depois, a empresa importa o certificado em Certificado digital e você emite uma
nota de teste (homologação).

## 9. Trocar o modo "inseguro" pela cadeia de certificados

Com `SEFAZ_INSEGURO=1` o serviço fala com **qualquer** servidor que se passe pela Sefaz. Antes de usar com certificados de
verdade (principalmente antes de produção), valide o servidor:

1. Obtenha as cadeias de certificação dos serviços da Sefaz (ICP-Brasil) no Portal Nacional da NF-e e/ou no ITI. Confirme o endereço
   exato na página oficial: eu não consegui verificar esse download daqui.
2. Junte os certificados (raiz e intermediárias, em PEM) num arquivo `/opt/sefaz-relay/cadeia-icp-brasil.pem`.
3. Em `/etc/sefaz-relay.env`: apague `SEFAZ_INSEGURO=1` e ative `SEFAZ_CA_FILE=/opt/sefaz-relay/cadeia-icp-brasil.pem`.
4. `systemctl restart sefaz-relay` e repita o teste do passo 6. Se falhar com `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, falta uma intermediária.

Para ver o que o servidor da Sefaz apresenta (só como pista; confira com as raízes oficiais, não confie cegamente no que ele envia):

```bash
openssl s_client -showcerts -connect homologacao.nfe.fazenda.sp.gov.br:443 </dev/null 2>/dev/null | grep -E "s:|i:"
```

## 10. Operação

| Tarefa              | Comando                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Ver o que aconteceu | `journalctl -u sefaz-relay -n 100 --no-pager` (só UF, serviço, status e tempo; nunca senha nem corpo)              |
| Atualizar o código  | `sudo -u sefaz git -C /opt/sefaz-relay/app pull` e `systemctl restart sefaz-relay`                                 |
| Trocar o token      | gere outro, troque no arquivo e **nos segredos do Lovable ao mesmo tempo**, depois `systemctl restart sefaz-relay` |
| Monitorar           | acompanhe `https://SEU-SUBDOMINIO-AQUI/saude` num monitor de disponibilidade                                       |
| Backup              | nada a copiar: o serviço não guarda dado; guarde só uma cópia do `/etc/sefaz-relay.env` num cofre de senhas        |

Se a VPS cair, as notas em transmissão ficam como "transmitida": use Consultar depois, **antes** de emitir de novo.

## 11. Voltar atrás

`update fiscal_config set emissor = null where empresa_id = '<id>';` devolve a empresa ao ACBr na hora. Para desligar o serviço:
`systemctl disable --now sefaz-relay`. Nada no banco precisa ser desfeito.

## O que este passo a passo não cobre

- Produção: só depois de uma nota **autorizada** em homologação e com a cadeia validada (passo 9), ligue `EMISSOR_PROPRIO_PRODUCAO=1`.
- Disponibilidade: é uma máquina só. Se a emissão for crítica para a operação, planeje uma segunda instância.
- Os endereços de `autorizacao`, `consulta` e demais serviços de SP seguem o mesmo padrão do `status`, mas só o `status` foi conferido.
