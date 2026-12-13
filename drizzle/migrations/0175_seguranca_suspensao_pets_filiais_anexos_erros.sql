DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['pets','pet_pesagens','pet_agendamentos','pet_servicos'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS suspenso_restrito ON public.%I', t);
    EXECUTE format('CREATE POLICY suspenso_restrito ON public.%I AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT NOT public._tenant_suspenso()))', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS perfil_ativo_restrito ON public.auditoria;
CREATE POLICY perfil_ativo_restrito ON public.auditoria AS RESTRICTIVE FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.ativo IS NOT FALSE));

CREATE OR REPLACE FUNCTION public.assistencia_ordens_relatorio(p_de date, p_ate date, p_filial_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(os_id uuid, numero integer, abertura timestamp with time zone, entregue_em timestamp with time zone, situacao text, prioridade text, filial_id uuid, filial text, cliente text, equipamento text, marca text, modelo text, defeito_relatado text, laudo text, tecnico text, horas_trabalhadas numeric, valor_pecas numeric, valor_servicos numeric, desconto numeric, valor_total numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.exige_nao_contador();
  SELECT public.exige_nao_salao();
  SELECT o.id, o.numero, o.abertura, o.entregue_em, o.situacao::text, o.prioridade, o.filial_id, f.nome, cl.nome,
    o.equipamento, o.marca, o.modelo, o.defeito_relatado, o.laudo, COALESCE(t.nome, o.tecnico_nome),
    COALESCE(o.horas_trabalhadas, 0), COALESCE(o.valor_pecas, 0), COALESCE(o.valor_servicos, 0), COALESCE(o.desconto, 0), COALESCE(o.valor_total, 0)
  FROM public.os_ordens o
  LEFT JOIN public.filiais f ON f.id = o.filial_id
  LEFT JOIN public.clientes cl ON cl.id = o.cliente_id
  LEFT JOIN public.tecnicos t ON t.id = o.tecnico_id
  WHERE o.tenant_id = public.current_tenant_id()
    AND o.abertura >= p_de AND o.abertura < (p_ate + 1)
    AND (p_filial_id IS NULL OR o.filial_id = p_filial_id)
    AND public.pode_filial(o.filial_id)
  ORDER BY o.abertura DESC
$function$;

CREATE OR REPLACE FUNCTION public.assistencia_por_filial(p_de date, p_ate date)
 RETURNS TABLE(filial_id uuid, filial text, codigo text, abertas bigint, encerradas bigint, em_reparo bigint, pendentes bigint, canceladas bigint, valor_pecas numeric, valor_servicos numeric, valor_total numeric, ticket_medio numeric, ultima_abertura timestamp with time zone)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin PERFORM public.exige_nao_contador();
  PERFORM public.exige_nao_salao();
  if current_tenant_id() is null then raise exception 'Usuário sem empresa vinculada'; end if;
  return query
    select f.id, f.nome, f.codigo, count(o.id),
           count(o.id) filter (where o.situacao = 'entregue'),
           count(o.id) filter (where o.situacao = 'em_reparo'),
           count(o.id) filter (where o.situacao not in ('entregue','cancelada')),
           count(o.id) filter (where o.situacao = 'cancelada'),
           coalesce(sum(o.valor_pecas),0), coalesce(sum(o.valor_servicos),0), coalesce(sum(o.valor_total),0),
           case when count(o.id) filter (where o.situacao <> 'cancelada') > 0
             then coalesce(sum(o.valor_total) filter (where o.situacao <> 'cancelada'),0) / count(o.id) filter (where o.situacao <> 'cancelada')
             else 0 end,
           max(o.abertura)
      from public.filiais f
      left join public.os_ordens o on o.filial_id = f.id and o.tenant_id = f.tenant_id and o.abertura::date between p_de and p_ate
     where f.tenant_id = current_tenant_id() and public.pode_filial(f.id)
     group by f.id, f.nome, f.codigo
     order by count(o.id) desc, f.nome;
end;
$function$;

CREATE OR REPLACE FUNCTION public._clinica_anexo_dono_ok(p_exame uuid, p_atend uuid, p_vet uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN p_exame IS NOT NULL
    THEN EXISTS (SELECT 1 FROM public.pet_exames e WHERE e.id = p_exame AND e.veterinario_id = p_vet)
    ELSE EXISTS (SELECT 1 FROM public.pet_atendimentos_clinicos a WHERE a.id = p_atend AND a.veterinario_id = p_vet) END
$$;
REVOKE ALL ON FUNCTION public._clinica_anexo_dono_ok(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public._clinica_anexo_dono_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public._clinica_anexo_dono_ok(NEW.exame_id, NEW.atendimento_id, NEW.veterinario_id) THEN
    RAISE EXCEPTION 'Só o veterinário responsável pelo exame ou atendimento pode anexar arquivos' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS clinica_anexo_dono_guarda ON public.pet_exame_anexos;
CREATE TRIGGER clinica_anexo_dono_guarda BEFORE INSERT ON public.pet_exame_anexos FOR EACH ROW EXECUTE FUNCTION public._clinica_anexo_dono_guarda();

CREATE OR REPLACE FUNCTION public.erro_app_registrar(p_impressao text, p_origem text, p_mensagem text, p_stack text, p_rota text, p_navegador text, p_tenant uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF p_impressao IS NULL OR length(p_impressao) < 8 OR p_origem NOT IN ('navegador', 'servidor') OR coalesce(p_mensagem, '') = '' THEN
    RAISE EXCEPTION 'Erro inválido para registro';
  END IF;
  -- relato sem usuário verificado (p_tenant nulo) nunca altera registro existente: só cria um novo
  IF p_tenant IS NULL THEN
    IF EXISTS (SELECT 1 FROM public.erros_app WHERE impressao = p_impressao) THEN RETURN; END IF;
  ELSE
    UPDATE public.erros_app
       SET ocorrencias = ocorrencias + 1, ultima_vez = clock_timestamp(),
           tenant_id = CASE WHEN tenant_id IS NULL OR tenant_id = p_tenant THEN p_tenant ELSE tenant_id END,
           situacao = CASE WHEN situacao = 'resolvido' THEN 'aberto' ELSE situacao END,
           situacao_em = CASE WHEN situacao = 'resolvido' THEN clock_timestamp() ELSE situacao_em END
     WHERE impressao = p_impressao;
    IF FOUND THEN RETURN; END IF;
  END IF;
  IF (SELECT count(*) FROM public.erros_app WHERE primeira_vez > clock_timestamp() - interval '1 hour') >= 500 THEN RETURN; END IF;
  INSERT INTO public.erros_app (impressao, origem, mensagem, stack, rota, navegador, tenant_id)
  VALUES (p_impressao, p_origem, left(p_mensagem, 1000), left(p_stack, 6000), left(p_rota, 300), left(p_navegador, 200), p_tenant)
  ON CONFLICT (impressao) DO NOTHING;
END
$function$;