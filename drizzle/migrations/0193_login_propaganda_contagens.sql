CREATE TABLE public.login_propaganda_contagens (
  propaganda_id uuid NOT NULL REFERENCES public.login_propagandas(id) ON DELETE CASCADE,
  dia date NOT NULL,
  exibicoes integer NOT NULL DEFAULT 0 CHECK (exibicoes >= 0),
  cliques integer NOT NULL DEFAULT 0 CHECK (cliques >= 0),
  PRIMARY KEY (propaganda_id, dia)
);
CREATE INDEX login_propaganda_contagens_dia_idx ON public.login_propaganda_contagens (dia);

GRANT ALL ON public.login_propaganda_contagens TO service_role;
ALTER TABLE public.login_propaganda_contagens ENABLE ROW LEVEL SECURITY;
-- Sem política permissiva nem grant: só a chave de serviço lê e grava.
CREATE POLICY salao_restrito ON public.login_propaganda_contagens
  AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito()));
CREATE POLICY contador_restrito ON public.login_propaganda_contagens
  AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_contador_restrito()));

COMMENT ON TABLE public.login_propaganda_contagens IS
  'Exibições e cliques por propaganda do login e por dia (Brasília). Gravado só por login_propaganda_registrar (chave de serviço).';

-- Soma 1 exibição ou 1 clique no dia de hoje; só para anúncio no ar (clique: só com link).
CREATE FUNCTION public.login_propaganda_registrar(p_id uuid, p_tipo text)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF p_tipo NOT IN ('exibicao', 'clique') THEN
    RETURN false;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.login_propagandas p
     WHERE p.id = p_id AND p.ativo AND p.inicio <= v_hoje AND (p.fim IS NULL OR p.fim >= v_hoje)
       AND (p_tipo = 'exibicao' OR p.link IS NOT NULL)
  ) THEN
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
REVOKE ALL ON FUNCTION public.login_propaganda_registrar(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.login_propaganda_registrar(uuid, text) TO service_role;

-- Totais por propaganda no período (as duas datas contam).
CREATE FUNCTION public.login_propaganda_totais(p_de date, p_ate date)
RETURNS TABLE (propaganda_id uuid, exibicoes bigint, cliques bigint)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT c.propaganda_id, sum(c.exibicoes)::bigint, sum(c.cliques)::bigint
    FROM public.login_propaganda_contagens c
   WHERE c.dia BETWEEN p_de AND p_ate
   GROUP BY c.propaganda_id;
$$;
REVOKE ALL ON FUNCTION public.login_propaganda_totais(date, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.login_propaganda_totais(date, date) TO service_role;