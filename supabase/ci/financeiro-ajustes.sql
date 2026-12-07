-- Estorno de baixa e escrita direta no financeiro: baixa só por função, estorno com motivo e papel,
-- efeito inverso no título, no caixa e no banco, uma vez só, isolamento entre empresas.
-- Desfaz tudo com ROLLBACK.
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
CREATE FUNCTION ci.contar_como(uid uuid, cmd text) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint;
BEGIN
  PERFORM ci.entrar(uid);
  EXECUTE cmd INTO n;
  PERFORM ci.sair();
  RETURN n;
END $$;
CREATE FUNCTION ci.exige(condicao boolean, descricao text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF condicao IS NOT TRUE THEN RAISE EXCEPTION 'FALHA: %', descricao; END IF;
  RAISE NOTICE 'ok: %', descricao;
END $$;

DO $$
DECLARE
 ta uuid:=gen_random_uuid(); tb uuid:=gen_random_uuid(); fin uuid:=gen_random_uuid(); vend uuid:=gen_random_uuid(); outro uuid:=gen_random_uuid();
 banco uuid; padrao uuid; banco_b uuid; cx uuid; cp uuid; cr uuid; parcial uuid; baixa uuid; est uuid; linha uuid; linha_r uuid; mov uuid; chave uuid:=gen_random_uuid(); id2 uuid;
BEGIN
 INSERT INTO tenants(id,nome) VALUES(ta,'Teste ajustes A'),(tb,'Teste ajustes B');
 INSERT INTO empresas(tenant_id,razao_social,ramo_atividade) VALUES(ta,'Teste ajustes A','comercio'),(tb,'Teste ajustes B','comercio');
 INSERT INTO auth.users(id,email) VALUES(fin,'ajustes-fin@ci.test'),(vend,'ajustes-vend@ci.test'),(outro,'ajustes-outro@ci.test');
 UPDATE profiles SET tenant_id=ta WHERE id IN(fin,vend); UPDATE profiles SET tenant_id=tb WHERE id=outro;
 INSERT INTO user_roles(user_id,tenant_id,role) VALUES(fin,ta,'financeiro'),(vend,ta,'vendedor'),(outro,tb,'financeiro');
 INSERT INTO contas_bancarias(tenant_id,apelido,padrao) VALUES(ta,'Padrão',true) RETURNING id INTO padrao;
 INSERT INTO contas_bancarias(tenant_id,apelido) VALUES(ta,'Escolhida') RETURNING id INTO banco;
 INSERT INTO contas_bancarias(tenant_id,apelido) VALUES(tb,'Outra empresa') RETURNING id INTO banco_b;
 INSERT INTO caixas(tenant_id,aberto_por) VALUES(ta,fin) RETURNING id INTO cx;
 PERFORM ci.entrar(fin);
 cp:=(conta_pagar_parcelar('Pagar ajustado',100,1,current_date,'boleto'))[1];
 cr:=(conta_receber_parcelar('Receber extrato',200,1,current_date,'boleto'))[1];
 parcial:=(conta_pagar_parcelar('Parcial',100,1,current_date,'boleto'))[1];
 baixa:=baixar_conta_ajustada('pagar',cp,95,'boleto',chave,100,2,3,10,banco,current_date);
 id2:=baixar_conta_ajustada('pagar',cp,95,'boleto',chave,100,2,3,10,banco,current_date);
 PERFORM ci.sair();
 PERFORM ci.exige(baixa=id2,'reenvio usa a mesma baixa');
 PERFORM ci.exige((SELECT count(*)=1 FROM financeiro_baixas WHERE chave_operacao=chave),'reenvio não duplica');
 PERFORM ci.exige((SELECT valor=100 AND juros=2 AND multa=3 AND desconto=10 AND valor_liquido=95 FROM financeiro_baixas WHERE id=baixa),'principal 100 e líquido 95 separados');
 PERFORM ci.exige((SELECT valor_pago=100 AND situacao='pago' FROM contas_pagar WHERE id=cp),'encargos não mudam principal quitado');
 PERFORM ci.exige((SELECT conta_id=banco AND valor=95 FROM banco_movimentos WHERE origem_id=baixa),'movimento líquido 95 na conta escolhida, não na padrão');
 PERFORM ci.deve_falhar(fin,format($c$SELECT baixar_conta_ajustada('pagar',%L,96,'boleto',%L,100,3,3,10,%L,current_date)$c$,cp,chave,banco),'chave com dados diferentes');
 PERFORM ci.deve_falhar(vend,format($c$SELECT baixar_conta_ajustada('pagar',%L,100,'boleto',gen_random_uuid(),100,0,0,0,%L)$c$,parcial,banco),'vendedor baixa');
 PERFORM ci.deve_falhar(outro,format($c$SELECT baixar_conta_ajustada('pagar',%L,100,'boleto',gen_random_uuid(),100,0,0,0,%L)$c$,parcial,banco_b),'outra empresa baixa título');
 PERFORM ci.deve_falhar(fin,format($c$SELECT baixar_conta_ajustada('pagar',%L,100,'boleto',gen_random_uuid(),100,0,0,0,%L)$c$,parcial,banco_b),'conta bancária de outra empresa');
 PERFORM ci.deve_falhar(fin,format($c$SELECT baixar_conta_ajustada('pagar',%L,100,'boleto',gen_random_uuid(),100,0,0,0)$c$,parcial),'banco obrigatório');
 PERFORM ci.deve_falhar(fin,format($c$SELECT baixar_conta_ajustada('pagar',%L,101,'boleto',gen_random_uuid(),101,0,0,0,%L)$c$,parcial,banco),'principal acima do saldo');
 PERFORM ci.deve_falhar(fin,format($c$SELECT baixar_conta_ajustada('pagar',%L,100,'boleto',gen_random_uuid(),100,0,0,0,%L,current_date,NULL,%L)$c$,parcial,banco,cx),'caixa e banco juntos');
 PERFORM ci.entrar(fin);
 id2:=baixar_conta_ajustada('pagar',parcial,55,'dinheiro',gen_random_uuid(),50,5,0,0,NULL,current_date,NULL,cx);
 est:=baixa_estornar(id2,'teste estorno caixa');
 PERFORM ci.sair();
 PERFORM ci.exige((SELECT valor_pago=0 AND situacao='aberto' FROM contas_pagar WHERE id=parcial),'estorno caixa reabre principal 50');
 PERFORM ci.exige((SELECT count(*)=1 FROM caixa_movimentos WHERE caixa_id=cx AND tipo='saida' AND valor=55),'caixa paga líquido 55');
 PERFORM ci.exige((SELECT count(*)=1 FROM caixa_movimentos WHERE caixa_id=cx AND tipo='entrada' AND valor=55),'caixa estorna líquido 55');
 PERFORM ci.entrar(fin); est:=baixa_estornar(baixa,'teste estorno banco'); PERFORM ci.sair();
 PERFORM ci.exige((SELECT valor=100 AND valor_liquido=95 FROM financeiro_baixas WHERE id=est),'estorno guarda principal e líquido');
 PERFORM ci.exige((SELECT conta_id=banco AND valor=95 AND tipo='entrada' FROM banco_movimentos WHERE origem_id=est),'estorno banco inverte líquido na mesma conta');
 INSERT INTO banco_extrato_linhas(tenant_id,conta_id,fitid,data,valor,descricao) VALUES(ta,banco,'ajustes-saida',current_date,-95,'Pagamento') RETURNING id INTO linha;
 INSERT INTO banco_extrato_linhas(tenant_id,conta_id,fitid,data,valor,descricao) VALUES(ta,banco,'ajustes-entrada',current_date,185,'Recebimento') RETURNING id INTO linha_r;
 PERFORM ci.deve_falhar(fin,format($c$SELECT banco_extrato_baixar(%L,%L,100,0,0,0)$c$,linha,cp),'líquido diferente do extrato');
 PERFORM ci.deve_falhar(fin,format($c$SELECT banco_extrato_baixar(%L,%L,100,2,3,10)$c$,linha,cr),'saída não baixa conta a receber');
 PERFORM ci.deve_falhar(outro,format($c$SELECT banco_extrato_baixar(%L,%L,100,2,3,10)$c$,linha,cp),'linha de outra empresa');
 PERFORM ci.entrar(fin);
 baixa:=banco_extrato_baixar(linha,cp,100,2,3,10,'boleto');
 id2:=banco_extrato_baixar(linha_r,cr,200,0,0,15,'pix');
 PERFORM ci.sair();
 PERFORM ci.exige((SELECT situacao='conciliada' FROM banco_extrato_linhas WHERE id=linha),'extrato saída conciliado');
 PERFORM ci.exige((SELECT b.conciliado AND b.valor=95 AND b.origem_id=baixa FROM banco_movimentos b JOIN banco_extrato_linhas l ON l.movimento_id=b.id WHERE l.id=linha),'baixa e conciliação ligadas em movimento único');
 PERFORM ci.exige((SELECT valor_recebido=200 AND situacao='pago' FROM contas_receber WHERE id=cr),'entrada quita principal 200 com desconto 15');
 PERFORM ci.exige((SELECT b.valor=185 AND b.conciliado FROM banco_movimentos b JOIN banco_extrato_linhas l ON l.movimento_id=b.id WHERE l.id=linha_r),'entrada líquida 185 conciliada');
 PERFORM ci.deve_falhar(fin,format($c$SELECT banco_extrato_baixar(%L,%L,100,2,3,10)$c$,linha,cp),'linha não pode ser baixada duas vezes');
END $$;
ROLLBACK;
