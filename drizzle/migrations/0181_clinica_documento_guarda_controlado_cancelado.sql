DO $do$ DECLARE d text; BEGIN
  d := pg_get_functiondef('public._clinica_documento_guarda()'::regprocedure);
  d := replace(d, $$IF OLD.controlado THEN RAISE EXCEPTION 'Receita controlada não pode ser excluída: cancele com motivo'; END IF;$$,
    $$IF OLD.controlado AND OLD.situacao <> 'cancelado' THEN RAISE EXCEPTION 'Receita controlada só pode ser excluída depois de cancelada'; END IF;$$);
  IF position('depois de cancelada' in d) = 0 THEN RAISE EXCEPTION 'patch falhou'; END IF;
  EXECUTE d;
END $do$;