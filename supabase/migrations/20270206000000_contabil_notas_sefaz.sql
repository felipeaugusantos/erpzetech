-- Painel contábil: XML vindo da Sefaz nas compras e notas sem entrada. Nada é copiado. Reaplicável.

-- A trava geral do contador precisa deixar passar as leituras do painel (a de 20270203000000 com os dois nomes novos).
CREATE OR REPLACE FUNCTION public._contador_travas_funcoes() RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  f record;
  def text;
  novo text;
BEGIN
  FOR f IN
    SELECT p.oid, p.proname, l.lanname
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      JOIN pg_language l ON l.oid = p.prolang
     WHERE n.nspname = 'public' AND p.prosecdef
       AND pg_get_function_result(p.oid) <> 'trigger'
       AND has_function_privilege('authenticated', p.oid, 'execute')
       AND p.proname NOT IN ('current_tenant_id', 'current_motorista_id', 'has_role', 'eh_motorista_restrito',
                             'eh_saas_operador', 'eh_salao_restrito', 'onboarding_criar_espaco',
                             'eh_contador_restrito', 'contador_empresa_id', 'contador_edita_tributos', 'contador_meu_acesso',
                             'filial_irrestrita', 'pode_filial', 'eh_profissional_restrito',
                             'fiscal_empresa_globais', 'fiscal_empresa_minhas', 'fiscal_empresa_ocultar',
                             'fiscal_empresa_perfis', 'fiscal_empresa_reexibir', 'fiscal_empresa_regra_encerrar',
                             'fiscal_empresa_regra_salvar', 'fiscal_sugerir', 'fiscal_sugerir_lote',
                             'tributos_aprox_ajustar', 'tributos_aprox_ajuste_remover',
                             -- painel contábil: o próprio corpo limita o contador à empresa dele
                             'contabil_entradas', 'contabil_entrada_xml',
                             'contabil_sem_entrada', 'contabil_sem_entrada_xml')
  LOOP
    def := pg_get_functiondef(f.oid);
    CONTINUE WHEN def LIKE '%exige_nao_contador%';
    IF f.lanname = 'plpgsql' THEN
      -- primeiro BEGIN do corpo (a função pode estar em uma linha só)
      novo := regexp_replace(def, E'(AS \\$function\\$.*?\\yBEGIN\\y)', E'\\1 PERFORM public.exige_nao_contador();', 'is');
    ELSIF f.lanname = 'sql' THEN
      novo := regexp_replace(def, E'(AS \\$function\\$)', E'\\1\n  SELECT public.exige_nao_contador();', 'i');
    ELSE
      RAISE EXCEPTION 'Linguagem não tratada em %: %', f.proname, f.lanname;
    END IF;
    IF novo = def THEN
      RAISE EXCEPTION 'Não foi possível inserir a trava do contador em %', f.proname;
    END IF;
    EXECUTE novo;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public._contador_travas_funcoes() FROM PUBLIC, anon, authenticated;

-- Mesmas funções de 20270203000000, agora enxergando nfe_dist_documentos.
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
BEGIN
  PERFORM public.exige_nao_salao();
  v_empresa := public._contabil_empresa(p_empresa_id);
  IF p_mes IS NULL OR p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' THEN RAISE EXCEPTION 'Informe o mês no formato AAAA-MM'; END IF;
  v_inicio := (p_mes || '-01')::date;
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
     LIMIT 1;
  END IF;
  IF v_xml IS NULL THEN RAISE EXCEPTION 'XML não disponível para esta entrada'; END IF;
  RETURN v_xml;
END $$;
REVOKE ALL ON FUNCTION public.contabil_entrada_xml(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contabil_entrada_xml(uuid) TO authenticated;

-- Notas que vieram da Sefaz para o CNPJ da empresa e não têm compra que a pessoa veja nesta empresa.
CREATE OR REPLACE FUNCTION public.contabil_sem_entrada(p_empresa_id uuid, p_mes text)
RETURNS TABLE (chave text, ambiente text, numero text, serie text, data date, parte text, documento text,
               valor numeric, situacao text, tem_xml boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_tenant uuid := public.current_tenant_id();
  v_empresa uuid;
  v_unica uuid := public._contabil_empresa_unica();
  v_inicio date;
  v_sem_empresa boolean := NOT public.eh_contador_restrito()
    AND (SELECT p.empresa_id FROM public.profiles p WHERE p.id = auth.uid()) IS NULL;
BEGIN
  PERFORM public.exige_nao_salao();
  v_empresa := public._contabil_empresa(p_empresa_id);
  IF p_mes IS NULL OR p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' THEN RAISE EXCEPTION 'Informe o mês no formato AAAA-MM'; END IF;
  v_inicio := (p_mes || '-01')::date;
  RETURN QUERY
    SELECT d.chave_acesso, d.ambiente,
           -- número e série vêm da própria chave
           ltrim(substr(d.chave_acesso, 26, 9), '0'),
           coalesce(nullif(ltrim(substr(d.chave_acesso, 23, 3), '0'), ''), '0'),
           (d.emissao AT TIME ZONE 'America/Sao_Paulo')::date,
           d.emitente, d.emitente_cnpj, coalesce(d.valor, 0),
           CASE WHEN d.cancelada THEN 'cancelada' ELSE 'autorizada' END,
           d.xml IS NOT NULL
      FROM public.nfe_dist_documentos d
      JOIN public.empresas e ON e.tenant_id = d.tenant_id
       AND regexp_replace(upper(e.cnpj), '[^0-9A-Z]', '', 'g') = d.cnpj
     WHERE d.tenant_id = v_tenant AND e.id = v_empresa AND d.tipo <> 'cancelamento'
       AND (d.emissao AT TIME ZONE 'America/Sao_Paulo')::date >= v_inicio
       AND (d.emissao AT TIME ZONE 'America/Sao_Paulo')::date < v_inicio + interval '1 month'
       AND NOT (d.ambiente = 'producao' AND EXISTS (
             SELECT 1 FROM public.compras c
              WHERE c.tenant_id = d.tenant_id AND c.nfe_chave = d.chave_acesso
                AND (coalesce(c.empresa_id, v_unica) = v_empresa
                     OR (coalesce(c.empresa_id, v_unica) IS NULL AND v_sem_empresa))))
     ORDER BY 5, d.chave_acesso, d.ambiente;
END $$;
REVOKE ALL ON FUNCTION public.contabil_sem_entrada(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contabil_sem_entrada(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.contabil_sem_entrada_xml(p_empresa_id uuid, p_chave text, p_ambiente text)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_empresa uuid;
  v_xml text;
BEGIN
  PERFORM public.exige_nao_salao();
  v_empresa := public._contabil_empresa(p_empresa_id);
  SELECT d.xml INTO v_xml
    FROM public.nfe_dist_documentos d
    JOIN public.empresas e ON e.tenant_id = d.tenant_id
     AND regexp_replace(upper(e.cnpj), '[^0-9A-Z]', '', 'g') = d.cnpj
   WHERE d.tenant_id = public.current_tenant_id() AND e.id = v_empresa
     AND d.chave_acesso = p_chave AND d.ambiente = p_ambiente;
  IF v_xml IS NULL THEN RAISE EXCEPTION 'XML não disponível para esta nota'; END IF;
  RETURN v_xml;
END $$;
REVOKE ALL ON FUNCTION public.contabil_sem_entrada_xml(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contabil_sem_entrada_xml(uuid, text, text) TO authenticated;
