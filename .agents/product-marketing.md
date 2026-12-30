# Product Marketing Context — EZRA ERP

**Document version:** v1
**Last updated:** 2026-12-30
**Status:** rascunho para revisão comercial. Somente dados do repositório público; hipóteses não são fatos de mercado.
**Base:** `abbe07daa7015eb08d42c1ca05ec3162019c05b0` — README.md, src/routes/index.tsx, src/lib/planos-nomes.ts, AGENTS.md. O código da página pública indica o que é apresentado, não comprova homologação, disponibilidade em produção ou contrato vigente.

## Product Overview

**One-liner:** ERP SaaS multiempresa para organizar a operação comercial do balcão à entrega, com módulos por ramo de atividade.
**What it does:** reúne clientes, produtos, compras, orçamentos, pedidos, vendas, estoque, financeiro, entregas e painéis; contempla filiais e depósitos. O site apresenta opções específicas para serviços, varejo, pet shop/veterinária, lava-rápido, locação e gastronomia.
**Product category:** gestão empresarial / ERP.
**Product type:** SaaS B2B.
**Business model:** assinatura por plano, com contratação inicial/serviços conforme oferta vigente. A landing page no commit de referência apresenta Essencial R$ 149/mês (1 loja, 1 depósito, 5 usuários), Profissional R$ 299/mês (1 loja, depósitos ilimitados, 15 usuários), Empresarial R$ 599/mês (2 empresas, 1 filial cada, usuários ilimitados). Confirmar preços, cobrança, teste, limites, liberação de módulos e escopo antes de enviar proposta. Não pressupor que a apresentação comercial de um plano é uma trava técnica.

## Target Audience

**Target companies:** pequenas e médias empresas do Brasil; varejo/distribuição, prestadores de serviço, pet shop e clínicas veterinárias, lava-rápido, locação e gastronomia (segmentos apresentados no site).
**Decision-makers:** proprietários, gestores de operação, financeiro; contador como influenciador/parceiro em negócios que exigem orientação fiscal.
**Primary use case:** substituir controles fragmentados e organizar vendas, serviços, estoque e contas com dados consistentes.
**Jobs to be done:** registrar operações, acompanhar disponibilidade e custos, controlar recebimentos e pagamentos, coordenar vendas/entregas e gerir unidades conforme necessidade.
**Use cases:** comércio com orçamento e reserva; serviço com OS; pet shop com agenda; restaurante com salão/delivery; locação com controle de devolução. Validar aderência em demonstração.
**ICP inicial (hipótese):** escolher um segmento com fluxo homologado e implantação repetível; priorizar entrevistas e capacidade de entrega antes de ampliar campanhas.

## Personas

| Persona (hipótese) | Cares about | Challenge | Valor a demonstrar |
|---|---|---|---|
| Proprietário/gestor | Visão da operação, custo | Informações dispersas | Fluxo completo de um processo real |
| Operador/atendente | Agilidade e clareza | Retrabalho | PDV/OS ou fluxo do ramo |
| Financeiro | Conciliação e previsibilidade | Cobranças e registros dispersos | Contas e relatórios aplicáveis |
| Contador/consultor | Dados e documentos corretos | Integração de processos | Escopo fiscal e exportações verificadas |

## Problems & Pain Points

**Core problem:** hipótese de controles em planilhas, sistemas desconectados e retrabalho operacional.
**Why alternatives fall short:** investigar por segmento; não assumir que os concorrentes são inferiores.
**What it costs them:** tempo, inconsistências e dificuldades de acompanhamento; valores ainda não medidos.
**Emotional tension:** receio da implantação e de interromper vendas; validar entrevistas.

## Competitive Landscape

**Direct (a pesquisar):** ERPs brasileiros de varejo e serviços, como Bling, Olist Tiny, Omie e Conta Azul.
**Secondary:** sistemas especializados de PDV, pet shop, clínica, restaurante, locação, serviços.
**Indirect:** planilhas e gestão manual.
Pesquisar páginas públicas e datar evidências; separar preço, plano, segmento, funcionalidades documentadas e inferências. Sem alegar exclusividade ou superioridade sem prova.

## Differentiation

**Key differentiators (candidatos):** módulos segmentados; múltiplas empresas/filiais/depósitos; fluxos de venda e estoque; operação offline em fluxos específicos e sob condições; gestão de entrega/serviço conforme módulo.
**How we do it differently:** demonstrar um fluxo do segmento e a relação entre módulos, em ambiente de demonstração com dados sintéticos.
**Why that's better:** hipótese de reduzir troca de ferramentas e retrabalho.
**Why customers choose us:** não há entrevistas/indicadores disponíveis neste documento público; validar.

## Objections

| Objeção hipotética | Resposta recomendada |
|---|---|
| Já uso outro ERP | Avaliar lacuna real; demonstrar fluxo aderente e discutir migração. |
| Tenho medo de perder dados | Explicar procedimento verificado de migração/backup e restrições; sem garantia não comprovada. |
| Funciona sem internet? | Mostrar os fluxos efetivamente disponíveis e condições de uso/sincronização. |
| Emite o documento fiscal que preciso? | Confirmar tipo de documento, UF/município, regime e requisitos com equipe antes de prometer. |

**Anti-persona:** operações cujo requisito crítico, cobertura fiscal, integração, suporte ou capacidade de implantação não esteja homologado; não vender promessa futura como recurso disponível.

## Switching Dynamics

**Push:** retrabalho e fragmentação (hipótese).
**Pull:** demonstração de rotina específica e gestão integrada.
**Habit:** familiaridade com sistemas atuais.
**Anxiety:** migração, aprendizado, continuidade da operação, fiscal e custos; validar com clientes.

## Customer Language

**How they describe the problem:** ainda sem citações de clientes verificadas.
**How they describe us:** ainda sem depoimentos verificáveis.
**Words to use:** gestão, balcão, estoque, vendas, ordem de serviço, agenda, financeiro, implantação, conforme contexto.
**Words to avoid:** "sem falhas", "100% fiscal", "funciona totalmente offline", "ilimitado" fora de limites confirmados, "melhor ERP" sem evidência.
**Glossary:** PDV = ponto de venda; OS = ordem de serviço; NF-e e NFS-e = documentos distintos.

## Brand Values

Candidatos para aprovação, baseados em comportamento documentado:
- Demonstrar o que existe; custo comercial não mensurado; evitar promessas fora da homologação.
- Respeitar a separação entre empresas; AGENTS.md descreve RLS, autorização e isolamento; custo não mensurado.
- Tratar operações offline com cuidado; AGENTS.md descreve a preservação de operações recusadas e chaves idempotentes; custo não mensurado.
Confirmar valores e custos concretos antes de transformá-los em promessas da marca.

## Brand Voice

| Atributo proposto | Significa | Não significa |
|---|---|---|
| Claro e direto | Explicar o processo em linguagem operacional | Jargão técnico excessivo |
| Específico por ramo | Falar da rotina do cliente | Prometer módulos indiscriminadamente |
| Honesto | Explicitar condições e limites | Superlativos sem prova |

Exemplo público do código: "Do balcão à entrega, com estoque certo em cada depósito". Tom proposto: atendimento acolhedor, comercial consultivo, suporte preciso, erro transparente. Confirmar com responsável pela marca.

## Proof Points

**Metrics:** nenhum resultado de clientes ou conversão validado para publicação.
**Customers:** não incluir nomes, logotipos ou casos sem autorização.
**Testimonials:** nenhum verificado.
**Value themes:** README e código da landing embasam descrições do produto; os testes e HML precisam confirmar comportamento antes de apresentar como comprovado.

## Goals

**Business goal (proposta):** transformar demonstrações aderentes em contratos, com implantação sustentável.
**Conversion action:** conversar com a equipe comercial, solicitar demonstração e qualificar necessidade.
**Current metrics:** não disponíveis neste contexto público.
**Paid ads:** sem orçamento ou metas aprovadas neste documento; apenas rascunhar, nunca publicar, contratar ferramentas, enviar campanhas ou alterar tracking sem autorização.

## Learnings

| Date | Learning | Evidence | Applies to | Status |
|---|---|---|---|---|
| | | | | |

## Changelog

- v1 (2026-12-30) — Contexto inicial a partir de fontes públicas do ERP; hipóteses e lacunas sinalizadas para revisão.
