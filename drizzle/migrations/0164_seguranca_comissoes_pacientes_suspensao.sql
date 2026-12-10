DROP POLICY IF EXISTS comissoes_insert ON public.comissoes;
CREATE POLICY comissoes_insert ON public.comissoes FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.current_tenant_id() AND situacao = 'a_aprovar' AND pago_em IS NULL
    AND (public.has_role(auth.uid(), 'administrador'::app_role) OR public.has_role(auth.uid(), 'gestor'::app_role))
    AND vendedor_id IS DISTINCT FROM auth.uid());

CREATE OR REPLACE FUNCTION public.clinica_pacientes(p_busca text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_busca text := btrim(coalesce(p_busca, ''));
BEGIN PERFORM public.exige_nao_contador();
  PERFORM public._clinica_vet();
  IF public._tenant_suspenso() THEN RAISE EXCEPTION 'Assinatura suspensa'; END IF;
  IF length(v_busca) < 2 THEN RAISE EXCEPTION 'Digite ao menos 2 letras do nome do pet ou do tutor'; END IF;
  RETURN coalesce((
    SELECT jsonb_agg(x ORDER BY x ->> 'nome')
      FROM (
        SELECT jsonb_build_object('id', pt.id, 'nome', pt.nome, 'especie', pt.especie, 'raca', pt.raca, 'tutor', c.nome) AS x
          FROM public.pets pt JOIN public.clientes c ON c.id = pt.cliente_id
         WHERE pt.tenant_id = public.current_tenant_id() AND pt.ativo
           AND (pt.nome ILIKE '%' || v_busca || '%' OR c.nome ILIKE '%' || v_busca || '%')
         ORDER BY pt.nome LIMIT 30
      ) q
  ), '[]'::jsonb);
END $function$;