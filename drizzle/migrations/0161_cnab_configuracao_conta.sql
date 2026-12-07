ALTER TABLE public.contas_bancarias
  ADD COLUMN IF NOT EXISTS agencia_digito text,
  ADD COLUMN IF NOT EXISTS cnab_convenio text,
  ADD COLUMN IF NOT EXISTS cnab_carteira text NOT NULL DEFAULT '1',
  ADD COLUMN IF NOT EXISTS cnab_especie text NOT NULL DEFAULT '02',
  ADD COLUMN IF NOT EXISTS cnab_aceite text NOT NULL DEFAULT 'N',
  ADD COLUMN IF NOT EXISTS cnab_juros_mes numeric(7,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cnab_dias_protesto integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cnab_dias_baixa integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cnab_proximo_nsa integer NOT NULL DEFAULT 1;
ALTER TABLE public.contas_bancarias
  ADD CONSTRAINT contas_bancarias_cnab_valida CHECK (
    cnab_carteira ~ '^[1-7]$' AND cnab_especie ~ '^\d{2}$' AND cnab_aceite IN ('A','N')
    AND cnab_juros_mes BETWEEN 0 AND 100 AND cnab_dias_protesto BETWEEN 0 AND 99
    AND cnab_dias_baixa BETWEEN 0 AND 999 AND cnab_proximo_nsa BETWEEN 1 AND 999999
    AND (agencia_digito IS NULL OR length(agencia_digito) <= 1)
    AND (cnab_convenio IS NULL OR length(cnab_convenio) <= 20));