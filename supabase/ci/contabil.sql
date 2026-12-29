-- XML das notas de entrada: quem anexa, quem lê e o que é recusado (painel contábil).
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
  ta constant uuid := 'c7111111-1111-1111-1111-111111111111';
  tb constant uuid := 'c7222222-2222-2222-2222-222222222222';
  adm constant uuid := 'c7000000-0000-0000-0000-000000000001';
  est constant uuid := 'c7000000-0000-0000-0000-000000000002';
  est2 constant uuid := 'c7000000-0000-0000-0000-000000000003';
  cont constant uuid := 'c7000000-0000-0000-0000-000000000004';
  admb constant uuid := 'c7000000-0000-0000-0000-000000000005';
  ch1 constant text := repeat('1', 44);
  ch2 constant text := repeat('2', 44);
  ch3 constant text := repeat('3', 44);
  e1 uuid; e2 uuid; eb uuid; dep uuid; depb uuid; forn uuid; c1 uuid; c2 uuid; c3 uuid; csem uuid; cb uuid;
  xml1 text; xml2 text; xml3 text; lista text;
BEGIN
  INSERT INTO tenants (id, nome) VALUES (ta, 'Conta XA'), (tb, 'Conta XB');
  INSERT INTO empresas (tenant_id, razao_social, ramo_atividade, regime_tributario) VALUES (ta, 'X1 LTDA', 'comercio', 'simples_nacional') RETURNING id INTO e1;
  INSERT INTO empresas (tenant_id, razao_social, ramo_atividade, regime_tributario) VALUES (ta, 'X2 LTDA', 'comercio', 'simples_nacional') RETURNING id INTO e2;
  INSERT INTO empresas (tenant_id, razao_social, ramo_atividade, regime_tributario) VALUES (tb, 'XB LTDA', 'comercio', 'simples_nacional') RETURNING id INTO eb;
  INSERT INTO auth.users (id, email) VALUES (adm, 'a@x.ci'), (est, 'e@x.ci'), (est2, 'e2@x.ci'), (cont, 'c@x.ci'), (admb, 'b@x.ci');
  UPDATE profiles SET tenant_id = ta WHERE id IN (adm, est, est2, cont);
  UPDATE profiles SET tenant_id = tb WHERE id = admb;
  DELETE FROM user_roles WHERE user_id IN (adm, est, est2, cont, admb);
  INSERT INTO user_roles (user_id, tenant_id, role) VALUES
    (adm, ta, 'administrador'), (est, ta, 'estoquista'), (est2, ta, 'estoquista'), (admb, tb, 'administrador');
  INSERT INTO depositos (tenant_id, nome) VALUES (ta, 'D') RETURNING id INTO dep;
  INSERT INTO depositos (tenant_id, nome) VALUES (tb, 'DB') RETURNING id INTO depb;
  INSERT INTO fornecedores (tenant_id, razao_social, cnpj) VALUES (ta, 'Fornecedor SA', '11222333000181') RETURNING id INTO forn;
  INSERT INTO compras (tenant_id, empresa_id, deposito_id, fornecedor_id, origem, nfe_chave, nfe_numero, nfe_emissao, solicitante_id)
    VALUES (ta, e1, dep, forn, 'xml_nfe', ch1, '10', '2026-12-31', est) RETURNING id INTO c1;
  INSERT INTO compras (tenant_id, empresa_id, deposito_id, origem, nfe_chave, nfe_numero, nfe_emissao)
    VALUES (ta, e2, dep, 'xml_nfe', ch2, '11', '2026-12-05') RETURNING id INTO c2;
  INSERT INTO compras (tenant_id, empresa_id, deposito_id, origem) VALUES (ta, e1, dep, 'manual') RETURNING id INTO c3;
  INSERT INTO compras (tenant_id, deposito_id, origem, nfe_chave, nfe_numero, nfe_emissao)
    VALUES (ta, dep, 'xml_nfe', ch3, '12', '2026-12-06') RETURNING id INTO csem;
  INSERT INTO compras (tenant_id, empresa_id, deposito_id, origem, nfe_chave, nfe_emissao)
    VALUES (tb, eb, depb, 'xml_nfe', ch1, '2026-12-05') RETURNING id INTO cb;
  xml1 := format('<nfeProc><NFe><infNFe Id="NFe%s" versao="4.00">%s</infNFe></NFe><protNFe><infProt><nProt>135000000000001</nProt></infProt></protNFe></nfeProc>', ch1, repeat('x', 100));
  xml2 := replace(xml1, ch1, ch2);
  xml3 := replace(xml1, ch1, ch3);

  -- antes do anexo: aparece na lista, sem XML
  PERFORM ci.exige((SELECT (linha->>'tem_xml')::boolean = false AND linha->>'documento' = '11222333000181'
                      FROM ci.como_linhas(adm, format($c$SELECT * FROM contabil_entradas(%L, '2026-12') WHERE chave = %L$c$, e1, ch1))), 'entrada sem XML aparece marcada');
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12')$c$, e1)) = 2, 'empresa vê a sua entrada e a sem empresa; compra manual fica fora');
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12') WHERE sem_empresa$c$, e1)) = 1, 'a compra sem empresa vem marcada');
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_entradas(%L, '2027-01')$c$, e1)) = 0, 'outro mês não traz');

  -- recusas
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, xml2), 'outra nota', 'XML de outra chave');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, replace(xml1, '<nProt>135000000000001</nProt>', '')), 'protocolo', 'XML sem protocolo');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, xml1 || repeat('y', 5000001)), '5 MB', 'XML grande demais');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c3, xml1), 'sem chave', 'compra sem chave');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, xml1 || U&'\FFFD'), 'UTF-8', 'arquivo com caractere perdido');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, cb, xml1), 'Compra não encontrada', 'compra de outra conta');
  PERFORM ci.deve_falhar_msg(est2, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, xml1), 'administrador ou gestor', 'estoquista que não importou');

  -- quem importou anexa uma vez; só a gestão substitui
  PERFORM ci.rodar(est, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, xml1));
  PERFORM ci.deve_falhar_msg(est, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, xml1), 'administrador ou gestor', 'importador não substitui');
  PERFORM ci.rodar(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, xml1));
  PERFORM ci.rodar(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c2, xml2));
  PERFORM ci.rodar(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, csem, xml3));
  PERFORM ci.exige((ci.como(adm, format($c$SELECT to_jsonb(contabil_entrada_xml(%L))$c$, c1)) #>> '{}') = xml1, 'o XML volta byte a byte');
  PERFORM ci.deve_falhar(adm, 'SELECT count(*) FROM compra_xml', 'leitura direta da tabela');
  PERFORM ci.deve_falhar_msg(admb, format($c$SELECT contabil_entrada_xml(%L)$c$, c1), 'não disponível', 'outra conta não lê');
  PERFORM ci.deve_falhar_msg(est, format($c$SELECT contabil_entrada_xml(%L)$c$, c1), 'administrador ou gestor', 'estoquista não usa o painel');

  -- gestor preso a uma empresa não alcança a compra sem empresa (só quem vê a conta toda)
  UPDATE profiles SET empresa_id = e1 WHERE id = adm;
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12')$c$, e1)) = 1, 'preso a uma empresa: sem as compras sem empresa');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT contabil_entrada_xml(%L)$c$, csem), 'não disponível', 'preso a uma empresa lê compra sem empresa');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, csem, xml3), 'Compra não encontrada', 'preso a uma empresa anexa em compra sem empresa');
  -- mas quem importou a própria nota guarda o XML, mesmo preso e com a compra sem empresa
  DELETE FROM compra_xml WHERE compra_id = csem;
  UPDATE compras SET solicitante_id = adm WHERE id = csem;
  PERFORM ci.rodar(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, csem, xml3));
  UPDATE profiles SET empresa_id = NULL WHERE id = adm;

  -- contador: só a própria empresa, sem anexar; o parâmetro não muda a empresa
  PERFORM ci.rodar(adm, format($c$SELECT public.contador_conceder(%L, %L)$c$, cont, e1));
  PERFORM ci.exige(ci.contar(cont, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12')$c$, e2)) = 1, 'contador só vê a própria empresa, mesmo pedindo outra');
  PERFORM ci.exige(ci.contar(cont, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12') WHERE chave = %L$c$, e1, ch1)) = 1, 'contador vê a entrada da empresa dele');
  PERFORM ci.exige((ci.como(cont, format($c$SELECT to_jsonb(contabil_entrada_xml(%L))$c$, c1)) #>> '{}') = xml1, 'contador lê o XML da empresa dele');
  PERFORM ci.deve_falhar_msg(cont, format($c$SELECT contabil_entrada_xml(%L)$c$, c2), 'não disponível', 'contador não lê outra empresa');
  PERFORM ci.deve_falhar_msg(cont, format($c$SELECT contabil_entrada_xml(%L)$c$, csem), 'não disponível', 'contador não lê compra sem empresa');
  PERFORM ci.deve_falhar(cont, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, xml1), 'contador anexa');
  PERFORM ci.rodar(adm, format($c$SELECT public.contador_revogar(%L)$c$, cont));
  PERFORM ci.deve_falhar(cont, format($c$SELECT contabil_entrada_xml(%L)$c$, c1), 'contador revogado lê');
  RAISE NOTICE 'contabil: tudo ok';
END $$;

-- conta com uma só empresa: a compra sem empresa (depósito sem filial) é dela, para o contador e para quem é preso a ela
DO $$
DECLARE
  tc constant uuid := 'c7333333-3333-3333-3333-333333333333';
  adm constant uuid := 'c7000000-0000-0000-0000-000000000011';
  ges constant uuid := 'c7000000-0000-0000-0000-000000000012';
  cont constant uuid := 'c7000000-0000-0000-0000-000000000013';
  ch constant text := repeat('4', 44);
  e uuid; dep uuid; c uuid; xml text;
BEGIN
  INSERT INTO tenants (id, nome) VALUES (tc, 'Conta XC');
  INSERT INTO empresas (tenant_id, razao_social, ramo_atividade, regime_tributario) VALUES (tc, 'Unica LTDA', 'comercio', 'simples_nacional') RETURNING id INTO e;
  INSERT INTO auth.users (id, email) VALUES (adm, 'a@u.ci'), (ges, 'g@u.ci'), (cont, 'c@u.ci');
  UPDATE profiles SET tenant_id = tc WHERE id IN (adm, ges, cont);
  DELETE FROM user_roles WHERE user_id IN (adm, ges, cont);
  INSERT INTO user_roles (user_id, tenant_id, role) VALUES (adm, tc, 'administrador'), (ges, tc, 'gestor');
  UPDATE profiles SET empresa_id = e WHERE id = ges;
  INSERT INTO depositos (tenant_id, nome) VALUES (tc, 'D') RETURNING id INTO dep;
  INSERT INTO compras (tenant_id, deposito_id, origem, nfe_chave, nfe_numero, nfe_emissao)
    VALUES (tc, dep, 'xml_nfe', ch, '1', '2026-12-10') RETURNING id INTO c;
  xml := format('<nfeProc><NFe><infNFe Id="NFe%s" versao="4.00">%s</infNFe></NFe><protNFe><infProt><nProt>135000000000001</nProt></infProt></protNFe></nfeProc>', ch, repeat('x', 100));
  PERFORM ci.rodar(ges, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c, xml));
  PERFORM ci.exige(ci.contar(ges, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12')$c$, e)) = 1, 'uma empresa: o gestor preso a ela vê a compra');
  PERFORM ci.rodar(adm, format($c$SELECT public.contador_conceder(%L, %L)$c$, cont, e));
  PERFORM ci.exige(ci.contar(cont, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12') WHERE NOT sem_empresa$c$, e)) = 1, 'uma empresa: o contador vê a compra, sem marca');
  PERFORM ci.exige((ci.como(cont, format($c$SELECT to_jsonb(contabil_entrada_xml(%L))$c$, c)) #>> '{}') = xml, 'uma empresa: o contador lê o XML');
  PERFORM ci.deve_falhar(cont, $c$SELECT public._contabil_empresa_unica()$c$, 'auxiliar chamável direto');
  -- segunda empresa cadastrada depois: a nota deixa de ter dono certo e o contador perde na hora
  INSERT INTO empresas (tenant_id, razao_social, ramo_atividade, regime_tributario, ativo) VALUES (tc, 'Outra LTDA', 'comercio', 'simples_nacional', false);
  PERFORM ci.exige(ci.contar(cont, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12')$c$, e)) = 0, 'duas empresas: o contador não vê a compra sem empresa');
  PERFORM ci.deve_falhar_msg(cont, format($c$SELECT contabil_entrada_xml(%L)$c$, c), 'não disponível', 'duas empresas: o contador não lê');
  RAISE NOTICE 'contabil uma empresa: tudo ok';
END $$;
-- notas que vieram direto da Sefaz: XML nas compras e notas sem entrada
DO $$
DECLARE
  td constant uuid := 'c7444444-4444-4444-4444-444444444444';
  te constant uuid := 'c7555555-5555-5555-5555-555555555555';
  adm constant uuid := 'c7000000-0000-0000-0000-000000000021';
  est constant uuid := 'c7000000-0000-0000-0000-000000000022';
  cont constant uuid := 'c7000000-0000-0000-0000-000000000023';
  adme constant uuid := 'c7000000-0000-0000-0000-000000000024';
  cnpj1 constant text := '12345678000195';
  cnpj2 constant text := '98765432000110';
  pre constant text := '3526121122233300018155';
  chc constant text := pre || '001' || '000000123' || '1000000010';  -- compra com XML só na Sefaz
  chh constant text := pre || '001' || '000000124' || '1000000010';  -- compra; documento de homologação
  chs constant text := pre || '002' || '000000125' || '1000000010';  -- sem compra, completa
  chr constant text := pre || '001' || '000000126' || '1000000010';  -- sem compra, resumo cancelado
  chx constant text := pre || '001' || '000000127' || '1000000010';  -- só o cancelamento
  chn constant text := pre || '001' || '000000128' || '1000000010';  -- compra sem empresa
  chd constant text := pre || '001' || '000000129' || '1000000010';  -- compra sem data de emissão
  e1 uuid; e2 uuid; dep uuid; c1 uuid; c2 uuid; cd uuid; xml text; manual text;
BEGIN
  INSERT INTO tenants (id, nome) VALUES (td, 'Conta XD'), (te, 'Conta XE');
  INSERT INTO empresas (tenant_id, razao_social, cnpj, ramo_atividade, regime_tributario) VALUES (td, 'D1', '12.345.678/0001-95', 'comercio', 'simples_nacional') RETURNING id INTO e1;
  INSERT INTO empresas (tenant_id, razao_social, cnpj, ramo_atividade, regime_tributario) VALUES (td, 'D2', cnpj2, 'comercio', 'simples_nacional') RETURNING id INTO e2;
  INSERT INTO auth.users (id, email) VALUES (adm, 'a@d.ci'), (est, 'e@d.ci'), (cont, 'c@d.ci'), (adme, 'a@e.ci');
  UPDATE profiles SET tenant_id = td WHERE id IN (adm, est, cont);
  UPDATE profiles SET tenant_id = te WHERE id = adme;
  DELETE FROM user_roles WHERE user_id IN (adm, est, cont, adme);
  INSERT INTO user_roles (user_id, tenant_id, role) VALUES (adm, td, 'administrador'), (est, td, 'estoquista'), (adme, te, 'administrador');
  INSERT INTO depositos (tenant_id, nome) VALUES (td, 'D') RETURNING id INTO dep;
  INSERT INTO compras (tenant_id, empresa_id, deposito_id, origem, nfe_chave, nfe_numero, nfe_emissao)
    VALUES (td, e1, dep, 'xml_nfe', chc, '123', '2026-12-10') RETURNING id INTO c1;
  INSERT INTO compras (tenant_id, empresa_id, deposito_id, origem, nfe_chave, nfe_numero, nfe_emissao)
    VALUES (td, e1, dep, 'xml_nfe', chh, '124', '2026-12-11') RETURNING id INTO c2;
  INSERT INTO compras (tenant_id, deposito_id, origem, nfe_chave, nfe_numero, nfe_emissao)
    VALUES (td, dep, 'xml_nfe', chn, '128', '2026-12-12');
  INSERT INTO compras (tenant_id, empresa_id, deposito_id, origem, nfe_chave, nfe_numero, created_at)
    VALUES (td, e1, dep, 'xml_nfe', chd, '129', '2027-01-05T12:00:00-03:00') RETURNING id INTO cd;
  xml := '<nfeProc>' || repeat('s', 120) || '</nfeProc>';
  INSERT INTO nfe_dist_documentos (tenant_id, cnpj, ambiente, chave_acesso, nsu, tipo, emitente, emitente_cnpj, emissao, valor, xml, cancelada) VALUES
    (td, cnpj1, 'producao', chc, '1', 'completa', 'Forn', '11222333000181', '2026-12-10T10:00-03:00', 10, xml, false),
    (td, cnpj1, 'homologacao', chh, '2', 'completa', 'Forn', '11222333000181', '2026-12-11T10:00-03:00', 10, xml, false),
    (td, cnpj1, 'producao', chs, '3', 'completa', 'Forn Sem', '11222333000181', '2026-12-31T23:30-03:00', 25.5, xml, false),
    (td, cnpj1, 'producao', chr, '4', 'resumo', 'Forn Res', '11222333000181', '2026-12-03T10:00-03:00', 7, NULL, true),
    (td, cnpj1, 'producao', chx, '5', 'cancelamento', NULL, NULL, NULL, NULL, NULL, true),
    (td, cnpj1, 'producao', chn, '6', 'completa', 'Forn', '11222333000181', '2026-12-12T10:00-03:00', 9, xml, false),
    (td, cnpj1, 'producao', chd, '7', 'completa', 'Forn', '11222333000181', '2026-12-20T10:00-03:00', 9, xml, false);

  -- compras usam o XML da Sefaz
  PERFORM ci.exige((SELECT (linha->>'tem_xml')::boolean FROM ci.como_linhas(adm, format($c$SELECT * FROM contabil_entradas(%L, '2026-12') WHERE chave = %L$c$, e1, chc))), 'compra com XML só na Sefaz tem XML');
  PERFORM ci.exige((ci.como(adm, format($c$SELECT to_jsonb(contabil_entrada_xml(%L))$c$, c1)) #>> '{}') = xml, 'e o XML é o da Sefaz');
  PERFORM ci.exige(NOT (SELECT (linha->>'tem_xml')::boolean FROM ci.como_linhas(adm, format($c$SELECT * FROM contabil_entradas(%L, '2026-12') WHERE chave = %L$c$, e1, chh))), 'homologação não vale para compra');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT contabil_entrada_xml(%L)$c$, c2), 'não disponível', 'XML de homologação na compra');
  manual := format('<nfeProc><NFe><infNFe Id="NFe%s">%s</infNFe></NFe><nProt>1</nProt></nfeProc>', chc, repeat('m', 120));
  PERFORM ci.rodar(adm, format($c$SELECT compra_xml_anexar(%L, %L)$c$, c1, manual));
  PERFORM ci.exige((ci.como(adm, format($c$SELECT to_jsonb(contabil_entrada_xml(%L))$c$, c1)) #>> '{}') = manual, 'o anexado à mão vence');
  -- sem data de emissão: cai no mês da Sefaz, uma vez só
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_entradas(%L, '2026-12') WHERE id = %L$c$, e1, cd)) = 1, 'compra sem data cai no mês da emissão');
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_entradas(%L, '2027-01') WHERE id = %L$c$, e1, cd)) = 0, 'e não no mês do lançamento');

  -- sem entrada
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12')$c$, e1)) = 3, 'completa, resumo cancelado e a de homologação; nada de compra nem de só-cancelamento');
  PERFORM ci.exige((SELECT linha->>'numero' = '125' AND linha->>'serie' = '2' AND linha->>'data' = '2026-12-31' AND (linha->>'tem_xml')::boolean
                      AND linha->>'situacao' = 'autorizada' AND linha->>'parte' = 'Forn Sem' AND (linha->>'valor')::numeric = 25.5
                      FROM ci.como_linhas(adm, format($c$SELECT * FROM contabil_sem_entrada(%L, '2026-12') WHERE chave = %L$c$, e1, chs))), 'número, série, data de Brasília e valor');
  PERFORM ci.exige((SELECT linha->>'situacao' = 'cancelada' AND NOT (linha->>'tem_xml')::boolean
                      FROM ci.como_linhas(adm, format($c$SELECT * FROM contabil_sem_entrada(%L, '2026-12') WHERE chave = %L$c$, e1, chr))), 'resumo cancelado aparece cancelado e sem XML');
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12') WHERE ambiente = 'homologacao' AND chave = %L$c$, e1, chh)) = 1, 'homologação vem identificada');
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12')$c$, e2)) = 0, 'outra empresa da conta não vê');
  PERFORM ci.exige(ci.contar(adme, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12')$c$, e1)) = 0, 'outra conta não vê');
  PERFORM ci.exige((ci.como(adm, format($c$SELECT to_jsonb(contabil_sem_entrada_xml(%L, %L, 'producao'))$c$, e1, chs)) #>> '{}') = xml, 'baixa o XML sem entrada');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT contabil_sem_entrada_xml(%L, %L, 'producao')$c$, e2, chs), 'não disponível', 'chave de outra empresa');
  PERFORM ci.deve_falhar_msg(adme, format($c$SELECT contabil_sem_entrada_xml(%L, %L, 'producao')$c$, e1, chs), 'não disponível', 'chave de outra conta');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT contabil_sem_entrada_xml(%L, %L, 'producao')$c$, e1, chr), 'não disponível', 'resumo não tem XML');
  PERFORM ci.deve_falhar_msg(est, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12')$c$, e1), 'administrador ou gestor', 'estoquista lista sem entrada');
  PERFORM ci.deve_falhar_msg(est, format($c$SELECT contabil_sem_entrada_xml(%L, %L, 'producao')$c$, e1, chs), 'administrador ou gestor', 'estoquista baixa sem entrada');
  PERFORM ci.deve_falhar(adm, 'SELECT count(*) FROM nfe_dist_documentos', 'leitura direta dos documentos');

  -- contador: a própria empresa; a compra sem empresa não é dele, então a nota aparece como sem entrada
  PERFORM ci.rodar(adm, format($c$SELECT public.contador_conceder(%L, %L)$c$, cont, e1));
  PERFORM ci.exige(ci.contar(cont, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12')$c$, e2)) = 4, 'contador vê a sua, mesmo pedindo outra, incluindo a da compra sem empresa');
  PERFORM ci.exige(ci.contar(cont, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12') WHERE chave = %L$c$, e1, chn)) = 1, 'compra sem empresa: o contador ainda vê a nota');
  PERFORM ci.exige((ci.como(cont, format($c$SELECT to_jsonb(contabil_sem_entrada_xml(%L, %L, 'producao'))$c$, e2, chs)) #>> '{}') = xml, 'contador baixa o XML da empresa dele');
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12') WHERE chave = %L$c$, e1, chn)) = 0, 'a gestão sem empresa fixa não a vê duas vezes');
  PERFORM ci.rodar(adm, format($c$SELECT public.contador_revogar(%L)$c$, cont));
  PERFORM ci.deve_falhar(cont, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12')$c$, e1), 'contador revogado lista');

  -- preso a uma empresa: compra forjada com a chave de outra empresa não entrega o XML dela
  INSERT INTO nfe_dist_documentos (tenant_id, cnpj, ambiente, chave_acesso, nsu, tipo, emissao, valor, xml)
    VALUES (td, cnpj2, 'producao', pre || '001000000130' || '1000000010', '8', 'completa', '2026-12-15T10:00-03:00', 1, xml);
  INSERT INTO compras (tenant_id, empresa_id, deposito_id, origem, nfe_chave, nfe_numero, nfe_emissao)
    VALUES (td, e1, dep, 'xml_nfe', pre || '001000000130' || '1000000010', '130', '2026-12-15') RETURNING id INTO c2;
  PERFORM ci.exige((ci.como(adm, format($c$SELECT to_jsonb(contabil_entrada_xml(%L))$c$, c2)) #>> '{}') = xml, 'gestão sem empresa fixa acha o XML mesmo com a compra na empresa errada');
  UPDATE profiles SET empresa_id = e1 WHERE id = adm;
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT contabil_entrada_xml(%L)$c$, c2), 'não disponível', 'preso a uma empresa lê XML de outra pela compra');
  PERFORM ci.exige(NOT (SELECT (linha->>'tem_xml')::boolean FROM ci.como_linhas(adm, format($c$SELECT * FROM contabil_entradas(%L, '2026-12') WHERE id = %L$c$, e1, c2))), 'e a lista não promete o XML');
  PERFORM ci.exige((ci.como(adm, format($c$SELECT to_jsonb(contabil_entrada_xml(%L))$c$, cd)) #>> '{}') = xml, 'preso a uma empresa lê o XML do CNPJ dela');
  PERFORM ci.deve_falhar_msg(adm, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12')$c$, e2), 'Empresa não encontrada', 'preso a uma empresa lista outra');
  PERFORM ci.exige(ci.contar(adm, format($c$SELECT count(*) FROM contabil_sem_entrada(%L, '2026-12') WHERE chave = %L$c$, e1, chn)) = 1, 'preso a uma empresa vê a da compra sem empresa como sem entrada');
  UPDATE profiles SET empresa_id = NULL WHERE id = adm;
  PERFORM ci.exige(to_regclass('public.nfe_dist_documentos_chave_idx') IS NOT NULL, 'índice da busca por chave');

  -- cancelamento do fornecedor marca também a compra
  UPDATE nfe_dist_documentos SET cancelada = true WHERE tenant_id = td AND chave_acesso = chc;
  PERFORM ci.exige((SELECT linha->>'situacao' = 'cancelada' FROM ci.como_linhas(adm, format($c$SELECT * FROM contabil_entradas(%L, '2026-12') WHERE chave = %L$c$, e1, chc))), 'nota cancelada pelo fornecedor aparece na compra');
  RAISE NOTICE 'contabil sefaz: tudo ok';
END $$;
ROLLBACK;
