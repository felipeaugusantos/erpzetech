DO $$
DECLARE r record; d text; n int;
BEGIN
  FOR r IN SELECT p.oid, l.lanname FROM pg_proc p JOIN pg_namespace s ON s.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
    WHERE s.nspname='public' AND p.proname IN ('assistencia_ordens_relatorio','pet_os_salvar','pet_os_item_remover','pet_os_situacao','pet_os_cobranca','pet_os_cobrar')
  LOOP
    d := pg_get_functiondef(r.oid);
    IF position('_tenant_suspenso' in d) > 0 THEN CONTINUE; END IF;
    IF r.lanname = 'plpgsql' THEN
      d := regexp_replace(d, '\mBEGIN\M', 'BEGIN IF public._tenant_suspenso() THEN RAISE EXCEPTION ''Assinatura suspensa: regularize para continuar''; END IF;', 'i');
    ELSE
      d := replace(d, 'WHERE o.tenant_id = public.current_tenant_id()', 'WHERE o.tenant_id = public.current_tenant_id() AND NOT public._tenant_suspenso()');
    END IF;
    IF position('_tenant_suspenso' in d) = 0 THEN RAISE EXCEPTION 'patch falhou %', r.oid::regprocedure; END IF;
    EXECUTE d;
  END LOOP;
  SELECT count(*) INTO n FROM pg_proc WHERE proname IN ('assistencia_ordens_relatorio','pet_os_salvar','pet_os_item_remover','pet_os_situacao','pet_os_cobranca','pet_os_cobrar') AND position('_tenant_suspenso' in prosrc)=0;
  IF n > 0 THEN RAISE EXCEPTION 'faltaram % funções', n; END IF;
END $$;