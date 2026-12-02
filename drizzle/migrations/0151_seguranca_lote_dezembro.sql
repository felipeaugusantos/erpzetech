CREATE OR REPLACE FUNCTION public.nfe_protege_estado_insercao()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND (
       coalesce(NEW.situacao, 'rascunho') IN ('autorizada', 'emitida', 'cancelada', 'denegada', 'inutilizada', 'transmitida', 'processando')
    OR NEW.protocolo IS NOT NULL OR NEW.autorizada_em IS NOT NULL OR NEW.transmitida_em IS NOT NULL
    OR NEW.cancelada_em IS NOT NULL) THEN
    RAISE EXCEPTION 'O andamento da nota fiscal só muda pela transmissão ou pelo cancelamento na Sefaz';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS nfe_protege_estado_insercao_trg ON public.nfe;
CREATE TRIGGER nfe_protege_estado_insercao_trg BEFORE INSERT ON public.nfe
  FOR EACH ROW EXECUTE FUNCTION public.nfe_protege_estado_insercao();

CREATE OR REPLACE FUNCTION public.clientes_protege_credito()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND NOT (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor') OR public.has_role(auth.uid(), 'financeiro')) THEN
    IF TG_OP = 'INSERT' AND (coalesce(NEW.limite_credito, 0) <> 0 OR coalesce(NEW.saldo_utilizado, 0) <> 0) THEN
      RAISE EXCEPTION 'Só administrador, gestor ou financeiro definem limite de crédito';
    ELSIF TG_OP = 'UPDATE' AND (NEW.limite_credito IS DISTINCT FROM OLD.limite_credito OR NEW.saldo_utilizado IS DISTINCT FROM OLD.saldo_utilizado) THEN
      RAISE EXCEPTION 'Só administrador, gestor ou financeiro alteram limite de crédito';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS clientes_protege_credito_trg ON public.clientes;
CREATE TRIGGER clientes_protege_credito_trg BEFORE INSERT OR UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.clientes_protege_credito();

CREATE OR REPLACE FUNCTION public.depositos_protege_negativo()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND NOT (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor'))
     AND ((TG_OP = 'INSERT' AND coalesce(NEW.permite_negativo, false))
       OR (TG_OP = 'UPDATE' AND NEW.permite_negativo IS DISTINCT FROM OLD.permite_negativo)) THEN
    RAISE EXCEPTION 'Só administrador ou gestor liberam estoque negativo';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS depositos_protege_negativo_trg ON public.depositos;
CREATE TRIGGER depositos_protege_negativo_trg BEFORE INSERT OR UPDATE ON public.depositos
  FOR EACH ROW EXECUTE FUNCTION public.depositos_protege_negativo();

CREATE OR REPLACE FUNCTION public.clinica_historico(p_pet_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_tenant uuid := public.current_tenant_id();
  pt public.pets%ROWTYPE;
  v_tutor text;
BEGIN PERFORM public.exige_nao_contador();
  IF public._tenant_suspenso() THEN
    RAISE EXCEPTION 'Assinatura suspensa: regularize o pagamento para acessar o histórico' USING ERRCODE = '42501';
  END IF;
  PERFORM public._clinica_vet();
  SELECT * INTO pt FROM public.pets WHERE id = p_pet_id AND tenant_id = v_tenant;
  IF NOT FOUND THEN RAISE EXCEPTION 'Paciente não encontrado'; END IF;
  SELECT nome INTO v_tutor FROM public.clientes WHERE id = pt.cliente_id;
  INSERT INTO public.clinica_acessos (tenant_id, pet_id, acao) VALUES (v_tenant, pt.id, 'historico');
  RETURN jsonb_build_object(
    'pet', jsonb_build_object('id', pt.id, 'nome', pt.nome, 'especie', pt.especie, 'raca', pt.raca, 'porte', pt.porte, 'sexo', pt.sexo,
                              'pelagem', pt.pelagem, 'peso_kg', pt.peso_kg, 'nascimento', pt.nascimento, 'castrado', pt.castrado,
                              'alergias', pt.alergias, 'observacoes', pt.observacoes, 'microchip', pt.microchip, 'foto', pt.foto),
    'tutor', v_tutor,
    'atendimentos', coalesce((SELECT jsonb_agg(public._clinica_atendimento_json(a.id) ORDER BY coalesce(a.data_atendimento, (a.aberto_em AT TIME ZONE 'America/Sao_Paulo')::date) DESC, a.aberto_em DESC)
                                FROM public.pet_atendimentos_clinicos a WHERE a.pet_id = pt.id AND a.tenant_id = v_tenant), '[]'::jsonb));
END $function$;

CREATE OR REPLACE FUNCTION public.erro_app_registrar(p_impressao text, p_origem text, p_mensagem text, p_stack text, p_rota text, p_navegador text, p_tenant uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_impressao IS NULL OR length(p_impressao) < 8 OR p_origem NOT IN ('navegador', 'servidor') OR coalesce(p_mensagem, '') = '' THEN
    RAISE EXCEPTION 'Erro inválido para registro';
  END IF;
  -- relato sem usuário verificado (p_tenant nulo) só conta ocorrência: não reabre nem muda a empresa
  UPDATE public.erros_app
     SET ocorrencias = ocorrencias + 1,
         ultima_vez = clock_timestamp(),
         tenant_id = CASE WHEN p_tenant IS NOT NULL AND (tenant_id IS NULL OR tenant_id = p_tenant) THEN p_tenant ELSE tenant_id END,
         situacao = CASE WHEN p_tenant IS NOT NULL AND situacao = 'resolvido' THEN 'aberto' ELSE situacao END,
         situacao_em = CASE WHEN p_tenant IS NOT NULL AND situacao = 'resolvido' THEN clock_timestamp() ELSE situacao_em END
   WHERE impressao = p_impressao;
  IF FOUND THEN RETURN; END IF;
  IF (SELECT count(*) FROM public.erros_app WHERE primeira_vez > clock_timestamp() - interval '1 hour') >= 500 THEN RETURN; END IF;
  INSERT INTO public.erros_app (impressao, origem, mensagem, stack, rota, navegador, tenant_id)
  VALUES (p_impressao, p_origem, left(p_mensagem, 1000), left(p_stack, 6000), left(p_rota, 300), left(p_navegador, 200), p_tenant)
  ON CONFLICT (impressao) DO UPDATE SET ocorrencias = public.erros_app.ocorrencias + 1, ultima_vez = clock_timestamp();
END
$function$;