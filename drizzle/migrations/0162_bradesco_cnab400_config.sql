ALTER TABLE public.contas_bancarias
 ADD COLUMN IF NOT EXISTS cnab_layout text NOT NULL DEFAULT '240',
 ADD COLUMN IF NOT EXISTS cnab400_codigo_empresa text,
 ADD COLUMN IF NOT EXISTS cnab400_carteira text,
 ADD COLUMN IF NOT EXISTS cnab400_especie text;
ALTER TABLE public.contas_bancarias ADD CONSTRAINT contas_bancarias_cnab400_config_valida CHECK (
 cnab_layout IN ('240','400')
 AND (cnab400_codigo_empresa IS NULL OR cnab400_codigo_empresa ~ '^[0-9]{1,20}$')
 AND (cnab400_carteira IS NULL OR cnab400_carteira ~ '^[0-9]{1,3}$')
 AND (cnab400_especie IS NULL OR cnab400_especie IN ('01','02','03','05','10','11','12','31','32','33','99'))
);
COMMENT ON COLUMN public.contas_bancarias.cnab_layout IS 'Layout preferido de cobrança: 240 FEBRABAN ou 400 Bradesco. Configurações legadas preservadas.';
COMMENT ON COLUMN public.contas_bancarias.cnab400_codigo_empresa IS 'Código numérico fornecido pelo Bradesco para o header CNAB 400; independente do convênio CNAB 240.';