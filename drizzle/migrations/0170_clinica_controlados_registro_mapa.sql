ALTER TABLE public.pet_profissionais ADD COLUMN IF NOT EXISTS registro_mapa text CHECK (registro_mapa IS NULL OR length(registro_mapa) BETWEEN 1 AND 80);
ALTER TABLE public.pet_documentos ADD COLUMN IF NOT EXISTS controlado boolean NOT NULL DEFAULT false;
ALTER TABLE public.pet_documentos ADD COLUMN IF NOT EXISTS registro_mapa text;
ALTER TABLE public.pet_documentos ADD COLUMN IF NOT EXISTS numero_notificacao text;
ALTER TABLE public.pet_documentos ADD COLUMN IF NOT EXISTS orgao_notificacao text;
ALTER TABLE public.pet_documentos ADD COLUMN IF NOT EXISTS identificacao_emissao jsonb;
CREATE TABLE IF NOT EXISTS public.clinica_documento_sequencias (
 tenant_id uuid NOT NULL REFERENCES public.tenants(id), ano integer NOT NULL, ultimo integer NOT NULL CHECK (ultimo > 0), PRIMARY KEY(tenant_id, ano)
);
GRANT ALL ON public.clinica_documento_sequencias TO service_role;
REVOKE ALL ON public.clinica_documento_sequencias FROM anon, authenticated;
ALTER TABLE public.clinica_documento_sequencias ENABLE ROW LEVEL SECURITY;
INSERT INTO public.clinica_documento_sequencias(tenant_id,ano,ultimo)
SELECT tenant_id,ano,max(numero) FROM (
 SELECT tenant_id,ano,numero FROM public.pet_documentos
 UNION ALL SELECT tenant_id,(valor_anterior->>'ano')::integer,(valor_anterior->>'numero')::integer FROM public.auditoria
 WHERE entidade='pet_documentos' AND valor_anterior->>'ano' ~ '^[0-9]{4}$' AND valor_anterior->>'numero' ~ '^[0-9]{1,9}$'
) s GROUP BY tenant_id,ano HAVING max(numero)>0
ON CONFLICT(tenant_id,ano) DO UPDATE SET ultimo=greatest(clinica_documento_sequencias.ultimo,excluded.ultimo);
CREATE OR REPLACE FUNCTION public.clinica_registro_mapa_salvar(p_registro text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v uuid := public._clinica_vet(); r text := nullif(btrim(p_registro),'');
BEGIN
 PERFORM public.exige_nao_contador();
 IF length(r)>80 THEN RAISE EXCEPTION 'O registro MAPA aceita até 80 caracteres'; END IF;
 UPDATE public.pet_profissionais SET registro_mapa=r WHERE id=v AND tenant_id=public.current_tenant_id();
END $$;
REVOKE ALL ON FUNCTION public.clinica_registro_mapa_salvar(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.clinica_registro_mapa_salvar(text) TO authenticated;
CREATE OR REPLACE FUNCTION public._clinica_documento_identificacao_emissao() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.controlado IS DISTINCT FROM OLD.controlado OR NEW.registro_mapa IS DISTINCT FROM OLD.registro_mapa
   OR NEW.numero_notificacao IS DISTINCT FROM OLD.numero_notificacao OR NEW.orgao_notificacao IS DISTINCT FROM OLD.orgao_notificacao
   OR NEW.identificacao_emissao IS DISTINCT FROM OLD.identificacao_emissao THEN
   RAISE EXCEPTION 'A identificação e os dados de controle da emissão não podem ser alterados';
  END IF;
  RETURN NEW;
 END IF;
 SELECT jsonb_build_object('pet',jsonb_build_object('id',p.id,'nome',p.nome,'especie',p.especie,'raca',p.raca,'sexo',p.sexo,'peso_kg',p.peso_kg,'nascimento',p.nascimento),
 'veterinario',jsonb_build_object('id',v.id,'nome',v.nome,'crmv',NEW.crmv,'crmv_uf',NEW.crmv_uf,'registro_mapa',NEW.registro_mapa))
 INTO NEW.identificacao_emissao FROM public.pets p JOIN public.pet_profissionais v ON v.id=NEW.veterinario_id AND v.tenant_id=NEW.tenant_id
 WHERE p.id=NEW.pet_id AND p.tenant_id=NEW.tenant_id;
 IF NEW.identificacao_emissao IS NULL THEN RAISE EXCEPTION 'Paciente ou veterinário não encontrado nesta empresa'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._clinica_documento_identificacao_emissao() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS clinica_documento_identificacao_emissao ON public.pet_documentos;
CREATE TRIGGER clinica_documento_identificacao_emissao BEFORE INSERT OR UPDATE ON public.pet_documentos FOR EACH ROW EXECUTE FUNCTION public._clinica_documento_identificacao_emissao();
DO $patch$
DECLARE d text; antigo text;
BEGIN
 d:=pg_get_functiondef('public.pet_profissional_salvar(jsonb)'::regprocedure);
 d:=replace(d,'  RETURN v_id;',E'  UPDATE public.pet_profissionais SET registro_mapa = CASE WHEN v_funcao = ''veterinario'' THEN nullif(btrim(p_dados ->> ''registro_mapa''), '''') ELSE NULL END WHERE id = v_id AND tenant_id = v_tenant;\n  RETURN v_id;');
 EXECUTE d;
 d:=pg_get_functiondef('public.clinica_documento_contexto()'::regprocedure);
 d:=replace(d,'''crmv_uf'', p.crmv_uf)', '''crmv_uf'', p.crmv_uf, ''registro_mapa'', p.registro_mapa)'); EXECUTE d;
 d:=pg_get_functiondef('public.clinica_documento_emitir(jsonb)'::regprocedure);
 d:=replace(d,'  v_id uuid;', E'  v_id uuid;\n  v_controlado boolean := false;\n  v_mapa text;\n  v_notificacao text := nullif(btrim(p_dados ->> ''numero_notificacao''), '''');\n  v_orgao text := nullif(btrim(p_dados ->> ''orgao_notificacao''), '''');\n  v_tutor public.clientes%ROWTYPE;');
 antigo:=E'        IF coalesce(it ->> ''controlado'', ''false'') NOT IN (''false'', ''f'', ''0'', '''') THEN\n          RAISE EXCEPTION ''Medicamento de controle especial exige receituário próprio e assinatura qualificada: este sistema ainda não emite essa receita'';\n        END IF;';
 IF strpos(d,antigo)=0 THEN RAISE EXCEPTION 'A guarda de controlados mudou; revisão necessária'; END IF;
 d:=replace(d,antigo,E'        IF coalesce(it ->> ''controlado'', ''false'') NOT IN (''true'', ''false'') THEN RAISE EXCEPTION ''Indicação de controlado inválida''; END IF;\n        v_controlado := v_controlado OR coalesce((it ->> ''controlado'')::boolean, false);');
 d:=replace(d,'''quantidade'', v_e)', '''quantidade'', v_e, ''controlado'', coalesce((it ->> ''controlado'')::boolean, false))');
 d:=replace(d,'  SELECT crmv, crmv_uf INTO v_crmv, v_uf FROM public.pet_profissionais WHERE id = v_vet;',E'  SELECT coalesce(nullif(btrim(p_dados ->> ''registro_mapa''), ''''), registro_mapa) INTO v_mapa FROM public.pet_profissionais WHERE id=v_vet AND tenant_id=v_tenant;\n  IF length(v_mapa)>80 OR length(v_notificacao)>80 OR length(v_orgao)>80 THEN RAISE EXCEPTION ''MAPA e referência de notificação aceitam até 80 caracteres''; END IF;\n  IF (v_notificacao IS NULL) <> (v_orgao IS NULL) THEN RAISE EXCEPTION ''Informe número e órgão da notificação juntos''; END IF;\n  IF v_controlado THEN\n    IF v_mapa IS NULL THEN RAISE EXCEPTION ''Informe o registro MAPA do veterinário''; END IF;\n    SELECT * INTO v_tutor FROM public.clientes WHERE id=pt.cliente_id AND tenant_id=v_tenant;\n    IF NOT FOUND OR nullif(btrim(v_tutor.nome), '''') IS NULL OR nullif(btrim(v_tutor.endereco), '''') IS NULL OR nullif(btrim(v_tutor.numero), '''') IS NULL OR nullif(btrim(v_tutor.bairro), '''') IS NULL OR nullif(btrim(v_tutor.cidade), '''') IS NULL OR nullif(btrim(v_tutor.estado), '''') IS NULL OR nullif(btrim(v_tutor.cep), '''') IS NULL THEN RAISE EXCEPTION ''Complete nome e endereço do tutor (rua, número, bairro, cidade, UF e CEP) em Pets e tutores''; END IF;\n    IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_itens) i WHERE nullif(btrim(i->>''quantidade''),'''') IS NULL) THEN RAISE EXCEPTION ''Informe a quantidade de cada medicamento na receita controlada''; END IF;\n  END IF;\n  SELECT crmv, crmv_uf INTO v_crmv, v_uf FROM public.pet_profissionais WHERE id = v_vet;');
 antigo:='  SELECT coalesce(max(numero), 0) + 1 INTO v_num FROM public.pet_documentos WHERE tenant_id = v_tenant AND ano = v_ano;';
 IF strpos(d,antigo)=0 THEN RAISE EXCEPTION 'A sequência de documentos mudou; revisão necessária'; END IF;
 d:=replace(d,antigo,E'  INSERT INTO public.clinica_documento_sequencias(tenant_id,ano,ultimo) SELECT v_tenant,v_ano,coalesce(max(numero),0)+1 FROM public.pet_documentos WHERE tenant_id=v_tenant AND ano=v_ano\n  ON CONFLICT(tenant_id,ano) DO UPDATE SET ultimo=greatest(clinica_documento_sequencias.ultimo+1,excluded.ultimo) RETURNING ultimo INTO v_num;');
 d:=replace(d,'titulo, corpo, itens','titulo, corpo, itens, controlado, registro_mapa, numero_notificacao, orgao_notificacao');
 d:=replace(d,'v_titulo, v_corpo, v_itens','v_titulo, v_corpo, v_itens, v_controlado, v_mapa, v_notificacao, v_orgao');
 EXECUTE d;
 d:=pg_get_functiondef('public._clinica_documento_json(uuid)'::regprocedure);
 d:=replace(d,'''id'', d.id, ''tipo'', d.tipo', '''controlado'', d.controlado, ''registro_mapa'', d.registro_mapa, ''numero_notificacao'', d.numero_notificacao, ''orgao_notificacao'', d.orgao_notificacao, ''id'', d.id, ''tipo'', d.tipo');
 EXECUTE d;
 d:=pg_get_functiondef('public.clinica_documentos_do_pet(uuid,uuid)'::regprocedure);
 d:=replace(d,'''id'', d.id, ''tipo'', d.tipo','''controlado'', d.controlado, ''pode_cancelar'', d.veterinario_id = public._clinica_vet() AND d.situacao = ''emitido'', ''id'', d.id, ''tipo'', d.tipo'); EXECUTE d;
 d:=pg_get_functiondef('public.clinica_documento_excluir(uuid,text)'::regprocedure);
 d:=replace(d,'  INSERT INTO public.auditoria',E'  IF d.controlado THEN RAISE EXCEPTION ''Receita controlada não pode ser excluída: cancele com motivo para preservar a sequência e o histórico''; END IF;\n  INSERT INTO public.auditoria'); EXECUTE d;
 d:=pg_get_functiondef('public._clinica_documento_guarda()'::regprocedure);
 d:=replace(d,'  IF TG_OP = ''DELETE'' THEN',E'  IF TG_OP = ''DELETE'' THEN\n    IF OLD.controlado THEN RAISE EXCEPTION ''Receita controlada não pode ser excluída: cancele com motivo''; END IF;'); EXECUTE d;
END $patch$;
CREATE OR REPLACE FUNCTION public.clinica_receitas(p_de date,p_ate date,p_pet_id uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM public.exige_nao_contador(); PERFORM public._clinica_vet();
 IF p_de IS NULL OR p_ate IS NULL OR p_ate<p_de OR p_ate-p_de>366 THEN RAISE EXCEPTION 'Escolha um período de até 366 dias'; END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',d.id,'ano',d.ano,'numero',d.numero,'titulo',d.titulo,'situacao',d.situacao,'emitido_em',d.emitido_em,'pet_id',d.pet_id,
 'pet',coalesce(d.identificacao_emissao->'pet'->>'nome',p.nome),'tutor',coalesce(d.tutor_identificacao->>'nome',c.nome),'endereco_tutor',d.tutor_identificacao,
 'veterinario',coalesce(d.identificacao_emissao->'veterinario'->>'nome',v.nome),'registro_mapa',d.registro_mapa,'controlado',d.controlado,'itens',d.itens)
 ORDER BY d.ano DESC,d.numero DESC) FROM public.pet_documentos d JOIN public.pets p ON p.id=d.pet_id JOIN public.clientes c ON c.id=d.cliente_id JOIN public.pet_profissionais v ON v.id=d.veterinario_id
 WHERE d.tenant_id=public.current_tenant_id() AND d.tipo='receita' AND (p_pet_id IS NULL OR d.pet_id=p_pet_id) AND (d.emitido_em AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN p_de AND p_ate),'[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.clinica_receitas(date,date,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.clinica_receitas(date,date,uuid) TO authenticated;