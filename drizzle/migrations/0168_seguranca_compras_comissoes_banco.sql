DO $do$
DECLARE d text;
BEGIN
  d := pg_get_functiondef('public.compra_avancar_status(uuid, public.compra_situacao, text)'::regprocedure);
  d := replace(d, 'elsif p_situacao = ''aprovado'' then
    update', 'elsif p_situacao = ''aprovado'' then
    if not (public.has_role(auth.uid(), ''administrador''::public.app_role) or public.has_role(auth.uid(), ''gestor''::public.app_role) or public.has_role(auth.uid(), ''comprador''::public.app_role)) then
      raise exception ''Somente administrador, gestor ou comprador aprova compras'';
    end if;
    update');
  IF position('Somente administrador, gestor ou comprador' in d) = 0 THEN RAISE EXCEPTION 'patch compra falhou'; END IF;
  EXECUTE d;
END $do$;

DROP POLICY IF EXISTS comissoes_update ON public.comissoes;
CREATE POLICY comissoes_update ON public.comissoes FOR UPDATE TO authenticated
  USING (tenant_id = public.current_tenant_id()
    AND (public.has_role(auth.uid(), 'administrador'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role))
    AND vendedor_id IS DISTINCT FROM auth.uid())
  WITH CHECK (tenant_id = public.current_tenant_id()
    AND (public.has_role(auth.uid(), 'administrador'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role))
    AND vendedor_id IS DISTINCT FROM auth.uid());

DROP POLICY IF EXISTS suspenso_restrito ON public.banco_movimentos;
CREATE POLICY suspenso_restrito ON public.banco_movimentos AS RESTRICTIVE FOR SELECT TO authenticated
  USING ((SELECT NOT public._tenant_suspenso()));