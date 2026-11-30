CREATE TABLE public.shopee_lojas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  shop_id bigint NOT NULL UNIQUE,
  nome text,
  deposito_id uuid REFERENCES public.depositos(id),
  usuario_id uuid NOT NULL,
  emitir_nfe boolean NOT NULL DEFAULT true,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shopee_lojas_empresa_idx ON public.shopee_lojas (empresa_id);
GRANT SELECT ON public.shopee_lojas TO authenticated;
GRANT ALL ON public.shopee_lojas TO service_role;
ALTER TABLE public.shopee_lojas ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.shopee_tokens (
  shop_id bigint PRIMARY KEY REFERENCES public.shopee_lojas(shop_id) ON DELETE CASCADE,
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  expira_em timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.shopee_tokens TO service_role;
ALTER TABLE public.shopee_tokens ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.shopee_tokens IS 'Credenciais da loja Shopee: somente service_role, sem política para usuários.';

CREATE TABLE public.shopee_produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  produto_id uuid NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  item_id bigint NOT NULL,
  model_id bigint NOT NULL DEFAULT 0,
  preco numeric(14,2) NOT NULL CHECK (preco > 0),
  ativo boolean NOT NULL DEFAULT true,
  enviado_em timestamptz,
  erro text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (empresa_id, produto_id),
  UNIQUE (empresa_id, item_id, model_id)
);
CREATE INDEX shopee_produtos_produto_idx ON public.shopee_produtos (produto_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shopee_produtos TO authenticated;
GRANT ALL ON public.shopee_produtos TO service_role;
ALTER TABLE public.shopee_produtos ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.shopee_pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  shop_id bigint NOT NULL,
  order_sn text NOT NULL,
  status_shopee text NOT NULL,
  situacao text NOT NULL DEFAULT 'recebido' CHECK (situacao IN ('recebido','processado','erro','cancelado')),
  total numeric(14,2),
  comprador text,
  pedido_id uuid REFERENCES public.pedidos(id),
  nfe_id uuid REFERENCES public.nfe(id),
  erro text,
  detalhe jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shop_id, order_sn)
);
CREATE INDEX shopee_pedidos_empresa_idx ON public.shopee_pedidos (empresa_id, created_at DESC);
CREATE INDEX shopee_pedidos_pedido_idx ON public.shopee_pedidos (pedido_id);
CREATE INDEX shopee_pedidos_nfe_idx ON public.shopee_pedidos (nfe_id);
GRANT SELECT ON public.shopee_pedidos TO authenticated;
GRANT ALL ON public.shopee_pedidos TO service_role;
ALTER TABLE public.shopee_pedidos ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public._shopee_gestao(p_empresa uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.ativo AND p.empresa_id = p_empresa)
     AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor'))
     AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = p_empresa AND l.modulo = 'shopee');
$$;
REVOKE EXECUTE ON FUNCTION public._shopee_gestao(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public._shopee_gestao(uuid) TO authenticated, service_role;

CREATE POLICY shopee_lojas_ler ON public.shopee_lojas FOR SELECT TO authenticated USING ((SELECT public._shopee_gestao(empresa_id)));
CREATE POLICY shopee_pedidos_ler ON public.shopee_pedidos FOR SELECT TO authenticated USING ((SELECT public._shopee_gestao(empresa_id)));
CREATE POLICY shopee_produtos_ler ON public.shopee_produtos FOR SELECT TO authenticated USING ((SELECT public._shopee_gestao(empresa_id)));
CREATE POLICY shopee_produtos_inserir ON public.shopee_produtos FOR INSERT TO authenticated
  WITH CHECK ((SELECT public._shopee_gestao(empresa_id)) AND EXISTS (SELECT 1 FROM public.produtos p WHERE p.id = produto_id AND p.tenant_id = (SELECT public.current_tenant_id())));
CREATE POLICY shopee_produtos_alterar ON public.shopee_produtos FOR UPDATE TO authenticated
  USING ((SELECT public._shopee_gestao(empresa_id)))
  WITH CHECK ((SELECT public._shopee_gestao(empresa_id)) AND EXISTS (SELECT 1 FROM public.produtos p WHERE p.id = produto_id AND p.tenant_id = (SELECT public.current_tenant_id())));
CREATE POLICY shopee_produtos_excluir ON public.shopee_produtos FOR DELETE TO authenticated USING ((SELECT public._shopee_gestao(empresa_id)));

CREATE POLICY salao_restrito ON public.shopee_lojas AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito())) WITH CHECK ((SELECT NOT public.eh_salao_restrito()));
CREATE POLICY salao_restrito ON public.shopee_produtos AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito())) WITH CHECK ((SELECT NOT public.eh_salao_restrito()));
CREATE POLICY salao_restrito ON public.shopee_pedidos AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito())) WITH CHECK ((SELECT NOT public.eh_salao_restrito()));
CREATE POLICY contador_restrito ON public.shopee_lojas AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_contador_restrito())) WITH CHECK ((SELECT NOT public.eh_contador_restrito()));
CREATE POLICY contador_restrito ON public.shopee_produtos AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_contador_restrito())) WITH CHECK ((SELECT NOT public.eh_contador_restrito()));
CREATE POLICY contador_restrito ON public.shopee_pedidos AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_contador_restrito())) WITH CHECK ((SELECT NOT public.eh_contador_restrito()));

-- Gera a venda de um pedido pago da Shopee. Só service_role. Roda em nome do usuário que conectou a loja,
-- para reaproveitar as mesmas regras de estoque (sem saldo negativo) e de nota das telas.
CREATE OR REPLACE FUNCTION public.shopee_gerar_venda(p_shop_id bigint, p_order_sn text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_sp public.shopee_pedidos;
  v_loja public.shopee_lojas;
  v_dep public.depositos;
  v_cli uuid;
  v_ped uuid;
  v_nfe uuid;
  v_it jsonb;
  v_prod public.produtos;
  v_qtd numeric;
  v_preco numeric;
  v_sub numeric := 0;
  v_nome text;
  v_numero bigint;
  v_nfe_erro text;
BEGIN
  SELECT * INTO v_sp FROM public.shopee_pedidos WHERE shop_id = p_shop_id AND order_sn = p_order_sn FOR UPDATE;
  IF v_sp.id IS NULL THEN RAISE EXCEPTION 'Pedido Shopee não registrado'; END IF;
  IF v_sp.pedido_id IS NOT NULL THEN RETURN jsonb_build_object('pedido_id', v_sp.pedido_id, 'nfe_id', v_sp.nfe_id, 'repetido', true); END IF;
  SELECT * INTO v_loja FROM public.shopee_lojas WHERE shop_id = p_shop_id AND ativo;
  IF v_loja.id IS NULL THEN RAISE EXCEPTION 'Loja Shopee não conectada'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.empresa_modulos_liberados WHERE empresa_id = v_loja.empresa_id AND modulo = 'shopee') THEN
    RAISE EXCEPTION 'Adicional Shopee não liberado para a empresa';
  END IF;
  IF jsonb_typeof(v_sp.detalhe -> 'item_list') <> 'array' OR jsonb_array_length(v_sp.detalhe -> 'item_list') = 0 THEN
    RAISE EXCEPTION 'Pedido sem itens';
  END IF;

  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', v_loja.usuario_id, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', v_loja.usuario_id::text, true);
  IF public.current_tenant_id() IS DISTINCT FROM v_loja.tenant_id THEN RAISE EXCEPTION 'Usuário da integração não pertence mais à empresa'; END IF;

  SELECT * INTO v_dep FROM public.depositos d WHERE d.tenant_id = v_loja.tenant_id AND d.ativo
    AND (v_loja.deposito_id IS NULL OR d.id = v_loja.deposito_id) ORDER BY d.created_at LIMIT 1;
  IF v_dep.id IS NULL THEN RAISE EXCEPTION 'Escolha o depósito da loja Shopee'; END IF;

  v_nome := 'Shopee - ' || coalesce(nullif(v_sp.comprador, ''), 'comprador');
  SELECT id INTO v_cli FROM public.clientes WHERE tenant_id = v_loja.tenant_id AND nome = v_nome AND ativo LIMIT 1;
  IF v_cli IS NULL THEN
    INSERT INTO public.clientes (tenant_id, empresa_id, nome) VALUES (v_loja.tenant_id, v_loja.empresa_id, v_nome) RETURNING id INTO v_cli;
  END IF;

  INSERT INTO public.pedidos (tenant_id, empresa_id, filial_id, cliente_id, deposito_id, situacao, origem, forma_pagamento,
    subtotal, desconto, frete, total, observacoes)
  VALUES (v_loja.tenant_id, v_loja.empresa_id, v_dep.filial_id, v_cli, v_dep.id, 'aprovado', 'shopee', 'shopee',
    0, 0, 0, 0, 'Pedido Shopee ' || p_order_sn)
  RETURNING id, numero INTO v_ped, v_numero;

  FOR v_it IN SELECT * FROM jsonb_array_elements(v_sp.detalhe -> 'item_list') LOOP
    v_prod := NULL;
    SELECT p.* INTO v_prod FROM public.shopee_produtos sp JOIN public.produtos p ON p.id = sp.produto_id
     WHERE sp.empresa_id = v_loja.empresa_id AND sp.item_id = (v_it ->> 'item_id')::bigint
       AND sp.model_id = coalesce((v_it ->> 'model_id')::bigint, 0) LIMIT 1;
    IF v_prod.id IS NULL THEN
      SELECT p.* INTO v_prod FROM public.produtos p WHERE p.tenant_id = v_loja.tenant_id
        AND p.codigo_interno = coalesce(nullif(v_it ->> 'model_sku', ''), nullif(v_it ->> 'item_sku', '')) LIMIT 1;
    END IF;
    IF v_prod.id IS NULL THEN
      RAISE EXCEPTION 'Produto da Shopee sem vínculo no ERP: %', coalesce(v_it ->> 'item_name', v_it ->> 'item_id');
    END IF;
    v_qtd := coalesce((v_it ->> 'model_quantity_purchased')::numeric, 0);
    v_preco := coalesce((v_it ->> 'model_discounted_price')::numeric, (v_it ->> 'model_original_price')::numeric, 0);
    IF v_qtd <= 0 THEN RAISE EXCEPTION 'Quantidade inválida no pedido'; END IF;
    INSERT INTO public.pedido_itens (tenant_id, pedido_id, produto_id, quantidade, unidade, preco_unitario, desconto, total)
    VALUES (v_loja.tenant_id, v_ped, v_prod.id, v_qtd, v_prod.unidade, v_preco, 0, round(v_qtd * v_preco, 2));
    v_sub := v_sub + round(v_qtd * v_preco, 2);
    PERFORM public.registrar_movimentacao_interno(v_prod.id, v_dep.id, 'saida'::mov_tipo, v_qtd,
      'Venda Shopee ' || p_order_sn, 'PED-' || v_numero, NULL, NULL);
  END LOOP;

  UPDATE public.pedidos SET subtotal = v_sub, total = v_sub WHERE id = v_ped;

  IF v_loja.emitir_nfe THEN
    BEGIN
      v_nfe := public.gerar_nfe_agrupada(ARRAY[v_ped], 'Venda de mercadoria - Shopee');
    EXCEPTION WHEN OTHERS THEN
      v_nfe_erro := SQLERRM;
    END;
  END IF;

  UPDATE public.shopee_pedidos SET pedido_id = v_ped, nfe_id = v_nfe, situacao = 'processado',
    erro = CASE WHEN v_nfe_erro IS NOT NULL THEN 'Venda gerada; nota não gerada: ' || v_nfe_erro END, updated_at = now()
   WHERE id = v_sp.id;
  RETURN jsonb_build_object('pedido_id', v_ped, 'nfe_id', v_nfe, 'repetido', false);
END $$;
REVOKE EXECUTE ON FUNCTION public.shopee_gerar_venda(bigint, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.shopee_gerar_venda(bigint, text) TO service_role;