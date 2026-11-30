ALTER TABLE public.wa_config ADD COLUMN IF NOT EXISTS retorno_minutos_antes integer NOT NULL DEFAULT 120 CHECK (retorno_minutos_antes IN (0,60,90,120));
ALTER TABLE public.pet_agendamentos ADD COLUMN IF NOT EXISTS lembrete_minutos integer CHECK (lembrete_minutos IN (0,60,90,120));
COMMENT ON COLUMN public.pet_agendamentos.lembrete_minutos IS 'NULL segue a clínica; 0 desliga aviso por horário; 60/90/120 minutos antes. Avisos por data são independentes.';

CREATE OR REPLACE FUNCTION public.clinica_wa_horario_salvar(p_minutos integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
BEGIN
 PERFORM public.exige_nao_salao(); PERFORM public.exige_nao_contador();
 PERFORM public.exige_papel(ARRAY['administrador','gestor','veterinario']);
 IF NOT public.clinica_liberada() THEN RAISE EXCEPTION 'Clínica não liberada'; END IF;
 IF p_minutos IS NULL OR p_minutos NOT IN (0,60,90,120) THEN RAISE EXCEPTION 'Escolha 1h, 1h30, 2h ou desligado'; END IF;
 UPDATE public.wa_config SET retorno_minutos_antes=p_minutos, atualizado_em=now() WHERE tenant_id=public.current_tenant_id() AND estado='conectada';
 IF NOT FOUND THEN RAISE EXCEPTION 'Conecte o WhatsApp da clínica antes de configurar'; END IF;
END $fn$;
REVOKE ALL ON FUNCTION public.clinica_wa_horario_salvar(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clinica_wa_horario_salvar(integer) TO authenticated;

DO $patch$
DECLARE d text; antigo text; novo text;
BEGIN
 d:=pg_get_functiondef('public.clinica_proxima_consulta_agendar(uuid,jsonb)'::regprocedure);
 antigo:='  INSERT INTO public.pet_agendamento_itens';
 -- O corpo existente tem um espaço de indentação: validar a âncora real antes de alterar.
 antigo:=' INSERT INTO public.pet_agendamento_itens';
 novo:=' IF p_dados->>''lembrete_minutos'' IS NOT NULL AND (p_dados->>''lembrete_minutos'')::integer NOT IN (0,60,90,120) THEN RAISE EXCEPTION ''Antecedência inválida''; END IF;
 UPDATE public.pet_agendamentos SET lembrete_minutos=(p_dados->>''lembrete_minutos'')::integer WHERE id=ag AND tenant_id=t;
 INSERT INTO public.pet_agendamento_itens';
 IF position(antigo in d)=0 THEN RAISE EXCEPTION 'Âncora do agendamento não encontrada'; END IF;
 EXECUTE replace(d,antigo,novo);
END $patch$;

DO $patch$
DECLARE d text; antigo text := '  ELSIF p_tipo = ''retorno_consulta'' THEN'; novo text;
BEGIN
 d:=pg_get_functiondef('public._wa_variaveis(uuid,text,text)'::regprocedure);
 novo:=$body$  ELSIF p_tipo = 'retorno_consulta' AND p_ref LIKE 'agenda:%' THEN
    SELECT c.id, c.nome, coalesce(nullif(btrim(c.whatsapp), ''), c.telefone), c.aceita_mensagens, p.id, p.nome,
           jsonb_build_object('pet',p.nome,'data',(a.inicio AT TIME ZONE 'America/Sao_Paulo')::date,
                              'hora',to_char(a.inicio AT TIME ZONE 'America/Sao_Paulo','HH24:MI'))
      INTO v_cliente,v_nome,v_tel,v_aceita,v_pet,v_pet_nome,v_extra
      FROM public.pet_agendamentos a
      JOIN public.wa_config cfg ON cfg.tenant_id=a.tenant_id
      JOIN public.pets p ON p.id=a.pet_id AND p.tenant_id=a.tenant_id
      JOIN public.clientes c ON c.id=p.cliente_id AND c.tenant_id=a.tenant_id
     WHERE a.tenant_id=p_tenant
       AND p_ref='agenda:'||a.id::text||':'||extract(epoch from a.inicio)::text
       AND a.situacao IN ('agendado','confirmado') AND a.inicio>now()
       AND p.ativo AND NOT p.obito AND c.ativo
       AND cfg.auto_retorno AND cfg.estado='conectada' AND public._wa_clinica_liberada(p_tenant)
       AND coalesce(a.lembrete_minutos,cfg.retorno_minutos_antes)>0
       AND now()>=a.inicio-make_interval(mins=>coalesce(a.lembrete_minutos,cfg.retorno_minutos_antes))
       AND EXISTS (SELECT 1 FROM public.pet_agendamento_itens i JOIN public.pet_servicos s ON s.id=i.servico_id AND s.tenant_id=a.tenant_id WHERE i.agendamento_id=a.id AND s.categoria='consulta');
    IF v_cliente IS NULL THEN RETURN NULL; END IF;
  ELSIF p_tipo = 'retorno_consulta' THEN$body$;
 IF position(antigo in d)=0 THEN RAISE EXCEPTION 'Âncora de variáveis não encontrada'; END IF;
 EXECUTE replace(d,antigo,novo);
END $patch$;

CREATE OR REPLACE FUNCTION public._wa_retorno_horario_enfileirar() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE r record; n integer:=0;
BEGIN
 FOR r IN
 SELECT a.tenant_id,'agenda:'||a.id::text||':'||extract(epoch from a.inicio)::text AS ref
 FROM public.pet_agendamentos a JOIN public.wa_config c ON c.tenant_id=a.tenant_id
 WHERE c.estado='conectada' AND c.auto_retorno AND public._wa_clinica_liberada(a.tenant_id)
   AND a.situacao IN ('agendado','confirmado') AND a.inicio>now()
   AND coalesce(a.lembrete_minutos,c.retorno_minutos_antes)>0
   AND a.inicio<=now()+make_interval(mins=>coalesce(a.lembrete_minutos,c.retorno_minutos_antes))
   AND EXISTS (SELECT 1 FROM public.pet_agendamento_itens i JOIN public.pet_servicos s ON s.id=i.servico_id AND s.tenant_id=a.tenant_id WHERE i.agendamento_id=a.id AND s.categoria='consulta')
   AND NOT EXISTS (SELECT 1 FROM public.wa_mensagens m WHERE m.tenant_id=a.tenant_id AND m.tipo='retorno_consulta' AND m.referencia='agenda:'||a.id::text||':'||extract(epoch from a.inicio)::text)
 ORDER BY a.inicio LIMIT 100
 LOOP
  IF public._wa_enfileirar(r.tenant_id,'retorno_consulta',r.ref,'automatico',NULL,false) IS NOT NULL THEN n:=n+1; END IF;
 END LOOP;
 RETURN n;
END $fn$;
REVOKE ALL ON FUNCTION public._wa_retorno_horario_enfileirar() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._wa_retorno_horario_enfileirar() TO service_role;

DO $patch$
DECLARE d text;
BEGIN
 d:=pg_get_functiondef('public.wa_auto_varrer()'::regprocedure);
 IF position('  RETURN v_total;' in d)=0 THEN RAISE EXCEPTION 'Âncora da fila não encontrada'; END IF;
 EXECUTE replace(d,'  RETURN v_total;','  v_total := v_total + public._wa_retorno_horario_enfileirar();
  RETURN v_total;');
END $patch$;