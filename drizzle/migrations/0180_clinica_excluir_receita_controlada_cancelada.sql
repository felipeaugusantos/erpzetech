DO $do$ DECLARE d text; BEGIN
  d := pg_get_functiondef('public.clinica_documento_excluir(uuid,text)'::regprocedure);
  d := replace(d, $$IF d.controlado THEN RAISE EXCEPTION 'Receita controlada não pode ser excluída: cancele com motivo para preservar a sequência e o histórico'; END IF;$$,
    $$IF d.controlado AND d.situacao <> 'cancelado' THEN RAISE EXCEPTION 'Receita controlada só pode ser excluída depois de cancelada'; END IF;$$);
  IF position('depois de cancelada' in d) = 0 THEN RAISE EXCEPTION 'patch falhou'; END IF;
  EXECUTE d;
END $do$;