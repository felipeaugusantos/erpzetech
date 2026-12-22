-- 1) Manufatura: leitura direta só com o módulo liberado; lista de materiais só para a gestão.
--    O CASE garante que o contador restrito recebe "falso" sem disparar o erro de manufatura_liberada().
ALTER POLICY mf_boms_ler ON public.mf_boms USING (
  tenant_id = public.current_tenant_id()
  AND (SELECT CASE WHEN public.eh_contador_restrito() THEN false ELSE public.manufatura_liberada() END)
  AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')));

ALTER POLICY mf_bom_itens_ler ON public.mf_bom_itens USING (
  tenant_id = public.current_tenant_id()
  AND (SELECT CASE WHEN public.eh_contador_restrito() THEN false ELSE public.manufatura_liberada() END)
  AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')));

ALTER POLICY mf_etapas_ler ON public.mf_etapas USING (
  tenant_id = public.current_tenant_id()
  AND (SELECT CASE WHEN public.eh_contador_restrito() THEN false ELSE public.manufatura_liberada() END)
  AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')));

ALTER POLICY mf_ordens_ler ON public.mf_ordens USING (
  tenant_id = public.current_tenant_id()
  AND (SELECT CASE WHEN public.eh_contador_restrito() THEN false ELSE public.manufatura_liberada() END)
  AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')));

ALTER POLICY mf_ordem_etapas_ler ON public.mf_ordem_etapas USING (
  tenant_id = public.current_tenant_id()
  AND (SELECT CASE WHEN public.eh_contador_restrito() THEN false ELSE public.manufatura_liberada() END)
  AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')));

ALTER POLICY mf_ordem_insumos_ler ON public.mf_ordem_insumos USING (
  tenant_id = public.current_tenant_id()
  AND (SELECT CASE WHEN public.eh_contador_restrito() THEN false ELSE public.manufatura_liberada() END)
  AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')));

ALTER POLICY mf_entregas_ler ON public.mf_entregas USING (
  tenant_id = public.current_tenant_id()
  AND (SELECT CASE WHEN public.eh_contador_restrito() THEN false ELSE public.manufatura_liberada() END)
  AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')));

ALTER POLICY mf_apontamentos_ler ON public.mf_apontamentos USING (
  tenant_id = public.current_tenant_id()
  AND (SELECT CASE WHEN public.eh_contador_restrito() THEN false ELSE public.manufatura_liberada() END)
  AND (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')
       OR public.has_role(auth.uid(), 'producao')));

-- 2) Compras: escrita direta só por quem compra; fornecedor só muda enquanto a compra é editável.
CREATE OR REPLACE FUNCTION public._compras_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF public._direto() AND NOT (public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor')
                               OR public.has_role(auth.uid(),'comprador')) THEN
    RAISE EXCEPTION 'Apenas administrador, gestor ou comprador altera pedidos de compra';
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF public._direto() AND OLD.situacao::text NOT IN ('rascunho','cotacao') THEN
      RAISE EXCEPTION 'Só é possível excluir compra em rascunho ou cotação';
    END IF;
    RETURN OLD;
  END IF;
  IF public._direto() AND NEW.fornecedor_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.fornecedor_id IS DISTINCT FROM OLD.fornecedor_id)
     AND NOT EXISTS (SELECT 1 FROM public.fornecedores f WHERE f.id = NEW.fornecedor_id AND f.tenant_id = NEW.tenant_id) THEN
    RAISE EXCEPTION 'Fornecedor não encontrado nesta empresa';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF public._direto() AND NEW.situacao IS DISTINCT FROM 'rascunho' THEN RAISE EXCEPTION 'Compra nova começa em rascunho'; END IF;
    IF public._direto() AND (coalesce(NEW.subtotal,0) <> 0 OR coalesce(NEW.desconto,0) <> 0
                             OR coalesce(NEW.frete,0) <> 0 OR coalesce(NEW.total,0) <> 0) THEN
      RAISE EXCEPTION 'Os valores da compra são calculados pelo sistema';
    END IF;
    RETURN NEW;
  END IF;
  IF public._direto() AND NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
    RAISE EXCEPTION 'A compra não muda de empresa';
  END IF;
  IF public._direto() AND NEW.fornecedor_id IS DISTINCT FROM OLD.fornecedor_id
     AND OLD.situacao::text NOT IN ('rascunho','cotacao') THEN
    RAISE EXCEPTION 'O fornecedor só muda enquanto a compra está em rascunho ou cotação';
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

DROP TRIGGER IF EXISTS trg_compras_guarda ON public.compras;
CREATE TRIGGER trg_compras_guarda BEFORE INSERT OR UPDATE OR DELETE ON public.compras
  FOR EACH ROW EXECUTE FUNCTION public._compras_guarda();