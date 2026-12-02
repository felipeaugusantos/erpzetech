CREATE TABLE public.pet_racas (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES public.tenants(id),
 nome text NOT NULL CHECK (length(btrim(nome)) BETWEEN 1 AND 60),
 especie text NOT NULL CHECK (especie IN ('cao','gato','outro')),
 ativo boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.pet_racas TO service_role;
ALTER TABLE public.pet_racas ENABLE ROW LEVEL SECURITY;
CREATE POLICY salao_restrito ON public.pet_racas AS RESTRICTIVE FOR ALL TO authenticated USING ((select NOT public.eh_salao_restrito()));
CREATE POLICY contador_restrito ON public.pet_racas AS RESTRICTIVE FOR ALL TO authenticated USING ((select NOT public.eh_contador_restrito()));
CREATE UNIQUE INDEX pet_racas_nome_unico ON public.pet_racas(tenant_id, especie, lower(btrim(nome)));
INSERT INTO public.pet_racas(tenant_id, especie, nome)
 SELECT DISTINCT ON (tenant_id, especie, lower(btrim(raca))) tenant_id, especie, btrim(raca)
 FROM public.pets WHERE nullif(btrim(raca),'') IS NOT NULL AND length(btrim(raca)) <= 60
 AND especie IN ('cao','gato','outro') ORDER BY tenant_id, especie, lower(btrim(raca)), created_at;
CREATE FUNCTION public._pet_racas_exige_acesso() RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
 PERFORM public.exige_nao_contador();
 PERFORM public.exige_papel(ARRAY['administrador','gestor','vendedor','caixa','veterinario']);
 IF NOT (public.clinica_liberada() OR EXISTS (
 SELECT 1 FROM public.empresas e WHERE e.tenant_id=public.current_tenant_id() AND (
 e.ramo_atividade='petshop'
 OR EXISTS (SELECT 1 FROM public.empresa_modulos_liberados m WHERE m.empresa_id=e.id AND m.modulo='petshop')
 OR (length(regexp_replace(coalesce(e.cnpj,''),'[^0-9A-Za-z]','','g'))<14 AND 'petshop'=ANY(e.modulos_sem_cnpj))
 OR EXISTS (SELECT 1 FROM unnest(regexp_split_to_array(coalesce(e.cnae,'') || ',' || coalesce(e.cnae_secundarios,''), '[,;\n|]+')) c WHERE regexp_replace(c,'\D','','g') LIKE ANY(ARRAY['4789004%','9609208%'])))))
 THEN RAISE EXCEPTION 'Clínica ou pet shop não liberado para esta empresa'; END IF;
END $$;
REVOKE ALL ON FUNCTION public._pet_racas_exige_acesso() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._pet_racas_exige_acesso() TO service_role;
CREATE FUNCTION public.pet_racas_listar(p_inicio integer DEFAULT 0) RETURNS SETOF public.pet_racas LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM public.exige_nao_contador();
 PERFORM public._pet_racas_exige_acesso();
 IF p_inicio IS NULL OR p_inicio < 0 OR p_inicio > 100000 THEN RAISE EXCEPTION 'Página inválida'; END IF;
 RETURN QUERY SELECT * FROM public.pet_racas WHERE tenant_id=public.current_tenant_id() ORDER BY nome, especie, id OFFSET p_inicio LIMIT 500;
END $$;
REVOKE ALL ON FUNCTION public.pet_racas_listar(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pet_racas_listar(integer) TO authenticated, service_role;
CREATE FUNCTION public.pet_raca_cadastrar(p_nome text, p_especie text) RETURNS public.pet_racas LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v public.pet_racas; v_nome text := btrim(p_nome);
BEGIN
 PERFORM public.exige_nao_contador();
 PERFORM public._pet_racas_exige_acesso();
 IF v_nome IS NULL OR length(v_nome) NOT BETWEEN 1 AND 60 THEN RAISE EXCEPTION 'Informe a raça com até 60 letras'; END IF;
 IF p_especie IS NULL OR p_especie NOT IN ('cao','gato','outro') THEN RAISE EXCEPTION 'Espécie inválida'; END IF;
 INSERT INTO public.pet_racas(tenant_id,nome,especie) VALUES(public.current_tenant_id(),v_nome,p_especie)
 ON CONFLICT (tenant_id, especie, lower(btrim(nome))) DO NOTHING RETURNING * INTO v;
 IF v.id IS NULL THEN SELECT * INTO v FROM public.pet_racas WHERE tenant_id=public.current_tenant_id() AND especie=p_especie AND lower(btrim(nome))=lower(v_nome); END IF;
 IF NOT v.ativo THEN RAISE EXCEPTION 'Esta raça está inativa; peça à gestão para reativar'; END IF;
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.pet_raca_cadastrar(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pet_raca_cadastrar(text,text) TO authenticated, service_role;
CREATE FUNCTION public.pet_raca_situacao(p_id uuid,p_ativo boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM public.exige_nao_contador();
 PERFORM public.exige_nao_salao();
 PERFORM public._pet_racas_exige_acesso();
 PERFORM public.exige_papel(ARRAY['administrador','gestor']);
 IF p_ativo IS NULL THEN RAISE EXCEPTION 'Informe a situação'; END IF;
 UPDATE public.pet_racas SET ativo=p_ativo WHERE id=p_id AND tenant_id=public.current_tenant_id();
 IF NOT FOUND THEN RAISE EXCEPTION 'Raça não encontrada'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.pet_raca_situacao(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pet_raca_situacao(uuid,boolean) TO authenticated, service_role;