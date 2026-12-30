-- 1. Vínculo do código do fornecedor com o produto: leitura só de quem importa; escrita só pela importação
DROP POLICY IF EXISTS nfe_entrada_produtos_tenant ON public.nfe_entrada_produtos;
DROP POLICY IF EXISTS nfe_entrada_produtos_ler ON public.nfe_entrada_produtos;
CREATE POLICY nfe_entrada_produtos_ler ON public.nfe_entrada_produtos
  FOR SELECT TO authenticated
  USING (tenant_id = (SELECT public.current_tenant_id())
         AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador'))
           OR (SELECT public.has_role((SELECT auth.uid()), 'gestor'))
           OR (SELECT public.has_role((SELECT auth.uid()), 'comprador'))
           OR (SELECT public.has_role((SELECT auth.uid()), 'estoquista'))));

-- 2. Filial, CNPJ do destinatário e limites nas rotinas de entrada (acrescenta as conferências ao corpo atual)
CREATE FUNCTION pg_temp._troca(p_texto text, p_ancora text, p_novo text) RETURNS text
LANGUAGE plpgsql AS $t$
BEGIN
  IF position(p_ancora IN p_texto) = 0 THEN
    RAISE EXCEPTION 'Trecho não encontrado na função: %', p_ancora;
  END IF;
  RETURN replace(p_texto, p_ancora, p_ancora || p_novo);
END $t$;

DO $mig$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('public.importar_nfe_entrada(jsonb,jsonb,jsonb,uuid,boolean,integer,date)'::regprocedure);
  IF position('pode_filial' IN d) = 0 THEN
    d := pg_temp._troca(d, $a$v_chave text := nullif(p_nota->>'chave','');$a$, $n$
  v_dest text := upper(regexp_replace(coalesce(p_nota->>'destinatario_cnpj',''), '[^0-9A-Za-z]', '', 'g'));$n$);
    d := pg_temp._troca(d, $a$if v_dep.id is null then raise exception 'Depósito não encontrado nesta empresa'; end if;$a$, $n$
  if not public.pode_filial(v_dep.filial_id) then
    raise exception 'Este depósito é de outra filial: a entrada só pode ser feita na sua filial';
  end if;
  if v_chave is not null and v_chave !~ '^[0-9A-Za-z-]{1,60}$' then
    raise exception 'Chave da nota inválida';
  end if;
  if jsonb_typeof(p_itens) = 'array' and jsonb_array_length(p_itens) > 990 then
    raise exception 'A nota tem itens demais (limite de 990)';
  end if;
  if coalesce(p_parcelas, 1) > 120 then
    raise exception 'Número de parcelas acima do limite (120)';
  end if;
  if coalesce(p_vencimento, (p_nota->>'primeiro_vencimento')::date, current_date)
       not between date '2000-01-01' and current_date + 3650 then
    raise exception 'Vencimento fora do intervalo aceito';
  end if;
  if coalesce(nullif(p_nota->>'frete','')::numeric, 0) not between 0 and 999999999999
     or coalesce(nullif(p_nota->>'desconto','')::numeric, 0) not between 0 and 999999999999
     or coalesce(nullif(p_nota->>'total','')::numeric, 0) not between 0 and 999999999999 then
    raise exception 'Frete, desconto ou total da nota inválido';
  end if;
  -- nota emitida para outro CNPJ não entra (só confere quando a conta tem CNPJ cadastrado)
  if length(v_dest) = 14
     and exists (select 1 from public.empresas e where e.tenant_id = v_tenant
                  and length(regexp_replace(upper(coalesce(e.cnpj,'')), '[^0-9A-Z]', '', 'g')) = 14)
     and not exists (select 1 from public.empresas e where e.tenant_id = v_tenant
                      and regexp_replace(upper(coalesce(e.cnpj,'')), '[^0-9A-Z]', '', 'g') = v_dest)
     and not exists (select 1 from public.filiais f where f.tenant_id = v_tenant
                      and regexp_replace(upper(coalesce(f.cnpj,'')), '[^0-9A-Z]', '', 'g') = v_dest) then
    raise exception 'Esta nota foi emitida para outro CNPJ (%), que não é de nenhuma empresa desta conta', v_dest;
  end if;$n$);
    d := pg_temp._troca(d, $a$if v_qtd <= 0 then continue; end if;$a$, $n$
    if v_qtd > 999999999 or v_custo not between 0 and 999999999999
       or coalesce(nullif(it->>'preco_venda','')::numeric, 0) not between 0 and 999999999999 then
      raise exception 'Quantidade, custo ou preço inválido no item %', v_seq;
    end if;$n$);
    EXECUTE d;
  END IF;

  d := pg_get_functiondef('public.nfe_entrada_vincular_cte(uuid,jsonb,date)'::regprocedure);
  IF position('pode_filial' IN d) = 0 THEN
    d := pg_temp._troca(d, $a$if c.id is null then raise exception 'Nota importada não encontrada'; end if;$a$, $n$
  if not public.pode_filial(c.filial_id) then
    raise exception 'Esta nota é de outra filial';
  end if;
  if v_valor > 999999999999
     or coalesce(nullif(p_cte->>'icms','')::numeric, 0) not between 0 and v_valor then
    raise exception 'Valor do frete ou do ICMS do CT-e inválido';
  end if;$n$);
    EXECUTE d;
  END IF;

  d := pg_get_functiondef('public.receber_compra(uuid,jsonb,text,text,boolean,date,integer)'::regprocedure);
  IF position('pode_filial' IN d) = 0 THEN
    d := pg_temp._troca(d, $a$if c.id is null then raise exception 'Compra não encontrada nesta empresa'; end if;$a$, $n$
  if not public.pode_filial(c.filial_id) then
    raise exception 'Esta compra é de outra filial';
  end if;
  if coalesce(p_parcelas, 1) > 120 then
    raise exception 'Número de parcelas acima do limite (120)';
  end if;$n$);
    EXECUTE d;
  END IF;
END $mig$;

DROP FUNCTION pg_temp._troca(text, text, text);