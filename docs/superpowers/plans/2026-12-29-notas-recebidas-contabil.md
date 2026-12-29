# Notas recebidas no painel contábil (entrega 3) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A aba Recebidas do painel contábil usa o XML vindo da Sefaz nas compras e lista as notas sem entrada, para a empresa e para o contador.

**Architecture:** Nada é copiado. Uma migração nova faz `contabil_entradas` e `contabil_entrada_xml` enxergarem o XML de `nfe_dist_documentos` pela chave, e cria duas funções para as notas sem compra. O servidor junta as duas listas; o painel ganha a marca "Sem entrada".

**Tech Stack:** Postgres (SECURITY DEFINER), TanStack Start, React, `npm test`, vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-distribuicao-sefaz-design.md`, seção "No painel contábil".

## Global Constraints

- Acesso: o mesmo do painel (`_contabil_empresa`): administrador e gestor, respeitando a empresa do perfil; o contador só a empresa que o liberou. Salão não passa. Contador nunca grava.
- `nfe_dist_documentos` continua sem acesso direto.
- Nota sem entrada pertence à empresa cujo CNPJ é o `cnpj` do documento, na mesma conta.
- XML anexado à mão em `compra_xml` vence o da Sefaz.
- Resumo sem XML completo não entra no ZIP e aparece no `resumo.csv` como "falta ciência".
- Homologação nunca vale para compra; nas notas sem entrada aparece como "Teste" (desmarcada).
- Migração nova `supabase/migrations/20270206000000_contabil_notas_sefaz.sql`, reaplicável; nenhuma aplicada é editada.
- Antes da migração aplicada, o painel abre como hoje.

## Review Focus

- Compra sem empresa em conta com duas empresas: o contador ainda vê a nota (como sem entrada) e a gestão sem empresa fixa não a vê duas vezes.
- Chave de outra conta ou de outra empresa pedida pelo navegador: "XML não disponível".
- Nota cancelada pelo fornecedor: aparece como cancelada na compra e na lista sem entrada.
- Compra sem data de emissão: cai no mês da emissão da Sefaz, uma vez só.
- Mais de 1000 notas no mês: a lista vem inteira.

---

### Task 1: Banco

**Files:**
- Create: `supabase/migrations/20270206000000_contabil_notas_sefaz.sql`
- Modify: `supabase/ci/contabil.sql`, `supabase/ci/smoke.sql` (lista `sem_trava`)

**Interfaces — Produces:**
- `contabil_entradas(uuid, text)` e `contabil_entrada_xml(uuid)`: mesma assinatura.
- `contabil_sem_entrada(p_empresa_id uuid, p_mes text) RETURNS TABLE (chave text, ambiente text, numero text, serie text, data date, parte text, documento text, valor numeric, situacao text, tem_xml boolean)`
- `contabil_sem_entrada_xml(p_empresa_id uuid, p_chave text, p_ambiente text) RETURNS text`

- [ ] **Step 1:** Em `ci/contabil.sql`, casos que falham: compra com documento completo de produção tem `tem_xml` e devolve o XML da Sefaz; com `compra_xml` devolve o anexado; documento de homologação não vale para compra; documento cancelado dá `situacao = 'cancelada'`; nota sem compra aparece em `contabil_sem_entrada` para gestão e contador da empresa do CNPJ e para mais ninguém; resumo vem com `tem_xml = false`; documento `tipo = 'cancelamento'` não lista; os cinco itens do Review Focus que são de banco.
- [ ] **Step 2:** Rodar o CI local de banco. Expected: FAIL em `contabil.sql` (função inexistente).
- [ ] **Step 3:** Escrever a migração: as duas funções existentes recriadas a partir de 20270203000000, as duas novas com `_contabil_empresa` e `exige_nao_salao`, e `_contador_travas_funcoes` com os dois nomes novos na exceção. Data = `nfe_emissao`, senão a emissão da Sefaz, senão `created_at`, no fuso de Brasília. Número e série saem da chave (posições 26–34 e 23–25), sem zeros à esquerda. "Sem entrada" = não há compra com a chave que essa mesma pessoa veja nesta empresa.
- [ ] **Step 4:** Rodar o CI local. Expected: PASS.
- [ ] **Step 5:** Commit `Contábil: XML da Sefaz nas compras e notas sem entrada no banco`.

### Task 2: Leitura no servidor

**Files:**
- Modify: `src/lib/contabil.ts`, `src/lib/contabil-xml.server.ts`, `src/lib/contabil.functions.ts`, `src/lib/contador.functions.ts`
- Test: `tests/contabil-sem-entrada.test.ts`

**Interfaces — Produces:**
- `NotaContabil.semEntrada?: { ambiente: "producao" | "homologacao" }`; o `id` dessas linhas é `${chave}-${ambiente}`.
- `xmlPelaOrigem(n, { daCompra, daSefaz, daNota })`, com `daSefaz(chave: string, ambiente: string)`.
- `listarEntradas(supabase, empresaId, mes)` devolve compras e sem entrada, ordenadas por data.
- `xmlDaNotaSemEntrada(supabase, empresaId, chave, ambiente): Promise<string>`
- `contabilXmlSemEntrada({ empresaId, chave, ambiente })` e `contadorXmlSemEntrada({ chave, ambiente })` (a empresa vem do acesso).

- [ ] **Step 1:** Testes: junta e ordena as duas listas; pagina as duas; função inexistente (`PGRST202` ou `42883`) na segunda devolve só as compras; outro erro sobe; `xmlPelaOrigem` escolhe `daSefaz` para sem entrada.
- [ ] **Step 2:** `node --test tests/contabil-sem-entrada.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5:** Commit `Contábil: ler as notas sem entrada`.

### Task 3: Tela

**Files:**
- Modify: `src/components/app/PainelContabil.tsx`, `src/routes/_authenticated/contabilidade.tsx`, `src/routes/_authenticated/contador.tsx`, `src/lib/novidades.ts`, `docs/distribuicao-sefaz.md`
- Test: o `.vitest.tsx` do painel contábil.

- [ ] **Step 1:** Testes: linha sem entrada mostra "Sem entrada"; sem XML mostra "falta ciência" e nunca "Anexar XML"; o ZIP não a pede à fonte e o `resumo.csv` traz "falta ciência" (ou "nota cancelada"); com XML baixa como as demais.
- [ ] **Step 2:** `npm run test:componentes`. Expected: FAIL.
- [ ] **Step 3:** Implementar e ligar `daSefaz` nas duas rotas.
- [ ] **Step 4:** `npm test && npm run test:componentes && npx tsc --noEmit && npx vite build && npx eslint .`. Expected: passa, sem erro de lint.
- [ ] **Step 5:** Commit `Painel contábil: notas recebidas sem entrada`.
