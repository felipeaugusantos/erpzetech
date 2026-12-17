CREATE TABLE public.radar_legislacao_avisos (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  whatsapp_ativo boolean NOT NULL DEFAULT true,
  email_ativo boolean NOT NULL DEFAULT true,
  telefones text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT ALL ON public.radar_legislacao_avisos TO service_role;
ALTER TABLE public.radar_legislacao_avisos ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.radar_legislacao_avisos IS
  'Configuração dos avisos do radar de legislação (WhatsApp e e-mail): somente service_role, sem política para usuários.';
INSERT INTO public.radar_legislacao_avisos (id) VALUES (true);

ALTER TABLE public.radar_legislacao_itens
  ADD COLUMN aviso_whatsapp_em timestamptz,
  ADD COLUMN aviso_email_em timestamptz,
  ADD COLUMN aviso_erro text;