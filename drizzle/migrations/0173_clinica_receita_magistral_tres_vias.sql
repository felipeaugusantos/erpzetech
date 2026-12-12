ALTER TABLE public.pet_documentos ADD COLUMN IF NOT EXISTS modalidade_receita text NOT NULL DEFAULT 'interno' CHECK (modalidade_receita IN ('interno','magistral'));
ALTER TABLE public.pet_documentos ADD COLUMN IF NOT EXISTS prescritor_identificacao jsonb;
DO $patch$
DECLARE d text; a text;
BEGIN
 d:=pg_get_functiondef('public.clinica_documento_emitir(jsonb)'::regprocedure);
 a:='  v_id uuid;';
 IF strpos(d,a)=0 THEN RAISE EXCEPTION 'Declaração da emissão mudou'; END IF;
 d:=replace(d,a,E'  v_id uuid;\n  v_modalidade text := coalesce(p_dados->>''modalidade_receita'',''interno'');\n  v_prescritor jsonb := p_dados->''prescritor_identificacao'';');
 a:='  IF v_tipo IS NULL';
 d:=replace(d,a,E'  IF v_modalidade NOT IN (''interno'',''magistral'') THEN RAISE EXCEPTION ''Modalidade inválida''; END IF;\n  IF v_modalidade=''magistral'' THEN\n    IF v_tipo IS DISTINCT FROM ''receita'' THEN RAISE EXCEPTION ''Preparação magistral exige receita''; END IF;\n    v_controlado:=true;\n    IF jsonb_typeof(v_prescritor) IS DISTINCT FROM ''object'' THEN RAISE EXCEPTION ''Informe os dados do prescritor''; END IF;\n    IF EXISTS (SELECT 1 FROM unnest(ARRAY[''endereco'',''email'',''telefone'',''local'']) k WHERE nullif(btrim(v_prescritor->>k),'''') IS NULL OR length(v_prescritor->>k)>400) THEN RAISE EXCEPTION ''Complete endereço, e-mail, telefone e local do prescritor (até 400 caracteres cada)''; END IF;\n    v_prescritor:=jsonb_build_object(''endereco'',btrim(v_prescritor->>''endereco''),''email'',btrim(v_prescritor->>''email''),''telefone'',btrim(v_prescritor->>''telefone''),''local'',btrim(v_prescritor->>''local''));\n  ELSE v_prescritor:=NULL; END IF;\n  IF v_tipo IS NULL');
 a:='        v_itens := v_itens || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(';
 IF strpos(d,a)=0 THEN RAISE EXCEPTION 'Itens da emissão mudaram'; END IF;
 d:=replace(d,a,E'        IF v_modalidade=''magistral'' THEN\n          IF nullif(btrim(it->>''forma_farmaceutica''),'''') IS NULL OR nullif(btrim(it->>''formulacao''),'''') IS NULL OR length(it->>''forma_farmaceutica'')>120 OR length(it->>''formulacao'')>2000 THEN RAISE EXCEPTION ''Informe forma farmacêutica, substâncias ativas e concentrações (até 120/2000 caracteres)''; END IF;\n          IF coalesce(v_e,'''') !~ ''^[0-9]'' THEN RAISE EXCEPTION ''Informe a quantidade em algarismos arábicos''; END IF;\n        END IF;\n        v_itens := v_itens || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(');
 d:=replace(d,'''quantidade'', v_e, ''controlado''', '''forma_farmaceutica'', CASE WHEN v_modalidade=''magistral'' THEN btrim(it->>''forma_farmaceutica'') END, ''formulacao'', CASE WHEN v_modalidade=''magistral'' THEN btrim(it->>''formulacao'') END, ''quantidade'', v_e, ''controlado''');
 d:=replace(d,'itens, controlado, registro_mapa, numero_notificacao, orgao_notificacao)', 'itens, controlado, registro_mapa, numero_notificacao, orgao_notificacao, modalidade_receita, prescritor_identificacao)');
 d:=replace(d,'v_itens, v_controlado, v_mapa, v_notificacao, v_orgao)', 'v_itens, v_controlado, v_mapa, v_notificacao, v_orgao, v_modalidade, v_prescritor)');
 EXECUTE d;
 d:=pg_get_functiondef('public._clinica_documento_identificacao_emissao()'::regprocedure);
 d:=replace(d,'  IF NEW.controlado', '  IF NEW.modalidade_receita IS DISTINCT FROM OLD.modalidade_receita OR NEW.prescritor_identificacao IS DISTINCT FROM OLD.prescritor_identificacao OR NEW.controlado');
 EXECUTE d;
 d:=pg_get_functiondef('public._clinica_documento_json(uuid)'::regprocedure);
 d:=replace(d,'''id'',d.id,''tipo'',d.tipo', '''modalidade_receita'',d.modalidade_receita,''prescritor_identificacao'',d.prescritor_identificacao,''id'',d.id,''tipo'',d.tipo');
 EXECUTE d;
 d:=pg_get_functiondef('public.clinica_receitas(date,date,uuid)'::regprocedure);
 d:=replace(d,'''id'',d.id,''ano''', '''modalidade_receita'',d.modalidade_receita,''id'',d.id,''ano'''); EXECUTE d;
 d:=pg_get_functiondef('public.clinica_documentos_do_pet(uuid,uuid)'::regprocedure);
 d:=replace(d,'''controlado'', d.controlado', '''modalidade_receita'', d.modalidade_receita, ''registro_mapa'', d.registro_mapa, ''controlado'', d.controlado'); EXECUTE d;
END $patch$;