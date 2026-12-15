DROP POLICY IF EXISTS "Financeiro lanca no banco" ON public.banco_movimentos;

DO $$
DECLARE v_def text; v_novo text;
BEGIN
  v_def := pg_get_functiondef('public.banco_lancar(uuid,text,numeric,text,date,text,text)'::regprocedure);
  v_novo := regexp_replace(v_def,
    'OR public\.has_role\(auth\.uid\(\),''financeiro''\)\s+OR public\.has_role\(auth\.uid\(\),''caixa''\)\)',
    'OR public.has_role(auth.uid(),''financeiro''))');
  IF v_novo = v_def THEN RAISE EXCEPTION 'banco_lancar: trecho de permissão não encontrado'; END IF;
  EXECUTE v_novo;
END $$;

DROP POLICY IF EXISTS suspenso_restrito ON public.categorias;
CREATE POLICY suspenso_restrito ON public.categorias AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT NOT public._tenant_suspenso()))
  WITH CHECK ((SELECT NOT public._tenant_suspenso()));