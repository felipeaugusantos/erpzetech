# Painel contábil Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Baixar em um ZIP o XML e o PDF das notas de saída e de entrada de um mês, pelo contador ou pela empresa.

**Architecture:** Regras puras em `src/lib/contabil.ts` (nomes, resumo, montagem do ZIP). O navegador pede o XML de uma nota por vez a funções de servidor, desenha o DANFE com `montarDanfe` e compacta com `fflate`. O XML de entrada passa a ser guardado em tabela própria, acessada só por funções do banco.

**Tech Stack:** TanStack Start, Supabase (RLS + funções SECURITY DEFINER), jsPDF, fflate (nova), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-29-painel-contabil-design.md`

## Global Constraints
- O XML entregue é o original autorizado; nunca remontar XML a partir do banco.
- Nenhuma nota selecionada some: sem arquivo, aparece no `resumo.csv` com o motivo.
- Só administrador, gestor e o contador da empresa usam o painel; o contador nunca grava.
- `contador.functions.ts` é o único arquivo de servidor que usa `auth-middleware`; os demais usam `@/lib/auth-sem-contador`.
- NFS-e fora; NFC-e só XML.
- Migration em `supabase/migrations`, reaplicável, com prefixo que não repete o de outra na `main`.
- Dependência nova entra em `package.json`, `package-lock.json` e `bun.lock`.
- Branch `claude/brave-brown-7pyzcf`; sem reescrever histórico publicado.

## Review Focus
- Nota autorizada sem XML disponível (emissor fora do ar, retorno sem `xml_nfe`): entra no resumo, o ZIP sai mesmo assim (Task 1).
- Nome de cliente/fornecedor com `;`, aspas, quebra de linha ou começando com `=`: CSV não quebra nem vira fórmula (Task 1).
- Nota autorizada às 22h do último dia do mês (Brasília): fica nesse mês (Task 1).
- Mês com mais de 1000 notas: nada é cortado em silêncio (Task 2).
- XML anexado de outra nota, sem protocolo ou com mais de 5 MB: recusado (Task 5).

---

## Entrega 1 — Saídas

### Task 1: Regras puras do pacote
**Files:** Create `src/lib/contabil.ts`; Test `tests/contabil.test.ts`; Modify `package.json`, `package-lock.json`, `bun.lock` (fflate).

**Interfaces (Produces):**
```ts
export type NotaContabil = {
  id: string; tipo: "saida" | "entrada"; modelo: string; numero: string | null; serie: string | null;
  data: string; // AAAA-MM-DD, Brasília
  parte: string | null; documento: string | null; valor: number;
  situacao: string; chave: string | null; temXml: boolean;
};
export type ArquivosDaNota = { xml: string | null; pdf: Uint8Array | null; motivo?: string };
export function intervaloDoMesBrasilia(mes: string): { inicio: string; fim: string }; // ISO com -03:00
export function nomeBase(n: NotaContabil): string; // chave ou `sem-chave-<id>`; + "-cancelada"
export function csvResumo(linhas: { nota: NotaContabil; faltou: string }[]): string;
export function montarPacote(
  notas: NotaContabil[],
  buscar: (n: NotaContabil) => Promise<ArquivosDaNota>,
  aoAvancar?: (feitas: number, total: number) => void,
): Promise<{ zip: Uint8Array; faltas: number }>;
```

- [ ] **Step 1: Testes** (`tests/contabil.test.ts`; abrir o ZIP com `unzipSync` do fflate):
  - "mês em Brasília": `intervaloDoMesBrasilia("2026-12")` → `{inicio:"2026-12-01T00:00:00-03:00", fim:"2027-01-01T00:00:00-03:00"}`; `"2027-02-01T01:00:00Z"` cai antes do fim de `2027-01`; `"2026-13"` lança erro.
  - "nomes": chave K autorizada → `K`; cancelada → `K-cancelada`; sem chave → `sem-chave-<id>`.
  - "csv": cabeçalho `tipo;numero;serie;data;parte;documento;valor;situacao;chave;faltou`, BOM, valor `250,00`; parte `=1+1` sai prefixada com `'`; parte com `;` e aspas sai entre aspas com aspas dobradas.
  - "pacote": 3 notas (ok, só XML, `buscar` rejeita) → entradas `saidas/K1.xml`, `saidas/K1.pdf`, `saidas/K2.xml`, `resumo.csv`; `faltas === 2`; o resumo tem 3 linhas e o motivo do erro; `aoAvancar` termina em `(3, 3)`.
- [ ] **Step 2:** `node --test --experimental-strip-types tests/contabil.test.ts` → FAIL (módulo não existe).
- [ ] **Step 3:** `npm i fflate` e `bun install --lockfile-only` (sem `bun`, avisar e não editar o lock à mão). Implementar; `montarPacote` busca uma nota por vez; pastas `saidas/` e `entradas/`.
- [ ] **Step 4:** mesmo comando → PASS.
- [ ] **Step 5:** commit `Painel contábil: regras do pacote e do resumo`.

### Task 2: Lista e XML das saídas no servidor
**Files:** Create `src/lib/contabil-xml.server.ts`, `src/lib/contabil.functions.ts`; Modify `src/lib/contador.functions.ts`, `src/lib/contador-escopo.ts`; Test `tests/contabil-servidor.test.ts`, `tests/contador-escopo.test.ts`.

**Interfaces:**
- Consumes: `NotaContabil`, `intervaloDoMesBrasilia`.
- Produces:
```ts
// contabil-xml.server.ts
export async function listarSaidas(supabase, empresaId: string, mes: string): Promise<NotaContabil[]>;
export async function xmlAutorizado(nota: { provider: string | null; provider_id: string | null;
  ambiente: string | null; retorno: unknown }): Promise<string>; // lança com o motivo
// contador.functions.ts
contadorNotas({ mes }) => { empresa, notas: NotaContabil[] }
contadorXml({ nfeId }) => { xml: string; nome: string }
// contabil.functions.ts (administrador/gestor; empresa do perfil ou a escolhida)
contabilEmpresas() => { id: string; nome: string; cnpj: string | null }[]
contabilSaidas({ mes, empresaId }) => NotaContabil[]
contabilXmlSaida({ nfeId }) => { xml: string; nome: string }
```

- [ ] **Step 1: Testes** (cliente Supabase e `fetch` falsos):
  - `xmlAutorizado` com `provider:"proprio"` e `retorno.xml_nfe` + `xml_protocolo` devolve `<nfeProc…` mesmo com a nota cancelada; sem um dos dois, lança `/não disponível/` e não chama `fetch`.
  - `listarSaidas` com 1500 linhas devolve 1500 (pagina com `.range` de 1000); exclui `modelo === "nfse"`; data = dia de Brasília de `autorizada_em ?? created_at`.
  - `conferirNotaDoContador` aceita nota `provider:"proprio"` sem `provider_id` (hoje lança) e continua recusando outra empresa.
- [ ] **Step 2:** rodar os dois arquivos → FAIL.
- [ ] **Step 3:** implementar. `proprio` usa `montarNfeProc` de `nfe-emissao-propria.server`; ACBr usa `/nfe/{provider_id}/xml`. `conferirNotaDoContador` passa a devolver também `provider` e `retorno`. Funções da empresa conferem `has_role` administrador/gestor, tenant e empresa da nota (mesma regra de `carregarNota`), com a mesma resposta "Nota fiscal não encontrada".
- [ ] **Step 4:** `npm test` → 0 falhas (inclui `contador-rotas-servidor`).
- [ ] **Step 5:** commit `Painel contábil: lista e XML das saídas`.

### Task 3: Tela
**Files:** Create `src/components/app/PainelContabil.tsx`, `src/routes/_authenticated/contabilidade.tsx`; Modify `src/routes/_authenticated/contador.tsx`, `src/components/app/AppShell.tsx` (item "Contabilidade" no grupo de Notas fiscais, área "Notas Fiscais", só `souGestao`), `src/components/app/ContadorShell.tsx` (rótulo), `src/routeTree.gen.ts` (gerado pelo build), `docs/notas-recebidas.md` não muda; Create `docs/contabilidade.md`; Test `tests/painel-contabil.vitest.tsx`.

**Interfaces:**
- Consumes: Task 1 e 2; `montarDanfe(xml).output("arraybuffer")` de `src/lib/danfe.ts`.
- Produces:
```ts
export type FonteContabil = {
  listar: (mes: string, aba: "saida" | "entrada") => Promise<NotaContabil[]>;
  xml: (n: NotaContabil) => Promise<string>;
  anexar?: (n: NotaContabil, xml: string) => Promise<void>; // só empresa (Task 6)
};
export function PainelContabil(p: { fonte: FonteContabil; chave: string; abas: ("saida"|"entrada")[] }): JSX.Element;
```

- [ ] **Step 1: Teste de componente** com fonte falsa: lista 2 notas marcadas; desmarcar uma muda o botão para `Baixar selecionadas (1)`; botão desabilitado sem seleção; após baixar com uma falta, mostra `1 nota sem arquivo — veja o resumo.csv`; trocar o mês limpa a seleção.
- [ ] **Step 2:** `npm run test:componentes` → FAIL.
- [ ] **Step 3:** implementar. PDF só para `modelo === "nfe"` e XML com protocolo; erro do DANFE vira motivo, não interrompe. ZIP salvo como `notas-<mes>.zip`; progresso `feitas/total`; botão individual de XML e de PDF por linha. `/contabilidade` tem seletor de empresa quando há mais de uma. `chave` entra na `queryKey`.
- [ ] **Step 4:** `npm run test:componentes`, `npx tsc --noEmit`, `npx vite build`, `npx eslint .` → sem erros. Abrir as duas telas com Playwright; sem banco, registrar que não foram vistas.
- [ ] **Step 5:** commit `Painel contábil: saídas em lote para contador e empresa`.

**Fim da Entrega 1: parar e perguntar ao usuário antes de abrir PR.**

---

## Entrega 2 — Entradas

### Task 4: Banco
**Files:** Create `supabase/migrations/20270203000000_compra_xml.sql`, `supabase/ci/contabil.sql`; Modify `supabase/ci/run.sh` (rodar `ci/contabil.sql` após `contador.sql`), `supabase/ci/smoke.sql` (listas), tipos em `src/integrations/supabase/types.ts`.

**Interfaces (Produces):**
```sql
compra_xml(compra_id uuid PK REFERENCES compras ON DELETE CASCADE, tenant_id uuid NOT NULL,
  xml text NOT NULL CHECK (length(xml) BETWEEN 100 AND 5000000), anexado_por uuid, anexado_em timestamptz)
compra_xml_anexar(p_compra_id uuid, p_xml text) RETURNS void
contabil_entradas(p_empresa_id uuid, p_mes text) RETURNS TABLE(id uuid, numero text, serie text,
  data date, parte text, documento text, valor numeric, situacao text, chave text, tem_xml boolean)
contabil_entrada_xml(p_compra_id uuid) RETURNS text
```
RLS ligada, sem GRANT para `authenticated`; políticas `salao_restrito` e `contador_restrito` (rodar `_contador_travas_tabelas()`).

- [ ] **Step 1: `ci/contabil.sql`** (mesmo formato de `contador.sql`):
  - administrador anexa XML cuja `Id="NFe<chave>"` é a `nfe_chave` da compra e que tem `<nProt>`; chave diferente, sem protocolo, compra de outro tenant, compra sem chave e texto de 5.000.001 caracteres são recusados.
  - importador (`solicitante_id`, estoquista) anexa só se ainda não há XML; estoquista que não importou é recusado; administrador pode substituir.
  - contador lista e lê só entradas da sua empresa (compra sem empresa não aparece), não anexa, e revogado não lê.
  - administrador vê compra sem empresa com `documento` preenchido e a empresa lista `tem_xml = false` antes do anexo.
  - `SELECT * FROM compra_xml` direto é recusado.
- [ ] **Step 2:** `supabase/ci/run.sh` → FAIL (precisa de Postgres local; sem ele, a CI do PR é a prova e isso é dito ao usuário).
- [ ] **Step 3:** escrever a migration. `contabil_entradas` usa `nfe_emissao` no mês, `origem = 'xml_nfe'` ou `nfe_chave` preenchida; cancelada quando `situacao = 'cancelado'`. Contador: empresa forçada a `contador_empresa_id()`, ignorando o parâmetro. Ambas de leitura com `exige_nao_salao` e entradas na lista liberada do contador; `anexar` com `exige_nao_salao` e `exige_nao_contador`.
- [ ] **Step 4:** `supabase/ci/run.sh` → "Migrations e testes de segurança OK".
- [ ] **Step 5:** commit `Painel contábil: guarda o XML das notas de entrada`.

### Task 5: Guardar na importação
**Files:** Modify `src/routes/_authenticated/nfe-entrada.tsx`; Create `src/lib/compra-xml.ts`; Test `tests/compra-xml.test.ts`; Modify `AGENTS.md` (a nota "original XML is not stored").

**Interfaces (Produces):** `export function conferirXmlDeEntrada(xml: string, chaveDaCompra: string): string | null` (motivo da recusa ou null): chave igual, `<nProt>` presente, até 5 MB.

- [ ] **Step 1:** testes dos quatro casos (ok, outra chave, sem protocolo, grande demais).
- [ ] **Step 2:** rodar → FAIL. **Step 3:** implementar; após `importar_nfe_entrada`, se a origem foi arquivo XML e a conferência passar, chamar `compra_xml_anexar`; falha vira aviso ("Nota importada; o XML não foi guardado, anexe em Contabilidade") e nunca desfaz a importação. PDF não anexa nada.
- [ ] **Step 4:** `npm test`, `tsc`, `eslint` → sem erros. **Step 5:** commit `Entrada de NF-e: guarda o XML original`.

### Task 6: Entradas no painel
**Files:** Modify `contabil.functions.ts`, `contador.functions.ts`, `PainelContabil.tsx`, `contabilidade.tsx`, `contador.tsx`, `tests/contador-rotas-servidor.test.ts` (contagem de `exigirContador` passa de 2 para 4), `docs/contabilidade.md`, `src/lib/novidades.ts`; Test `tests/painel-contabil.vitest.tsx`.

**Interfaces (Produces):** `contabilEntradas`, `contabilXmlEntrada`, `contabilAnexarXml({ compraId, xml })`, `contadorEntradas({ mes })`, `contadorXmlEntrada({ compraId })`, no formato de `NotaContabil` com `tipo: "entrada"`, `modelo: "nfe"`.

- [ ] **Step 1:** testes: entrada sem XML mostra `falta` e, só com `fonte.anexar`, o botão `Anexar XML`; no contador o botão não existe; anexar com sucesso recarrega a lista; recusa mostra a mensagem do banco.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** `npm test`, `npm run test:componentes`, `tsc`, `vite build`, `eslint .` → sem erros. **Step 5:** commit `Painel contábil: entradas`.
