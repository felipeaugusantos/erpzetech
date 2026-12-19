# Emissor próprio de NF-e (ACBrLibNFe)

Serviço pequeno que recebe a nota no mesmo JSON que o ERP já manda para a ACBr API, monta o XML da NF-e 4.00,
assina, valida e transmite **direto à SEFAZ** pela ACBrLibNFe. Sem créditos por nota.

**Etapa 1: emitir, consultar, cancelar e ver o status da SEFAZ, só em homologação.**
**Etapa 2: DANFE (PDF) e XML autorizado, carta de correção e inutilização de numeração.**
Certificado seguro e notas recebidas (distribuição) são da etapa 3.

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
3. Pasta de certificados (modo 700), um par por CNPJ: `<cnpj>.pfx` e `<cnpj>.senha` (modo 600). Para a
   homologação use o certificado A1 de teste do cliente. **Nunca** coloque certificado no Git.
4. Variáveis de ambiente:

| Variável | Para quê |
|---|---|
| `ACBRLIB_CAMINHO` | caminho do `.so` (ex.: `/opt/acbrlib/libacbrnfe64.so`) |
| `EMISSOR_CERTIFICADOS` | pasta com os `.pfx` e `.senha` |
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
