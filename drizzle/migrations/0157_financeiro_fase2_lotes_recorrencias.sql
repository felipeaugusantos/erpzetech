CREATE TABLE public.financeiro_lotes (id uuid PRIMARY KEY, tenant_id uuid NOT NULL, usuario_id uuid NOT NULL, pedido jsonb NOT NULL, baixas uuid[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.financeiro_lotes TO service_role;
ALTER TABLE public.financeiro_lotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY salao_restrito ON public.financeiro_lotes AS RESTRICTIVE TO authenticated USING (NOT public.eh_salao_restrito());
CREATE FUNCTION public.financeiro_baixar_lote(p_chave uuid,p_tipo text,p_itens jsonb,p_forma public.forma_pagamento,p_data date,p_banco_id uuid DEFAULT NULL,p_caixa_id uuid DEFAULT NULL,p_observacao text DEFAULT NULL) RETURNS uuid[] LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t uuid:=public.current_tenant_id(); pedido jsonb; anterior public.financeiro_lotes; item jsonb; ids uuid[]:='{}'; n integer; v_id uuid;
BEGIN
 PERFORM public.exige_nao_salao(); PERFORM public.exige_nao_contador(); PERFORM public.exige_papel(ARRAY['administrador','gestor','financeiro']);
 IF t IS NULL OR public._tenant_suspenso() THEN RAISE EXCEPTION 'Empresa indisponível'; END IF;
 IF p_chave IS NULL OR p_data IS NULL OR p_tipo IS NULL OR p_tipo NOT IN ('pagar','receber') OR p_forma IS NULL OR jsonb_typeof(p_itens) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Confira os dados do lote'; END IF;
 n:=jsonb_array_length(p_itens);
 IF n<1 OR n>100 THEN RAISE EXCEPTION 'Selecione de 1 a 100 títulos'; END IF;
 IF (SELECT count(DISTINCT x->>'id') FROM jsonb_array_elements(p_itens) x)<>n OR EXISTS(SELECT 1 FROM jsonb_array_elements(p_itens) x WHERE x->>'id' IS NULL) THEN RAISE EXCEPTION 'Título repetido ou inválido'; END IF;
 pedido:=jsonb_build_object('tipo',p_tipo,'itens',p_itens,'forma',p_forma,'data',p_data,'banco',p_banco_id,'caixa',p_caixa_id,'obs',p_observacao);
 PERFORM pg_advisory_xact_lock(hashtextextended(t::text||p_chave::text,0));
 SELECT * INTO anterior FROM public.financeiro_lotes WHERE id=p_chave;
 IF anterior.id IS NOT NULL THEN
  IF anterior.tenant_id<>t OR anterior.usuario_id<>auth.uid() OR anterior.pedido IS DISTINCT FROM pedido THEN RAISE EXCEPTION 'Chave já usada com outros dados'; END IF;
  RETURN anterior.baixas;
 END IF;
 -- Stable order prevents two overlapping batches locking titles in opposite orders.
 FOR item IN SELECT x FROM jsonb_array_elements(p_itens) x ORDER BY x->>'id' LOOP
  v_id:=public.baixar_conta_ajustada(p_tipo,(item->>'id')::uuid,(item->>'principal')::numeric+(item->>'juros')::numeric+(item->>'multa')::numeric-(item->>'desconto')::numeric,p_forma,gen_random_uuid(),(item->>'principal')::numeric,(item->>'juros')::numeric,(item->>'multa')::numeric,(item->>'desconto')::numeric,p_banco_id,p_data,p_observacao,p_caixa_id);
  ids:=array_append(ids,v_id);
 END LOOP;
 INSERT INTO public.financeiro_lotes(id,tenant_id,usuario_id,pedido,baixas) VALUES(p_chave,t,auth.uid(),pedido,ids);
 RETURN ids;
END $$;
REVOKE ALL ON FUNCTION public.financeiro_baixar_lote(uuid,text,jsonb,public.forma_pagamento,date,uuid,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.financeiro_baixar_lote(uuid,text,jsonb,public.forma_pagamento,date,uuid,uuid,text) TO authenticated,service_role;

CREATE TABLE public.financeiro_recorrencias (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL, empresa_id uuid, filial_id uuid, tipo text NOT NULL CHECK(tipo IN ('pagar','receber')), descricao text NOT NULL, valor numeric NOT NULL CHECK(valor>0 AND valor=round(valor,2) AND valor::text NOT IN ('NaN','Infinity','-Infinity')), primeiro_vencimento date NOT NULL, fim date, proxima_parcela integer NOT NULL DEFAULT 1, forma public.forma_pagamento NOT NULL, pessoa_id uuid, categoria_id uuid REFERENCES public.financeiro_categorias(id), ativa boolean NOT NULL DEFAULT true, erro_geracao text, criado_por uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(fim IS NULL OR fim>=primeiro_vencimento));
GRANT SELECT ON public.financeiro_recorrencias TO authenticated;
GRANT ALL ON public.financeiro_recorrencias TO service_role;
ALTER TABLE public.financeiro_recorrencias ENABLE ROW LEVEL SECURITY;
CREATE POLICY recorrencias_leitura ON public.financeiro_recorrencias FOR SELECT TO authenticated USING(tenant_id=public.current_tenant_id() AND public.pode_filial(filial_id) AND (public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor') OR public.has_role(auth.uid(),'financeiro')));
CREATE POLICY salao_restrito ON public.financeiro_recorrencias AS RESTRICTIVE TO authenticated USING(NOT public.eh_salao_restrito());
CREATE POLICY contador_restrito ON public.financeiro_recorrencias AS RESTRICTIVE TO authenticated USING(NOT public.eh_contador_restrito());
CREATE POLICY suspenso_restrito ON public.financeiro_recorrencias AS RESTRICTIVE TO authenticated USING(NOT public._tenant_suspenso());
ALTER TABLE public.contas_pagar ADD COLUMN recorrencia_id uuid REFERENCES public.financeiro_recorrencias(id), ADD COLUMN recorrencia_parcela integer;
ALTER TABLE public.contas_receber ADD COLUMN recorrencia_id uuid REFERENCES public.financeiro_recorrencias(id), ADD COLUMN recorrencia_parcela integer;
CREATE UNIQUE INDEX contas_pagar_recorrencia ON public.contas_pagar(recorrencia_id,recorrencia_parcela) WHERE recorrencia_id IS NOT NULL;
CREATE UNIQUE INDEX contas_receber_recorrencia ON public.contas_receber(recorrencia_id,recorrencia_parcela) WHERE recorrencia_id IS NOT NULL;
CREATE FUNCTION public._financeiro_recorrencia_gerar(p_id uuid,p_ate date) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.financeiro_recorrencias; venc date; n integer:=0; cat text;
BEGIN
 SELECT * INTO r FROM public.financeiro_recorrencias WHERE id=p_id AND ativa FOR UPDATE;
 IF r.id IS NULL THEN RETURN 0; END IF;
 IF EXISTS(SELECT 1 FROM public.saas_clientes WHERE tenant_id=r.tenant_id AND cobranca_automatica AND situacao='suspenso') THEN RETURN 0; END IF;
 IF r.categoria_id IS NOT NULL THEN SELECT nome INTO cat FROM public.financeiro_categorias WHERE id=r.categoria_id AND tenant_id=r.tenant_id AND ativa AND tipo=CASE WHEN r.tipo='pagar' THEN 'despesa' ELSE 'receita' END; IF cat IS NULL THEN RAISE EXCEPTION 'Categoria inativa ou indisponível'; END IF; END IF;
 LOOP
  venc:=public.vencimento_parcela(r.primeiro_vencimento,r.proxima_parcela);
  EXIT WHEN venc>p_ate OR (r.fim IS NOT NULL AND venc>r.fim) OR n>=120;
  -- Serializing generation in one tenant also protects legacy sequential title numbers.
  PERFORM pg_advisory_xact_lock(hashtextextended('recorrencia:'||r.tenant_id::text,0));
  IF r.tipo='pagar' THEN
   IF r.pessoa_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.fornecedores WHERE id=r.pessoa_id AND tenant_id=r.tenant_id) THEN RAISE EXCEPTION 'Fornecedor indisponível'; END IF;
   INSERT INTO public.contas_pagar(tenant_id,empresa_id,filial_id,fornecedor_id,descricao,categoria,categoria_id,vencimento,valor,forma_pagamento,recorrencia_id,recorrencia_parcela) VALUES(r.tenant_id,r.empresa_id,r.filial_id,r.pessoa_id,r.descricao,cat,r.categoria_id,venc,r.valor,r.forma,r.id,r.proxima_parcela) ON CONFLICT(recorrencia_id,recorrencia_parcela) WHERE recorrencia_id IS NOT NULL DO NOTHING;
  ELSE
   IF r.pessoa_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=r.pessoa_id AND tenant_id=r.tenant_id) THEN RAISE EXCEPTION 'Cliente indisponível'; END IF;
   INSERT INTO public.contas_receber(tenant_id,empresa_id,filial_id,cliente_id,descricao,categoria_id,vencimento,valor,forma_pagamento,recorrencia_id,recorrencia_parcela) VALUES(r.tenant_id,r.empresa_id,r.filial_id,r.pessoa_id,r.descricao,r.categoria_id,venc,r.valor,r.forma,r.id,r.proxima_parcela) ON CONFLICT(recorrencia_id,recorrencia_parcela) WHERE recorrencia_id IS NOT NULL DO NOTHING;
  END IF;
  r.proxima_parcela:=r.proxima_parcela+1; n:=n+1;
 END LOOP;
 UPDATE public.financeiro_recorrencias SET proxima_parcela=r.proxima_parcela,erro_geracao=NULL,updated_at=now() WHERE id=r.id;
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION public._financeiro_recorrencia_gerar(uuid,date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._financeiro_recorrencia_gerar(uuid,date) TO service_role;
CREATE FUNCTION public.financeiro_recorrencia_criar(p_chave uuid,p_tipo text,p_descricao text,p_valor numeric,p_primeiro date,p_forma public.forma_pagamento,p_fim date DEFAULT NULL,p_pessoa_id uuid DEFAULT NULL,p_categoria_id uuid DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t uuid:=public.current_tenant_id(); emp uuid; fil uuid; r public.financeiro_recorrencias;
BEGIN
 PERFORM public.exige_nao_salao(); PERFORM public.exige_nao_contador(); PERFORM public.exige_papel(ARRAY['administrador','gestor','financeiro']);
 IF t IS NULL OR public._tenant_suspenso() THEN RAISE EXCEPTION 'Empresa indisponível'; END IF;
 IF p_chave IS NULL OR p_tipo IS NULL OR p_tipo NOT IN ('pagar','receber') OR length(btrim(coalesce(p_descricao,'')))=0 OR p_valor IS NULL OR p_valor<=0 OR p_valor<>round(p_valor,2) OR p_valor::text IN ('NaN','Infinity','-Infinity') OR p_primeiro IS NULL OR p_forma IS NULL OR (p_fim IS NOT NULL AND p_fim<p_primeiro) THEN RAISE EXCEPTION 'Confira os dados da recorrência'; END IF;
 IF p_primeiro<(date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')::date) THEN RAISE EXCEPTION 'Primeiro vencimento deve ser neste mês ou posterior'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(t::text||p_chave::text,0));
 SELECT * INTO r FROM public.financeiro_recorrencias WHERE id=p_chave;
 IF r.id IS NOT NULL THEN
  IF r.tenant_id<>t OR r.criado_por<>auth.uid() OR r.tipo IS DISTINCT FROM p_tipo OR r.descricao IS DISTINCT FROM btrim(p_descricao) OR r.valor IS DISTINCT FROM p_valor OR r.primeiro_vencimento IS DISTINCT FROM p_primeiro OR r.fim IS DISTINCT FROM p_fim OR r.forma IS DISTINCT FROM p_forma OR r.pessoa_id IS DISTINCT FROM p_pessoa_id OR r.categoria_id IS DISTINCT FROM p_categoria_id THEN RAISE EXCEPTION 'Chave já usada com outros dados'; END IF;
  RETURN r.id;
 END IF;
 IF p_pessoa_id IS NOT NULL THEN
  IF p_tipo='pagar' AND NOT EXISTS(SELECT 1 FROM public.fornecedores WHERE id=p_pessoa_id AND tenant_id=t) THEN RAISE EXCEPTION 'Fornecedor não encontrado nesta empresa'; END IF;
  IF p_tipo='receber' AND NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=p_pessoa_id AND tenant_id=t) THEN RAISE EXCEPTION 'Cliente não encontrado nesta empresa'; END IF;
 END IF;
 IF p_categoria_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.financeiro_categorias WHERE id=p_categoria_id AND tenant_id=t AND ativa AND tipo=CASE WHEN p_tipo='pagar' THEN 'despesa' ELSE 'receita' END) THEN RAISE EXCEPTION 'Categoria não encontrada nesta empresa'; END IF;
 SELECT empresa_id,filial_id INTO emp,fil FROM public.profiles WHERE id=auth.uid();
 INSERT INTO public.financeiro_recorrencias(id,tenant_id,empresa_id,filial_id,tipo,descricao,valor,primeiro_vencimento,fim,forma,pessoa_id,categoria_id,criado_por) VALUES(p_chave,t,emp,fil,p_tipo,btrim(p_descricao),p_valor,p_primeiro,p_fim,p_forma,p_pessoa_id,p_categoria_id,auth.uid());
 PERFORM public._financeiro_recorrencia_gerar(p_chave,(date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')+interval '1 month - 1 day')::date);
 RETURN p_chave;
END $$;
REVOKE ALL ON FUNCTION public.financeiro_recorrencia_criar(uuid,text,text,numeric,date,public.forma_pagamento,date,uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.financeiro_recorrencia_criar(uuid,text,text,numeric,date,public.forma_pagamento,date,uuid,uuid) TO authenticated,service_role;
CREATE FUNCTION public.financeiro_recorrencia_situacao(p_id uuid,p_ativa boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.financeiro_recorrencias; hoje date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 PERFORM public.exige_nao_salao(); PERFORM public.exige_nao_contador(); PERFORM public.exige_papel(ARRAY['administrador','gestor','financeiro']);
 IF public._tenant_suspenso() OR p_ativa IS NULL THEN RAISE EXCEPTION 'Operação indisponível'; END IF;
 SELECT * INTO r FROM public.financeiro_recorrencias WHERE id=p_id AND tenant_id=public.current_tenant_id() AND public.pode_filial(filial_id) FOR UPDATE;
 IF r.id IS NULL THEN RAISE EXCEPTION 'Recorrência não encontrada'; END IF;
 IF r.ativa=p_ativa THEN RETURN; END IF;
 IF p_ativa THEN
  -- Paused months are not backfilled on resume; existing titles stay untouched.
  WHILE public.vencimento_parcela(r.primeiro_vencimento,r.proxima_parcela)<date_trunc('month',hoje)::date LOOP r.proxima_parcela:=r.proxima_parcela+1; END LOOP;
 END IF;
 UPDATE public.financeiro_recorrencias SET ativa=p_ativa,proxima_parcela=r.proxima_parcela,updated_at=now() WHERE id=p_id;
 IF p_ativa THEN PERFORM public._financeiro_recorrencia_gerar(p_id,(date_trunc('month',hoje)+interval '1 month - 1 day')::date); END IF;
END $$;
REVOKE ALL ON FUNCTION public.financeiro_recorrencia_situacao(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.financeiro_recorrencia_situacao(uuid,boolean) TO authenticated,service_role;
CREATE FUNCTION public.financeiro_recorrencias_gerar() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r record; n integer:=0; ate date:=(date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo')+interval '1 month - 1 day')::date;
BEGIN
 FOR r IN SELECT id FROM public.financeiro_recorrencias WHERE ativa ORDER BY tenant_id,id LOOP
  BEGIN n:=n+public._financeiro_recorrencia_gerar(r.id,ate);
  EXCEPTION WHEN OTHERS THEN UPDATE public.financeiro_recorrencias SET erro_geracao=SQLERRM,updated_at=now() WHERE id=r.id; END;
 END LOOP;
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.financeiro_recorrencias_gerar() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.financeiro_recorrencias_gerar() TO service_role;