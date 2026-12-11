CREATE TABLE public.produto_formacao_preco (
  produto_id uuid PRIMARY KEY REFERENCES public.produtos(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL DEFAULT public.current_tenant_id(),
  dados jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(dados)='object' AND pg_column_size(dados) < 20000),
  atualizado_por uuid DEFAULT auth.uid(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX produto_formacao_preco_tenant_idx ON public.produto_formacao_preco(tenant_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.produto_formacao_preco TO authenticated;
GRANT ALL ON public.produto_formacao_preco TO service_role;
ALTER TABLE public.produto_formacao_preco ENABLE ROW LEVEL SECURITY;
CREATE POLICY fp_leitura ON public.produto_formacao_preco FOR SELECT TO authenticated USING (tenant_id = (select public.current_tenant_id()));
CREATE POLICY fp_insert ON public.produto_formacao_preco FOR INSERT TO authenticated WITH CHECK (tenant_id = (select public.current_tenant_id()) AND EXISTS (SELECT 1 FROM public.produtos p WHERE p.id = produto_id AND p.tenant_id = tenant_id) AND ((select public.has_role((select auth.uid()),'administrador')) OR (select public.has_role((select auth.uid()),'gestor')) OR (select public.has_role((select auth.uid()),'financeiro'))));
CREATE POLICY fp_update ON public.produto_formacao_preco FOR UPDATE TO authenticated USING (tenant_id = (select public.current_tenant_id()) AND ((select public.has_role((select auth.uid()),'administrador')) OR (select public.has_role((select auth.uid()),'gestor')) OR (select public.has_role((select auth.uid()),'financeiro')))) WITH CHECK (tenant_id = (select public.current_tenant_id()));
CREATE POLICY fp_delete ON public.produto_formacao_preco FOR DELETE TO authenticated USING (tenant_id = (select public.current_tenant_id()) AND ((select public.has_role((select auth.uid()),'administrador')) OR (select public.has_role((select auth.uid()),'gestor'))));
CREATE POLICY salao_restrito ON public.produto_formacao_preco AS RESTRICTIVE TO authenticated USING (NOT public.eh_salao_restrito());
CREATE POLICY contador_restrito ON public.produto_formacao_preco AS RESTRICTIVE TO authenticated USING (NOT public.eh_contador_restrito());
CREATE POLICY suspenso_restrito ON public.produto_formacao_preco AS RESTRICTIVE TO authenticated USING (NOT public._tenant_suspenso());
CREATE OR REPLACE FUNCTION public._fp_tenant_fixo() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='UPDATE' AND (NEW.tenant_id IS DISTINCT FROM OLD.tenant_id OR NEW.produto_id IS DISTINCT FROM OLD.produto_id) THEN RAISE EXCEPTION 'Dados fixos'; END IF;
  NEW.updated_at := now(); NEW.atualizado_por := auth.uid(); RETURN NEW;
END $$;
CREATE TRIGGER fp_guarda BEFORE INSERT OR UPDATE ON public.produto_formacao_preco FOR EACH ROW EXECUTE FUNCTION public._fp_tenant_fixo();