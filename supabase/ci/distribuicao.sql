-- Distribuição de DF-e: estado por CNPJ, documentos recebidos e quem pode ligar.
\set ON_ERROR_STOP on
BEGIN;
CREATE SCHEMA ci;
GRANT USAGE ON SCHEMA ci TO PUBLIC;
CREATE FUNCTION ci.entrar(uid uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', coalesce(uid::text, ''), false);
  EXECUTE CASE WHEN uid IS NULL THEN 'SET ROLE anon' ELSE 'SET ROLE authenticated' END;
END $$;
CREATE FUNCTION ci.sair() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', '', false);
  EXECUTE 'RESET ROLE';
END $$;
CREATE FUNCTION ci.deve_falhar(uid uuid, cmd text, descricao text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE falhou boolean := false;
BEGIN
  PERFORM ci.entrar(uid);
  BEGIN EXECUTE cmd; EXCEPTION WHEN OTHERS THEN falhou := true; END;
  PERFORM ci.sair();
  IF NOT falhou THEN RAISE EXCEPTION 'FALHA: esperava erro em "%"', descricao; END IF;
  RAISE NOTICE 'ok: % recusado', descricao;
END $$;
-- Falha com mensagem que contenha o trecho informado.
CREATE FUNCTION ci.deve_falhar_msg(uid uuid, cmd text, trecho text, descricao text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE msg text := NULL;
BEGIN
  PERFORM ci.entrar(uid);
  BEGIN EXECUTE cmd; EXCEPTION WHEN OTHERS THEN msg := SQLERRM; END;
  PERFORM ci.sair();
  IF msg IS NULL THEN RAISE EXCEPTION 'FALHA: esperava erro em "%"', descricao; END IF;
  IF position(trecho IN msg) = 0 THEN RAISE EXCEPTION 'FALHA: "%" falhou com "%" (esperava "%")', descricao, msg, trecho; END IF;
  RAISE NOTICE 'ok: % recusado (%)', descricao, trecho;
END $$;
CREATE FUNCTION ci.exige(condicao boolean, descricao text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF condicao IS NOT TRUE THEN RAISE EXCEPTION 'FALHA: %', descricao; END IF;
  RAISE NOTICE 'ok: %', descricao;
END $$;
-- Chama como a pessoa indicada e devolve o jsonb.
CREATE FUNCTION ci.como(uid uuid, cmd text) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE r jsonb;
BEGIN
  PERFORM ci.entrar(uid);
  EXECUTE cmd INTO r;
  PERFORM ci.sair();
  RETURN r;
END $$;
-- Roda como a pessoa indicada, sem esperar retorno (funções void).
CREATE FUNCTION ci.rodar(uid uuid, cmd text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM ci.entrar(uid);
  EXECUTE cmd;
  PERFORM ci.sair();
END $$;

-- Número inteiro devolvido por uma consulta feita como a pessoa indicada.
CREATE FUNCTION ci.contar(uid uuid, cmd text) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint;
BEGIN
  PERFORM ci.entrar(uid);
  EXECUTE cmd INTO n;
  PERFORM ci.sair();
  RETURN n;
END $$;
-- Linhas afetadas por um UPDATE ou DELETE feito como a pessoa indicada (RLS filtra em silêncio).
CREATE FUNCTION ci.afetadas(uid uuid, cmd text) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint;
BEGIN
  PERFORM ci.entrar(uid);
  BEGIN EXECUTE cmd; GET DIAGNOSTICS n = ROW_COUNT; EXCEPTION WHEN OTHERS THEN n := -1; END;
  PERFORM ci.sair();
  RETURN n;
END $$;
-- Linhas devolvidas por uma consulta feita como a pessoa indicada.
CREATE FUNCTION ci.como_linhas(uid uuid, cmd text) RETURNS TABLE (linha jsonb) LANGUAGE plpgsql AS $$
BEGIN
  PERFORM ci.entrar(uid);
  RETURN QUERY EXECUTE format('SELECT to_jsonb(t) FROM (%s) t', cmd);
  PERFORM ci.sair();
END $$;

DO $$
DECLARE
  ta constant uuid := 'd1111111-1111-1111-1111-111111111111';
  tb constant uuid := 'd1222222-2222-2222-2222-222222222222';
  adm constant uuid := 'd1000000-0000-0000-0000-000000000001';
  cnpj constant text := '11222333000181';
  ch constant text := repeat('5', 44);
  ch2 constant text := repeat('6', 44);
  e1 uuid; cfg uuid; r record; d jsonb;
BEGIN
  INSERT INTO tenants (id, nome) VALUES (ta, 'Conta DA'), (tb, 'Conta DB');
  INSERT INTO empresas (tenant_id, razao_social, ramo_atividade, regime_tributario) VALUES (ta, 'D1 LTDA', 'comercio', 'simples_nacional') RETURNING id INTO e1;
  INSERT INTO auth.users (id, email) VALUES (adm, 'a@d.ci');
  UPDATE profiles SET tenant_id = ta WHERE id = adm;
  DELETE FROM user_roles WHERE user_id = adm;
  INSERT INTO user_roles (user_id, tenant_id, role) VALUES (adm, ta, 'administrador');
  INSERT INTO fiscal_config (tenant_id, empresa_id) VALUES (ta, e1) ON CONFLICT DO NOTHING;
  SELECT id INTO cfg FROM fiscal_config WHERE tenant_id = ta AND empresa_id = e1 LIMIT 1;

  -- só a equipe liga: o administrador do cliente não muda a coluna, mas continua salvando o resto
  PERFORM ci.deve_falhar_msg(adm, format($c$UPDATE fiscal_config SET distribuicao = 'sefaz' WHERE id = %L$c$, cfg), 'equipe', 'cliente liga a consulta direta');
  PERFORM ci.rodar(adm, format($c$UPDATE fiscal_config SET ambiente = 'producao', distribuicao = distribuicao WHERE id = %L$c$, cfg));
  UPDATE fiscal_config SET distribuicao = 'sefaz' WHERE id = cfg;
  PERFORM ci.deve_falhar_msg(adm, format($c$UPDATE fiscal_config SET distribuicao = NULL WHERE id = %L$c$, cfg), 'equipe', 'cliente desliga a consulta direta');

  -- nada é acessível a quem está logado
  PERFORM ci.deve_falhar(adm, 'SELECT count(*) FROM nfe_dist_estado', 'leitura direta do estado');
  PERFORM ci.deve_falhar(adm, 'SELECT count(*) FROM nfe_dist_documentos', 'leitura direta dos documentos');
  PERFORM ci.deve_falhar(adm, format($c$SELECT nfe_dist_reservar(%L, %L, 'producao')$c$, ta, cnpj), 'reserva por usuário');
  PERFORM ci.deve_falhar(adm, format($c$SELECT nfe_dist_gravar(%L, %L, 'producao', '[]', '1', '1')$c$, ta, cnpj), 'gravação por usuário');

  SELECT * INTO r FROM nfe_dist_reservar(ta, cnpj, 'producao');
  PERFORM ci.exige(r.reservado AND r.ult_nsu = '000000000000000', 'primeira consulta reserva do zero');
  SELECT * INTO r FROM nfe_dist_reservar(ta, cnpj, 'producao');
  PERFORM ci.exige(NOT r.reservado AND r.bloqueado_ate > now(), 'dois cliques juntos: só o primeiro consulta');
  SELECT * INTO r FROM nfe_dist_reservar(tb, cnpj, 'producao');
  PERFORM ci.exige(r.reservado, 'outra conta não é afetada');
  PERFORM nfe_dist_encerrar(ta, cnpj, 'producao', NULL, 'ok');
  SELECT * INTO r FROM nfe_dist_reservar(ta, cnpj, 'producao');
  PERFORM ci.exige(r.reservado, 'encerrada sem bloqueio, consulta de novo');

  -- cancelamento antes da nota, resumo, completa e repetição
  d := jsonb_build_array(
    jsonb_build_object('nsu', '000000000000001', 'tipo', 'cancelamento', 'chave', ch2),
    jsonb_build_object('nsu', '000000000000002', 'tipo', 'resumo', 'chave', ch, 'emitente', 'F', 'emitenteCnpj', '1', 'emissao', '2026-12-28T10:00:00-03:00', 'valor', 980),
    jsonb_build_object('nsu', '000000000000003', 'tipo', 'completa', 'chave', ch, 'emitente', 'F SA', 'emitenteCnpj', '1', 'emissao', '2026-12-28T10:00:00-03:00', 'valor', 980, 'xml', '<nfeProc/>'),
    jsonb_build_object('nsu', '000000000000004', 'tipo', 'resumo', 'chave', ch2, 'emitente', 'G', 'valor', 5));
  PERFORM nfe_dist_gravar(ta, cnpj, 'producao', d, '000000000000004', '000000000000004');
  PERFORM nfe_dist_gravar(ta, cnpj, 'producao', d, '000000000000002', '000000000000004');
  PERFORM ci.exige((SELECT count(*) = 2 FROM nfe_dist_documentos WHERE tenant_id = ta), 'sem duplicar');
  PERFORM ci.exige((SELECT tipo = 'completa' AND xml = '<nfeProc/>' AND emitente = 'F SA' AND NOT cancelada FROM nfe_dist_documentos WHERE tenant_id = ta AND chave_acesso = ch), 'resumo depois não rebaixa a completa');
  PERFORM ci.exige((SELECT tipo = 'resumo' AND cancelada AND emitente = 'G' FROM nfe_dist_documentos WHERE tenant_id = ta AND chave_acesso = ch2), 'cancelamento antes da nota: ela entra cancelada');
  PERFORM nfe_dist_gravar(ta, cnpj, 'producao', jsonb_build_array(jsonb_build_object('nsu', '000000000000005', 'tipo', 'cancelamento', 'chave', ch)), '000000000000005', '000000000000005');
  PERFORM ci.exige((SELECT tipo = 'completa' AND cancelada AND xml IS NOT NULL FROM nfe_dist_documentos WHERE tenant_id = ta AND chave_acesso = ch), 'cancelamento depois marca sem apagar');
  PERFORM nfe_dist_gravar(ta, cnpj, 'producao', '[]', '000000000000001', '000000000000005');
  PERFORM ci.exige((SELECT ult_nsu = '000000000000005' FROM nfe_dist_estado WHERE tenant_id = ta), 'o NSU nunca volta');
  PERFORM ci.exige((SELECT count(*) = 0 FROM nfe_dist_documentos WHERE tenant_id = tb), 'outra conta isolada');
  -- resumo que já chega cancelado, e recusa 656 lembrada até o próximo lote gravado
  PERFORM nfe_dist_gravar(ta, cnpj, 'producao', jsonb_build_array(jsonb_build_object('nsu', '000000000000006', 'tipo', 'resumo', 'chave', repeat('7', 44), 'cancelada', true)), '000000000000006', '000000000000006');
  PERFORM ci.exige((SELECT cancelada FROM nfe_dist_documentos WHERE tenant_id = ta AND chave_acesso = repeat('7', 44)), 'resumo cancelado entra cancelado');
  PERFORM nfe_dist_encerrar(ta, cnpj, 'producao', NULL, 'recusou', '000000000000006');
  PERFORM nfe_dist_encerrar(ta, cnpj, 'producao', NULL, 'falhou', NULL);
  SELECT * INTO r FROM nfe_dist_reservar(ta, cnpj, 'producao');
  PERFORM ci.exige(r.nsu_recusado = '000000000000006', 'a recusa sobrevive a uma falha');
  PERFORM nfe_dist_gravar(ta, cnpj, 'producao', '[]', '000000000000006', '000000000000006');
  PERFORM ci.exige((SELECT nsu_recusado IS NULL FROM nfe_dist_estado WHERE tenant_id = ta), 'lote gravado esquece a recusa');
  -- consulta pela chave: não mexe na numeração nem na espera, e tem limite de 20 por hora
  PERFORM ci.deve_falhar(adm, format($c$SELECT nfe_dist_reservar_chave(%L, %L, 'producao')$c$, ta, cnpj), 'reserva por chave por usuário');
  PERFORM nfe_dist_encerrar(ta, cnpj, 'producao', now() + interval '1 hour', 'sem novos');
  PERFORM nfe_dist_gravar(ta, cnpj, 'producao', jsonb_build_array(jsonb_build_object('nsu', '', 'tipo', 'resumo', 'chave', repeat('8', 44))), NULL, NULL);
  PERFORM ci.exige((SELECT count(*) = 1 FROM nfe_dist_documentos WHERE tenant_id = ta AND chave_acesso = repeat('8', 44)), 'nota pela chave gravada');
  PERFORM ci.exige((SELECT ult_nsu = '000000000000006' AND bloqueado_ate > now() + interval '30 minutes' FROM nfe_dist_estado WHERE tenant_id = ta), 'pela chave não mexe na numeração nem encurta a espera');
  FOR i IN 1..20 LOOP
    PERFORM ci.exige(nfe_dist_reservar_chave(ta, cnpj, 'producao'), 'até 20 por hora');
  END LOOP;
  PERFORM ci.exige(NOT nfe_dist_reservar_chave(ta, cnpj, 'producao'), 'a 21ª é recusada');
  UPDATE nfe_dist_estado SET chave_janela = now() - interval '61 minutes' WHERE tenant_id = ta;
  PERFORM ci.exige(nfe_dist_reservar_chave(ta, cnpj, 'producao'), 'depois de 1 hora volta');
  PERFORM ci.exige(nfe_dist_reservar_chave(tb, cnpj, 'homologacao'), 'primeira consulta cria o estado');
  -- 656 numa consulta pela chave: espera de 1 hora nas duas buscas, sem mexer na numeração
  PERFORM ci.deve_falhar(adm, format($c$SELECT nfe_dist_pausar(%L, %L, 'producao')$c$, ta, cnpj), 'pausa por usuário');
  UPDATE nfe_dist_estado SET chave_janela = NULL, bloqueado_ate = NULL WHERE tenant_id = ta;
  PERFORM nfe_dist_pausar(ta, cnpj, 'producao');
  PERFORM ci.exige(NOT nfe_dist_reservar_chave(ta, cnpj, 'producao'), '656 para a consulta por chave');
  PERFORM ci.exige((SELECT bloqueado_ate > now() + interval '59 minutes' AND ult_nsu = '000000000000006' FROM nfe_dist_estado WHERE tenant_id = ta), '656 espera 1 hora sem mexer na numeração');
  RAISE NOTICE 'distribuicao: tudo ok';
END $$;
ROLLBACK;
