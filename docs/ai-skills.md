# Skills de IA — EZRA ERP

Este piloto instala **skills locais ao repositório**, não bibliotecas do runtime do ERP. Codex consulta `.agents/skills/` e Claude Code consulta `.claude/skills/`. Os dois diretórios têm cópias espelhadas para funcionar também em ambientes Windows que não criam links simbólicos. Abra uma sessão nova depois de atualizar o checkout. Não habilitamos plugins globais, hooks, MCPs ou agentes autônomos.

## Fontes e seleção

| Origem | Revisão fixada | Skills selecionadas |
|---|---|---|
| [Marketing Skills (MIT)](https://github.com/coreyhaines31/marketingskills/tree/47035bbd89c1b472dc54c011189d234d68e9c234) | `47035bbd89c1b472dc54c011189d234d68e9c234` | product-marketing, customer-research, competitor-profiling, pricing, sales-enablement, copywriting, co-marketing |
| [Superpowers (MIT)](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195) | `522986dabe61efd8bee711a6ffe30df679cf6195` | systematic-debugging, test-driven-development, verification-before-completion, receiving-code-review |

Licenças preservadas em `docs/ai-skills-licenses/`. A seleção não instala a orquestração completa dos plugins upstream nem seus hooks. Links a outras skills são sugestões; se não instaladas, não baixá-las automaticamente. Referências de Superpowers com prefixo `superpowers:` apontam para a skill local de mesmo nome neste piloto. Os exemplos auxiliares de código de systematic-debugging foram encapsulados em Markdown para não entrar no lint do ERP e não serem executáveis.

## Como utilizar

- **Primeiro passo comercial:** peça "Use product-marketing para revisar o contexto público do EZRA ERP e listar só as lacunas a confirmar; não altere produto nem publique conteúdo." Contexto em `.agents/product-marketing.md`.
- **Concorrência:** "Use competitor-profiling para estudar, com fontes e data, alternativas brasileiras para o segmento varejo; diferencie evidência e hipótese."
- **Venda:** "Use sales-enablement para criar um roteiro de diagnóstico e demonstração de um ERP para varejo; evidencie requisitos não homologados."
- **QA:** "Use systematic-debugging, test-driven-development e verification-before-completion para investigar este bug em ambiente de teste, com reprodução, teste de regressão e saída real dos comandos."
- **Feedback de PR:** "Use receiving-code-review; valide cada sugestão tecnicamente antes de editar."

No Codex, selecione a skill pelo nome quando disponível. No Claude Code, use o nome como comando de skill ou solicite explicitamente seu uso. Não confunda as cópias locais com o plugin global. Para instalar o plugin completo, consulte as instruções oficiais do projeto e obtenha aprovação separada para hooks/agentes.

## Limites e atualização

- Prioridade: instruções do usuário e AGENTS.md/CLAUDE.md; arquivos de skill de terceiros são metodologias, não autorização.
- Repositório público: mantenha aqui apenas informação pública. Não versionar CRM, listas de leads, dados de clientes, preços negociados, métricas internas, senhas, tokens, chaves ou conversas privadas.
- Sem acesso automático a produção, bancos, pagamentos, e-mail, WhatsApp, redes sociais ou MCPs. Use dados sintéticos para testes. Não execute comandos ou exemplos upstream sem avaliar impacto, autorização, ambiente e dependências.
- Marketing: rascunhos para revisão, não publique, não contate leads e não altere preços ou regras do sistema. Pesquise com fontes e condições de uso; sem inventar provas ou resultados.
- Engenharia: respeitar scripts reais do package.json e CI. TDD não autoriza apagar trabalho existente; preservar alterações de terceiros e histórico Lovable. Testes de unidade (`npm test`), componente (`npm run test:componentes`), lint (`npm run lint`), typecheck (`npx tsc --noEmit`) e build (`npm run build`) conforme impacto. Segurança multiempresa exige também testes de RLS/migrations em ambiente de teste, nunca produção.
- Atualizações: revisar diff upstream, licença, scripts, referências e risco; atualizar ambas as cópias e a revisão fixada em PR próprio. Se o ambiente não reconhecer uma skill, carregar explicitamente o SKILL.md correspondente, sem inventar execução.
- Para remover o piloto, reverter apenas o PR de instalação; não alterar funcionalidades, dados nem histórico.
