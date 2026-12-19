# Teste da função de borda com a Sefaz-SP — encerrado

O teste temporário foi encerrado em 19/12/2026. A função `sefaz-status-teste` foi removida e o segredo exclusivo `SEFAZ_TESTE_TOKEN` foi revogado. Os comandos antigos de consulta não devem mais ser usados.

O teste não obteve `cStat 107` no Lovable Cloud e não emitiu nenhuma nota. A conexão foi encerrada pela Sefaz-SP após a tentativa de consulta.

A remoção não altera a emissão pela API do ACBr, o serviço de envio externo (`servicos/sefaz-relay`) nem seus controles de acesso. Para o caminho próprio, consulte `docs/implantacao-servico-envio.md`.
