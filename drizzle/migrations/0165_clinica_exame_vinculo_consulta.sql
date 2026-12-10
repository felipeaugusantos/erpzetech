CREATE OR REPLACE FUNCTION public._clinica_exame_guarda()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'O exame não se apaga: cancele com motivo'; END IF;
  IF OLD.situacao = 'fechado' THEN RAISE EXCEPTION 'Exame fechado não pode ser alterado: registre um adendo'; END IF;
  IF OLD.situacao = 'cancelado' THEN RAISE EXCEPTION 'Exame cancelado não muda'; END IF;
  IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id OR NEW.pet_id IS DISTINCT FROM OLD.pet_id
     OR (NEW.atendimento_id IS DISTINCT FROM OLD.atendimento_id
         AND NOT (OLD.atendimento_id IS NULL AND current_setting('app.vincular_exame', true) = 'on'))
     OR NEW.modelo_id IS DISTINCT FROM OLD.modelo_id OR NEW.veterinario_id IS DISTINCT FROM OLD.veterinario_id OR NEW.crmv IS DISTINCT FROM OLD.crmv
     OR NEW.crmv_uf IS DISTINCT FROM OLD.crmv_uf OR NEW.nome IS DISTINCT FROM OLD.nome OR NEW.tipo IS DISTINCT FROM OLD.tipo
     OR NEW.aberto_em IS DISTINCT FROM OLD.aberto_em THEN
    RAISE EXCEPTION 'Estes dados do exame não mudam';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public._clinica_exame_vincular_consulta(p_exame uuid, p_atendimento uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_tenant uuid := public.current_tenant_id(); v_vet uuid := public._clinica_vet();
BEGIN
  IF p_atendimento IS NULL THEN RETURN; END IF;
  PERFORM 1 FROM public.pet_atendimentos_clinicos a JOIN public.pet_exames e ON e.pet_id = a.pet_id AND e.tenant_id = a.tenant_id
   WHERE a.id = p_atendimento AND e.id = p_exame AND a.tenant_id = v_tenant AND a.veterinario_id = v_vet;
  IF NOT FOUND THEN RAISE EXCEPTION 'A consulta precisa ser sua e deste paciente'; END IF;
  PERFORM set_config('app.vincular_exame', 'on', true);
  UPDATE public.pet_exames SET atendimento_id = p_atendimento WHERE id = p_exame AND tenant_id = v_tenant AND atendimento_id IS NULL;
  PERFORM set_config('app.vincular_exame', 'off', true);
END $$;
REVOKE ALL ON FUNCTION public._clinica_exame_vincular_consulta(uuid, uuid) FROM PUBLIC, anon, authenticated;

DO $do$
DECLARE f text; v_def text;
  v_de text := 'clinica_exame_abrir(p_pet_id,m,jsonb_build_object(''laboratorio'',p_dados->>''laboratorio'',''data_coleta'',p_dados->>''coleta''));';
BEGIN
  FOREACH f IN ARRAY ARRAY['clinica_importar_pdf','clinica_importar_pdf_arquivo'] LOOP
    v_def := pg_get_functiondef(('public.' || f)::regproc);
    IF position('_clinica_exame_vincular_consulta' in v_def) = 0 THEN
      IF position(v_de in v_def) = 0 THEN RAISE EXCEPTION 'Trecho de abertura não encontrado em %', f; END IF;
      v_def := replace(v_def, v_de, v_de || ' PERFORM public._clinica_exame_vincular_consulta((e->>''id'')::uuid, nullif(btrim(coalesce(p_dados->>''atendimento_id'','''')),'''')::uuid);');
      EXECUTE v_def;
    END IF;
  END LOOP;
END $do$;