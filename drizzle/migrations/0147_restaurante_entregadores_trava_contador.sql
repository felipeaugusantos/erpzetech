CREATE OR REPLACE FUNCTION public.restaurante_delivery_sair(p_comanda_id uuid, p_entregador_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_tenant uuid := public.restaurante_contexto(ARRAY['administrador','gestor','garcom','caixa']::public.app_role[]);
  v_ent public.restaurante_entregadores;
BEGIN PERFORM public.exige_nao_contador();
  SELECT * INTO v_ent FROM public.restaurante_entregadores
   WHERE id = p_entregador_id AND tenant_id = v_tenant AND ativo;
  IF NOT FOUND THEN RAISE EXCEPTION 'Entregador não encontrado ou inativo'; END IF;
  PERFORM public.restaurante_delivery_avancar(p_comanda_id, 'saiu', v_ent.nome);
  UPDATE public.comandas SET entregador_id = v_ent.id, entregador_repasse = v_ent.taxa_por_entrega
   WHERE id = p_comanda_id AND tenant_id = v_tenant;
END $$;

CREATE OR REPLACE FUNCTION public.restaurante_entregadores_acerto(p_data date)
RETURNS TABLE(entregador_id uuid, nome text, entregas integer, repasse_entregas numeric, diaria numeric, total_a_pagar numeric, dinheiro_recebido numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_tenant uuid := public.restaurante_contexto(ARRAY['administrador','gestor','caixa']::public.app_role[]);
BEGIN PERFORM public.exige_nao_contador();
  RETURN QUERY
  SELECT e.id, e.nome, count(c.id)::int,
         coalesce(sum(c.entregador_repasse),0)::numeric,
         e.diaria,
         (coalesce(sum(c.entregador_repasse),0) + e.diaria)::numeric,
         coalesce(sum(c.total) FILTER (WHERE c.entrega_pagamento = 'dinheiro'),0)::numeric
    FROM public.restaurante_entregadores e
    JOIN public.comandas c ON c.entregador_id = e.id AND c.tenant_id = v_tenant
     AND c.entrega_situacao = 'entregue' AND c.situacao <> 'cancelada'
     AND (c.entregue_cliente_em AT TIME ZONE 'America/Sao_Paulo')::date = p_data
   WHERE e.tenant_id = v_tenant
   GROUP BY e.id, e.nome, e.diaria
   ORDER BY e.nome;
END $$;