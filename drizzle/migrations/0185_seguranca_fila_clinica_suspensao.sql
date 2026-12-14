CREATE OR REPLACE FUNCTION public._clinica_fila_acesso()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF public._tenant_suspenso() THEN
    RAISE EXCEPTION 'Assinatura suspensa: regularize para continuar';
  END IF;
  IF public.eh_salao_restrito() THEN
    PERFORM public._clinica_vet();
  ELSE
    PERFORM public.exige_papel(ARRAY['administrador', 'gestor', 'vendedor', 'caixa']);
  END IF;
  IF NOT public.clinica_liberada() THEN RAISE EXCEPTION 'A clínica não está liberada para esta empresa'; END IF;
END $$;
REVOKE ALL ON FUNCTION public._clinica_fila_acesso() FROM PUBLIC, anon, authenticated;