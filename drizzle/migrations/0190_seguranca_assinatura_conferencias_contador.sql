DROP POLICY IF EXISTS contador_restrito ON public.pet_documento_assinatura_conferencias;
CREATE POLICY contador_restrito ON public.pet_documento_assinatura_conferencias
  AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_contador_restrito()));