ALTER TABLE public.pet_atendimento_adendos ADD COLUMN revisoes jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.pet_exame_adendos ADD COLUMN revisoes jsonb NOT NULL DEFAULT '[]'::jsonb;
COMMENT ON COLUMN public.pet_atendimento_adendos.revisoes IS 'Revisões append-only; texto original e autoria permanecem imutáveis.';
COMMENT ON COLUMN public.pet_exame_adendos.revisoes IS 'Revisões append-only; texto original e autoria permanecem imutáveis.';
CREATE OR REPLACE FUNCTION public._clinica_validar_revisao_adendo(p_antes jsonb, p_depois jsonb, p_limite integer) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_vet uuid := public._clinica_vet(); v_ant jsonb := p_antes->'revisoes'; v_nova jsonb := p_depois->'revisoes'; v_item jsonb;
BEGIN
 PERFORM public.exige_nao_contador();
 IF p_antes->>'tenant_id' IS DISTINCT FROM public.current_tenant_id()::text OR p_antes->>'veterinario_id' IS DISTINCT FROM v_vet::text THEN RAISE EXCEPTION 'Só o veterinário autor pode alterar este adendo'; END IF;
 IF (p_antes - 'revisoes') IS DISTINCT FROM (p_depois - 'revisoes') OR jsonb_typeof(v_nova) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'O original do adendo não pode ser alterado'; END IF;
 IF jsonb_array_length(v_nova) <> jsonb_array_length(v_ant)+1 THEN RAISE EXCEPTION 'As versões anteriores não podem ser alteradas'; END IF;
 IF (SELECT coalesce(jsonb_agg(value ORDER BY ord), '[]'::jsonb) FROM jsonb_array_elements(v_nova) WITH ORDINALITY AS x(value,ord) WHERE ord <= jsonb_array_length(v_ant)) IS DISTINCT FROM v_ant THEN RAISE EXCEPTION 'As versões anteriores não podem ser alteradas'; END IF;
 v_item := v_nova->-1;
 IF v_item->>'veterinario_id' IS DISTINCT FROM v_vet::text OR v_item->>'usuario_id' IS DISTINCT FROM auth.uid()::text OR v_item->>'alterado_em' IS DISTINCT FROM transaction_timestamp()::text OR btrim(coalesce(v_item->>'texto','')) = '' OR length(v_item->>'texto') > p_limite THEN RAISE EXCEPTION 'Revisão de adendo inválida'; END IF;
END $$;
REVOKE ALL ON FUNCTION public._clinica_validar_revisao_adendo(jsonb,jsonb,integer) FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public._clinica_adendo_guarda() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' THEN PERFORM public._clinica_validar_revisao_adendo(to_jsonb(OLD),to_jsonb(NEW),8000); RETURN NEW; END IF;
 RAISE EXCEPTION 'O adendo não se apaga';
END $$;
CREATE OR REPLACE FUNCTION public._clinica_exame_adendo_guarda() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'DELETE' AND public._clinica_exclusao_autorizada(OLD.exame_id) THEN RETURN OLD; END IF;
 IF TG_OP = 'UPDATE' THEN PERFORM public._clinica_validar_revisao_adendo(to_jsonb(OLD),to_jsonb(NEW),4000); RETURN NEW; END IF;
 RAISE EXCEPTION 'O adendo do exame não se apaga';
END $$;
CREATE OR REPLACE FUNCTION public.clinica_adendo_editar(p_id uuid, p_tipo text, p_texto text, p_revisao integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_vet uuid := public._clinica_vet(); v_texto text := btrim(coalesce(p_texto,'')); d record; v_item jsonb; v_fechado boolean; v_limite integer;
BEGIN
 PERFORM public.exige_nao_contador();
 IF p_tipo NOT IN ('consulta','exame') OR p_tipo IS NULL THEN RAISE EXCEPTION 'Tipo de adendo inválido'; END IF;
 v_limite := CASE WHEN p_tipo='consulta' THEN 8000 ELSE 4000 END;
 IF v_texto = '' THEN RAISE EXCEPTION 'Escreva o adendo'; END IF;
 IF length(v_texto) > v_limite THEN RAISE EXCEPTION 'O texto excede o limite do adendo'; END IF;
 IF p_tipo='consulta' THEN SELECT * INTO d FROM public.pet_atendimento_adendos WHERE id=p_id AND tenant_id=public.current_tenant_id() FOR UPDATE;
 ELSE SELECT * INTO d FROM public.pet_exame_adendos WHERE id=p_id AND tenant_id=public.current_tenant_id() FOR UPDATE; END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'Adendo não encontrado'; END IF;
 IF d.veterinario_id IS DISTINCT FROM v_vet THEN RAISE EXCEPTION 'Só o veterinário autor pode alterar este adendo'; END IF;
 IF p_tipo='consulta' THEN SELECT situacao='fechado' INTO v_fechado FROM public.pet_atendimentos_clinicos WHERE id=d.atendimento_id AND tenant_id=d.tenant_id FOR SHARE;
 ELSE SELECT situacao='fechado' INTO v_fechado FROM public.pet_exames WHERE id=d.exame_id AND tenant_id=d.tenant_id FOR SHARE; END IF;
 IF v_fechado IS DISTINCT FROM true THEN RAISE EXCEPTION 'Só é possível alterar adendos de registros fechados'; END IF;
 IF p_revisao IS DISTINCT FROM jsonb_array_length(d.revisoes) THEN RAISE EXCEPTION 'Este adendo foi alterado por outra sessão. Reabra para editar'; END IF;
 IF v_texto = coalesce(d.revisoes->-1->>'texto',d.texto) THEN RAISE EXCEPTION 'Nenhuma alteração no texto'; END IF;
 v_item := jsonb_build_object('texto',v_texto,'alterado_em',transaction_timestamp()::text,'veterinario_id',v_vet,'usuario_id',auth.uid());
 IF p_tipo='consulta' THEN UPDATE public.pet_atendimento_adendos SET revisoes=revisoes || jsonb_build_array(v_item) WHERE id=d.id AND tenant_id=d.tenant_id;
 ELSE UPDATE public.pet_exame_adendos SET revisoes=revisoes || jsonb_build_array(v_item) WHERE id=d.id AND tenant_id=d.tenant_id; END IF;
END $$;
REVOKE ALL ON FUNCTION public.clinica_adendo_editar(uuid,text,text,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clinica_adendo_editar(uuid,text,text,integer) TO authenticated;
DO $$
DECLARE v_nome text; v_sql text;
BEGIN
 FOREACH v_nome IN ARRAY ARRAY['_clinica_atendimento_json','_clinica_exame_json'] LOOP
 SELECT pg_get_functiondef(p.oid) INTO v_sql FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND p.proname=v_nome;
 IF strpos(v_sql,'''texto'', d.texto') = 0 THEN RAISE EXCEPTION 'Formato do leitor de adendos inesperado: %',v_nome; END IF;
 v_sql := replace(v_sql,'''texto'', d.texto', '''texto'', coalesce(d.revisoes->-1->>''texto'', d.texto), ''texto_original'', d.texto, ''revisoes'', d.revisoes, ''veterinario_id'', d.veterinario_id');
 EXECUTE v_sql;
 END LOOP;
END $$;