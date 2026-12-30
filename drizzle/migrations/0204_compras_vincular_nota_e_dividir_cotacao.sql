ALTER TABLE public.compras ADD COLUMN IF NOT EXISTS pedido_origem_id uuid REFERENCES public.compras(id);
CREATE INDEX IF NOT EXISTS compras_pedido_origem_idx ON public.compras (pedido_origem_id) WHERE pedido_origem_id IS NOT NULL;
COMMENT ON COLUMN public.compras.pedido_origem_id IS 'Pedido de compra que esta nota de entrada atendeu; gravado só por compra_vincular_nota';

-- o vínculo só nasce pela função: escrita direta não cria nem troca
CREATE OR REPLACE FUNCTION public._compras_pedido_origem_guarda()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF public._direto() AND ((TG_OP = 'INSERT' AND NEW.pedido_origem_id IS NOT NULL)
       OR (TG_OP = 'UPDATE' AND NEW.pedido_origem_id IS DISTINCT FROM OLD.pedido_origem_id)) THEN
    RAISE EXCEPTION 'O vínculo da nota com o pedido é feito pela entrada da nota';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_compras_pedido_origem_guarda ON public.compras;
CREATE TRIGGER trg_compras_pedido_origem_guarda BEFORE INSERT OR UPDATE ON public.compras
  FOR EACH ROW EXECUTE FUNCTION public._compras_pedido_origem_guarda();

-- Liga a compra criada pela nota a um pedido já emitido e dá baixa no pedido. Não mexe em estoque nem em contas a pagar.
CREATE OR REPLACE FUNCTION public.compra_vincular_nota(p_pedido_id uuid, p_nota_compra_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_tenant uuid := public.current_tenant_id();
  ped public.compras;
  nota public.compras;
  r record; oi record;
  v_resta numeric; v_usar numeric; v_achou boolean; v_custo_ped numeric;
  v_aplicado numeric := 0;
  v_div jsonb := '[]'::jsonb;
  v_sit public.compra_situacao;
BEGIN
  PERFORM public.exige_nao_contador();
  PERFORM public.exige_nao_salao();
  PERFORM public.exige_papel(ARRAY['administrador', 'gestor', 'comprador', 'estoquista']);
  IF p_pedido_id = p_nota_compra_id THEN RAISE EXCEPTION 'Escolha um pedido diferente da nota'; END IF;
  SELECT * INTO ped FROM public.compras WHERE id = p_pedido_id AND tenant_id = v_tenant FOR UPDATE;
  SELECT * INTO nota FROM public.compras WHERE id = p_nota_compra_id AND tenant_id = v_tenant FOR UPDATE;
  IF ped.id IS NULL THEN RAISE EXCEPTION 'Pedido de compra não encontrado nesta empresa'; END IF;
  IF nota.id IS NULL THEN RAISE EXCEPTION 'Nota de entrada não encontrada nesta empresa'; END IF;
  IF NOT public.pode_filial(ped.filial_id) OR NOT public.pode_filial(nota.filial_id) THEN
    RAISE EXCEPTION 'Pedido ou nota de outra filial';
  END IF;
  IF nota.origem IS DISTINCT FROM 'xml_nfe' THEN RAISE EXCEPTION 'Só uma nota importada pode ser ligada a um pedido'; END IF;
  IF nota.pedido_origem_id IS NOT NULL THEN RAISE EXCEPTION 'Esta nota já está ligada a um pedido'; END IF;
  IF ped.origem = 'xml_nfe' THEN RAISE EXCEPTION 'Escolha um pedido de compra, não outra nota'; END IF;
  IF ped.situacao::text NOT IN ('aprovado', 'pedido_enviado', 'parcialmente_recebido') THEN
    RAISE EXCEPTION 'O pedido precisa estar aprovado, enviado ou parcialmente recebido';
  END IF;
  IF ped.fornecedor_id IS DISTINCT FROM nota.fornecedor_id THEN
    RAISE EXCEPTION 'A nota e o pedido são de fornecedores diferentes';
  END IF;

  FOR r IN
    SELECT ci.produto_id, sum(ci.quantidade) AS qtd,
           sum(ci.quantidade * ci.custo_unitario) / nullif(sum(ci.quantidade), 0) AS custo,
           (SELECT p.descricao FROM public.produtos p WHERE p.id = ci.produto_id) AS descricao
      FROM public.compra_itens ci WHERE ci.compra_id = nota.id AND ci.produto_id IS NOT NULL
     GROUP BY ci.produto_id
  LOOP
    v_resta := r.qtd; v_achou := false; v_custo_ped := NULL;
    FOR oi IN SELECT id, quantidade, quantidade_recebida, custo_unitario FROM public.compra_itens
               WHERE compra_id = ped.id AND produto_id = r.produto_id ORDER BY created_at, id LOOP
      v_achou := true;
      v_custo_ped := coalesce(v_custo_ped, oi.custo_unitario);
      v_usar := least(v_resta, greatest(oi.quantidade - coalesce(oi.quantidade_recebida, 0), 0));
      IF v_usar > 0 THEN
        UPDATE public.compra_itens SET quantidade_recebida = coalesce(quantidade_recebida, 0) + v_usar WHERE id = oi.id;
        v_resta := v_resta - v_usar; v_aplicado := v_aplicado + v_usar;
      END IF;
    END LOOP;
    IF NOT v_achou THEN
      v_div := v_div || jsonb_build_object('tipo', 'fora_do_pedido', 'produto', r.descricao, 'quantidade', r.qtd);
    ELSE
      IF v_resta > 0 THEN
        v_div := v_div || jsonb_build_object('tipo', 'quantidade_a_mais', 'produto', r.descricao, 'quantidade', v_resta);
      END IF;
      IF coalesce(v_custo_ped, 0) > 0 AND r.custo > v_custo_ped * 1.01 THEN
        v_div := v_div || jsonb_build_object('tipo', 'custo_acima', 'produto', r.descricao,
          'custo_nota', round(r.custo, 4), 'custo_pedido', v_custo_ped);
      END IF;
    END IF;
  END LOOP;

  IF v_aplicado = 0 THEN
    RAISE EXCEPTION 'Nenhum item da nota está pendente neste pedido';
  END IF;

  FOR oi IN SELECT ci.quantidade - coalesce(ci.quantidade_recebida, 0) AS falta, p.descricao
              FROM public.compra_itens ci LEFT JOIN public.produtos p ON p.id = ci.produto_id
             WHERE ci.compra_id = ped.id AND ci.quantidade > coalesce(ci.quantidade_recebida, 0) LOOP
    v_div := v_div || jsonb_build_object('tipo', 'falta_chegar', 'produto', oi.descricao, 'quantidade', oi.falta);
  END LOOP;

  v_sit := CASE WHEN EXISTS (SELECT 1 FROM public.compra_itens WHERE compra_id = ped.id AND quantidade > coalesce(quantidade_recebida, 0))
                THEN 'parcialmente_recebido' ELSE 'recebido' END::public.compra_situacao;
  UPDATE public.compras SET situacao = v_sit WHERE id = ped.id;
  UPDATE public.compras SET pedido_origem_id = ped.id WHERE id = nota.id;

  RETURN jsonb_build_object('pedido_id', ped.id, 'pedido_numero', ped.numero, 'situacao', v_sit, 'divergencias', v_div);
END $$;
REVOKE ALL ON FUNCTION public.compra_vincular_nota(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compra_vincular_nota(uuid, uuid) TO authenticated;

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
  v_alvo uuid; v_primeiro boolean := true; v_sub numeric; v_sem text;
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
           array_agg(v.item_id) AS itens, sum(v.total) AS total
      FROM _compra_vencedores v GROUP BY v.fornecedor_id ORDER BY sum(v.total) DESC, v.fornecedor_id
  LOOP
    SELECT * INTO q FROM public.compra_cotacoes WHERE id = g.cotacao_id;
    IF v_primeiro THEN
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
           condicao_pagamento = coalesce(q.condicao_pagamento, CASE WHEN v_primeiro THEN condicao_pagamento END),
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
    v_primeiro := false;
  END LOOP;

  UPDATE public.produtos p SET custo = v.custo_unitario, updated_at = now()
    FROM _compra_vencedores v JOIN public.compra_itens ci ON ci.id = v.item_id
   WHERE p.id = ci.produto_id AND p.tenant_id = v_tenant;

  RETURN v_res;
END $$;
REVOKE ALL ON FUNCTION public.compra_dividir_por_cotacao(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compra_dividir_por_cotacao(uuid) TO authenticated;