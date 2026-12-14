CREATE POLICY suspenso_restrito ON public.os_ordens AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public._tenant_suspenso())) WITH CHECK ((SELECT NOT public._tenant_suspenso()));
CREATE POLICY suspenso_restrito ON public.os_itens AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public._tenant_suspenso())) WITH CHECK ((SELECT NOT public._tenant_suspenso()));
DO $$
DECLARE f text; d text;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.assistencia_por_filial(date,date)','public.pet_os_item_adicionar(uuid,jsonb)'] LOOP
    d := pg_get_functiondef(f::regprocedure);
    IF position('_tenant_suspenso' in d) = 0 THEN
      d := regexp_replace(d, 'PERFORM public\.exige_nao_contador\(\);',
        'IF public._tenant_suspenso() THEN RAISE EXCEPTION ''Assinatura suspensa: regularize para continuar''; END IF; PERFORM public.exige_nao_contador();', 'i');
      IF position('_tenant_suspenso' in d) = 0 THEN RAISE EXCEPTION 'patch falhou em %', f; END IF;
      EXECUTE d;
    END IF;
  END LOOP;
END $$;