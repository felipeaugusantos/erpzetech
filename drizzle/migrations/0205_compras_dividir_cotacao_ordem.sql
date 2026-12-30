-- Divide a compra em um pedido por fornecedor com o menor preço de cada item.
CREATE OR REPLACE FUNCTION public.compra_dividir_por_cotacao(p_compra_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_tenant uuid := public.current_tenant_id();
  c public.compras;
  q public.compra_cotacoes;
  g record;
  v_alvo uuid; v_sub numeric; v_sem text;
  v_res jsonb := '[]'::jsonb;
BEGIN
  PERFORM public.exige_nao_contador();
  PERFORM public.exige_nao_salao();
  PERFORM public.exige_papel(ARRAY['administrador', 'gestor', 'comprador']);
  SELECT * INTO c FROM public.compras WHERE id = p_compra_id AND tenant_id = v_tenant FOR UPDATE;
  IF c.id IS NULL THEN RAISE EXCEPTION 'Compra não encontrada nesta empresa'; END IF;
  IF NOT public.pode_filial(c.filial_id) THEN RAISE EXCEPTION 'Compra de outra filial'; END IF;
  IF c.situacao::text NOT IN ('rascunho', 'cotacao') THEN RAISE EXCEPTION 'A compra já saiu da fase de cotação'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.compra_itens WHERE compra_id = c.id) THEN
    RAISE EXCEPTION 'Inclua ao menos um produto na compra';
  END IF;

  DROP TABLE IF EXISTS pg_temp._compra_vencedores;
  CREATE TEMP TABLE _compra_vencedores ON COMMIT DROP AS
    SELECT DISTINCT ON (ci.id) ci.id AS item_id, cq.id AS cotacao_id, cq.fornecedor_id,
           cci.custo_unitario, round(ci.quantidade * cci.custo_unitario, 2) AS total
      FROM public.compra_itens ci
      JOIN public.compra_cotacao_itens cci ON cci.compra_item_id = ci.id AND cci.custo_unitario > 0
      JOIN public.compra_cotacoes cq ON cq.id = cci.cotacao_id AND cq.compra_id = c.id AND cq.fornecedor_id IS NOT NULL
     WHERE ci.compra_id = c.id
     ORDER BY ci.id, cci.custo_unitario, cq.prazo_entrega_dias NULLS LAST, cq.created_at, cq.id;

  IF NOT EXISTS (SELECT 1 FROM _compra_vencedores) THEN
    RAISE EXCEPTION 'Nenhuma proposta tem preço por produto: importe a resposta dos fornecedores antes de dividir';
  END IF;
  SELECT string_agg(coalesce(p.descricao, 'produto'), ', ') INTO v_sem
    FROM public.compra_itens ci LEFT JOIN public.produtos p ON p.id = ci.produto_id
   WHERE ci.compra_id = c.id AND NOT EXISTS (SELECT 1 FROM _compra_vencedores v WHERE v.item_id = ci.id);
  IF v_sem IS NOT NULL THEN
    RAISE EXCEPTION 'Sem preço em nenhuma proposta: %. Retire do pedido ou importe o preço antes de dividir', v_sem;
  END IF;

  UPDATE public.compra_itens ci SET custo_unitario = v.custo_unitario, total = v.total
    FROM _compra_vencedores v WHERE v.item_id = ci.id;

  FOR g IN
    SELECT v.fornecedor_id, (array_agg(v.cotacao_id ORDER BY v.total DESC))[1] AS cotacao_id,
           array_agg(v.item_id) AS itens, sum(v.total) AS total,
           row_number() OVER (ORDER BY sum(v.total) DESC, v.fornecedor_id) AS pos
      FROM _compra_vencedores v GROUP BY v.fornecedor_id ORDER BY pos DESC
  LOOP
    SELECT * INTO q FROM public.compra_cotacoes WHERE id = g.cotacao_id;
    -- o fornecedor de maior valor fica com a compra original e é tratado por último, quando só restam os itens dele
    IF g.pos = 1 THEN
      v_alvo := c.id;
      UPDATE public.compra_cotacoes SET escolhida = (id = g.cotacao_id) WHERE compra_id = c.id;
    ELSE
      INSERT INTO public.compras (tenant_id, empresa_id, filial_id, deposito_id, origem, observacoes, solicitante_id)
      VALUES (v_tenant, c.empresa_id, c.filial_id, c.deposito_id, 'cotacao_dividida',
              'Dividido da compra nº ' || c.numero || coalesce(E'\n' || c.observacoes, ''), c.solicitante_id)
      RETURNING id INTO v_alvo;
      UPDATE public.compra_itens SET compra_id = v_alvo WHERE id = ANY (g.itens);
    END IF;
    SELECT coalesce(sum(total), 0) INTO v_sub FROM public.compra_itens WHERE compra_id = v_alvo;
    UPDATE public.compras
       SET fornecedor_id = g.fornecedor_id,
           condicao_pagamento = coalesce(q.condicao_pagamento, CASE WHEN g.pos = 1 THEN condicao_pagamento END),
           previsao_entrega = CASE WHEN q.prazo_entrega_dias IS NOT NULL THEN current_date + q.prazo_entrega_dias
                                   ELSE c.previsao_entrega END,
           subtotal = v_sub,
           total = GREATEST(0, v_sub - coalesce(desconto, 0) + coalesce(frete, 0)),
           situacao = 'pedido_enviado'::public.compra_situacao,
           aprovado_por = auth.uid(), aprovado_em = now()
     WHERE id = v_alvo;
    v_res := v_res || (SELECT jsonb_build_object('id', x.id, 'numero', x.numero, 'total', x.total,
                         'fornecedor', (SELECT f.razao_social FROM public.fornecedores f WHERE f.id = x.fornecedor_id))
                         FROM public.compras x WHERE x.id = v_alvo);
  END LOOP;

  UPDATE public.produtos p SET custo = v.custo_unitario, updated_at = now()
    FROM _compra_vencedores v JOIN public.compra_itens ci ON ci.id = v.item_id
   WHERE p.id = ci.produto_id AND p.tenant_id = v_tenant;

  RETURN v_res;
END $$;
REVOKE ALL ON FUNCTION public.compra_dividir_por_cotacao(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compra_dividir_por_cotacao(uuid) TO authenticated;