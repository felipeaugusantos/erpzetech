# Emissor próprio de NF-e (ACBrLibNFe)

Serviço pequeno que recebe a nota no mesmo JSON que o ERP já manda para a ACBr API, monta o XML da NF-e 4.00,
assina, valida e transmite **direto à SEFAZ** pela ACBrLibNFe. Sem créditos por nota.

**Etapa 1: emitir, consultar, cancelar e ver o status da SEFAZ, só em homologação.**
**Etapa 2: DANFE (PDF) e XML autorizado, carta de correção e inutilização de numeração.**
**Etapa 3 (certificado): cofre criptografado dos certificados A1 por CNPJ.**
**Etapa 4: notas recebidas** (distribuição DF-e por NSU, manifestação do destinatário, busca e ciência
automáticas), com o histórico guardado no próprio emissor.

## O que está testado e o que NÃO está

| Parte | Situação |
|---|---|
| JSON → XML (ordem do XSD, chave de acesso, datas, números) | Testado (`npm test`), mas **sem validar contra o XSD oficial** |
| Servidor HTTP (token, ambientes, cancelamento) | Testado com motor simulado |
| Ponte FFI (buffer, erros, resposta grande) | Testada com uma biblioteca de mentira em C que tem as mesmas assinaturas |
| **ACBrLibNFe real** (nomes `NFE_*`, chaves do `ACBrLib.ini`, formato JSON da resposta) | **Não testada.** A biblioteca é do ACBr Pro e não está neste ambiente |
| Transmissão à SEFAZ | **Não testada** |

Por isso o primeiro passo na máquina com a biblioteca é `npm run verificar`: ele só consulta o status do
serviço da SEFAZ (não emite nada). Se falhar, os ajustes ficam em `src/biblioteca-acbr.ts` (assinaturas) e no
quadro `CONFIG` de `src/motor-acbrlib.ts` (nomes das chaves do `ACBrLib.ini`). A ordem dos campos do XML fica
em `ORDEM` de `src/xml.ts`: `NFE_Validar` aponta o campo fora de ordem e o ajuste é uma linha.

## Instalar (VPS Linux, usuário sem privilégios)

1. Baixe a ACBrLibNFe Linux (64 bits) no portal do ACBr Pro e as dependências indicadas no manual
   (OpenSSL, libxml2, libxslt). Guarde em uma pasta só sua, por exemplo `/opt/acbrlib`.
2. `cd emissor && npm ci`.
3. Certificados: o cliente envia o A1 pela tela de configuração fiscal do ERP e ele vai direto para o **cofre**
   do emissor (`dados/cofre/<cnpj>.cert`, AES-256-GCM, preso ao CNPJ). Gere a chave mestra uma vez, guarde-a
   fora do servidor (gerenciador de senhas) e coloque-a só no ambiente do serviço:
   `openssl rand -hex 32` → `EMISSOR_CHAVE_CERTIFICADOS`. **Sem essa chave os certificados ficam ilegíveis**:
   faça cópia dela. Aponte `EMISSOR_TMP` para tmpfs (ex.: `/dev/shm/emissor`, modo 700): o `.pfx` em claro só
   existe durante cada operação e é apagado em seguida. Modo antigo, só para desenvolvimento: sem a chave mestra,
   `EMISSOR_CERTIFICADOS` aponta uma pasta com `<cnpj>.pfx` e `<cnpj>.senha`. **Nunca** coloque certificado no Git.
4. Variáveis de ambiente:

| Variável | Para quê |
|---|---|
| `ACBRLIB_CAMINHO` | caminho do `.so` (ex.: `/opt/acbrlib/libacbrnfe64.so`) |
| `EMISSOR_CHAVE_CERTIFICADOS` | 64 caracteres hexadecimais: chave mestra do cofre (obrigatória em produção) |
| `EMISSOR_TMP` | pasta temporária do `.pfx` em uso (tmpfs) |
| `EMISSOR_CERTIFICADOS` | só no modo de desenvolvimento (sem cofre) |
| `EMISSOR_TOKEN` | segredo longo; o ERP manda em `Authorization: Bearer` |
| `EMISSOR_DADOS` | pasta de dados (padrão `./dados`): `ACBrLib.ini`, `emissor.log`, `xml/` |
| `EMISSOR_AMBIENTES` | `homologacao` (padrão). Só acrescente `producao` quando decidir virar |
| `EMISSOR_PORTA` / `EMISSOR_HOST` | padrão `8787` / `127.0.0.1` (exponha por nginx com TLS) |

5. `npm run verificar` (com `CNPJ=` e `UF=`), depois `npm start`.

## Ligar no ERP

No servidor do ERP, defina `EMISSOR_URL` (ex.: `https://emissor.seudominio.com.br`) e `EMISSOR_TOKEN`.
Sem essas duas, **nada muda**: tudo continua na ACBr API. Com elas e `EMISSOR_AMBIENTES=homologacao`,
só as notas de homologação vão ao emissor próprio; produção continua na ACBr API.
Cada nota grava `provider = 'emissor'` e consultar/cancelar seguem o motor que a emitiu.

## Pontos de atenção

- A chave de acesso é derivada dos dados da nota (CNPJ, série, número): reenviar a mesma nota gera a mesma
  chave e não cai em duplicidade (539).
- O endereço do emitente vem do cadastro da empresa (a ACBr API completava pelo cadastro dela).
- Na emissão autorizada o emissor guarda o XML com protocolo em `dados/xml/<chave>-procNFe.xml` (e o enviado
  em `-enviado.xml`). Com `EMISSOR_COPIA_XML=/pasta/montada` ele copia cada arquivo para fora do servidor
  (retenção de 5 anos: não deixe num disco só). A biblioteca grava o XML autorizado em `dados/xml-lib/` e o
  DANFE em `dados/pdf/` (`CONFIG.pastaXml` e `pastaPdf`).
- Carta de correção: o ERP manda `sequencia` (1 a 20). Inutilização: id `INUT...` estável; o resultado fica em
  `dados/eventos/` e é consultável em `GET /nfe/inutilizacoes/<id>`.
- **Não confirmados com a biblioteca real:** `NFE_EnviarEvento` com o evento em INI (`NFE_CarregarEventoINI`),
  `NFE_Inutilizar`, `NFE_ImprimirPDF` e os nomes de arquivo `<chave>-nfe.xml` / `<chave>-nfe.pdf`. Se o DANFE
  sair vazio, confira `DANFE.PathPDF` e o tipo de impressão configurado.
- A ACBrLib não é reentrante: as operações entram numa fila e rodam uma por vez.

## Certificado: o que o emissor garante e o que não garante

- Garante: certificado e senha criptografados em disco; arquivo trocado de CNPJ ou adulterado não abre; senha e
  conteúdo nunca vão para log nem para mensagem de erro; o caminho e a senha saem da configuração da biblioteca
  ao fim de cada operação; PFX corrompido ou com senha errada é recusado antes de guardar.
- Não garante: proteção contra quem tem acesso de administrador (root) ao servidor com o serviço rodando, pois a
  chave mestra está no ambiente do processo. Restrinja o acesso SSH e o usuário do serviço.
- A conferência do CNPJ dentro do certificado é feita pelo ERP (`conferirCertificado`) antes do envio.

## Notas recebidas (etapa 4)

- O ERP chama as mesmas rotas que chamava na ACBr API (`/distribuicao/nfe`, `/documentos`,
  `/notas-sem-manifestacao`, `/manifestacoes`, `/empresas/<cnpj>/distnfe`); quando o emissor próprio vale para o
  ambiente, o ERP passa também a `uf` da empresa.
- Histórico em `dados/distribuicao/<cnpj>-<ambiente>/`: `estado.json` (último NSU), `docs.json` (índice das
  notas, com as manifestações), `consultas.json` (últimas 50), `manifestacoes.json`, `config.json`.
  **Faça cópia desta pasta**: o NSU perdido obriga a recomeçar do zero e a SEFAZ só devolve os últimos 90 dias.
- A espera da SEFAZ é obedecida no emissor, mesmo que o ERP peça: depois de "sem documentos novos" (137), de
  alcançar o último NSU ou do 656 (consumo indevido), nada é consultado por 1 hora; erro de rede, 15 minutos.
- Busca automática: o emissor roda uma verificação a cada 15 minutos e consulta as empresas cuja configuração
  liga a busca, respeitando o intervalo escolhido (1 a 24 h). Para isso precisa da UF de cada empresa:
  `EMISSOR_UF_EMPRESAS="11222333000181=SP,99888777000166=PR"`. A ciência automática (210210) só roda se estiver
  ligada na configuração, no máximo 20 notas por rodada; confirmação, desconhecimento e operação não realizada
  são sempre manuais.
- **Não confirmados com a biblioteca real:** `NFE_DistribuicaoDFePorUltNSU` (assinatura e o formato JSON dos
  grupos `resNFe`/`procNFe`/`resEvento`) e a manifestação pelo mesmo `NFE_EnviarEvento` com `cOrgao=91`. A
  leitura da resposta ignora maiúsculas, mas, se a sua versão nomear os campos de outro jeito, o ajuste é
  `interpretarDistribuicao` em `src/resposta.ts`.
- Em homologação quase não há notas recebidas: o teste de verdade da distribuição é em produção, com o CNPJ de
  um cliente, e por isso a ordem recomendada é virar primeiro a emissão e só depois as notas recebidas.
