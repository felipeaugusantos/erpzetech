-- 1. Lançamento bancário: autoria e data de registro imutáveis
CREATE OR REPLACE FUNCTION public.banco_mov_somente_conciliar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.conta_id <> OLD.conta_id OR NEW.valor <> OLD.valor OR NEW.data <> OLD.data
     OR NEW.tipo <> OLD.tipo OR COALESCE(NEW.descricao,'') <> COALESCE(OLD.descricao,'')
     OR NEW.usuario_id IS DISTINCT FROM OLD.usuario_id
     OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Lançamento bancário não pode ser alterado: registre um lançamento de ajuste';
  END IF;
  RETURN NEW;
END;
$function$;

-- 2. Vínculos com outras tabelas: o registro apontado tem de ser da mesma conta.
--    Argumentos do gatilho em pares: coluna, tabela apontada. Vale para qualquer gravação, direta ou por função.
CREATE OR REPLACE FUNCTION public._vinculos_do_tenant()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  novo jsonb := to_jsonb(NEW);
  antigo jsonb := CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) END;
  i int; v_col text; v_tab text; v_id uuid; v_ok boolean;
BEGIN
  FOR i IN 0 .. (TG_NARGS / 2 - 1) LOOP
    v_col := TG_ARGV[i * 2];
    v_tab := TG_ARGV[i * 2 + 1];
    v_id := nullif(novo ->> v_col, '')::uuid;
    CONTINUE WHEN v_id IS NULL;
    -- vínculo que não mudou não é reconferido
    CONTINUE WHEN TG_OP = 'UPDATE' AND antigo ->> v_col IS NOT DISTINCT FROM novo ->> v_col
                  AND antigo ->> 'tenant_id' IS NOT DISTINCT FROM novo ->> 'tenant_id';
    EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I WHERE id = $1 AND tenant_id = $2)', v_tab)
       INTO v_ok USING v_id, (novo ->> 'tenant_id')::uuid;
    IF NOT v_ok THEN
      RAISE EXCEPTION 'O registro vinculado (%) não pertence a esta empresa', v_col;
    END IF;
  END LOOP;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public._vinculos_do_tenant() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.contas_pagar;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.contas_pagar
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'compra_id', 'compras', 'empresa_id', 'empresas', 'recorrencia_id', 'financeiro_recorrencias');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.contas_receber;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.contas_receber
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'pedido_id', 'pedidos', 'empresa_id', 'empresas', 'recorrencia_id', 'financeiro_recorrencias');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.compras;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.compras
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'deposito_id', 'depositos', 'fornecedor_id', 'fornecedores', 'empresa_id', 'empresas');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.compra_cotacoes;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.compra_cotacoes
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'fornecedor_id', 'fornecedores', 'compra_id', 'compras');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.credito_autorizacoes;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.credito_autorizacoes
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'cliente_id', 'clientes', 'pedido_id', 'pedidos', 'orcamento_id', 'orcamentos');

-- 3. Locação: recebimento no ato só em caixa aberto da conta e por quem pode receber
DO $mig$
DECLARE d text;
  a1 constant text := $a$v_id uuid; v_primeiro uuid; i integer; v_vparcela numeric;$a$;
  a2 constant text := $a$v_parc := greatest(coalesce(p_parcelas, 1), 1);$a$;
  a3 constant text := $a$if p_caixa_id is not null and p_forma in ('dinheiro','pix','cartao_debito') then$a$;
BEGIN
  d := pg_get_functiondef('public.locacao_faturar(uuid,forma_pagamento,integer,date,uuid)'::regprocedure);
  IF position('v_recebe' IN d) = 0 THEN
    IF position(a1 IN d) = 0 OR position(a2 IN d) = 0 OR position(a3 IN d) = 0 THEN
      RAISE EXCEPTION 'Trecho não encontrado em locacao_faturar';
    END IF;
    d := replace(d, a1, a1 || ' v_recebe boolean := false;');
    d := replace(d, a2, a2 || $n$
  if v_parc > 120 then raise exception 'Número de parcelas acima do limite (120)'; end if;
  -- recebe no ato quem pode receber (caixa, financeiro, gestão) ou quem abriu o caixa; os demais deixam o título em aberto
  if p_caixa_id is not null and p_forma in ('dinheiro','pix','cartao_debito') then
    if not exists (select 1 from public.caixas cx
                    where cx.id = p_caixa_id and cx.tenant_id = current_tenant_id() and cx.situacao = 'aberto') then
      raise exception 'Caixa não encontrado ou fechado';
    end if;
    v_recebe := public.has_role(auth.uid(), 'administrador') or public.has_role(auth.uid(), 'gestor')
             or public.has_role(auth.uid(), 'financeiro') or public.has_role(auth.uid(), 'caixa')
             or exists (select 1 from public.caixas cx where cx.id = p_caixa_id and cx.aberto_por = auth.uid());
  end if;$n$);
    d := replace(d, a3, 'if v_recebe then');
    EXECUTE d;
  END IF;
END $mig$;