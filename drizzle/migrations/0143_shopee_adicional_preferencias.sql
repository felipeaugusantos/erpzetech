ALTER TABLE public.empresa_modulos_liberados DROP CONSTRAINT IF EXISTS empresa_modulos_liberados_modulo_check;
ALTER TABLE public.empresa_modulos_liberados ADD CONSTRAINT empresa_modulos_liberados_modulo_check CHECK (modulo IN ('assistencia','locacao','restaurante','petshop','clinica','obras','lavarapido','manufatura','hotelaria','sem_petshop','shopee'));

CREATE TABLE public.shopee_preferencias (
  tenant_id uuid PRIMARY KEY REFERENCES public.empresas(id) ON DELETE CASCADE,
  estoque boolean NOT NULL DEFAULT false,
  pedidos boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.shopee_preferencias TO authenticated;
GRANT ALL ON public.shopee_preferencias TO service_role;
ALTER TABLE public.shopee_preferencias ENABLE ROW LEVEL SECURITY;
CREATE POLICY shopee_ler ON public.shopee_preferencias FOR SELECT TO authenticated
USING (tenant_id = (SELECT public.current_tenant_id())
AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador')) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor')))
AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = shopee_preferencias.tenant_id AND l.modulo = 'shopee'));
CREATE POLICY shopee_inserir ON public.shopee_preferencias FOR INSERT TO authenticated
WITH CHECK (tenant_id = (SELECT public.current_tenant_id())
AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador')) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor')))
AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = shopee_preferencias.tenant_id AND l.modulo = 'shopee'));
CREATE POLICY shopee_alterar ON public.shopee_preferencias FOR UPDATE TO authenticated
USING (tenant_id = (SELECT public.current_tenant_id())
AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador')) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor')))
AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = shopee_preferencias.tenant_id AND l.modulo = 'shopee'))
WITH CHECK (tenant_id = (SELECT public.current_tenant_id())
AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador')) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor')))
AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = shopee_preferencias.tenant_id AND l.modulo = 'shopee'));
CREATE POLICY salao_restrito ON public.shopee_preferencias AS RESTRICTIVE FOR ALL TO authenticated
USING ((SELECT NOT public.eh_salao_restrito())) WITH CHECK ((SELECT NOT public.eh_salao_restrito()));
CREATE POLICY contador_restrito ON public.shopee_preferencias AS RESTRICTIVE FOR ALL TO authenticated
USING ((SELECT NOT public.eh_contador_restrito())) WITH CHECK ((SELECT NOT public.eh_contador_restrito()));
COMMENT ON TABLE public.shopee_preferencias IS 'Preferências preparatórias: não representam conexão nem sincronização ativa com a Shopee; não armazena credenciais.';