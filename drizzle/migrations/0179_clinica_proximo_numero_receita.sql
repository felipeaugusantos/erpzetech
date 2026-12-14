CREATE OR REPLACE FUNCTION public.clinica_receita_sequencia()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_t uuid := public.current_tenant_id(); v_ano int := extract(year from (now() at time zone 'America/Sao_Paulo'))::int; v_ult int;
BEGIN
  PERFORM public.exige_nao_contador();
  PERFORM public.exige_papel(ARRAY['administrador','gestor','veterinario']);
  IF public._tenant_suspenso() THEN RAISE EXCEPTION 'Empresa suspensa' USING ERRCODE='42501'; END IF;
  SELECT greatest(coalesce((SELECT ultimo FROM public.clinica_documento_sequencias WHERE tenant_id=v_t AND ano=v_ano),0),
                  coalesce((SELECT max(numero) FROM public.pet_documentos WHERE tenant_id=v_t AND ano=v_ano),0)) INTO v_ult;
  RETURN jsonb_build_object('ano', v_ano, 'proximo', v_ult + 1, 'minimo', coalesce((SELECT max(numero) FROM public.pet_documentos WHERE tenant_id=v_t AND ano=v_ano),0) + 1);
END $$;

CREATE OR REPLACE FUNCTION public.clinica_receita_sequencia_definir(p_proximo integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_t uuid := public.current_tenant_id(); v_ano int := extract(year from (now() at time zone 'America/Sao_Paulo'))::int; v_atual int;
BEGIN
  PERFORM public.exige_nao_contador();
  PERFORM public.exige_papel(ARRAY['administrador','gestor','veterinario']);
  IF public._tenant_suspenso() THEN RAISE EXCEPTION 'Empresa suspensa' USING ERRCODE='42501'; END IF;
  IF p_proximo IS NULL OR p_proximo < 1 OR p_proximo > 99999 THEN RAISE EXCEPTION 'Informe um número entre 1 e 99999' USING ERRCODE='22023'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('clinica_doc_seq:' || v_t::text || ':' || v_ano));
  v_atual := (public.clinica_receita_sequencia() ->> 'proximo')::int;
  IF p_proximo < v_atual THEN RAISE EXCEPTION 'O próximo número não pode ser menor que %, para não repetir receita', v_atual USING ERRCODE='22023'; END IF;
  INSERT INTO public.clinica_documento_sequencias(tenant_id, ano, ultimo) VALUES (v_t, v_ano, p_proximo - 1)
  ON CONFLICT (tenant_id, ano) DO UPDATE SET ultimo = greatest(clinica_documento_sequencias.ultimo, excluded.ultimo);
  RETURN public.clinica_receita_sequencia();
END $$;

REVOKE ALL ON FUNCTION public.clinica_receita_sequencia() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.clinica_receita_sequencia_definir(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clinica_receita_sequencia() TO authenticated;
GRANT EXECUTE ON FUNCTION public.clinica_receita_sequencia_definir(integer) TO authenticated;