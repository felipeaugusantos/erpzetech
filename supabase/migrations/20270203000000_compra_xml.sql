-- XML original das notas de entrada (painel contábil). A tabela não tem acesso direto: tudo passa pelas funções.

CREATE TABLE IF NOT EXISTS public.compra_xml (
  compra_id uuid PRIMARY KEY REFERENCES public.compras(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  xml text NOT NULL CHECK (length(xml) BETWEEN 100 AND 5000000),
  anexado_por uuid,
  anexado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.compra_xml ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.compra_xml FROM anon, authenticated;
GRANT ALL ON public.compra_xml TO service_role;
DROP POLICY IF EXISTS salao_restrito ON public.compra_xml;
CREATE POLICY salao_restrito ON public.compra_xml AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT NOT public.eh_salao_restrito()));
SELECT public._contador_travas_tabelas();

-- A trava geral do contador (reaplicada por drizzle/migrations/0087) precisa deixar passar as duas leituras
-- abaixo. Mesma função de 20270120000000, com os dois nomes a mais; anexar continua travado.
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
                             'contabil_entradas', 'contabil_entrada_xml')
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

-- Empresa cujas entradas a pessoa pode ler: contador, só a que o liberou (ignora o pedido); gestão, a pedida,
-- respeitando a empresa do próprio perfil.
CREATE OR REPLACE FUNCTION public._contabil_empresa(p_empresa_id uuid)
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_perfil uuid;
BEGIN
  IF public.eh_contador_restrito() THEN
    IF public.contador_empresa_id() IS NULL THEN RAISE EXCEPTION 'Acesso de contador não encontrado ou revogado'; END IF;
    RETURN public.contador_empresa_id();
  END IF;
  IF NOT (public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor')) THEN
    RAISE EXCEPTION 'Somente administrador ou gestor pode usar o painel contábil';
  END IF;
  SELECT empresa_id INTO v_perfil FROM public.profiles WHERE id = auth.uid();
  IF v_perfil IS NOT NULL AND v_perfil IS DISTINCT FROM p_empresa_id THEN RAISE EXCEPTION 'Empresa não encontrada'; END IF;
  RETURN p_empresa_id;
END $$;
REVOKE ALL ON FUNCTION public._contabil_empresa(uuid) FROM PUBLIC, anon, authenticated;

-- Conta com uma só empresa cadastrada: compra sem empresa (depósito sem filial) é dela, sem dúvida possível.
CREATE OR REPLACE FUNCTION public._contabil_empresa_unica()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (array_agg(e.id))[1] FROM public.empresas e
   WHERE e.tenant_id = public.current_tenant_id() HAVING count(*) = 1
$$;
REVOKE ALL ON FUNCTION public._contabil_empresa_unica() FROM PUBLIC, anon, authenticated;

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
           coalesce(c.nfe_emissao, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date),
           f.razao_social, f.cnpj, c.total::numeric,
           -- cancelar a compra no sistema não cancela a nota do fornecedor
           CASE WHEN c.situacao = 'cancelado' THEN 'compra cancelada' ELSE 'autorizada' END,
           c.nfe_chave,
           EXISTS (SELECT 1 FROM public.compra_xml x WHERE x.compra_id = c.id),
           c.empresa_id IS NULL AND v_unica IS NULL
      FROM public.compras c
      LEFT JOIN public.fornecedores f ON f.id = c.fornecedor_id AND f.tenant_id = c.tenant_id
     WHERE c.tenant_id = v_tenant
       AND (coalesce(c.empresa_id, v_unica) = v_empresa
            OR (coalesce(c.empresa_id, v_unica) IS NULL AND v_sem_empresa))
       AND (c.origem = 'xml_nfe' OR c.nfe_chave IS NOT NULL)
       AND coalesce(c.nfe_emissao, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date) >= v_inicio
       AND coalesce(c.nfe_emissao, (c.created_at AT TIME ZONE 'America/Sao_Paulo')::date) < v_inicio + interval '1 month'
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
  IF v_xml IS NULL THEN RAISE EXCEPTION 'XML não disponível para esta entrada'; END IF;
  RETURN v_xml;
END $$;
REVOKE ALL ON FUNCTION public.contabil_entrada_xml(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contabil_entrada_xml(uuid) TO authenticated;

-- Anexar: a gestão sempre; quem importou a nota, só enquanto ela não tem XML.
CREATE OR REPLACE FUNCTION public.compra_xml_anexar(p_compra_id uuid, p_xml text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.compras;
  v_perfil uuid;
  v_gestao boolean;
  v_dona uuid;
BEGIN
  PERFORM public.exige_nao_salao();
  PERFORM public.exige_nao_contador();
  SELECT * INTO c FROM public.compras WHERE id = p_compra_id AND tenant_id = public.current_tenant_id() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Compra não encontrada'; END IF;
  SELECT empresa_id INTO v_perfil FROM public.profiles WHERE id = auth.uid();
  -- preso a uma empresa: só a dela, ou a nota sem empresa que a própria pessoa importou
  v_dona := coalesce(c.empresa_id, public._contabil_empresa_unica());
  IF v_perfil IS NOT NULL AND v_perfil IS DISTINCT FROM v_dona
     AND (v_dona IS NOT NULL OR c.solicitante_id IS DISTINCT FROM auth.uid()) THEN
    RAISE EXCEPTION 'Compra não encontrada';
  END IF;
  v_gestao := public.has_role(auth.uid(), 'administrador') OR public.has_role(auth.uid(), 'gestor');
  IF NOT v_gestao AND (c.solicitante_id IS DISTINCT FROM auth.uid()
                       OR EXISTS (SELECT 1 FROM public.compra_xml x WHERE x.compra_id = c.id)) THEN
    RAISE EXCEPTION 'Somente administrador ou gestor pode anexar o XML desta compra';
  END IF;
  IF c.nfe_chave IS NULL OR c.nfe_chave !~ '^[0-9A-Za-z]{44}$' THEN
    RAISE EXCEPTION 'Compra sem chave de NF-e: não há como conferir o XML';
  END IF;
  IF p_xml IS NULL OR length(p_xml) > 5000000 THEN RAISE EXCEPTION 'O XML passa de 5 MB'; END IF;
  -- lido como UTF-8, um arquivo em outra codificação perde os acentos e deixa de ser o original
  IF position(U&'\FFFD' IN p_xml) > 0 THEN
    RAISE EXCEPTION 'O arquivo não está em UTF-8: peça o XML original ao fornecedor';
  END IF;
  IF position('Id="NFe' || c.nfe_chave || '"' IN p_xml) = 0 THEN
    RAISE EXCEPTION 'Este XML é de outra nota: a chave não confere com a da compra';
  END IF;
  IF position('<nProt>' IN p_xml) = 0 THEN
    RAISE EXCEPTION 'XML sem o protocolo de autorização da Sefaz';
  END IF;
  INSERT INTO public.compra_xml (compra_id, tenant_id, xml, anexado_por)
  VALUES (c.id, c.tenant_id, p_xml, auth.uid())
  ON CONFLICT (compra_id) DO UPDATE SET xml = excluded.xml, anexado_por = excluded.anexado_por, anexado_em = now();
END $$;
REVOKE ALL ON FUNCTION public.compra_xml_anexar(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compra_xml_anexar(uuid, text) TO authenticated;
