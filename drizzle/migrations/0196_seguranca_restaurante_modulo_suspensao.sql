CREATE OR REPLACE FUNCTION public.restaurante_liberado()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.exige_nao_contador();
 SELECT EXISTS (SELECT 1 FROM public.empresas e WHERE e.tenant_id = public.current_tenant_id() AND (
 e.ramo_atividade = 'restaurante'
 OR EXISTS (SELECT 1 FROM public.empresa_modulos_liberados m WHERE m.empresa_id = e.id AND m.modulo = 'restaurante')
 OR (length(regexp_replace(coalesce(e.cnpj,''), '[^0-9A-Za-z]','','g')) < 14 AND 'restaurante' = ANY(e.modulos_sem_cnpj))
 OR EXISTS (SELECT 1 FROM unnest(regexp_split_to_array(coalesce(e.cnae,'') || ',' || coalesce(e.cnae_secundarios,''), '[,;\n|]+')) c WHERE regexp_replace(c,'\D','','g') LIKE '56%')))
$function$;
REVOKE ALL ON FUNCTION public.restaurante_liberado() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.restaurante_liberado() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.restaurante_contexto(p_perfis app_role[])
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_tenant uuid := public.current_tenant_id();
  v_papel public.app_role;
BEGIN
  IF auth.uid() IS NULL OR v_tenant IS NULL THEN
    RAISE EXCEPTION 'Usuário sem empresa vinculada';
  END IF;
  IF public._tenant_suspenso() THEN
    RAISE EXCEPTION 'Assinatura suspensa: regularize o pagamento para voltar a usar o restaurante';
  END IF;
  IF NOT public.restaurante_liberado() THEN
    RAISE EXCEPTION 'O módulo Restaurante não está liberado para esta empresa';
  END IF;
  FOREACH v_papel IN ARRAY p_perfis LOOP
    IF public.has_role(auth.uid(), v_papel) THEN RETURN v_tenant; END IF;
  END LOOP;
  RAISE EXCEPTION 'Seu perfil não tem permissão para esta operação';
END;
$function$;

DROP POLICY IF EXISTS restaurante_restrito ON public.mesas;
CREATE POLICY restaurante_restrito ON public.mesas AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.restaurante_liberado() AND NOT public._tenant_suspenso()))
  WITH CHECK ((SELECT public.restaurante_liberado() AND NOT public._tenant_suspenso()));

DROP POLICY IF EXISTS restaurante_restrito ON public.cardapios;
CREATE POLICY restaurante_restrito ON public.cardapios AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.restaurante_liberado() AND NOT public._tenant_suspenso()))
  WITH CHECK ((SELECT public.restaurante_liberado() AND NOT public._tenant_suspenso()));