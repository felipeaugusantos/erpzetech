CREATE TABLE public.restaurante_entregadores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT public.current_tenant_id() REFERENCES public.tenants(id) ON DELETE CASCADE,
  nome text NOT NULL CHECK (length(btrim(nome)) BETWEEN 2 AND 80),
  telefone text,
  diaria numeric(12,2) NOT NULL DEFAULT 0 CHECK (diaria >= 0),
  taxa_por_entrega numeric(12,2) NOT NULL DEFAULT 0 CHECK (taxa_por_entrega >= 0),
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX restaurante_entregadores_tenant_idx ON public.restaurante_entregadores (tenant_id, nome);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.restaurante_entregadores TO authenticated;
GRANT ALL ON public.restaurante_entregadores TO service_role;
ALTER TABLE public.restaurante_entregadores ENABLE ROW LEVEL SECURITY;

CREATE POLICY contador_restrito ON public.restaurante_entregadores AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT NOT public.eh_contador_restrito()));
CREATE POLICY profissional_restrito ON public.restaurante_entregadores AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT NOT public.eh_profissional_restrito()));
CREATE POLICY entregadores_select ON public.restaurante_entregadores FOR SELECT TO authenticated
  USING (tenant_id = (SELECT public.current_tenant_id()) AND (SELECT public.restaurante_operador()));
CREATE POLICY entregadores_insert ON public.restaurante_entregadores FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT public.current_tenant_id()) AND (SELECT public.restaurante_gestao()));
CREATE POLICY entregadores_update ON public.restaurante_entregadores FOR UPDATE TO authenticated
  USING (tenant_id = (SELECT public.current_tenant_id()) AND (SELECT public.restaurante_gestao()))
  WITH CHECK (tenant_id = (SELECT public.current_tenant_id()) AND (SELECT public.restaurante_gestao()));

ALTER TABLE public.comandas
  ADD COLUMN IF NOT EXISTS entregador_id uuid REFERENCES public.restaurante_entregadores(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entregador_repasse numeric(12,2);
CREATE INDEX IF NOT EXISTS comandas_entregador_idx ON public.comandas (entregador_id, entregue_cliente_em) WHERE entregador_id IS NOT NULL;

-- saída com entregador cadastrado: congela o repasse da corrida
CREATE OR REPLACE FUNCTION public.restaurante_delivery_sair(p_comanda_id uuid, p_entregador_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_tenant uuid := public.restaurante_contexto(ARRAY['administrador','gestor','garcom','caixa']::public.app_role[]);
  v_ent public.restaurante_entregadores;
BEGIN
  SELECT * INTO v_ent FROM public.restaurante_entregadores
   WHERE id = p_entregador_id AND tenant_id = v_tenant AND ativo;
  IF NOT FOUND THEN RAISE EXCEPTION 'Entregador não encontrado ou inativo'; END IF;
  PERFORM public.restaurante_delivery_avancar(p_comanda_id, 'saiu', v_ent.nome);
  UPDATE public.comandas SET entregador_id = v_ent.id, entregador_repasse = v_ent.taxa_por_entrega
   WHERE id = p_comanda_id AND tenant_id = v_tenant;
END $$;
REVOKE EXECUTE ON FUNCTION public.restaurante_delivery_sair(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.restaurante_delivery_sair(uuid, uuid) TO authenticated;

-- "voltou" também desfaz o vínculo com o entregador cadastrado
CREATE OR REPLACE FUNCTION public.restaurante_delivery_avancar(p_comanda_id uuid, p_situacao text, p_entregador text DEFAULT NULL::text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_tenant uuid := public.restaurante_contexto(ARRAY['administrador', 'gestor', 'garcom', 'caixa']::public.app_role[]);
  v_cmd public.comandas;
BEGIN PERFORM public.exige_nao_contador();
  SELECT * INTO v_cmd FROM public.comandas WHERE id = p_comanda_id AND tenant_id = v_tenant FOR UPDATE;
  IF NOT FOUND OR v_cmd.tipo <> 'delivery' OR v_cmd.situacao = 'cancelada' THEN
    RAISE EXCEPTION 'Pedido de delivery não encontrado ou cancelado';
  END IF;

  IF p_situacao = 'saiu' THEN
    IF v_cmd.entrega_situacao <> 'aguardando' THEN RAISE EXCEPTION 'O pedido não está aguardando a saída'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.comanda_itens WHERE comanda_id = p_comanda_id AND situacao <> 'cancelado') THEN
      RAISE EXCEPTION 'O pedido não tem itens';
    END IF;
    IF EXISTS (SELECT 1 FROM public.comanda_itens
                WHERE comanda_id = p_comanda_id AND situacao IN ('pendente', 'enviado', 'preparando')) THEN
      RAISE EXCEPTION 'Há itens que ainda não ficaram prontos na cozinha';
    END IF;
    UPDATE public.comanda_itens SET situacao = 'entregue', entregue_em = now()
     WHERE comanda_id = p_comanda_id AND situacao = 'pronto';
    UPDATE public.comandas
       SET entrega_situacao = 'saiu', saiu_em = now(), entregador = nullif(btrim(p_entregador), ''),
           entregador_id = NULL, entregador_repasse = NULL
     WHERE id = p_comanda_id;

  ELSIF p_situacao = 'entregue' THEN
    IF v_cmd.entrega_situacao <> 'saiu' THEN RAISE EXCEPTION 'O pedido ainda não saiu para entrega'; END IF;
    UPDATE public.comandas SET entrega_situacao = 'entregue', entregue_cliente_em = now() WHERE id = p_comanda_id;

  ELSIF p_situacao = 'aguardando' THEN
    IF v_cmd.entrega_situacao <> 'saiu' THEN RAISE EXCEPTION 'Só um pedido que saiu pode voltar'; END IF;
    UPDATE public.comandas SET entrega_situacao = 'aguardando', saiu_em = NULL, entregador = NULL,
           entregador_id = NULL, entregador_repasse = NULL WHERE id = p_comanda_id;

  ELSE
    RAISE EXCEPTION 'Situação de entrega inválida';
  END IF;
END;
$function$;

-- acerto do dia (data de São Paulo): só entregas concluídas contam; diária vale para quem fez ao menos uma entrega no dia
CREATE OR REPLACE FUNCTION public.restaurante_entregadores_acerto(p_data date)
RETURNS TABLE(entregador_id uuid, nome text, entregas integer, repasse_entregas numeric, diaria numeric, total_a_pagar numeric, dinheiro_recebido numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_tenant uuid := public.restaurante_contexto(ARRAY['administrador','gestor','caixa']::public.app_role[]);
BEGIN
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
REVOKE EXECUTE ON FUNCTION public.restaurante_entregadores_acerto(date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.restaurante_entregadores_acerto(date) TO authenticated;