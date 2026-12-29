-- Correção da 20270206000000 (já aplicada): índice da busca por chave e XML só do CNPJ de quem é preso a uma
-- empresa. Reaplicável.

CREATE INDEX IF NOT EXISTS nfe_dist_documentos_chave_idx ON public.nfe_dist_documentos (tenant_id, chave_acesso);

CREATE OR REPLACE FUNCTION public.contabil_entradas(p_empresa_id uuid, p_mes text)
RETURNS TABLE (id uuid, numero text, serie text, data date, parte text, documento text, valor numeric,
               situacao text, chave text, tem_xml boolean, sem_empresa boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_tenant uuid := public.current_tenant_id();
  v_empresa uuid;
  v_unica uuid := public._contabil_empresa_unica();
  v_inicio date;
  -- compra sem empresa: só a gestão que não está presa a uma empresa
  v_sem_empresa boolean := NOT public.eh_contador_restrito()
    AND (SELECT p.empresa_id FROM public.profiles p WHERE p.id = auth.uid()) IS NULL;
  -- CNPJ da empresa pedida: quem é preso a uma empresa só usa o que veio para ele
  v_cnpj text;
BEGIN
  PERFORM public.exige_nao_salao();
  v_empresa := public._contabil_empresa(p_empresa_id);
  IF p_mes IS NULL OR p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' THEN RAISE EXCEPTION 'Informe o mês no formato AAAA-MM'; END IF;
  v_inicio := (p_mes || '-01')::date;
  SELECT regexp_replace(upper(e.cnpj), '[^0-9A-Z]', '', 'g') INTO v_cnpj
    FROM public.empresas e WHERE e.id = v_empresa AND e.tenant_id = v_tenant;
  RETURN QUERY
    SELECT c.id, c.nfe_numero, c.nfe_serie,
           coalesce(c.nfe_emissao, d.emitida, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date),
           f.razao_social, f.cnpj, c.total::numeric,
           -- cancelar a compra no sistema não cancela a nota do fornecedor
           CASE WHEN d.cancelada THEN 'cancelada'
                WHEN c.situacao = 'cancelado' THEN 'compra cancelada' ELSE 'autorizada' END,
           c.nfe_chave,
           d.com_xml OR EXISTS (SELECT 1 FROM public.compra_xml x WHERE x.compra_id = c.id),
           c.empresa_id IS NULL AND v_unica IS NULL
      FROM public.compras c
      LEFT JOIN public.fornecedores f ON f.id = c.fornecedor_id AND f.tenant_id = c.tenant_id
      -- o que veio da Sefaz para a mesma chave (só produção); a agregação devolve sempre uma linha
      CROSS JOIN LATERAL (
        SELECT (max(n.emissao) AT TIME ZONE 'America/Sao_Paulo')::date AS emitida,
               coalesce(bool_or(n.cancelada), false) AS cancelada,
               coalesce(bool_or(n.xml IS NOT NULL), false) AS com_xml
          FROM public.nfe_dist_documentos n
         WHERE n.tenant_id = c.tenant_id AND n.chave_acesso = c.nfe_chave AND n.ambiente = 'producao'
           AND (v_sem_empresa OR n.cnpj = v_cnpj)
      ) d
     WHERE c.tenant_id = v_tenant
       AND (coalesce(c.empresa_id, v_unica) = v_empresa
            OR (coalesce(c.empresa_id, v_unica) IS NULL AND v_sem_empresa))
       AND (c.origem = 'xml_nfe' OR c.nfe_chave IS NOT NULL)
       AND coalesce(c.nfe_emissao, d.emitida, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date) >= v_inicio
       AND coalesce(c.nfe_emissao, d.emitida, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date) < v_inicio + interval '1 month'
     ORDER BY 4, c.nfe_numero, c.id;
END $$;
REVOKE ALL ON FUNCTION public.contabil_entradas(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contabil_entradas(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.contabil_entrada_xml(p_compra_id uuid)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_empresa uuid;
  v_xml text;
BEGIN
  PERFORM public.exige_nao_salao();
  SELECT coalesce(c.empresa_id, public._contabil_empresa_unica()) INTO v_empresa FROM public.compras c
   WHERE c.id = p_compra_id AND c.tenant_id = public.current_tenant_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'XML não disponível para esta entrada'; END IF;
  -- compra sem empresa: só a gestão sem empresa fixa
  IF public.eh_contador_restrito() THEN
    IF v_empresa IS NULL OR v_empresa IS DISTINCT FROM public.contador_empresa_id() THEN
      RAISE EXCEPTION 'XML não disponível para esta entrada';
    END IF;
  ELSIF v_empresa IS NULL THEN
    IF NOT (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')) THEN
      RAISE EXCEPTION 'Somente administrador ou gestor pode usar o painel contábil';
    END IF;
    IF (SELECT p.empresa_id FROM public.profiles p WHERE p.id = auth.uid()) IS NOT NULL THEN
      RAISE EXCEPTION 'XML não disponível para esta entrada';
    END IF;
  ELSE
    PERFORM public._contabil_empresa(v_empresa);
  END IF;
  SELECT x.xml INTO v_xml FROM public.compra_xml x WHERE x.compra_id = p_compra_id;
  IF v_xml IS NULL THEN
    SELECT n.xml INTO v_xml
      FROM public.compras c
      JOIN public.nfe_dist_documentos n ON n.tenant_id = c.tenant_id AND n.chave_acesso = c.nfe_chave
     WHERE c.id = p_compra_id AND n.ambiente = 'producao' AND n.xml IS NOT NULL
       -- gestão sem empresa fixa vê a conta toda; os demais, só o que veio para o CNPJ da empresa
       AND ((NOT public.eh_contador_restrito()
             AND (SELECT p.empresa_id FROM public.profiles p WHERE p.id = auth.uid()) IS NULL)
            OR EXISTS (SELECT 1 FROM public.empresas e
                        WHERE e.id = v_empresa AND e.tenant_id = c.tenant_id
                          AND regexp_replace(upper(e.cnpj), '[^0-9A-Z]', '', 'g') = n.cnpj))
     LIMIT 1;
  END IF;
  IF v_xml IS NULL THEN RAISE EXCEPTION 'XML não disponível para esta entrada'; END IF;
  RETURN v_xml;
END $$;
REVOKE ALL ON FUNCTION public.contabil_entrada_xml(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contabil_entrada_xml(uuid) TO authenticated;
