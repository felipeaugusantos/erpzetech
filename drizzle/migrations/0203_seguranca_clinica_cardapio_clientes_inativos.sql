-- Cardápios: vínculo item x cardápio só de cardápio ativo para quem não é gestão
DROP POLICY IF EXISTS cardapio_cardapio_itens_select ON public.cardapio_cardapio_itens;
CREATE POLICY cardapio_cardapio_itens_select ON public.cardapio_cardapio_itens
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.current_tenant_id()
    AND public.restaurante_operador()
    AND (
      (SELECT public.restaurante_gestao())
      OR EXISTS (SELECT 1 FROM public.cardapios c
                  WHERE c.id = cardapio_cardapio_itens.cardapio_id
                    AND c.tenant_id = cardapio_cardapio_itens.tenant_id AND c.ativo)
    )
  );

-- Campanhas: mensagem desativada só para administrador e gestor
DROP POLICY IF EXISTS modelos_ler ON public.clinica_wa_campanha_modelos;
CREATE POLICY modelos_ler ON public.clinica_wa_campanha_modelos
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.current_tenant_id()
    AND (
      ativo
      OR (SELECT public.has_role(auth.uid(), 'administrador'::public.app_role)
              OR public.has_role(auth.uid(), 'gestor'::public.app_role))
    )
  );

-- Testes de WhatsApp: o veterinário lê só os próprios
DROP POLICY IF EXISTS testes_ler ON public.clinica_wa_testes;
CREATE POLICY testes_ler ON public.clinica_wa_testes
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.current_tenant_id()
    AND public.clinica_liberada()
    AND (
      (SELECT public.has_role(auth.uid(), 'administrador'::public.app_role)
           OR public.has_role(auth.uid(), 'gestor'::public.app_role))
      OR (criado_por = auth.uid()
          AND (SELECT public.has_role(auth.uid(), 'veterinario'::public.app_role)))
    )
  );

-- Clientes: inativos e excluídos só para administrador, gestor e financeiro
DROP POLICY IF EXISTS tenant_read_clientes ON public.clientes;
CREATE POLICY tenant_read_clientes ON public.clientes
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.current_tenant_id()
    AND (
      (ativo IS NOT FALSE AND deleted_at IS NULL)
      OR (SELECT public.has_role(auth.uid(), 'administrador'::public.app_role)
              OR public.has_role(auth.uid(), 'gestor'::public.app_role)
              OR public.has_role(auth.uid(), 'financeiro'::public.app_role))
    )
  );

-- Portal do tutor: convite só vale enquanto quem gerou continua ativo na empresa e com perfil que pode convidar
CREATE OR REPLACE FUNCTION public.portal_resgatar_convite(p_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_hash text;
  c public.portal_convites;
  v_emissor_ok boolean := false;
BEGIN PERFORM public.exige_nao_contador();
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para continuar'; END IF;
  IF (SELECT count(*) FROM public.portal_tentativas WHERE user_id = v_uid AND created_at > now() - interval '1 hour') >= 10 THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Muitas tentativas com código errado. Tente de novo em uma hora ou peça um novo convite à clínica.');
  END IF;
  v_hash := public._portal_codigo_hash(p_codigo);
  SELECT * INTO c FROM public.portal_convites WHERE codigo_hash = v_hash FOR UPDATE;
  IF c.id IS NOT NULL AND c.criado_por IS NOT NULL THEN
    v_emissor_ok := EXISTS (
      SELECT 1 FROM public.profiles p
       WHERE p.id = c.criado_por AND p.tenant_id = c.tenant_id AND p.ativo IS NOT FALSE
         AND (public.has_role(p.id, 'administrador'::public.app_role) OR public.has_role(p.id, 'gestor'::public.app_role)
           OR public.has_role(p.id, 'vendedor'::public.app_role) OR public.has_role(p.id, 'caixa'::public.app_role)));
  END IF;
  IF c.id IS NULL OR c.usado_em IS NOT NULL OR c.revogado_em IS NOT NULL OR c.expira_em <= now() OR NOT v_emissor_ok THEN
    INSERT INTO public.portal_tentativas (user_id) VALUES (v_uid);
    RETURN jsonb_build_object('ok', false, 'erro', 'Código inválido ou vencido. Confira com a clínica ou peça um novo convite.');
  END IF;
  INSERT INTO public.portal_vinculos (tenant_id, cliente_id, user_id, convite_id) VALUES (c.tenant_id, c.cliente_id, v_uid, c.id)
  ON CONFLICT (cliente_id, user_id) WHERE revogado_em IS NULL DO NOTHING;
  UPDATE public.portal_convites SET usado_em = now(), usado_por = v_uid WHERE id = c.id;
  RETURN jsonb_build_object('ok', true,
    'clinica', (SELECT coalesce(nullif(e.nome_fantasia, ''), e.razao_social) FROM public.empresas e WHERE e.tenant_id = c.tenant_id ORDER BY e.created_at LIMIT 1));
END $function$;
REVOKE ALL ON FUNCTION public.portal_resgatar_convite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_resgatar_convite(text) TO authenticated;