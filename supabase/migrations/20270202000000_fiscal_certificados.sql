-- Cofre do certificado A1 da empresa emitente (para emitir NF-e sem emissor pago).
-- Regras:
--   * o .pfx e a senha ficam CIFRADOS (AES-256-GCM, feito no servidor; a chave NÃO está no banco);
--   * nenhum usuário logado (nem administrador) lê ou grava esta tabela: só o servidor, com o service_role;
--   * um certificado por configuração fiscal (por empresa); trocar substitui, remover apaga;
--   * os metadados que a tela mostra (titular, validade, nome) continuam em fiscal_config.

CREATE TABLE IF NOT EXISTS public.fiscal_certificados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  fiscal_config_id uuid NOT NULL UNIQUE REFERENCES public.fiscal_config(id) ON DELETE CASCADE,
  cnpj text NOT NULL CHECK (cnpj ~ '^[0-9]{14}$'),
  pfx_cifrado text NOT NULL CHECK (pfx_cifrado ~ '^v[0-9]+\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$'),
  senha_cifrada text NOT NULL CHECK (senha_cifrada ~ '^v[0-9]+\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$'),
  chave_versao smallint NOT NULL CHECK (chave_versao >= 1),
  validade date,
  criado_por uuid,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fiscal_certificados ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fiscal_certificados FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.fiscal_certificados TO service_role;

-- Sem política de leitura ou escrita para authenticated: o acesso direto é negado. A política restritiva do
-- salão existe só para cumprir a regra do CI de que toda tabela com RLS a tenha.
DROP POLICY IF EXISTS salao_restrito ON public.fiscal_certificados;
CREATE POLICY salao_restrito ON public.fiscal_certificados AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT NOT public.eh_salao_restrito()));
