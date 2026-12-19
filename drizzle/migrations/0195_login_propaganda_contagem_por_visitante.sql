-- Contagem das propagandas do login: no máximo uma exibição e um clique por anúncio, por visitante (rede), por dia.
-- A marca do visitante é um resumo (hash) calculado no servidor; aqui só fica o resumo, e só o do dia corrente.
CREATE TABLE public.login_propaganda_visitas (
  propaganda_id uuid NOT NULL REFERENCES public.login_propagandas(id) ON DELETE CASCADE,
  dia date NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('exibicao', 'clique')),
  visitante text NOT NULL CHECK (visitante ~ '^[0-9a-f]{64}$'),
  PRIMARY KEY (propaganda_id, dia, tipo, visitante)
);
CREATE INDEX login_propaganda_visitas_dia_idx ON public.login_propaganda_visitas (dia);

GRANT ALL ON public.login_propaganda_visitas TO service_role;
ALTER TABLE public.login_propaganda_visitas ENABLE ROW LEVEL SECURITY;
-- Sem política permissiva nem grant: só a chave de serviço lê e grava.
CREATE POLICY salao_restrito ON public.login_propaganda_visitas
  AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito()));
CREATE POLICY contador_restrito ON public.login_propaganda_visitas
  AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_contador_restrito()));

COMMENT ON TABLE public.login_propaganda_visitas IS
  'Marca de quem já foi contado hoje em cada propaganda do login (resumo do endereço de rede). Só o dia corrente; gravado só por login_propaganda_registrar.';

DROP FUNCTION public.login_propaganda_registrar(uuid, text);

-- Soma 1 exibição ou 1 clique no dia de hoje; só para anúncio no ar (clique: só com link e só de quem já viu o anúncio hoje).
-- Cada visitante conta uma vez por anúncio, por tipo e por dia: repetir a chamada não soma de novo.
CREATE FUNCTION public.login_propaganda_registrar(p_id uuid, p_tipo text, p_visitante text)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_nova integer;
BEGIN
  IF p_tipo NOT IN ('exibicao', 'clique') OR p_visitante IS NULL OR p_visitante !~ '^[0-9a-f]{64}$' THEN
    RETURN false;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.login_propagandas p
     WHERE p.id = p_id AND p.ativo AND p.inicio <= v_hoje AND (p.fim IS NULL OR p.fim >= v_hoje)
       AND (p_tipo = 'exibicao' OR p.link IS NOT NULL)
  ) THEN
    RETURN false;
  END IF;
  IF p_tipo = 'clique' AND NOT EXISTS (
    SELECT 1 FROM public.login_propaganda_visitas v
     WHERE v.propaganda_id = p_id AND v.dia = v_hoje AND v.tipo = 'exibicao' AND v.visitante = p_visitante
  ) THEN
    RETURN false;
  END IF;

  DELETE FROM public.login_propaganda_visitas WHERE dia < v_hoje;

  INSERT INTO public.login_propaganda_visitas (propaganda_id, dia, tipo, visitante)
  VALUES (p_id, v_hoje, p_tipo, p_visitante)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_nova = ROW_COUNT;
  IF v_nova = 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.login_propaganda_contagens (propaganda_id, dia, exibicoes, cliques)
  VALUES (p_id, v_hoje, (p_tipo = 'exibicao')::int, (p_tipo = 'clique')::int)
  ON CONFLICT (propaganda_id, dia) DO UPDATE
    SET exibicoes = public.login_propaganda_contagens.exibicoes + EXCLUDED.exibicoes,
        cliques = public.login_propaganda_contagens.cliques + EXCLUDED.cliques;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.login_propaganda_registrar(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.login_propaganda_registrar(uuid, text, text) TO service_role;