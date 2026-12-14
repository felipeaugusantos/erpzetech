CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id
     WHERE r.user_id = _user_id AND r.role = _role
       AND p.tenant_id IS NOT NULL AND r.tenant_id = p.tenant_id
       AND p.ativo IS NOT FALSE)
$$;

CREATE POLICY papel_fiscal_restrito ON public.tributos_aprox_ajuste AS RESTRICTIVE FOR SELECT TO authenticated
USING (public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor')
    OR public.has_role(auth.uid(),'financeiro') OR public.has_role(auth.uid(),'contador'));

CREATE POLICY so_admin_insere ON public.fiscal_config AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(),'administrador'));
CREATE POLICY so_admin_altera ON public.fiscal_config AS RESTRICTIVE FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(),'administrador')) WITH CHECK (public.has_role(auth.uid(),'administrador'));

CREATE POLICY papel_notas_restrito ON public.nfe AS RESTRICTIVE FOR SELECT TO authenticated
USING (public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor')
    OR public.has_role(auth.uid(),'financeiro') OR public.has_role(auth.uid(),'vendedor')
    OR public.has_role(auth.uid(),'caixa') OR public.has_role(auth.uid(),'contador'));

CREATE OR REPLACE FUNCTION public._backup_restauracao_colunas_ok(p_tabela text, p_linhas jsonb)
 RETURNS void LANGUAGE plpgsql STABLE SET search_path TO 'public'
AS $function$
DECLARE
  chaves text[];
  fk record;
  v_tenant text := p_linhas -> 0 ->> 'tenant_id';
  ruim boolean;
BEGIN
  SELECT array_agg(k ORDER BY k) INTO chaves FROM jsonb_object_keys(p_linhas -> 0) k;
  IF EXISTS (
    SELECT 1 FROM unnest(chaves) k
     WHERE NOT EXISTS (
       SELECT 1 FROM pg_attribute a
        WHERE a.attrelid = format('public.%I', p_tabela)::regclass
          AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated = '' AND a.attname = k)
  ) THEN
    RAISE EXCEPTION 'O arquivo traz campo que não existe neste cadastro.' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_linhas) r
     WHERE jsonb_typeof(r) <> 'object'
        OR (SELECT array_agg(k ORDER BY k) FROM jsonb_object_keys(r) k) IS DISTINCT FROM chaves
  ) THEN
    RAISE EXCEPTION 'Todas as linhas devem trazer os mesmos campos.' USING ERRCODE = '22023';
  END IF;
  -- todo vínculo enviado precisa apontar para registro (ou usuário) da mesma empresa
  FOR fk IN
    SELECT a.attname AS col, n.nspname AS rschema, rc.relname AS rtab, ra.attname AS rcol,
           EXISTS (SELECT 1 FROM pg_attribute t WHERE t.attrelid = c.confrelid AND t.attname = 'tenant_id' AND NOT t.attisdropped) AS tem_tenant
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      JOIN pg_class rc ON rc.oid = c.confrelid
      JOIN pg_namespace n ON n.oid = rc.relnamespace
      JOIN pg_attribute ra ON ra.attrelid = c.confrelid AND ra.attnum = c.confkey[1]
     WHERE c.contype = 'f' AND c.conrelid = format('public.%I', p_tabela)::regclass
       AND array_length(c.conkey, 1) = 1 AND a.attname = ANY (chaves) AND a.attname <> 'tenant_id'
  LOOP
    IF fk.rschema = 'auth' AND fk.rtab = 'users' THEN
      SELECT EXISTS (SELECT 1 FROM jsonb_array_elements(p_linhas) r
        WHERE r->>fk.col IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id::text = r->>fk.col AND p.tenant_id::text = v_tenant)) INTO ruim;
    ELSIF fk.rschema = 'public' AND fk.tem_tenant THEN
      EXECUTE format(
        'SELECT EXISTS (SELECT 1 FROM jsonb_array_elements($1) r WHERE r->>%L IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.%I x WHERE x.%I::text = r->>%L AND x.tenant_id::text = $2)
           AND NOT (%L = %L AND EXISTS (SELECT 1 FROM jsonb_array_elements($1) s WHERE s->>%L = r->>%L)))',
        fk.col, fk.rtab, fk.rcol, fk.col, fk.rtab, p_tabela, fk.rcol, fk.col)
      INTO ruim USING p_linhas, v_tenant;
    ELSE
      ruim := false;
    END IF;
    IF ruim THEN
      RAISE EXCEPTION 'O arquivo traz vínculo com registro de outra empresa (campo %).', fk.col USING ERRCODE = '42501';
    END IF;
  END LOOP;
END $function$;