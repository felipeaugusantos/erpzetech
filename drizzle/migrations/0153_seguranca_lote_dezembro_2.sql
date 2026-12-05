
CREATE POLICY suspenso_restrito ON public.clientes AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT NOT public._tenant_suspenso()));
CREATE POLICY suspenso_restrito ON public.contas_receber AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT NOT public._tenant_suspenso()));
CREATE POLICY suspenso_restrito ON public.produtos AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT NOT public._tenant_suspenso()));

CREATE OR REPLACE FUNCTION public._banco_mov_insere_pendente() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF public._direto() THEN NEW.conciliado := false; NEW.conciliado_em := null; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS banco_mov_insere_pendente ON public.banco_movimentos;
CREATE TRIGGER banco_mov_insere_pendente BEFORE INSERT ON public.banco_movimentos FOR EACH ROW EXECUTE FUNCTION public._banco_mov_insere_pendente();

DROP POLICY IF EXISTS comissoes_insert ON public.comissoes;
CREATE POLICY comissoes_insert ON public.comissoes FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.current_tenant_id() AND situacao = 'a_aprovar' AND pago_em IS NULL);
DROP POLICY IF EXISTS comissoes_update ON public.comissoes;
CREATE POLICY comissoes_update ON public.comissoes FOR UPDATE TO authenticated
  USING (tenant_id = public.current_tenant_id() AND (public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor')))
  WITH CHECK (tenant_id = public.current_tenant_id() AND (public.has_role(auth.uid(),'administrador') OR vendedor_id IS DISTINCT FROM auth.uid()));

CREATE OR REPLACE FUNCTION public._contas_receber_cliente_tenant() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.cliente_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.clientes WHERE id = NEW.cliente_id AND tenant_id = NEW.tenant_id) THEN
    RAISE EXCEPTION 'Cliente não encontrado nesta empresa';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS contas_receber_cliente_tenant ON public.contas_receber;
CREATE TRIGGER contas_receber_cliente_tenant BEFORE INSERT OR UPDATE OF cliente_id, tenant_id ON public.contas_receber FOR EACH ROW EXECUTE FUNCTION public._contas_receber_cliente_tenant();

DO $do$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('public._baixar_conta_interno(text,uuid,numeric,forma_pagamento,date,text,uuid)'::regprocedure);
  d := replace(d, 'saldo_utilizado - p_valor) where id = v_cliente;', 'saldo_utilizado - p_valor) where id = v_cliente and tenant_id = v_tenant;');
  IF position('and tenant_id = v_tenant;' in d) = 0 THEN RAISE EXCEPTION 'baixar_conta não ajustada'; END IF;
  EXECUTE d;
  d := pg_get_functiondef('public.baixa_estornar(uuid,text)'::regprocedure);
  d := replace(d, 'saldo_utilizado + b.valor WHERE id = v_cliente;', 'saldo_utilizado + b.valor WHERE id = v_cliente AND tenant_id = v_tenant;');
  IF position('AND tenant_id = v_tenant;' in d) = 0 THEN RAISE EXCEPTION 'baixa_estornar não ajustada'; END IF;
  EXECUTE d;
  d := pg_get_functiondef('public.receber_compra(uuid,jsonb,text,text,boolean,date,integer)'::regprocedure);
  d := replace(d, 'PERFORM public.exige_nao_salao();',
    'PERFORM public.exige_nao_salao();
  if not (public.has_role(auth.uid(),''administrador'') or public.has_role(auth.uid(),''gestor'')
          or public.has_role(auth.uid(),''comprador'') or public.has_role(auth.uid(),''estoquista'')) then
    raise exception ''Somente compras, estoque, gestor ou administrador podem receber compras'';
  end if;');
  d := replace(d, 'v_custo := coalesce((it->>''custo_unitario'')::numeric, ci.custo_unitario);',
    'v_custo := ci.custo_unitario;
    if (public.has_role(auth.uid(),''administrador'') or public.has_role(auth.uid(),''gestor''))
       and (it->>''custo_unitario'') is not null then
      v_custo := (it->>''custo_unitario'')::numeric;
      if v_custo < 0 then raise exception ''Custo inválido''; end if;
    end if;');
  IF position('Somente compras' in d) = 0 OR position('Custo inválido' in d) = 0 THEN RAISE EXCEPTION 'receber_compra não ajustada'; END IF;
  EXECUTE d;
END $do$;
