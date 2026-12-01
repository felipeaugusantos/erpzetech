ALTER TABLE public.cardapio_itens
  ADD COLUMN IF NOT EXISTS custo_embalagem numeric(12,2) NOT NULL DEFAULT 0 CHECK (custo_embalagem >= 0),
  ADD COLUMN IF NOT EXISTS custo_gas numeric(12,2) NOT NULL DEFAULT 0 CHECK (custo_gas >= 0),
  ADD COLUMN IF NOT EXISTS custo_mao_obra numeric(12,2) NOT NULL DEFAULT 0 CHECK (custo_mao_obra >= 0);