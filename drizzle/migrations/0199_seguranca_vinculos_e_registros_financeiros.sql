-- 1. contas_bancarias: filial da própria empresa
CREATE OR REPLACE FUNCTION public._conta_bancaria_filial_guarda()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.filial_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.filial_id IS DISTINCT FROM OLD.filial_id OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id)
     AND NOT EXISTS (SELECT 1 FROM public.filiais f WHERE f.id = NEW.filial_id AND f.tenant_id = NEW.tenant_id) THEN
    RAISE EXCEPTION 'Filial não encontrada nesta empresa';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_conta_bancaria_filial_guarda ON public.contas_bancarias;
CREATE TRIGGER trg_conta_bancaria_filial_guarda BEFORE INSERT OR UPDATE ON public.contas_bancarias
  FOR EACH ROW EXECUTE FUNCTION public._conta_bancaria_filial_guarda();

-- 2. contas_pagar: fornecedor da própria empresa
CREATE OR REPLACE FUNCTION public._conta_pagar_fornecedor_guarda()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.fornecedor_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.fornecedor_id IS DISTINCT FROM OLD.fornecedor_id OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id)
     AND NOT EXISTS (SELECT 1 FROM public.fornecedores f WHERE f.id = NEW.fornecedor_id AND f.tenant_id = NEW.tenant_id) THEN
    RAISE EXCEPTION 'Fornecedor não encontrado nesta empresa';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_conta_pagar_fornecedor_guarda ON public.contas_pagar;
CREATE TRIGGER trg_conta_pagar_fornecedor_guarda BEFORE INSERT OR UPDATE ON public.contas_pagar
  FOR EACH ROW EXECUTE FUNCTION public._conta_pagar_fornecedor_guarda();

-- 3. mensagens de campanha: depois de aprovada só muda o "ativo"
CREATE OR REPLACE FUNCTION public._campanha_modelo_guarda()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NOT public._direto() THEN RETURN NEW; END IF;
  IF NEW.aprovado_por IS DISTINCT FROM OLD.aprovado_por OR NEW.texto IS DISTINCT FROM OLD.texto
     OR NEW.titulo IS DISTINCT FROM OLD.titulo OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Mensagem aprovada não pode ser alterada: desative e aprove uma nova';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_campanha_modelo_guarda ON public.clinica_wa_campanha_modelos;
CREATE TRIGGER trg_campanha_modelo_guarda BEFORE UPDATE ON public.clinica_wa_campanha_modelos
  FOR EACH ROW EXECUTE FUNCTION public._campanha_modelo_guarda();

-- 4. recebimentos de compra e devoluções: só pelas funções do sistema
ALTER POLICY compra_recebimentos_insert ON public.compra_recebimentos WITH CHECK (false);
ALTER POLICY compra_receb_itens_insert ON public.compra_recebimento_itens WITH CHECK (false);
ALTER POLICY devolucoes_insert ON public.devolucoes WITH CHECK (false);

-- 5. autorização de crédito: data e solicitante definidos pelo sistema
CREATE OR REPLACE FUNCTION public._credito_aut_guarda()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NOT public._direto() THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.situacao IS DISTINCT FROM 'pendente' OR NEW.autorizado_por IS NOT NULL OR NEW.autorizado_em IS NOT NULL THEN
      RAISE EXCEPTION 'Autorização de crédito começa pendente';
    END IF;
    NEW.created_at := now();
    NEW.solicitante_id := auth.uid();
  ELSE
    IF NEW.situacao IS DISTINCT FROM OLD.situacao OR NEW.autorizado_por IS DISTINCT FROM OLD.autorizado_por
       OR NEW.autorizado_em IS DISTINCT FROM OLD.autorizado_em THEN
      RAISE EXCEPTION 'Use a decisão de crédito para aprovar ou negar';
    END IF;
    IF NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.solicitante_id IS DISTINCT FROM OLD.solicitante_id
       OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
      RAISE EXCEPTION 'Data e solicitante do pedido de crédito não podem ser alterados';
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- 6. compras: solicitante, aprovador e datas definidos pelo sistema
CREATE OR REPLACE FUNCTION public._compras_guarda()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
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
    IF public._direto() THEN
      NEW.solicitante_id := auth.uid();
      NEW.aprovado_por := NULL;
      NEW.aprovado_em := NULL;
      NEW.created_at := now();
    END IF;
    RETURN NEW;
  END IF;
  IF public._direto() AND NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
    RAISE EXCEPTION 'A compra não muda de empresa';
  END IF;
  IF public._direto() AND (NEW.solicitante_id IS DISTINCT FROM OLD.solicitante_id
                           OR NEW.aprovado_por IS DISTINCT FROM OLD.aprovado_por
                           OR NEW.aprovado_em IS DISTINCT FROM OLD.aprovado_em
                           OR NEW.created_at IS DISTINCT FROM OLD.created_at) THEN
    RAISE EXCEPTION 'Solicitante e aprovação da compra são registrados pelo sistema';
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
END $$;

-- 7. itens da compra: quantidade recebida só pelo recebimento
CREATE OR REPLACE FUNCTION public._compra_itens_guarda()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE v_sit text;
BEGIN
  IF NOT public._direto() THEN RETURN coalesce(NEW, OLD); END IF;
  IF NOT (public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor') OR public.has_role(auth.uid(),'comprador')) THEN
    RAISE EXCEPTION 'Apenas administrador, gestor ou comprador altera itens da compra';
  END IF;
  SELECT situacao::text INTO v_sit FROM public.compras WHERE id = coalesce(NEW.compra_id, OLD.compra_id);
  IF v_sit IS NULL OR v_sit NOT IN ('rascunho','cotacao') THEN RAISE EXCEPTION 'Compra não está mais editável'; END IF;
  IF TG_OP = 'UPDATE' AND NEW.compra_id IS DISTINCT FROM OLD.compra_id THEN RAISE EXCEPTION 'Item não pode mudar de compra'; END IF;
  IF (TG_OP = 'INSERT' AND coalesce(NEW.quantidade_recebida, 0) <> 0)
     OR (TG_OP = 'UPDATE' AND NEW.quantidade_recebida IS DISTINCT FROM OLD.quantidade_recebida) THEN
    RAISE EXCEPTION 'A quantidade recebida só muda pelo recebimento da compra';
  END IF;
  RETURN coalesce(NEW, OLD);
END $$;

-- 8. orçamentos excluídos: só administrador e gestor leem
DROP POLICY IF EXISTS orcamentos_escrita_venda ON public.orcamentos;
CREATE POLICY orcamentos_inserir_venda ON public.orcamentos FOR INSERT TO authenticated
  WITH CHECK ((tenant_id = public.current_tenant_id()) AND (public.has_role(auth.uid(), 'administrador'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role) OR public.has_role(auth.uid(), 'vendedor'::public.app_role) OR public.has_role(auth.uid(), 'caixa'::public.app_role)));
CREATE POLICY orcamentos_alterar_venda ON public.orcamentos FOR UPDATE TO authenticated
  USING ((tenant_id = public.current_tenant_id()) AND (public.has_role(auth.uid(), 'administrador'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role) OR public.has_role(auth.uid(), 'vendedor'::public.app_role) OR public.has_role(auth.uid(), 'caixa'::public.app_role)))
  WITH CHECK ((tenant_id = public.current_tenant_id()) AND (public.has_role(auth.uid(), 'administrador'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role) OR public.has_role(auth.uid(), 'vendedor'::public.app_role) OR public.has_role(auth.uid(), 'caixa'::public.app_role)));
CREATE POLICY orcamentos_excluir_venda ON public.orcamentos FOR DELETE TO authenticated
  USING ((tenant_id = public.current_tenant_id()) AND (public.has_role(auth.uid(), 'administrador'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role) OR public.has_role(auth.uid(), 'vendedor'::public.app_role) OR public.has_role(auth.uid(), 'caixa'::public.app_role)));
ALTER POLICY orcamentos_leitura ON public.orcamentos
  USING ((tenant_id = public.current_tenant_id())
         AND (deleted_at IS NULL OR public.has_role(auth.uid(), 'administrador'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role)));

-- 9. clientes: quem e quando alterou o telefone/WhatsApp pela última vez
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS contato_alterado_em timestamptz;
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS contato_alterado_por uuid;
CREATE OR REPLACE FUNCTION public._clientes_contato_marca()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.telefone IS DISTINCT FROM OLD.telefone OR NEW.whatsapp IS DISTINCT FROM OLD.whatsapp THEN
    NEW.contato_alterado_em := now();
    NEW.contato_alterado_por := auth.uid();
  ELSE
    NEW.contato_alterado_em := OLD.contato_alterado_em;
    NEW.contato_alterado_por := OLD.contato_alterado_por;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_clientes_contato_marca ON public.clientes;
CREATE TRIGGER trg_clientes_contato_marca BEFORE INSERT OR UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public._clientes_contato_marca();