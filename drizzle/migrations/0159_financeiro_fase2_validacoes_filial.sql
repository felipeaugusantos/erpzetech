CREATE POLICY contador_restrito ON public.financeiro_lotes AS RESTRICTIVE TO authenticated USING(NOT public.eh_contador_restrito());
CREATE POLICY suspenso_restrito ON public.financeiro_lotes AS RESTRICTIVE TO authenticated USING(NOT public._tenant_suspenso());
DO $patch$ DECLARE s text; BEGIN
 s:=pg_get_functiondef('public.financeiro_baixar_lote(uuid,text,jsonb,public.forma_pagamento,date,uuid,uuid,text)'::regprocedure);
 s:=replace(s,'pedido:=jsonb_build_object',E'FOR item IN SELECT x FROM jsonb_array_elements(p_itens) x LOOP\n IF p_tipo=''pagar'' THEN\n  IF NOT EXISTS(SELECT 1 FROM public.contas_pagar WHERE id=(item->>''id'')::uuid AND tenant_id=t AND public.pode_filial(filial_id)) THEN RAISE EXCEPTION ''Título não encontrado nesta filial''; END IF;\n ELSE\n  IF NOT EXISTS(SELECT 1 FROM public.contas_receber WHERE id=(item->>''id'')::uuid AND tenant_id=t AND public.pode_filial(filial_id)) THEN RAISE EXCEPTION ''Título não encontrado nesta filial''; END IF;\n END IF;\n END LOOP;\n pedido:=jsonb_build_object');
 EXECUTE s;
 s:=pg_get_functiondef('public.financeiro_recorrencia_criar(uuid,text,text,numeric,date,public.forma_pagamento,date,uuid,uuid)'::regprocedure);
 s:=replace(s,'IF p_primeiro<',E'IF p_forma=''crediario'' THEN RAISE EXCEPTION ''Recorrência não utiliza crédito de venda''; END IF;\n IF p_primeiro<');
 EXECUTE s;
END $patch$;