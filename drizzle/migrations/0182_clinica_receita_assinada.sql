CREATE TABLE public.pet_documento_assinaturas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  documento_id uuid NOT NULL UNIQUE REFERENCES public.pet_documentos(id) ON DELETE CASCADE,
  caminho text NOT NULL,
  nome_arquivo text NOT NULL,
  enviado_por uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.pet_documento_assinaturas TO service_role;
REVOKE ALL ON public.pet_documento_assinaturas FROM anon, authenticated;
ALTER TABLE public.pet_documento_assinaturas ENABLE ROW LEVEL SECURITY;
CREATE POLICY salao_restrito ON public.pet_documento_assinaturas AS RESTRICTIVE FOR ALL TO authenticated USING (false AND NOT public.eh_salao_restrito()) WITH CHECK (false AND NOT public.eh_salao_restrito());

CREATE OR REPLACE FUNCTION public._clinica_assinada_pode_enviar(p_caminho text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'veterinario') AND public.clinica_liberada()
    AND NOT public._tenant_suspenso()
    AND (storage.foldername(p_caminho))[1] = public.current_tenant_id()::text
    AND EXISTS (SELECT 1 FROM public.pet_documentos d
                 WHERE d.id::text = (storage.foldername(p_caminho))[2] AND d.tenant_id = public.current_tenant_id()
                   AND d.veterinario_id = auth.uid() AND d.situacao <> 'cancelado')
    AND NOT EXISTS (SELECT 1 FROM public.pet_documento_assinaturas a WHERE a.documento_id::text = (storage.foldername(p_caminho))[2])
$$;
CREATE OR REPLACE FUNCTION public._clinica_assinada_pode_ler(p_caminho text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT auth.uid() IS NOT NULL AND public.clinica_liberada() AND NOT public._tenant_suspenso()
    AND (public.has_role(auth.uid(),'veterinario') OR public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor'))
    AND EXISTS (SELECT 1 FROM public.pet_documento_assinaturas a WHERE a.caminho = p_caminho AND a.tenant_id = public.current_tenant_id())
$$;

CREATE POLICY clinica_assinadas_enviar ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'clinica-receitas-assinadas' AND public._clinica_assinada_pode_enviar(name));
CREATE POLICY clinica_assinadas_ler ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'clinica-receitas-assinadas' AND public._clinica_assinada_pode_ler(name));

CREATE OR REPLACE FUNCTION public.clinica_receita_assinada_registrar(p_documento uuid, p_caminho text, p_nome text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE d public.pet_documentos%ROWTYPE;
BEGIN
  PERFORM public.exige_nao_contador();
  PERFORM public._clinica_vet();
  SELECT * INTO d FROM public.pet_documentos WHERE id = p_documento AND tenant_id = public.current_tenant_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'Receita não encontrada'; END IF;
  IF d.veterinario_id <> auth.uid() THEN RAISE EXCEPTION 'Só o veterinário que emitiu envia a receita assinada'; END IF;
  IF d.situacao = 'cancelado' THEN RAISE EXCEPTION 'Receita cancelada não recebe assinatura'; END IF;
  IF (storage.foldername(p_caminho))[1] <> d.tenant_id::text OR (storage.foldername(p_caminho))[2] <> d.id::text THEN RAISE EXCEPTION 'Arquivo inválido'; END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'clinica-receitas-assinadas' AND o.name = p_caminho) THEN RAISE EXCEPTION 'Arquivo não enviado'; END IF;
  IF EXISTS (SELECT 1 FROM public.pet_documento_assinaturas WHERE documento_id = d.id) THEN RAISE EXCEPTION 'Esta receita já tem o arquivo assinado'; END IF;
  INSERT INTO public.pet_documento_assinaturas (tenant_id, documento_id, caminho, nome_arquivo, enviado_por)
  VALUES (d.tenant_id, d.id, p_caminho, left(coalesce(nullif(btrim(p_nome),''),'receita-assinada.pdf'), 200), auth.uid());
END $$;

CREATE OR REPLACE FUNCTION public.clinica_receitas_assinadas(p_documentos uuid[])
RETURNS TABLE(documento_id uuid, caminho text, nome_arquivo text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.exige_nao_contador();
  PERFORM public.exige_papel(ARRAY['administrador','gestor','veterinario']);
  IF public._tenant_suspenso() THEN RAISE EXCEPTION 'Empresa suspensa' USING ERRCODE='42501'; END IF;
  RETURN QUERY SELECT a.documento_id, a.caminho, a.nome_arquivo, a.created_at FROM public.pet_documento_assinaturas a
   WHERE a.tenant_id = public.current_tenant_id() AND a.documento_id = ANY (coalesce(p_documentos, '{}'))
   LIMIT 1000;
END $$;

REVOKE ALL ON FUNCTION public.clinica_receita_assinada_registrar(uuid,text,text), public.clinica_receitas_assinadas(uuid[]),
  public._clinica_assinada_pode_enviar(text), public._clinica_assinada_pode_ler(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clinica_receita_assinada_registrar(uuid,text,text), public.clinica_receitas_assinadas(uuid[]),
  public._clinica_assinada_pode_enviar(text), public._clinica_assinada_pode_ler(text) TO authenticated;