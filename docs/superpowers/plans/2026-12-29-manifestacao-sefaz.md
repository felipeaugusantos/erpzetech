# Manifestação pela Sefaz e XML/PDF (entrega 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or subagent-driven-development) to implement this plan task-by-task.

**Goal:** Na empresa com consulta direta, dar ciência, confirmar, desconhecer e registrar operação não realizada direto na Sefaz, e baixar o XML e o PDF da nota completa.

**Architecture:** O evento é montado e assinado no sistema com o A1 do cofre e enviado pelo serviço da VPS ao Ambiente Nacional. A tela continua chamando `manifestarNota`; o servidor escolhe Sefaz ou emissor pela empresa. Sem migração: o registro usa `nfe_manifestacoes`.

**Tech Stack:** TanStack Start, Supabase, node-forge, `node --test`, vitest.

**Spec:** docs/superpowers/specs/2026-12-29-distribuicao-sefaz-design.md (entrega 2)

## Global Constraints

- Manifestação só por clique, por administrador, gestor ou financeiro; nunca automática.
- Só chave que está nas notas recebidas daquela conta, CNPJ e ambiente, e não cancelada.
- `cOrgao` 91; `verEvento` e versões 1.00; `nSeqEvento` 1; `Id` = `ID` + tpEvento + chave + `01`.
- `descEvento`: `Ciencia da Operacao`, `Confirmacao da Operacao`, `Desconhecimento da Operacao`, `Operacao nao Realizada`.
- `xJust` só em 210220 e 210240, 15 a 255 caracteres, apenas caracteres de espaço a `ÿ`.
- Registrado = `cStat` 135, 136 ou 573 (duplicidade) no `retEvento`.
- Certificado e senha nunca em log, erro ou resposta.
- Empresa sem consulta direta: nada muda.

## Review Focus

- Sem resposta depois do envio: fica registrado como pendente, e enviar de novo (573) vira registrado, sem erro para a pessoa.
- Justificativa com `&`, `<`, aspas ou acento: a assinatura continua válida; travessão ou emoji é recusado antes de enviar.
- Lote aceito (128) com evento rejeitado: a pessoa vê a rejeição, não um sucesso.
- Chave de outra empresa ou conta enviada pela tela: recusada sem chamar a Sefaz.
- Nota cancelada: sem botões de manifestação nem PDF.

---

### Task 1: Evento no Ambiente Nacional (serviço de envio)

**Files:** Modify `servicos/sefaz-relay/relay.ts`, `servicos/sefaz-relay/README.md`; Test `tests/sefaz-relay.test.ts`

**Interfaces:** Produces `enviarSefaz({uf: "AN", servico: "evento", ...})`.

- [ ] Teste "evento no Ambiente Nacional": `destino("AN","producao","evento")` = host `www.nfe.fazenda.gov.br`, path `/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx`, wsdl `NFeRecepcaoEvento4`, sem `operacao`; homologação em `hom1.nfe.fazenda.gov.br`; `destino("SP",…,"evento")` continua no host de SP. Rodar e ver falhar.
- [ ] Implementar e ver passar.
- [ ] Commit `Envio à Sefaz: eventos no Ambiente Nacional`.

### Task 2: Montar, assinar e ler o evento

**Files:** Create `src/lib/manifestacao-sefaz.ts`; Modify `src/lib/nfe-assinatura.ts`; Test `tests/manifestacao-sefaz.test.ts`

**Interfaces:**
- `assinarElemento(xml: string, tag: "infNFe" | "infEvento", emitente: ChaveEmitente): string`; `assinarInfNfe` passa a usá-la, com o mesmo resultado.
- `montarEventoManifestacao(p: {ambiente, cnpj, chave, tipo: TipoEvento, justificativa: string | null, agora: Date, emitente: ChaveEmitente}): string` (o `envEvento` assinado)
- `lerRetEnvEvento(corpo: string): {status: "registrado" | "rejeitado", cStat: string, mensagem: string, protocolo: string | null}`; lança quando não há `retEnvEvento`.

- [ ] Testes, com o certificado de teste já usado em `tests/nfe-xml-emissao.test.ts` (ou gerado com node-forge): ordem `cOrgao,tpAmb,CNPJ,chNFe,dhEvento,tpEvento,nSeqEvento,verEvento,detEvento`; Id e `dhEvento` em `-03:00`; `xJust` presente só em 210220/210240 e escapado; a assinatura confere com a chave pública sobre o `SignedInfo` e o digest sobre o `infEvento` canônico; travessão na justificativa lança; `lerRetEnvEvento` para 135, 136, 573, rejeição do evento, lote recusado (sem `retEvento`) e resposta que não é do serviço.
- [ ] Ver falhar, implementar, ver passar junto com os testes da NF-e.
- [ ] Commit `Manifestação: montar, assinar e ler o evento`.

### Task 3: Servidor

**Files:** Create `src/lib/certificado-da-empresa.server.ts`, `src/lib/manifestacao-envio.ts`; Modify `src/lib/distribuicao.functions.ts`, `src/lib/nfe-recebidas.functions.ts`; Test `tests/manifestacao-envio.test.ts`

**Interfaces:**
- `certificadoDoCnpj(tenantId, empresaId, cnpj): Promise<{pfxBase64, senha}>` (tirado de `buscarNaSefaz`, mesma mensagem de falta)
- `enviarManifestacao({nota, registrar, enviar, concluir}): Promise<{status, protocolo, mensagem, registroLocalFalhou}>`: `nota()` devolve `{cancelada} | null`; `registrar()` grava `pendente` antes do envio e devolve o id; `enviar()` devolve o resultado lido; `concluir(id, patch)`.
- `listarDaSefaz` passa a devolver `manifestacao: TipoEvento | null` (a última registrada da chave) em cada nota.
- `xmlDaSefaz({cnpj, ambiente, chave}): Promise<{xml: string}>`, erro se não há XML completo.

- [ ] Testes: chave desconhecida ou cancelada não envia; grava antes de enviar; sem resposta mantém `pendente` e relança; rejeição grava `rejeitado`; falha só na gravação do resultado é avisada sem esconder o envio.
- [ ] Ver falhar, implementar. Em `manifestarNota`, empresa com consulta direta usa este caminho; as demais seguem no emissor.
- [ ] `npm test`, `npx tsc --noEmit`. Commit `Manifestação: envio direto na Sefaz`.

### Task 4: Tela e documentação

**Files:** Modify `src/components/app/NotasDaSefaz.tsx`, `src/routes/_authenticated/nfe-recebidas.tsx`, `src/lib/novidades.ts`, `docs/distribuicao-sefaz.md`; Test `tests/notas-da-sefaz.vitest.tsx`

**Interfaces:** `FonteSefaz` ganha `xml(chave: string): Promise<string>`; `NotaDaSefaz` ganha `manifestacao`.

- [ ] Testes: nota completa mostra XML e PDF, resumo e cancelada não; "Ciência dada" / "Confirmada" / "Desconhecida" / "Não realizada" aparecem; com ciência dada o botão Ciência some; erro ao baixar aparece.
- [ ] Ver falhar, implementar (PDF por `baixarDanfe` de `@/lib/danfe`, importado sob demanda).
- [ ] Atualizar a documentação (VPS precisa de `pull` e reinício; o XML completo chega numa busca seguinte à ciência).
- [ ] `npm test`, `npm run test:componentes`, `npx tsc --noEmit`, `npx vite build`, `npx eslint .`. Commit `Notas recebidas: manifestação, XML e PDF`.
