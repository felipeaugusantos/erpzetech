DROP POLICY IF EXISTS suspenso_restrito ON public.pedidos;
CREATE POLICY suspenso_restrito ON public.pedidos AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public._tenant_suspenso())) WITH CHECK ((SELECT NOT public._tenant_suspenso()));
DROP POLICY IF EXISTS suspenso_restrito ON public.orcamentos;
CREATE POLICY suspenso_restrito ON public.orcamentos AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public._tenant_suspenso())) WITH CHECK ((SELECT NOT public._tenant_suspenso()));

DO $do$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('public.filial_extra_criar(text,text,text,text,text,text,text,text,text,text)'::regprocedure);
  d := replace(d, $$PERFORM public.exige_papel(ARRAY['administrador']);$$,
    $$PERFORM public.exige_papel(ARRAY['administrador']);
  IF NOT coalesce(public.eh_saas_operador(), false) THEN RAISE EXCEPTION 'Filial extra é liberada pela equipe Ze Tech' USING ERRCODE = '42501'; END IF;$$);
  IF position('eh_saas_operador' in d) = 0 THEN RAISE EXCEPTION 'patch filial falhou'; END IF;
  EXECUTE d;

  d := pg_get_functiondef('public.cotacao_registrar_itens(uuid,jsonb,integer,text,text)'::regprocedure);
  d := replace(d, 'PERFORM public.exige_nao_salao();',
    $$PERFORM public.exige_nao_salao();
  PERFORM public.exige_papel(ARRAY['administrador','gestor','comprador']);$$);
  d := replace(d, $$v_custo := coalesce((it->>'custo_unitario')::numeric, 0);$$,
    $$v_custo := coalesce((it->>'custo_unitario')::numeric, 0);
    IF v_custo < 0 OR v_custo > 100000000 THEN RAISE EXCEPTION 'Custo unitário inválido' USING ERRCODE = '22023'; END IF;$$);
  IF position('comprador' in d) = 0 OR position('Custo unitário inválido' in d) = 0 THEN RAISE EXCEPTION 'patch cotacao falhou'; END IF;
  EXECUTE d;

  d := pg_get_functiondef('public._backup_restauracao_colunas_ok(text,jsonb)'::regprocedure);
  d := replace(d, $$  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_linhas) r
     WHERE jsonb_typeof(r) <> 'object'$$,
  $$  -- todo campo obrigatório sem padrão precisa vir, e campos de controle do sistema nunca vêm do arquivo
  IF EXISTS (
    SELECT 1 FROM pg_attribute a
     WHERE a.attrelid = format('public.%I', p_tabela)::regclass AND a.attnum > 0 AND NOT a.attisdropped
       AND a.attgenerated = '' AND a.attnotnull AND NOT a.atthasdef AND a.attidentity = ''
       AND NOT (a.attname = ANY (chaves))
  ) OR EXISTS (
    SELECT 1 FROM pg_attribute a
     WHERE a.attrelid = format('public.%I', p_tabela)::regclass AND a.attnum > 0 AND NOT a.attisdropped
       AND a.attidentity = 'a' AND a.attname = ANY (chaves)
  ) THEN
    RAISE EXCEPTION 'O arquivo não tem o formato de registro do backup.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_linhas) r
     WHERE jsonb_typeof(r) <> 'object'$$);
  IF position('formato de registro do backup' in d) = 0 THEN RAISE EXCEPTION 'patch backup falhou'; END IF;
  EXECUTE d;
END $do$;