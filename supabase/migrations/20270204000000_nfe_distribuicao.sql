-- Notas recebidas direto na Sefaz (Distribuição de DF-e). Só o servidor (service_role) lê e grava.

-- Ligado empresa por empresa, só pela equipe. O cliente continua salvando a configuração fiscal normalmente.
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS distribuicao text;
ALTER TABLE public.fiscal_config DROP CONSTRAINT IF EXISTS fiscal_config_distribuicao_valida;
ALTER TABLE public.fiscal_config ADD CONSTRAINT fiscal_config_distribuicao_valida CHECK (distribuicao = 'sefaz');

CREATE OR REPLACE FUNCTION public._fiscal_config_trava_distribuicao()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND NEW.distribuicao IS DISTINCT FROM (CASE WHEN TG_OP = 'UPDATE' THEN OLD.distribuicao END) THEN
    RAISE EXCEPTION 'Só a equipe Ze Tech liga ou desliga a consulta direta na Sefaz';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_fiscal_config_distribuicao ON public.fiscal_config;
CREATE TRIGGER trg_fiscal_config_distribuicao BEFORE INSERT OR UPDATE ON public.fiscal_config
  FOR EACH ROW EXECUTE FUNCTION public._fiscal_config_trava_distribuicao();

CREATE TABLE IF NOT EXISTS public.nfe_dist_estado (
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  cnpj text NOT NULL,
  ambiente text NOT NULL CHECK (ambiente IN ('homologacao', 'producao')),
  ult_nsu text NOT NULL DEFAULT '000000000000000' CHECK (ult_nsu ~ '^[0-9]{15}$'),
  max_nsu text CHECK (max_nsu ~ '^[0-9]{15}$'),
  bloqueado_ate timestamptz,
  ultima_consulta timestamptz,
  mensagem text,
  -- NSU em que a Sefaz respondeu 656 apontando mais à frente; na segunda recusa o sistema segue o NSU dela
  nsu_recusado text,
  PRIMARY KEY (tenant_id, cnpj, ambiente)
);

CREATE TABLE IF NOT EXISTS public.nfe_dist_documentos (
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  cnpj text NOT NULL,
  ambiente text NOT NULL CHECK (ambiente IN ('homologacao', 'producao')),
  chave_acesso text NOT NULL CHECK (chave_acesso ~ '^[0-9A-Z]{44}$'),
  nsu text NOT NULL,
  -- 'cancelamento': só o evento chegou; a nota ainda não
  tipo text NOT NULL CHECK (tipo IN ('cancelamento', 'resumo', 'completa')),
  emitente text,
  emitente_cnpj text,
  emissao timestamptz,
  valor numeric,
  xml text,
  cancelada boolean NOT NULL DEFAULT false,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, cnpj, ambiente, chave_acesso)
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['nfe_dist_estado', 'nfe_dist_documentos'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('DROP POLICY IF EXISTS salao_restrito ON public.%I', t);
    EXECUTE format('CREATE POLICY salao_restrito ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito()))', t);
  END LOOP;
END $$;
SELECT public._contador_travas_tabelas();

-- Reserva a consulta por 2 minutos: dois cliques juntos viram uma consulta só.
CREATE OR REPLACE FUNCTION public.nfe_dist_reservar(p_tenant uuid, p_cnpj text, p_ambiente text)
RETURNS TABLE (ult_nsu text, bloqueado_ate timestamptz, reservado boolean, nsu_recusado text)
LANGUAGE plpgsql SET search_path = public AS $$
#variable_conflict use_column
BEGIN
  INSERT INTO public.nfe_dist_estado (tenant_id, cnpj, ambiente) VALUES (p_tenant, p_cnpj, p_ambiente)
  ON CONFLICT DO NOTHING;
  RETURN QUERY
    UPDATE public.nfe_dist_estado e SET bloqueado_ate = now() + interval '2 minutes'
     WHERE e.tenant_id = p_tenant AND e.cnpj = p_cnpj AND e.ambiente = p_ambiente
       AND (e.bloqueado_ate IS NULL OR e.bloqueado_ate <= now())
    RETURNING e.ult_nsu, e.bloqueado_ate, true, e.nsu_recusado;
  IF FOUND THEN RETURN; END IF;
  RETURN QUERY
    SELECT e.ult_nsu, e.bloqueado_ate, false, e.nsu_recusado FROM public.nfe_dist_estado e
     WHERE e.tenant_id = p_tenant AND e.cnpj = p_cnpj AND e.ambiente = p_ambiente;
END $$;

-- Grava um lote e só então avança o NSU (na mesma transação). O NSU nunca volta.
CREATE OR REPLACE FUNCTION public.nfe_dist_gravar(
  p_tenant uuid, p_cnpj text, p_ambiente text, p_documentos jsonb, p_ult_nsu text, p_max_nsu text)
RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE d jsonb;
BEGIN
  FOR d IN SELECT * FROM jsonb_array_elements(coalesce(p_documentos, '[]'::jsonb)) LOOP
    INSERT INTO public.nfe_dist_documentos AS n
      (tenant_id, cnpj, ambiente, chave_acesso, nsu, tipo, emitente, emitente_cnpj, emissao, valor, xml, cancelada)
    VALUES (p_tenant, p_cnpj, p_ambiente, d->>'chave', d->>'nsu', d->>'tipo', d->>'emitente', d->>'emitenteCnpj',
            (d->>'emissao')::timestamptz, (d->>'valor')::numeric, d->>'xml',
            d->>'tipo' = 'cancelamento' OR coalesce((d->>'cancelada')::boolean, false))
    ON CONFLICT (tenant_id, cnpj, ambiente, chave_acesso) DO UPDATE SET
      -- nunca rebaixa: completa > resumo > só o cancelamento
      tipo = CASE WHEN n.tipo = 'completa' OR excluded.tipo = 'cancelamento' THEN n.tipo ELSE excluded.tipo END,
      nsu = greatest(n.nsu, excluded.nsu),
      emitente = CASE WHEN n.tipo = 'completa' THEN n.emitente ELSE coalesce(excluded.emitente, n.emitente) END,
      emitente_cnpj = coalesce(n.emitente_cnpj, excluded.emitente_cnpj),
      emissao = coalesce(excluded.emissao, n.emissao),
      valor = coalesce(excluded.valor, n.valor),
      xml = coalesce(excluded.xml, n.xml),
      cancelada = n.cancelada OR excluded.cancelada,
      atualizado_em = now();
  END LOOP;
  UPDATE public.nfe_dist_estado SET
    ult_nsu = greatest(ult_nsu, coalesce(lpad(p_ult_nsu, 15, '0'), ult_nsu)),
    max_nsu = coalesce(lpad(p_max_nsu, 15, '0'), max_nsu),
    bloqueado_ate = now() + interval '2 minutes',
    nsu_recusado = NULL
   WHERE tenant_id = p_tenant AND cnpj = p_cnpj AND ambiente = p_ambiente;
END $$;

CREATE OR REPLACE FUNCTION public.nfe_dist_encerrar(
  p_tenant uuid, p_cnpj text, p_ambiente text, p_bloqueado_ate timestamptz, p_mensagem text,
  p_nsu_recusado text DEFAULT NULL)
RETURNS void LANGUAGE sql SET search_path = public AS $$
  UPDATE public.nfe_dist_estado SET bloqueado_ate = p_bloqueado_ate, mensagem = p_mensagem, ultima_consulta = now(),
         nsu_recusado = coalesce(p_nsu_recusado, nsu_recusado)
   WHERE tenant_id = p_tenant AND cnpj = p_cnpj AND ambiente = p_ambiente
$$;

REVOKE ALL ON FUNCTION public.nfe_dist_reservar(uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.nfe_dist_gravar(uuid, text, text, jsonb, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.nfe_dist_encerrar(uuid, text, text, timestamptz, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nfe_dist_reservar(uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.nfe_dist_gravar(uuid, text, text, jsonb, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.nfe_dist_encerrar(uuid, text, text, timestamptz, text, text) TO service_role;
