CREATE TABLE public.radar_legislacao_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fonte text NOT NULL,
  area text NOT NULL CHECK (area IN ('mapa', 'nfe')),
  chave text NOT NULL,
  titulo text NOT NULL,
  resumo text,
  url text NOT NULL,
  publicado_em date,
  situacao text NOT NULL DEFAULT 'pendente'
    CHECK (situacao IN ('base', 'pendente', 'chamado_aberto', 'falha', 'dispensado')),
  chamado_id text,
  chamado_numero text,
  erro text,
  tentativas integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fonte, chave)
);
CREATE INDEX radar_legislacao_itens_situacao_idx
  ON public.radar_legislacao_itens (situacao, created_at DESC);
GRANT ALL ON public.radar_legislacao_itens TO service_role;
ALTER TABLE public.radar_legislacao_itens ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.radar_legislacao_itens IS
  'Radar de legislação (MAPA e NF-e): somente service_role, sem política para usuários. O id é a chave idempotente do chamado.';

CREATE TABLE public.radar_legislacao_execucoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  origem text NOT NULL DEFAULT 'agendada' CHECK (origem IN ('agendada', 'manual')),
  iniciado_em timestamptz NOT NULL DEFAULT now(),
  concluido_em timestamptz,
  resumo jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX radar_legislacao_execucoes_inicio_idx
  ON public.radar_legislacao_execucoes (iniciado_em DESC);
GRANT ALL ON public.radar_legislacao_execucoes TO service_role;
ALTER TABLE public.radar_legislacao_execucoes ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.radar_legislacao_execucoes IS
  'Histórico das execuções do radar de legislação: somente service_role, sem política para usuários.';