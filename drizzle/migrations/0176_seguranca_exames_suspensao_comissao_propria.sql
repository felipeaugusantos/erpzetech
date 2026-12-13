CREATE OR REPLACE FUNCTION public._clinica_vet()
 RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v uuid;
BEGIN
  PERFORM public.exige_papel(ARRAY['veterinario']);
  IF public._tenant_suspenso() THEN RAISE EXCEPTION 'Assinatura suspensa: regularize para continuar'; END IF;
  IF NOT public.clinica_liberada() THEN RAISE EXCEPTION 'A clínica não está liberada para esta empresa'; END IF;
  SELECT id INTO v FROM public.pet_profissionais
   WHERE profile_id = auth.uid() AND tenant_id = public.current_tenant_id() AND ativo AND funcao = 'veterinario' AND crmv IS NOT NULL;
  IF v IS NULL THEN RAISE EXCEPTION 'Sua conta não está ligada a um veterinário ativo com CRMV: peça à gestão'; END IF;
  RETURN v;
END $function$;

CREATE OR REPLACE FUNCTION public.pet_comissao_aprovar(p_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN PERFORM public.exige_nao_contador();
  PERFORM public.exige_nao_salao();
  PERFORM public.exige_papel(ARRAY['administrador', 'gestor', 'financeiro']);
  IF EXISTS (SELECT 1 FROM public.pet_comissoes c JOIN public.pet_profissionais pp ON pp.id = c.profissional_id
             WHERE c.id = p_id AND pp.profile_id = auth.uid()) THEN
    RAISE EXCEPTION 'Você não pode aprovar a própria comissão';
  END IF;
  UPDATE public.pet_comissoes SET situacao = 'aprovada', aprovada_em = now(), aprovada_por = auth.uid()
   WHERE id = p_id AND tenant_id = public.current_tenant_id() AND situacao = 'a_aprovar';
  IF NOT FOUND THEN RAISE EXCEPTION 'Comissão não encontrada ou já tratada'; END IF;
END $function$;