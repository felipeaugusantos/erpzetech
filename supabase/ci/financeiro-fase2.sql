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
DECLARE ta uuid:=gen_random_uuid(); tb uuid:=gen_random_uuid(); fin uuid:=gen_random_uuid(); vend uuid:=gen_random_uuid(); outro uuid:=gen_random_uuid(); cp uuid; cp2 uuid; cr uuid; banco uuid; lote uuid:=gen_random_uuid(); ids uuid[]; ids2 uuid[]; r uuid; rr uuid; payload jsonb; filial_a uuid; filial_b uuid; titulo_filial uuid; primeiro date:=(date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')+interval '1 month - 1 day')::date;
BEGIN
 INSERT INTO tenants(id,nome) VALUES(ta,'Fase2 teste A'),(tb,'Fase2 teste B');
 INSERT INTO empresas(tenant_id,razao_social,ramo_atividade) VALUES(ta,'Fase2 A','comercio'),(tb,'Fase2 B','comercio');
 INSERT INTO auth.users(id,email) VALUES(fin,'fase2-fin@ci.test'),(vend,'fase2-vend@ci.test'),(outro,'fase2-outro@ci.test');
 UPDATE profiles SET tenant_id=ta WHERE id IN(fin,vend); UPDATE profiles SET tenant_id=tb WHERE id=outro;
 INSERT INTO user_roles(user_id,tenant_id,role) VALUES(fin,ta,'financeiro'),(vend,ta,'vendedor'),(outro,tb,'financeiro');
 INSERT INTO contas_bancarias(tenant_id,apelido) VALUES(ta,'Banco lote') RETURNING id INTO banco;
 PERFORM ci.entrar(fin);
 cp:=(conta_pagar_parcelar('Lote 100',100,1,current_date,'boleto'))[1];
 cp2:=(conta_pagar_parcelar('Lote 200',200,1,current_date,'boleto'))[1];
 cr:=(conta_receber_parcelar('Receita lote',50,1,current_date,'boleto'))[1];
 PERFORM ci.sair();
 payload:=jsonb_build_array(jsonb_build_object('id',cp,'principal',100,'juros',2,'multa',3,'desconto',10),jsonb_build_object('id',cp2,'principal',201,'juros',0,'multa',0,'desconto',0));
 PERFORM ci.deve_falhar(fin,format('SELECT financeiro_baixar_lote(%L,''pagar'',%L,''boleto'',current_date,%L)',lote,payload,banco),'um item inválido recusa lote inteiro');
 PERFORM ci.exige((SELECT valor_pago=0 FROM contas_pagar WHERE id=cp),'item válido não fica parcialmente gravado');
 PERFORM ci.exige((SELECT count(*)=0 FROM financeiro_baixas WHERE conta_pagar_id IN(cp,cp2)),'nenhum movimento gerado no lote recusado');
 payload:=jsonb_set(payload,'{1,principal}','200');
 PERFORM ci.entrar(fin);
 ids:=financeiro_baixar_lote(lote,'pagar',payload,'boleto',current_date,banco);
 ids2:=financeiro_baixar_lote(lote,'pagar',payload,'boleto',current_date,banco);
 PERFORM ci.sair();
 PERFORM ci.exige(ids=ids2 AND cardinality(ids)=2,'reenvio devolve as mesmas duas baixas');
 PERFORM ci.exige((SELECT sum(valor)=300 AND sum(valor_liquido)=295 AND count(*)=2 FROM financeiro_baixas WHERE id=ANY(ids)),'principal 300 e líquido 295 no lote');
 PERFORM ci.exige((SELECT sum(valor)=295 FROM banco_movimentos WHERE origem_id=ANY(ids)),'banco recebe líquido de cada título');
 PERFORM ci.deve_falhar(fin,format('SELECT financeiro_baixar_lote(%L,''receber'',%L,''boleto'',current_date,%L)',lote,payload,banco),'mesma chave com outro tipo é recusada');
 PERFORM ci.deve_falhar(outro,format('SELECT financeiro_baixar_lote(%L,''pagar'',%L,''boleto'',current_date,%L)',lote,payload,banco),'outra empresa não recupera lote');
 PERFORM ci.deve_falhar(vend,format('SELECT financeiro_baixar_lote(%L,''pagar'',%L,''boleto'',current_date,%L)',gen_random_uuid(),payload,banco),'vendedor não baixa lote');
 PERFORM ci.deve_falhar(fin,format('SELECT financeiro_baixar_lote(%L,''pagar'',%L,''boleto'',current_date,%L)',gen_random_uuid(),jsonb_build_array(payload->0,payload->0),banco),'título duplicado é recusado');
 PERFORM ci.entrar(fin);
 ids2:=financeiro_baixar_lote(gen_random_uuid(),'receber',jsonb_build_array(jsonb_build_object('id',cr,'principal',50,'juros',0,'multa',0,'desconto',0)),'boleto',current_date,banco);
 r:=financeiro_recorrencia_criar(gen_random_uuid(),'pagar','Aluguel',1500,primeiro,'boleto');
 PERFORM ci.exige(r=financeiro_recorrencia_criar(r,'pagar','Aluguel',1500,primeiro,'boleto'),'cadastro recorrente idempotente');
 rr:=financeiro_recorrencia_criar(gen_random_uuid(),'receber','Mensalidade',100,primeiro,'boleto',primeiro);
 PERFORM ci.sair();
 PERFORM ci.exige((SELECT valor_recebido=50 FROM contas_receber WHERE id=cr),'lote também baixa receitas');
 PERFORM ci.exige((SELECT count(*)=1 AND sum(valor)=1500 AND sum(valor_pago)=0 FROM contas_pagar WHERE recorrencia_id=r),'recorrência cria título do mês sem pagar');
 PERFORM ci.exige((SELECT count(*)=1 AND sum(valor_recebido)=0 FROM contas_receber WHERE recorrencia_id=rr),'receita recorrente não baixa sozinha');
 PERFORM _financeiro_recorrencia_gerar(r,primeiro);
 PERFORM ci.exige((SELECT count(*)=1 FROM contas_pagar WHERE recorrencia_id=r),'rodada repetida não duplica título');
 PERFORM _financeiro_recorrencia_gerar(rr,(primeiro+interval '2 months')::date);
 PERFORM ci.exige((SELECT count(*)=1 FROM contas_receber WHERE recorrencia_id=rr),'data final limita geração');
 PERFORM ci.deve_falhar(vend,format('SELECT financeiro_recorrencia_criar(%L,''pagar'',''Teste'',10,%L,''boleto'')',gen_random_uuid(),primeiro),'vendedor não cria recorrência');
 PERFORM ci.deve_falhar(outro,format('SELECT financeiro_recorrencia_situacao(%L,false)',r),'outra empresa não pausa recorrência');
 PERFORM ci.deve_falhar(fin,format('SELECT financeiro_recorrencia_criar(%L,''receber'',''Credito'',10,%L,''crediario'')',gen_random_uuid(),primeiro),'recorrência não consome crédito de venda');
 PERFORM ci.deve_falhar(fin,'SELECT _financeiro_recorrencia_gerar(gen_random_uuid(),current_date)','geração interna não é chamável pelo usuário');
 PERFORM ci.deve_falhar(fin,format('UPDATE financeiro_recorrencias SET valor=1 WHERE id=%L',r),'recorrência não aceita edição direta');
 PERFORM ci.deve_falhar(fin,'SELECT financeiro_recorrencias_gerar()','rodada global é serviço apenas');
 PERFORM ci.entrar(fin); PERFORM financeiro_recorrencia_situacao(r,false); PERFORM ci.sair();
 PERFORM ci.exige(_financeiro_recorrencia_gerar(r,(primeiro+interval '2 months')::date)=0,'recorrência pausada não gera');
 PERFORM ci.exige((SELECT count(*)=1 FROM contas_pagar WHERE recorrencia_id=r),'pausa preserva títulos existentes');
 UPDATE financeiro_recorrencias SET primeiro_vencimento='2027-01-31',proxima_parcela=1,ativa=true WHERE id=r;
 -- Existing occurrence remains untouched; new occurrences still retain the anchor day.
 PERFORM _financeiro_recorrencia_gerar(r,'2027-03-31');
 PERFORM ci.exige((SELECT vencimento='2027-02-28' FROM contas_pagar WHERE recorrencia_id=r AND recorrencia_parcela=2),'dia 31 ajusta fevereiro');
 PERFORM ci.exige((SELECT vencimento='2027-03-31' FROM contas_pagar WHERE recorrencia_id=r AND recorrencia_parcela=3),'dia 31 volta em março');
 UPDATE financeiro_recorrencias SET primeiro_vencimento=(date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')-interval '2 months')::date,proxima_parcela=1,ativa=false,fim=NULL WHERE id=rr;
 PERFORM ci.entrar(fin); PERFORM financeiro_recorrencia_situacao(rr,true); PERFORM ci.sair();
 PERFORM ci.exige((SELECT count(*)=0 FROM contas_receber WHERE recorrencia_id=rr AND recorrencia_parcela=2),'retomar não recria meses pausados');
 PERFORM ci.exige((SELECT proxima_parcela=4 FROM financeiro_recorrencias WHERE id=rr),'retomar gera somente a ocorrência do mês atual');
 PERFORM ci.entrar(fin);
 PERFORM ci.exige(financeiro_arquivo_permitido(ta::text||'/pagar/'||cp::text||'/arquivo.pdf',true),'financeiro acessa documento do título próprio');
 PERFORM ci.exige(NOT financeiro_arquivo_permitido(tb::text||'/pagar/'||cp::text||'/arquivo.pdf',false),'documento de outro tenant recusado');
 PERFORM ci.exige(NOT financeiro_arquivo_permitido(ta::text||'/pagar/invalido/arquivo.pdf',false),'caminho inválido não dá acesso');
 PERFORM ci.sair();
 PERFORM ci.entrar(vend);
 PERFORM ci.exige(NOT financeiro_arquivo_permitido(ta::text||'/pagar/'||cp::text||'/arquivo.pdf',true),'vendedor não envia documento');
 PERFORM ci.sair();
 INSERT INTO filiais(tenant_id,empresa_id,nome) SELECT ta,id,'Filial A fase2' FROM empresas WHERE tenant_id=ta RETURNING id INTO filial_a;
 INSERT INTO filiais(tenant_id,empresa_id,nome) SELECT ta,id,'Filial B fase2' FROM empresas WHERE tenant_id=ta RETURNING id INTO filial_b;
 INSERT INTO contas_pagar(tenant_id,filial_id,descricao,vencimento,valor) VALUES(ta,filial_b,'Título outra filial',current_date,10) RETURNING id INTO titulo_filial;
 UPDATE profiles SET filial_id=filial_a WHERE id=fin;
 PERFORM ci.deve_falhar(fin,format('SELECT financeiro_baixar_lote(%L,''pagar'',%L,''boleto'',current_date,%L)',gen_random_uuid(),jsonb_build_array(jsonb_build_object('id',titulo_filial,'principal',10,'juros',0,'multa',0,'desconto',0)),banco),'financeiro de filial A não baixa título da filial B');
 PERFORM ci.entrar(fin);
 PERFORM ci.exige(NOT financeiro_arquivo_permitido(ta::text||'/pagar/'||titulo_filial::text||'/arquivo.pdf',false),'documento também respeita filial do título');
 PERFORM ci.sair();
 PERFORM ci.entrar(outro);
 PERFORM ci.exige(NOT financeiro_arquivo_permitido(ta::text||'/pagar/'||cp::text||'/arquivo.pdf',false),'outra empresa não lê arquivo');
 PERFORM ci.sair();
END $$;
ROLLBACK;
