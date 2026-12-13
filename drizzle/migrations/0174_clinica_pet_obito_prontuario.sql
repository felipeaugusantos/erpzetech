CREATE OR REPLACE FUNCTION public.clinica_pet_obito(p_pet_id uuid, p_obito boolean, p_data date DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tenant uuid := public.current_tenant_id(); v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  PERFORM public.exige_nao_contador();
  IF public._tenant_suspenso() THEN RAISE EXCEPTION 'Assinatura suspensa' USING ERRCODE = '42501'; END IF;
  PERFORM public._clinica_vet();
  IF p_obito IS NULL THEN RAISE EXCEPTION 'Informe se houve óbito'; END IF;
  IF p_obito AND p_data IS NOT NULL AND (p_data > v_hoje OR p_data < v_hoje - 36500) THEN
    RAISE EXCEPTION 'Data do óbito inválida';
  END IF;
  IF p_obito THEN
    UPDATE public.pets SET obito = true, ativo = false, obito_em = coalesce(p_data, v_hoje)
      WHERE id = p_pet_id AND tenant_id = v_tenant;
  ELSE
    UPDATE public.pets SET obito = false, ativo = true, obito_em = NULL
      WHERE id = p_pet_id AND tenant_id = v_tenant;
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Paciente não encontrado'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.clinica_pet_obito(uuid, boolean, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clinica_pet_obito(uuid, boolean, date) TO authenticated, service_role;

DO $$
DECLARE d text; n text;
BEGIN
  d := pg_get_functiondef('public.clinica_historico(uuid)'::regprocedure);
  n := replace(d, '''foto'', pt.foto)', '''foto'', pt.foto, ''obito'', (pt.obito OR pt.obito_em IS NOT NULL), ''obito_em'', pt.obito_em)');
  IF n = d THEN RAISE EXCEPTION 'clinica_historico não corrigida'; END IF;
  EXECUTE n;
  d := pg_get_functiondef('public.clinica_pacientes_atendidos(integer)'::regprocedure);
  n := replace(d, 'p.raca,c.nome AS tutor,', 'p.raca,(p.obito OR p.obito_em IS NOT NULL) AS obito,c.nome AS tutor,');
  n := replace(n, 'GROUP BY p.id,p.nome,p.especie,p.raca,c.nome', 'GROUP BY p.id,p.nome,p.especie,p.raca,p.obito,p.obito_em,c.nome');
  IF n = d OR position('AS obito' in n) = 0 OR position('p.obito_em,c.nome' in n) = 0 THEN RAISE EXCEPTION 'clinica_pacientes_atendidos não corrigida'; END IF;
  EXECUTE n;
END $$;