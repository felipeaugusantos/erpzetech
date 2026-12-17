CREATE TABLE public.login_propagandas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL CHECK (char_length(btrim(titulo)) BETWEEN 1 AND 120),
  link text CHECK (link IS NULL OR (link ~ '^https://' AND char_length(link) <= 500)),
  imagem_caminho text NOT NULL CHECK (imagem_caminho ~ '^[0-9a-f-]{36}\.(png|jpg|webp)$'),
  inicio date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
  fim date,
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 0,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (fim IS NULL OR fim >= inicio)
);
CREATE INDEX login_propagandas_vigencia_idx ON public.login_propagandas (ativo, inicio, fim);

GRANT SELECT ON public.login_propagandas TO anon, authenticated;
GRANT ALL ON public.login_propagandas TO service_role;
ALTER TABLE public.login_propagandas ENABLE ROW LEVEL SECURITY;

-- Visitante da tela de login: só o anúncio ligado e dentro do período (data de Brasília).
CREATE POLICY login_propagandas_no_ar ON public.login_propagandas
  FOR SELECT TO anon, authenticated
  USING (
    ativo
    AND inicio <= (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date)
    AND (fim IS NULL OR fim >= (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date))
  );
CREATE POLICY salao_restrito ON public.login_propagandas
  AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito()));
CREATE POLICY contador_restrito ON public.login_propagandas
  AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_contador_restrito()));

COMMENT ON TABLE public.login_propagandas IS
  'Propagandas da tela de login: leitura pública só do que está no ar; cadastro só pela equipe Ze Tech (chave de serviço, depois de conferir eh_saas_operador).';

-- Imagens: a área é pública para leitura; só a equipe Ze Tech envia e apaga.
CREATE POLICY login_propagandas_enviar ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'login-propagandas' AND (SELECT public.eh_saas_operador()));
CREATE POLICY login_propagandas_apagar ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'login-propagandas' AND (SELECT public.eh_saas_operador()));