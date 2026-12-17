-- 1) Perfil: campos de vendedor e permissões de caixa não mudam por conta própria
CREATE OR REPLACE FUNCTION public.profiles_protege_vinculo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF OLD.tenant_id IS NULL
     AND NEW.id = auth.uid()
     AND current_setting('app.onboarding_uid', true) = NEW.id::text THEN
    RETURN NEW;
  END IF;

  IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id AND NOT public.eh_saas_operador() THEN
    RAISE EXCEPTION 'Alteração de empresa, filial ou rede não permitida';
  END IF;

  IF (NEW.empresa_id IS DISTINCT FROM OLD.empresa_id
      OR NEW.filial_id IS DISTINCT FROM OLD.filial_id)
     AND NOT (public.eh_saas_operador() OR public.has_role(auth.uid(), 'administrador'))
  THEN
    RAISE EXCEPTION 'Alteração de empresa, filial ou rede não permitida';
  END IF;

  IF NEW.usuario IS DISTINCT FROM OLD.usuario
     AND NOT (public.eh_saas_operador() OR public.has_role(auth.uid(), 'administrador'))
  THEN
    RAISE EXCEPTION 'Só o administrador altera o usuário de acesso';
  END IF;

  IF (NEW.pode_abrir_caixa IS DISTINCT FROM OLD.pode_abrir_caixa
      OR NEW.pode_ver_fechamento IS DISTINCT FROM OLD.pode_ver_fechamento)
     AND NOT (public.eh_saas_operador() OR public.has_role(auth.uid(), 'administrador'))
  THEN
    RAISE EXCEPTION 'Só o administrador altera as permissões de caixa';
  END IF;

  IF (NEW.codigo IS DISTINCT FROM OLD.codigo
      OR NEW.cargo IS DISTINCT FROM OLD.cargo
      OR NEW.data_admissao IS DISTINCT FROM OLD.data_admissao
      OR NEW.data_demissao IS DISTINCT FROM OLD.data_demissao
      OR NEW.ativo IS DISTINCT FROM OLD.ativo
      OR NEW.vender_outras_lojas IS DISTINCT FROM OLD.vender_outras_lojas)
     AND NOT (public.eh_saas_operador()
              OR public.has_role(auth.uid(), 'administrador')
              OR public.has_role(auth.uid(), 'gestor'))
  THEN
    RAISE EXCEPTION 'Só administrador ou gestor altera código, cargo, datas e situação do cadastro';
  END IF;

  RETURN NEW;
END;
$function$;

-- 2) Compras: valores só mudam pelas rotinas do sistema
CREATE OR REPLACE FUNCTION public._compras_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF public._direto() AND NEW.situacao IS DISTINCT FROM 'rascunho' THEN RAISE EXCEPTION 'Compra nova começa em rascunho'; END IF;
    IF public._direto() AND (coalesce(NEW.subtotal,0) <> 0 OR coalesce(NEW.desconto,0) <> 0
                             OR coalesce(NEW.frete,0) <> 0 OR coalesce(NEW.total,0) <> 0) THEN
      RAISE EXCEPTION 'Os valores da compra são calculados pelo sistema';
    END IF;
    RETURN NEW;
  END IF;
  IF public._direto() AND (NEW.subtotal IS DISTINCT FROM OLD.subtotal OR NEW.desconto IS DISTINCT FROM OLD.desconto
                           OR NEW.frete IS DISTINCT FROM OLD.frete OR NEW.total IS DISTINCT FROM OLD.total) THEN
    RAISE EXCEPTION 'Os valores da compra são calculados pelo sistema';
  END IF;
  IF NEW.situacao IS DISTINCT FROM OLD.situacao THEN
    IF public._direto() THEN RAISE EXCEPTION 'Use as ações da compra para mudar a situação'; END IF;
    IF NEW.situacao IN ('aprovado','pedido_enviado') AND auth.uid() IS NOT NULL
       AND NOT (public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor') OR public.has_role(auth.uid(),'comprador')) THEN
      RAISE EXCEPTION 'Apenas administrador, gestor ou comprador pode aprovar a compra';
    END IF;
  END IF;
  RETURN NEW;
END $function$;

-- 3) Cotação: só quem compra escolhe a proposta
CREATE OR REPLACE FUNCTION public.compra_escolher_cotacao(p_cotacao_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_tenant uuid := public.current_tenant_id();
  q public.compra_cotacoes;
begin PERFORM public.exige_nao_contador();
  PERFORM public.exige_nao_salao();
  PERFORM public.exige_papel(ARRAY['administrador','gestor','comprador']);
  select * into q from public.compra_cotacoes where id = p_cotacao_id and tenant_id = v_tenant;
  if q.id is null then raise exception 'Cotação não encontrada nesta empresa'; end if;
  update public.compra_cotacoes set escolhida = false where compra_id = q.compra_id;
  update public.compra_cotacoes set escolhida = true where id = q.id;
  update public.compras set fornecedor_id = q.fornecedor_id,
      condicao_pagamento = coalesce(q.condicao_pagamento, condicao_pagamento),
      previsao_entrega = case when q.prazo_entrega_dias is not null
        then (current_date + q.prazo_entrega_dias) else previsao_entrega end,
      situacao = case when situacao = 'rascunho' then 'cotacao'::public.compra_situacao else situacao end
    where id = q.compra_id;
end; $function$;

-- 4) Receita assinada: o servidor confere a assinatura do PDF antes do registro
CREATE TABLE IF NOT EXISTS public.pet_documento_assinatura_conferencias (
  caminho text PRIMARY KEY,
  conferido_por uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pet_documento_assinatura_conferencias ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pet_documento_assinatura_conferencias FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.pet_documento_assinatura_conferencias TO service_role;
DROP POLICY IF EXISTS salao_restrito ON public.pet_documento_assinatura_conferencias;
CREATE POLICY salao_restrito ON public.pet_documento_assinatura_conferencias
  AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito()));

CREATE OR REPLACE FUNCTION public.clinica_receita_assinada_registrar(p_documento uuid, p_caminho text, p_nome text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  IF NOT EXISTS (SELECT 1 FROM public.pet_documento_assinatura_conferencias c WHERE c.caminho = p_caminho AND c.conferido_por = auth.uid()) THEN
    RAISE EXCEPTION 'O arquivo enviado não tem assinatura digital. Assine o PDF e envie de novo.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.pet_documento_assinaturas WHERE documento_id = d.id) THEN RAISE EXCEPTION 'Esta receita já tem o arquivo assinado'; END IF;
  INSERT INTO public.pet_documento_assinaturas (tenant_id, documento_id, caminho, nome_arquivo, enviado_por)
  VALUES (d.tenant_id, d.id, p_caminho, left(coalesce(nullif(btrim(p_nome),''),'receita-assinada.pdf'), 200), auth.uid());
END $function$;