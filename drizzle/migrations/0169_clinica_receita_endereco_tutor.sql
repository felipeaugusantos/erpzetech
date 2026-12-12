ALTER TABLE public.pet_documentos ADD COLUMN IF NOT EXISTS tutor_identificacao jsonb;
COMMENT ON COLUMN public.pet_documentos.tutor_identificacao IS 'Identificação do tutor capturada na emissão; NULL em documentos anteriores à implantação.';
CREATE OR REPLACE FUNCTION public._clinica_documento_tutor_identificacao()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.tutor_identificacao IS DISTINCT FROM OLD.tutor_identificacao THEN
      RAISE EXCEPTION 'A identificação do tutor na emissão não pode ser alterada';
    END IF;
    RETURN NEW;
  END IF;
  SELECT jsonb_build_object('nome', c.nome, 'cpf', c.cpf, 'cnpj', c.cnpj, 'telefone', c.telefone,
    'endereco', c.endereco, 'numero', c.numero, 'complemento', c.complemento,
    'bairro', c.bairro, 'cidade', c.cidade, 'estado', c.estado, 'cep', c.cep)
  INTO NEW.tutor_identificacao FROM public.clientes c
  WHERE c.id = NEW.cliente_id AND c.tenant_id = NEW.tenant_id;
  IF NEW.tutor_identificacao IS NULL THEN RAISE EXCEPTION 'Tutor não encontrado nesta empresa'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._clinica_documento_tutor_identificacao() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_clinica_documento_tutor_identificacao ON public.pet_documentos;
CREATE TRIGGER trg_clinica_documento_tutor_identificacao BEFORE INSERT OR UPDATE ON public.pet_documentos
FOR EACH ROW EXECUTE FUNCTION public._clinica_documento_tutor_identificacao();
DO $patch$
DECLARE def text; original text; legado text;
BEGIN
  original := pg_get_functiondef('public._clinica_documento_json(uuid)'::regprocedure);
  def := original;
  legado := 'd.snapshot -> ''tutor''';
  IF position(legado IN def) > 0 THEN
    def := replace(def, legado, 'coalesce(d.tutor_identificacao, d.snapshot -> ''tutor'')');
  ELSE
    legado := 'jsonb_build_object(''nome'', c.nome, ''cpf'', c.cpf, ''cnpj'', c.cnpj, ''telefone'', c.telefone)';
    def := replace(def, legado, 'coalesce(d.tutor_identificacao, ' || legado || ')');
  END IF;
  IF def = original THEN RAISE EXCEPTION 'Formato da leitura do tutor inesperado'; END IF;
  EXECUTE def;
END $patch$;