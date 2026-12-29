# Notas recebidas direto na Sefaz — Plano de implementação (entrega 1: busca)

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development or superpowers:executing-plans.

**Goal:** Na empresa ligada, "Buscar na Sefaz" traz as NF-e contra o CNPJ sem passar pela ACBr, e a tela as lista.

**Architecture:** O programa de envio ganha o serviço `distribuicao` (Ambiente Nacional). Regras puras de XML em
`src/lib/distribuicao-dfe.ts`; a rodada de busca recebe as dependências por parâmetro; estado e documentos ficam
em tabelas acessadas só com a chave de serviço, depois de conferir papel, conta e empresa.

**Tech Stack:** TanStack Start, Supabase, `node --test`, `DecompressionStream` (sem dependência nova).

**Spec:** `docs/superpowers/specs/2026-12-29-distribuicao-sefaz-design.md`

## Global Constraints
- Ligado só pela equipe (`fiscal_config.distribuicao = 'sefaz'`); empresa desligada não muda em nada.
- CNPJ consultado é o de `fiscal_certificados.cnpj`; nunca vem solto da tela.
- Máximo de 20 lotes por clique; bloqueio de 1 hora após cStat 137, 656 ou ultNSU = maxNSU, gravado no banco.
- Lote gravado antes de o NSU avançar. NSU com 15 dígitos.
- Certificado e senha nunca em log, erro ou resposta à tela.
- Migration em `supabase/migrations`, reaplicável, prefixo novo; tabelas no backup e com política `salao_restrito`.
- Branch `claude/brave-brown-7pyzcf`; sem reescrever histórico publicado.

## Endereços e pedido (conferidos em nfephp-org/sped-nfe e no esquema distDFeInt_v1.01)
- Produção `https://www1.nfe.fazenda.gov.br/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx`; homologação `hom1.nfe.fazenda.gov.br`, mesmo caminho.
- `<distDFeInt xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">`: `tpAmb`, `cUFAutor`, `CNPJ`, `distNSU/ultNSU`.
- Corpo SOAP: `<nfeDistDFeInteresse xmlns=".../nfe/wsdl/NFeDistribuicaoDFe"><nfeDadosMsg>…</nfeDadosMsg></nfeDistDFeInteresse>`.
- **Não conferido em fonte:** nomes dos campos da resposta (`retDistDFeInt`, `loteDistDFeInt`, `docZip`). A Task 2
  começa conferindo o esquema `retDistDFeInt_v1.01.xsd` e ajusta o exemplo do teste se divergir.

## Review Focus
- Dois cliques (ou duas pessoas) juntos: uma consulta só (Task 3).
- Sefaz fora do ar ou resposta cortada no 3º lote: os 2 primeiros ficam, o NSU não passa deles, sem bloqueio de 1 hora (Task 4).
- 656: bloqueia 1 hora e adota o ultNSU devolvido, sem voltar atrás (Task 4).
- Documento repetido ou resumo que chega depois da nota completa: não duplica nem rebaixa (Task 3).
- Cancelamento que chega antes da nota: a nota entra já cancelada (Task 3).

---

### Task 1: Serviço de distribuição no programa de envio
**Files:** Modify `servicos/sefaz-relay/relay.ts`, `src/lib/sefaz-relay.server.ts`, `servicos/sefaz-relay/README.md`; Test `tests/sefaz-relay.test.ts`.
**Interfaces (Produces):** `ServicoSefaz` inclui `"distribuicao"`; `enviarSefaz({ uf: "AN", servico: "distribuicao", ... })`.

- [ ] **Step 1:** testes: `destino("AN","producao","distribuicao")` e homologação dão host e caminho acima; `destino("SP",…,"distribuicao")` e `destino("AN",…,"status")` são null; `envelopeSoap` da distribuição embrulha em `nfeDistDFeInteresse`/`nfeDadosMsg`; o dos demais serviços não muda.
- [ ] **Step 2:** `node --test tests/sefaz-relay.test.ts` → FAIL.
- [ ] **Step 3:** implementar (mesma lista fechada de destinos).
- [ ] **Step 4:** o mesmo comando → PASS. **Step 5:** commit `Envio à Sefaz: distribuição de DF-e`.

### Task 2: Pedido e resposta da distribuição
**Files:** Create `src/lib/distribuicao-dfe.ts`; Test `tests/distribuicao-dfe.test.ts`.
**Interfaces (Produces):**
- `montarDistNsu(p: { ambiente: "producao" | "homologacao"; cUF: string; cnpj: string; ultNsu: string }): string`
- `lerRetDist(corpo: string): Promise<{ cStat: string; motivo: string; ultNsu: string | null; maxNsu: string | null; documentos: DocumentoDist[] }>`
- `type DocumentoDist = { nsu: string; tipo: "resumo" | "completa" | "cancelamento"; chave: string; emitente: string | null; emitenteCnpj: string | null; emissao: string | null; valor: number | null; xml: string | null }`

- [ ] **Step 1:** conferir o esquema da resposta; testes com `docZip` gerado no próprio teste (`gzipSync` + base64): resumo (`resNFe`), completa (`procNFe`, `xml` igual ao original), evento de cancelamento (110111), outro evento ignorado, 137 sem lote, 656 com ultNSU, resposta sem `retDistDFeInt` lança erro; CNPJ e NSU com formato errado são recusados no pedido.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS. **Step 5:** commit `Distribuição de DF-e: pedido e leitura da resposta`.

### Task 3: Banco
**Files:** Create `supabase/migrations/20270204000000_nfe_distribuicao.sql`, `supabase/ci/distribuicao.sql`; Modify `supabase/ci/run.sh`, `src/integrations/supabase/types.ts`, `src/lib/backup-tenant.ts`.
**Interfaces (Produces):**
- coluna `fiscal_config.distribuicao text null check (distribuicao = 'sefaz')`
- tabelas `nfe_dist_estado` (chave tenant, cnpj, ambiente: ult_nsu, max_nsu, bloqueado_ate, ultima_consulta, mensagem) e `nfe_dist_documentos` (chave tenant, cnpj, ambiente, chave_acesso: nsu, tipo, emitente, emitente_cnpj, emissao, valor, xml, cancelada)
- `nfe_dist_reservar(p_tenant uuid, p_cnpj text, p_ambiente text) returns table(ult_nsu text, bloqueado_ate timestamptz, reservado boolean)` (reserva por 2 minutos)
- `nfe_dist_gravar(p_tenant, p_cnpj, p_ambiente, p_documentos jsonb, p_ult_nsu text, p_max_nsu text)`
- `nfe_dist_encerrar(p_tenant, p_cnpj, p_ambiente, p_bloqueado_ate timestamptz, p_mensagem text)`
- funções e tabelas só para `service_role`.

- [ ] **Step 1:** `ci/distribuicao.sql`: segunda reserva seguida não reserva; bloqueio vencido reserva; gravar duas vezes não duplica; resumo depois de completa não apaga o XML; cancelamento antes ou depois marca `cancelada`; NSU nunca volta; `authenticated` não lê tabelas nem executa as funções; outra conta isolada.
- [ ] **Step 2:** rodar `supabase/ci/run.sh` num Postgres local → FAIL. **Step 3:** implementar.
- [ ] **Step 4:** `run.sh` e `npm test` (catálogo do backup) → PASS. **Step 5:** commit `Distribuição de DF-e: estado e documentos recebidos`.

### Task 4: Rodada de busca e funções de servidor
**Files:** Create `src/lib/distribuicao-busca.ts`, `src/lib/distribuicao.functions.ts`; Test `tests/distribuicao-busca.test.ts`.
**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: `rodarBusca(dep: { reservar; enviar(ultNsu); gravar(docs, ultNsu, maxNsu); encerrar(bloqueadoAte, mensagem); agora(): Date }): Promise<{ novos: number; bloqueadoAte: string | null; mensagem: string }>`
- `buscarNaSefaz({ cnpj, ambiente })`, `listarDaSefaz({ cnpj, ambiente, pagina })` → `{ notas, total, porPagina, ultimaConsulta, bloqueadoAte }`

- [ ] **Step 1:** testes de `rodarBusca` com dependências falsas: para quando ultNSU = maxNSU (bloqueia 1 h); para em 20 lotes sem bloqueio; 137 e 656; erro no 3º lote mantém os anteriores e libera a reserva; já bloqueado não chama `enviar`.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. As funções de servidor usam `empresasDaPessoa`/`exigirCnpjPermitido` e `PAPEIS_MANIFESTACAO`, exigem `distribuicao = 'sefaz'`, certificado com o mesmo CNPJ, e desligam `distribuicao_automatica`/`ciencia_automatica` na ACBr antes de consultar (se não der, não consultam).
- [ ] **Step 4:** `npm test`, `tsc` → PASS. **Step 5:** commit `Distribuição de DF-e: busca na Sefaz`.

### Task 5: Tela e guia
**Files:** Modify `src/lib/nfe-recebidas.functions.ts` (`painelNotasRecebidas` devolve `origem: "sefaz" | "acbr"`), `src/routes/_authenticated/nfe-recebidas.tsx`, `src/lib/novidades.ts`; Create `src/components/app/NotasDaSefaz.tsx`, `docs/distribuicao-sefaz.md`; Test `tests/notas-da-sefaz.vitest.tsx`.
**Interfaces (Consumes):** `buscarNaSefaz`, `listarDaSefaz`; recebe as funções por propriedade, como o `PainelContabil`.

- [ ] **Step 1:** testes: lista com "só resumo", "completa" e "cancelada"; botão desabilitado com o horário enquanto bloqueado; erro da busca aparece na tela; a manifestação existente continua disponível.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. O guia diz como atualizar a VPS, como ligar a empresa (SQL) e como voltar para a ACBr.
- [ ] **Step 4:** `npm test`, `npm run test:componentes`, `tsc`, `vite build`, `eslint .` → sem erros. **Step 5:** commit `Notas recebidas: busca direto na Sefaz`.

---

## Entregas seguintes (planos próprios)
2. Manifestação pela Sefaz (assinar o evento; AN `NFeRecepcaoEvento4`, produção em `www.nfe.fazenda.gov.br`) e XML/PDF.
3. Painel contábil: anexar à compra e listar "sem entrada".
