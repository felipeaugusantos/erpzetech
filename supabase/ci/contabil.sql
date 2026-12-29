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
ROLLBACK;
