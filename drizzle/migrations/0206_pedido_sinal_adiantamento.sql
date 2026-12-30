ALTER TABLE public.contas_receber ADD COLUMN IF NOT EXISTS sinal boolean NOT NULL DEFAULT false;
ALTER TABLE public.contas_receber ADD COLUMN IF NOT EXISTS sinal_chave uuid;
CREATE UNIQUE INDEX IF NOT EXISTS contas_receber_sinal_chave_uq
  ON public.contas_receber (tenant_id, sinal_chave) WHERE sinal_chave IS NOT NULL;
CREATE INDEX IF NOT EXISTS contas_receber_pedido_sinal_idx
  ON public.contas_receber (pedido_id) WHERE sinal;

-- só a rotina do sinal marca o título como sinal
CREATE OR REPLACE FUNCTION public._contas_receber_sinal_guarda()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF public._direto() AND (
       (TG_OP = 'INSERT' AND (NEW.sinal OR NEW.sinal_chave IS NOT NULL))
    OR (TG_OP = 'UPDATE' AND (NEW.sinal IS DISTINCT FROM OLD.sinal
                              OR NEW.sinal_chave IS DISTINCT FROM OLD.sinal_chave))) THEN
    RAISE EXCEPTION 'O sinal do pedido é registrado pelo botão Receber sinal do pedido';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS contas_receber_sinal_guarda ON public.contas_receber;
CREATE TRIGGER contas_receber_sinal_guarda BEFORE INSERT OR UPDATE ON public.contas_receber
  FOR EACH ROW EXECUTE FUNCTION public._contas_receber_sinal_guarda();

-- recebe o sinal: cria o título do sinal e dá baixa no caixa aberto
CREATE OR REPLACE FUNCTION public.pedido_receber_sinal(
  p_pedido_id uuid, p_valor numeric, p_forma public.forma_pagamento DEFAULT 'pix',
  p_chave uuid DEFAULT NULL, p_observacao text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_tenant uuid := public.current_tenant_id();
  p public.pedidos;
  v_caixa uuid;
  v_conta uuid;
  v_sinais numeric;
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
  IF EXISTS (SELECT 1 FROM public.contas_receber
              WHERE pedido_id = p.id AND situacao <> 'cancelado' AND NOT sinal) THEN
    RAISE EXCEPTION 'Este pedido já tem parcelas geradas: use Receber pagamento';
  END IF;

  SELECT coalesce(sum(valor), 0) INTO v_sinais FROM public.contas_receber
   WHERE pedido_id = p.id AND situacao <> 'cancelado' AND sinal;
  v_saldo := round(p.total, 2) - v_sinais;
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
REVOKE ALL ON FUNCTION public.pedido_receber_sinal(uuid, numeric, public.forma_pagamento, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pedido_receber_sinal(uuid, numeric, public.forma_pagamento, uuid, text) TO authenticated;

-- as parcelas do pedido cobrem só o que falta depois do sinal
CREATE OR REPLACE FUNCTION public.gerar_contas_receber_interno(p_pedido_id uuid, p_parcelas integer DEFAULT 1, p_primeiro_vencimento date DEFAULT NULL::date, p_forma forma_pagamento DEFAULT 'boleto'::forma_pagamento)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_tenant uuid := public.current_tenant_id();
  p public.pedidos;
  v_existe int;
  v_sinais numeric;
  v_base numeric;
  v_n int := greatest(1, coalesce(p_parcelas,1));
  i int;
begin
  PERFORM public.exige_nao_salao();
  select * into p from public.pedidos where id = p_pedido_id and tenant_id = v_tenant;
  if p.id is null then raise exception 'Pedido não encontrado nesta empresa'; end if;
  if p.situacao = 'cancelado' then raise exception 'Pedido cancelado'; end if;

  select count(*) into v_existe from public.contas_receber
    where pedido_id = p.id and situacao <> 'cancelado' and not sinal;
  if v_existe > 0 then raise exception 'Este pedido já possui contas a receber'; end if;

  select coalesce(sum(valor), 0) into v_sinais from public.contas_receber
    where pedido_id = p.id and situacao <> 'cancelado' and sinal;
  v_base := round(p.total, 2) - v_sinais;
  if v_base <= 0.001 then raise exception 'O sinal já cobre o valor do pedido: não há saldo para parcelar'; end if;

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
  v_restante numeric := p_valor;
  v_no_caixa numeric := 0;
  v_contas int := 0;
  c record;
  v_aplicar numeric;
begin PERFORM public.exige_nao_contador();
  PERFORM public.exige_nao_salao();
  PERFORM public.exige_papel(ARRAY['administrador', 'gestor', 'financeiro', 'caixa']::text[]);
  if v_tenant is null then raise exception 'Usuário sem empresa vinculada'; end if;
  select * into p from public.pedidos where id = p_pedido_id and tenant_id = v_tenant;
  if p.id is null then raise exception 'Pedido não encontrado nesta empresa'; end if;
  if p.situacao = 'cancelado' then raise exception 'Pedido cancelado'; end if;
  if p_valor is null or p_valor <= 0 then raise exception 'Informe o valor recebido'; end if;

  if p_forma in ('crediario', 'boleto') or coalesce(p_parcelas, 1) > 1 then
    if not exists (select 1 from public.contas_receber
                    where pedido_id = p.id and situacao <> 'cancelado' and not sinal) then
      v_contas := public.gerar_contas_receber_interno(p.id, greatest(coalesce(p_parcelas,1),1),
        coalesce(p_primeiro_vencimento, current_date + 30), p_forma);
    end if;
  else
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