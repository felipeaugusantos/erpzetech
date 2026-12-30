-- quanto do pedido já está coberto: sinais, dinheiro que entrou direto no caixa e títulos em aberto
CREATE OR REPLACE FUNCTION public._pedido_cobranca(p_pedido_id uuid,
  OUT o_sinais numeric, OUT o_caixa numeric, OUT o_aberto numeric, OUT o_parcelas boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT
    coalesce((SELECT sum(valor) FROM public.contas_receber
               WHERE pedido_id = p_pedido_id AND situacao <> 'cancelado' AND sinal), 0),
    greatest(0, coalesce((SELECT sum(CASE WHEN tipo IN ('venda', 'recebimento') THEN valor
                                          WHEN tipo = 'saida' THEN -valor ELSE 0 END)
                            FROM public.caixa_movimentos WHERE pedido_id = p_pedido_id), 0)),
    coalesce((SELECT sum(valor - valor_recebido) FROM public.contas_receber
               WHERE pedido_id = p_pedido_id AND situacao IN ('aberto', 'parcial')), 0),
    EXISTS (SELECT 1 FROM public.contas_receber
             WHERE pedido_id = p_pedido_id AND situacao <> 'cancelado' AND NOT sinal)
$$;
REVOKE ALL ON FUNCTION public._pedido_cobranca(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.pedido_receber_sinal(
  p_pedido_id uuid, p_valor numeric, p_forma public.forma_pagamento DEFAULT 'pix',
  p_chave uuid DEFAULT NULL, p_observacao text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_tenant uuid := public.current_tenant_id();
  p public.pedidos;
  v_caixa uuid;
  v_conta uuid;
  cb record;
  v_saldo numeric;
  v_valor numeric := round(coalesce(p_valor, 0), 2);
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  PERFORM public.exige_nao_contador();
  PERFORM public.exige_nao_salao();
  PERFORM public.exige_papel(ARRAY['administrador', 'gestor', 'financeiro', 'caixa']::text[]);
  IF v_tenant IS NULL THEN RAISE EXCEPTION 'Usuário sem empresa vinculada'; END IF;

  SELECT * INTO p FROM public.pedidos WHERE id = p_pedido_id AND tenant_id = v_tenant FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Pedido não encontrado nesta empresa'; END IF;
  IF NOT public.pode_filial(p.filial_id) THEN RAISE EXCEPTION 'Pedido de outra filial'; END IF;

  -- clique repetido: devolve o sinal já lançado
  IF p_chave IS NOT NULL THEN
    SELECT id INTO v_conta FROM public.contas_receber WHERE tenant_id = v_tenant AND sinal_chave = p_chave;
    IF v_conta IS NOT NULL THEN
      RETURN jsonb_build_object('conta_id', v_conta, 'repetido', true);
    END IF;
  END IF;

  IF p.situacao = 'cancelado' THEN RAISE EXCEPTION 'Pedido cancelado'; END IF;
  IF v_valor <= 0 THEN RAISE EXCEPTION 'Informe o valor do sinal'; END IF;
  IF p_forma IN ('crediario', 'boleto') THEN
    RAISE EXCEPTION 'O sinal é recebido à vista (dinheiro, Pix, cartão ou transferência)';
  END IF;

  SELECT * INTO cb FROM public._pedido_cobranca(p.id);
  IF cb.o_parcelas THEN
    RAISE EXCEPTION 'Este pedido já tem parcelas geradas: use Receber pagamento';
  END IF;
  v_saldo := round(p.total, 2) - cb.o_sinais - cb.o_caixa;
  IF v_saldo <= 0.001 THEN RAISE EXCEPTION 'Este pedido já está todo recebido'; END IF;
  IF v_valor > v_saldo + 0.001 THEN
    RAISE EXCEPTION 'O sinal não pode passar do que falta receber do pedido (R$ %)',
      replace(to_char(greatest(v_saldo, 0), 'FM999999990.00'), '.', ',');
  END IF;

  SELECT id INTO v_caixa FROM public.caixas
   WHERE tenant_id = v_tenant AND situacao = 'aberto' ORDER BY aberto_em DESC LIMIT 1;
  IF v_caixa IS NULL THEN RAISE EXCEPTION 'Abra o caixa antes de receber o sinal'; END IF;

  INSERT INTO public.contas_receber (tenant_id, empresa_id, filial_id, cliente_id, pedido_id, descricao,
    parcela, parcelas, vencimento, valor, forma_pagamento, sinal, sinal_chave, observacoes)
  VALUES (v_tenant, p.empresa_id, p.filial_id, p.cliente_id, p.id, 'Sinal do pedido nº ' || p.numero,
    1, 1, v_hoje, v_valor, p_forma, true, p_chave, nullif(btrim(coalesce(p_observacao, '')), ''))
  RETURNING id INTO v_conta;

  PERFORM public._baixar_conta_interno('receber', v_conta, v_valor, p_forma, v_hoje,
    'Sinal do pedido nº ' || p.numero, v_caixa);

  IF p.situacao = 'aguardando_pagamento' THEN
    PERFORM public.pedido_avancar_status_interno(p.id, 'aprovado'::public.pedido_situacao,
      'Sinal recebido (' || p_forma::text || ')');
  END IF;

  RETURN jsonb_build_object('conta_id', v_conta, 'repetido', false, 'valor', v_valor,
    'saldo', round(v_saldo - v_valor, 2));
END $$;

CREATE OR REPLACE FUNCTION public.gerar_contas_receber_interno(p_pedido_id uuid, p_parcelas integer DEFAULT 1, p_primeiro_vencimento date DEFAULT NULL::date, p_forma forma_pagamento DEFAULT 'boleto'::forma_pagamento)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_tenant uuid := public.current_tenant_id();
  p public.pedidos;
  cb record;
  v_base numeric;
  v_n int := greatest(1, coalesce(p_parcelas,1));
  i int;
begin
  PERFORM public.exige_nao_salao();
  -- trava o pedido: dois cliques ou um sinal em andamento não geram cobrança em dobro
  select * into p from public.pedidos where id = p_pedido_id and tenant_id = v_tenant for update;
  if p.id is null then raise exception 'Pedido não encontrado nesta empresa'; end if;
  if p.situacao = 'cancelado' then raise exception 'Pedido cancelado'; end if;

  select * into cb from public._pedido_cobranca(p.id);
  if cb.o_parcelas then raise exception 'Este pedido já possui contas a receber'; end if;

  -- cobre só o que falta: total menos o sinal e menos o que já entrou direto no caixa
  v_base := round(p.total, 2) - cb.o_sinais - cb.o_caixa;
  if v_base <= 0.001 then
    raise exception 'Este pedido já está todo recebido: não há saldo para parcelar';
  end if;

  for i in 1..v_n loop
    insert into public.contas_receber (tenant_id, empresa_id, filial_id, cliente_id, pedido_id, descricao,
      parcela, parcelas, vencimento, valor, forma_pagamento)
    values (v_tenant, p.empresa_id, p.filial_id, p.cliente_id, p.id,
      'Pedido nº ' || p.numero, i, v_n,
      public.vencimento_parcela(coalesce(p_primeiro_vencimento, current_date), i),
      public.valor_parcela(v_base, v_n, i),
      p_forma);
  end loop;

  if p_forma = 'crediario' then
    update public.clientes set saldo_utilizado = saldo_utilizado + v_base where id = p.cliente_id;
  end if;

  return v_n;
end; $function$;

CREATE OR REPLACE FUNCTION public.pedido_checkout(p_pedido_id uuid, p_valor numeric, p_forma forma_pagamento DEFAULT 'dinheiro'::forma_pagamento, p_parcelas integer DEFAULT 1, p_primeiro_vencimento date DEFAULT NULL::date, p_observacao text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_tenant uuid := public.current_tenant_id();
  p public.pedidos;
  v_caixa uuid;
  v_restante numeric := round(coalesce(p_valor, 0), 2);
  v_no_caixa numeric := 0;
  v_contas int := 0;
  c record;
  cb record;
  v_pode numeric;
  v_aplicar numeric;
begin PERFORM public.exige_nao_contador();
  PERFORM public.exige_nao_salao();
  PERFORM public.exige_papel(ARRAY['administrador', 'gestor', 'financeiro', 'caixa']::text[]);
  if v_tenant is null then raise exception 'Usuário sem empresa vinculada'; end if;
  -- trava o pedido: recebimentos simultâneos enxergam o saldo um do outro
  select * into p from public.pedidos where id = p_pedido_id and tenant_id = v_tenant for update;
  if p.id is null then raise exception 'Pedido não encontrado nesta empresa'; end if;
  if p.situacao = 'cancelado' then raise exception 'Pedido cancelado'; end if;
  if v_restante <= 0 then raise exception 'Informe o valor recebido'; end if;

  if p_forma in ('crediario', 'boleto') or coalesce(p_parcelas, 1) > 1 then
    if not exists (select 1 from public.contas_receber
                    where pedido_id = p.id and situacao <> 'cancelado' and not sinal) then
      v_contas := public.gerar_contas_receber_interno(p.id, greatest(coalesce(p_parcelas,1),1),
        coalesce(p_primeiro_vencimento, current_date + 30), p_forma);
    end if;
  else
    -- à vista: nunca recebe mais do que falta (parcelas em aberto, ou o saldo quando não há parcelas)
    select * into cb from public._pedido_cobranca(p.id);
    v_pode := cb.o_aberto + case when cb.o_parcelas then 0
                                 else greatest(round(p.total, 2) - cb.o_sinais - cb.o_caixa, 0) end;
    if v_pode <= 0.001 then raise exception 'Este pedido já está todo recebido'; end if;
    if v_restante > v_pode + 0.001 then
      raise exception 'O valor passa do que falta receber deste pedido (R$ %)',
        replace(to_char(v_pode, 'FM999999990.00'), '.', ',');
    end if;

    select id into v_caixa from public.caixas
      where tenant_id = v_tenant and situacao = 'aberto'
      order by aberto_em desc limit 1;
    if v_caixa is null then raise exception 'Abra o caixa antes de receber o pagamento'; end if;

    for c in select id, valor, valor_recebido from public.contas_receber
      where pedido_id = p.id and situacao in ('aberto','parcial')
      order by vencimento loop
      exit when v_restante <= 0;
      v_aplicar := least(v_restante, c.valor - c.valor_recebido);
      if v_aplicar > 0 then
        perform public._baixar_conta_interno('receber', c.id, v_aplicar, p_forma, current_date,
          coalesce(p_observacao, 'Checkout do pedido nº ' || p.numero), v_caixa);
        v_restante := v_restante - v_aplicar;
        v_no_caixa := v_no_caixa + v_aplicar;
      end if;
    end loop;

    if v_restante > 0 then
      perform public.caixa_lancar(v_caixa, 'recebimento'::caixa_mov_tipo, v_restante,
        coalesce(p_observacao, 'Checkout do pedido nº ' || p.numero), p_forma, p.deposito_id, p.id);
      v_no_caixa := v_no_caixa + v_restante;
      v_restante := 0;
    end if;
  end if;

  update public.pedidos
    set forma_pagamento = p_forma,
        condicao_pagamento = case when coalesce(p_parcelas,1) > 1 then p_parcelas || 'x'
                                  else coalesce(condicao_pagamento, 'à vista') end
    where id = p.id;

  if p.situacao = 'aguardando_pagamento' then
    perform public.pedido_avancar_status_interno(p.id, 'aprovado'::pedido_situacao,
      'Pagamento recebido no checkout (' || p_forma::text || ')');
  end if;

  return jsonb_build_object('caixa', v_no_caixa, 'contas_geradas', v_contas);
end; $function$;