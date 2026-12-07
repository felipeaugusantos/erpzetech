ALTER TABLE public.financeiro_baixas ADD COLUMN juros numeric NOT NULL DEFAULT 0, ADD COLUMN multa numeric NOT NULL DEFAULT 0, ADD COLUMN desconto numeric NOT NULL DEFAULT 0, ADD COLUMN valor_liquido numeric, ADD COLUMN conta_bancaria_id uuid REFERENCES public.contas_bancarias(id), ADD COLUMN chave_operacao uuid;
CREATE UNIQUE INDEX financeiro_baixas_chave ON public.financeiro_baixas(tenant_id,chave_operacao) WHERE chave_operacao IS NOT NULL;
COMMENT ON COLUMN public.financeiro_baixas.valor IS 'Principal quitado; líquido = principal + juros + multa - desconto.';
CREATE FUNCTION public.baixar_conta_ajustada(p_tipo text,p_conta_id uuid,p_valor numeric,p_forma public.forma_pagamento,p_chave uuid,p_principal numeric,p_juros numeric,p_multa numeric,p_desconto numeric,p_banco_id uuid,p_data date DEFAULT NULL,p_observacao text DEFAULT NULL,p_caixa_id uuid DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t uuid:=public.current_tenant_id(); b public.financeiro_baixas; total numeric; quitado numeric; cli uuid; forma_orig public.forma_pagamento; v_id uuid;
BEGIN
 PERFORM public.exige_nao_contador(); PERFORM public.exige_nao_salao(); PERFORM public.exige_papel(ARRAY['administrador','gestor','financeiro']);
 IF public._tenant_suspenso(t) THEN RAISE EXCEPTION 'Empresa suspensa'; END IF;
 IF p_chave IS NULL THEN RAISE EXCEPTION 'Chave da operação obrigatória'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(t::text||p_chave::text,0));
 SELECT * INTO b FROM public.financeiro_baixas WHERE tenant_id=t AND chave_operacao=p_chave;
 IF b.id IS NOT NULL THEN
  IF (CASE WHEN p_tipo='receber' THEN b.conta_receber_id ELSE b.conta_pagar_id END) IS DISTINCT FROM p_conta_id OR b.valor IS DISTINCT FROM p_principal OR b.juros IS DISTINCT FROM p_juros OR b.multa IS DISTINCT FROM p_multa OR b.desconto IS DISTINCT FROM p_desconto OR b.conta_bancaria_id IS DISTINCT FROM p_banco_id OR b.caixa_id IS DISTINCT FROM p_caixa_id OR b.forma_pagamento IS DISTINCT FROM p_forma OR b.data_baixa IS DISTINCT FROM coalesce(p_data,current_date) OR b.valor_liquido IS DISTINCT FROM p_valor THEN RAISE EXCEPTION 'Chave já usada com outros dados'; END IF;
  RETURN b.id;
 END IF;
 IF p_tipo IS NULL OR p_tipo NOT IN ('pagar','receber') OR p_forma IS NULL OR p_principal IS NULL OR p_principal<=0 OR p_juros IS NULL OR p_juros<0 OR p_multa IS NULL OR p_multa<0 OR p_desconto IS NULL OR p_desconto<0 OR p_desconto>p_principal OR p_valor IS NULL OR p_valor<=0 OR p_valor IS DISTINCT FROM p_principal+p_juros+p_multa-p_desconto OR p_principal<>round(p_principal,2) OR p_juros<>round(p_juros,2) OR p_multa<>round(p_multa,2) OR p_desconto<>round(p_desconto,2) OR p_principal::text IN ('NaN','Infinity','-Infinity') OR p_valor::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Valores da baixa inválidos'; END IF;
 IF p_caixa_id IS NOT NULL AND p_banco_id IS NOT NULL THEN RAISE EXCEPTION 'Escolha caixa ou conta bancária, não ambos'; END IF;
 IF p_caixa_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.caixas WHERE id=p_caixa_id AND tenant_id=t AND situacao='aberto') THEN RAISE EXCEPTION 'Caixa não encontrado ou fechado'; END IF;
 IF p_banco_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.contas_bancarias WHERE id=p_banco_id AND tenant_id=t AND ativa) THEN RAISE EXCEPTION 'Conta bancária não encontrada ou inativa'; END IF;
 IF p_banco_id IS NOT NULL AND p_forma NOT IN ('pix','boleto','transferencia','cartao_credito','cartao_debito') THEN RAISE EXCEPTION 'Forma de pagamento não bancária'; END IF;
 IF p_caixa_id IS NULL AND p_forma IN ('pix','boleto','transferencia','cartao_credito','cartao_debito') AND p_banco_id IS NULL THEN RAISE EXCEPTION 'Selecione a conta bancária'; END IF;
 IF p_tipo='receber' THEN
  SELECT valor,valor_recebido,cliente_id,forma_pagamento INTO total,quitado,cli,forma_orig FROM public.contas_receber WHERE id=p_conta_id AND tenant_id=t AND situacao IN ('aberto','parcial') FOR UPDATE;
 ELSE
  SELECT valor,valor_pago INTO total,quitado FROM public.contas_pagar WHERE id=p_conta_id AND tenant_id=t AND situacao IN ('aberto','parcial') FOR UPDATE;
 END IF;
 IF total IS NULL THEN RAISE EXCEPTION 'Título não encontrado ou já encerrado'; END IF;
 IF p_principal>total-quitado THEN RAISE EXCEPTION 'Principal maior que o saldo em aberto'; END IF;
 INSERT INTO public.financeiro_baixas(tenant_id,conta_receber_id,conta_pagar_id,caixa_id,valor,forma_pagamento,data_baixa,observacao,usuario_id,juros,multa,desconto,valor_liquido,conta_bancaria_id,chave_operacao)
 VALUES(t,CASE WHEN p_tipo='receber' THEN p_conta_id END,CASE WHEN p_tipo='pagar' THEN p_conta_id END,p_caixa_id,p_principal,p_forma,coalesce(p_data,current_date),p_observacao,auth.uid(),p_juros,p_multa,p_desconto,p_valor,p_banco_id,p_chave) RETURNING id INTO v_id;
 IF p_tipo='receber' THEN
  UPDATE public.contas_receber SET valor_recebido=valor_recebido+p_principal,situacao=CASE WHEN valor_recebido+p_principal>=valor THEN 'pago'::public.conta_situacao ELSE 'parcial'::public.conta_situacao END WHERE id=p_conta_id;
  IF forma_orig='crediario' AND cli IS NOT NULL THEN UPDATE public.clientes SET saldo_utilizado=greatest(0,saldo_utilizado-p_principal) WHERE id=cli AND tenant_id=t; END IF;
 ELSE
  UPDATE public.contas_pagar SET valor_pago=valor_pago+p_principal,situacao=CASE WHEN valor_pago+p_principal>=valor THEN 'pago'::public.conta_situacao ELSE 'parcial'::public.conta_situacao END WHERE id=p_conta_id;
 END IF;
 IF p_caixa_id IS NOT NULL THEN INSERT INTO public.caixa_movimentos(tenant_id,caixa_id,tipo,valor,forma_pagamento,descricao,usuario_id) VALUES(t,p_caixa_id,CASE WHEN p_tipo='receber' THEN 'recebimento'::public.caixa_mov_tipo ELSE 'saida'::public.caixa_mov_tipo END,p_valor,p_forma,'Baixa de título com ajustes',auth.uid()); END IF;
 RETURN v_id;
END $$;
DO $patch$ DECLARE s text; BEGIN
 s:=pg_get_functiondef('public.banco_da_baixa()'::regprocedure);
 s:=replace(s,'v_conta := public.banco_conta_padrao(NEW.tenant_id, NULL);','v_conta := coalesce(NEW.conta_bancaria_id, public.banco_conta_padrao(NEW.tenant_id, NULL));');
 s:=replace(s,'NEW.valor, v_desc','coalesce(NEW.valor_liquido,NEW.valor), v_desc'); EXECUTE s;
 s:=pg_get_functiondef('public.baixa_estornar(uuid,text)'::regprocedure);
 s:=replace(s,'usuario_id, estorno_de, motivo_estorno)','usuario_id, estorno_de, motivo_estorno, juros, multa, desconto, valor_liquido, conta_bancaria_id)');
 s:=replace(s,'auth.uid(), b.id, v_motivo)','auth.uid(), b.id, v_motivo, b.juros, b.multa, b.desconto, b.valor_liquido, b.conta_bancaria_id)');
 s:=replace(s,E'b.valor, b.forma_pagamento,\n      ''Estorno',E'coalesce(b.valor_liquido,b.valor), b.forma_pagamento,\n      ''Estorno'); EXECUTE s;
END $patch$;
CREATE FUNCTION public.banco_extrato_baixar(p_linha_id uuid,p_conta_id uuid,p_principal numeric,p_juros numeric DEFAULT 0,p_multa numeric DEFAULT 0,p_desconto numeric DEFAULT 0,p_forma public.forma_pagamento DEFAULT 'transferencia') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE l public.banco_extrato_linhas; v_id uuid; v_mov uuid; v_tipo text;
BEGIN
 PERFORM public.exige_nao_contador(); PERFORM public.exige_nao_salao(); PERFORM public.exige_papel(ARRAY['administrador','gestor','financeiro']);
 SELECT * INTO l FROM public.banco_extrato_linhas WHERE id=p_linha_id AND tenant_id=public.current_tenant_id() FOR UPDATE;
 IF l.id IS NULL THEN RAISE EXCEPTION 'Linha não encontrada'; END IF;
 IF l.situacao<>'pendente' THEN RAISE EXCEPTION 'Esta linha já foi tratada'; END IF;
 IF abs(l.valor) IS DISTINCT FROM p_principal+p_juros+p_multa-p_desconto THEN RAISE EXCEPTION 'Valor líquido deve ser igual ao extrato'; END IF;
 IF p_forma IS NULL OR p_forma NOT IN ('pix','boleto','transferencia','cartao_credito','cartao_debito') THEN RAISE EXCEPTION 'Forma bancária obrigatória'; END IF;
 v_tipo:=CASE WHEN l.valor<0 THEN 'pagar' ELSE 'receber' END;
 v_id:=public.baixar_conta_ajustada(v_tipo,p_conta_id,abs(l.valor),p_forma,l.id,p_principal,p_juros,p_multa,p_desconto,l.conta_id,l.data,'Conciliação do extrato: '||l.descricao,NULL);
 SELECT id INTO v_mov FROM public.banco_movimentos WHERE tenant_id=l.tenant_id AND origem_id=v_id AND origem=CASE WHEN v_tipo='pagar' THEN 'contas_pagar' ELSE 'contas_receber' END;
 IF v_mov IS NULL THEN RAISE EXCEPTION 'Movimento bancário não gerado'; END IF;
 UPDATE public.banco_movimentos SET conciliado=true,conciliado_em=now() WHERE id=v_mov;
 UPDATE public.banco_extrato_linhas SET situacao='conciliada',movimento_id=v_mov WHERE id=l.id;
 RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.baixar_conta_ajustada(text,uuid,numeric,public.forma_pagamento,uuid,numeric,numeric,numeric,numeric,uuid,date,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.baixar_conta_ajustada(text,uuid,numeric,public.forma_pagamento,uuid,numeric,numeric,numeric,numeric,uuid,date,text,uuid) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.banco_extrato_baixar(uuid,uuid,numeric,numeric,numeric,numeric,public.forma_pagamento) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.banco_extrato_baixar(uuid,uuid,numeric,numeric,numeric,numeric,public.forma_pagamento) TO authenticated,service_role;