ALTER POLICY shopee_ler ON public.shopee_preferencias USING (tenant_id = (SELECT p.empresa_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.ativo)
AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador')) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor')))
AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = shopee_preferencias.tenant_id AND l.modulo = 'shopee'));
ALTER POLICY shopee_inserir ON public.shopee_preferencias WITH CHECK (tenant_id = (SELECT p.empresa_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.ativo)
AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador')) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor')))
AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = shopee_preferencias.tenant_id AND l.modulo = 'shopee'));
ALTER POLICY shopee_alterar ON public.shopee_preferencias USING (tenant_id = (SELECT p.empresa_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.ativo)
AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador')) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor')))
AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = shopee_preferencias.tenant_id AND l.modulo = 'shopee'))
WITH CHECK (tenant_id = (SELECT p.empresa_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.ativo)
AND ((SELECT public.has_role((SELECT auth.uid()), 'administrador')) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor')))
AND EXISTS (SELECT 1 FROM public.empresa_modulos_liberados l WHERE l.empresa_id = shopee_preferencias.tenant_id AND l.modulo = 'shopee'));
COMMENT ON COLUMN public.shopee_preferencias.tenant_id IS 'Identificador da empresa (empresas.id / profiles.empresa_id), não do tenant raiz.';