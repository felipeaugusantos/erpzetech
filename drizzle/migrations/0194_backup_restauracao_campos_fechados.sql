-- Restauração de backup: lista fechada de campos por cadastro (a mesma de src/lib/backup-restauracao.ts, conferida por teste).
CREATE OR REPLACE FUNCTION public.backup_restaurar_tabela(p_tenant uuid, p_tabela text, p_linhas jsonb, p_usuario uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  permitidas constant text[] := ARRAY['fornecedores', 'categorias', 'tabelas_preco', 'lr_lavadores', 'produtos', 'produto_variacoes', 'tabela_preco_itens', 'clientes', 'pets', 'lr_veiculos', 'obras', 'veiculos', 'pet_servicos', 'pet_servico_precos', 'lr_servicos', 'lr_servico_precos', 'lr_planos'];
  campos constant jsonb := '{"fornecedores": ["id", "tenant_id", "razao_social", "nome_fantasia", "cnpj", "contato", "telefone", "whatsapp", "email", "cep", "endereco", "numero", "bairro", "cidade", "estado", "prazo_entrega_dias", "condicao_pagamento", "ativo", "created_at", "updated_at", "inscricao_estadual"], "categorias": ["id", "tenant_id", "nome", "parent_id", "ativo", "created_at"], "tabelas_preco": ["id", "tenant_id", "nome", "descricao", "ajuste_percentual", "ativa", "created_at", "updated_at"], "lr_lavadores": ["id", "tenant_id", "nome", "comissao_percentual", "ativo", "created_at", "updated_at"], "produtos": ["id", "tenant_id", "codigo_interno", "codigo_barras", "descricao", "descricao_resumida", "categoria_id", "marca", "fabricante", "fornecedor_id", "ncm", "unidade", "unidade_compra", "unidade_venda", "fator_conversao", "custo", "preco_venda", "estoque_minimo", "estoque_maximo", "localizacao", "peso", "altura", "largura", "comprimento", "imagem_url", "ativo", "deleted_at", "created_at", "updated_at", "cfop", "cest", "cst_csosn", "origem_mercadoria", "aliquota_icms", "controla_lote", "controla_estoque", "granel_produto_id", "granel_fator", "cst_ibs_cbs", "cclasstrib", "dados_modulo"], "produto_variacoes": ["id", "tenant_id", "produto_id", "tamanho", "cor", "codigo_barras", "preco_venda", "ativo", "created_at", "updated_at"], "tabela_preco_itens": ["id", "tenant_id", "tabela_id", "produto_id", "preco", "created_at"], "clientes": ["id", "tenant_id", "empresa_id", "filial_id", "tipo", "nome", "nome_fantasia", "cpf", "cnpj", "inscricao_estadual", "telefone", "whatsapp", "email", "cep", "endereco", "numero", "complemento", "bairro", "cidade", "estado", "limite_credito", "saldo_utilizado", "prazo_padrao_dias", "desconto_maximo", "observacoes", "ativo", "deleted_at", "created_at", "updated_at", "codigo_municipio", "profissional_id", "aceita_mensagens", "tabela_preco_id"], "pets": ["id", "tenant_id", "cliente_id", "nome", "especie", "raca", "porte", "sexo", "pelagem", "peso_kg", "nascimento", "castrado", "alergias", "observacoes", "ativo", "created_at", "updated_at", "microchip", "foto", "obito_em", "obito"], "lr_veiculos": ["id", "tenant_id", "cliente_id", "tipo", "identificacao", "cor", "observacoes", "ativo", "created_at", "updated_at", "fabricante", "modelo"], "obras": ["id", "tenant_id", "cliente_id", "nome", "cep", "endereco", "numero", "bairro", "cidade", "estado", "responsavel", "telefone", "observacoes", "data_inicio", "previsao_termino", "situacao", "ativo", "created_at", "updated_at"], "veiculos": ["id", "tenant_id", "empresa_id", "filial_id", "placa", "descricao", "tipo", "capacidade_kg", "capacidade_m3", "observacao", "ativo", "created_at", "updated_at"], "pet_servicos": ["id", "tenant_id", "nome", "categoria", "duracao_min", "produto_id", "ativo", "created_at", "updated_at"], "pet_servico_precos": ["id", "tenant_id", "servico_id", "porte", "raca", "pelagem", "preco", "created_at", "updated_at"], "lr_servicos": ["id", "tenant_id", "nome", "categoria", "duracao_min", "produto_id", "ativo", "created_at", "updated_at"], "lr_servico_precos": ["id", "tenant_id", "servico_id", "tipo", "preco", "created_at", "updated_at"], "lr_planos": ["id", "tenant_id", "nome", "servico_id", "lavagens", "validade_dias", "tipo", "preco", "produto_id", "ativo", "created_at", "updated_at"]}';
  aceitas text[];
  colunas text;
  enviadas integer;
  inseridas integer;
BEGIN
  IF NOT (p_tabela = ANY (permitidas)) THEN
    RAISE EXCEPTION 'Tabela não restaurável: %', p_tabela USING ERRCODE = '42501';
  END IF;
  aceitas := ARRAY(SELECT jsonb_array_elements_text(campos -> p_tabela));
  IF cardinality(aceitas) = 0 THEN
    RAISE EXCEPTION 'Tabela não restaurável: %', p_tabela USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tenants WHERE id = p_tenant) THEN
    RAISE EXCEPTION 'Cliente não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF p_linhas IS NULL OR jsonb_typeof(p_linhas) <> 'array' THEN
    RAISE EXCEPTION 'As linhas devem vir em uma lista.' USING ERRCODE = '22023';
  END IF;
  enviadas := jsonb_array_length(p_linhas);
  IF enviadas = 0 OR enviadas > 1000 THEN
    RAISE EXCEPTION 'Envie de 1 a 1000 linhas por chamada.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_linhas) r WHERE jsonb_typeof(r) <> 'object') THEN
    RAISE EXCEPTION 'Cada linha deve ser um registro.' USING ERRCODE = '22023';
  END IF;
  -- lista fechada de campos: qualquer campo fora dela, em qualquer linha, recusa a chamada inteira
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_linhas) r, jsonb_object_keys(r) k WHERE NOT (k = ANY (aceitas))) THEN
    RAISE EXCEPTION 'Há campo que não pode ser restaurado em %.', p_tabela USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_linhas) r WHERE r->>'tenant_id' IS DISTINCT FROM p_tenant::text) THEN
    RAISE EXCEPTION 'Há linha que não pertence a este cliente.' USING ERRCODE = '42501';
  END IF;

  -- colunas do arquivo que estão na lista fechada, existem na tabela e não são geradas
  SELECT string_agg(quote_ident(a.attname), ', ' ORDER BY a.attnum) INTO colunas
    FROM pg_attribute a
   WHERE a.attrelid = format('public.%I', p_tabela)::regclass
     AND a.attnum > 0 AND NOT a.attisdropped AND a.attgenerated = ''
     AND a.attname = ANY (aceitas)
     AND (p_linhas -> 0) ? a.attname;
  IF colunas IS NULL OR position('"id"' IN '"' || replace(colunas, ', ', '", "') || '"') = 0 THEN
    RAISE EXCEPTION 'As linhas não trazem a coluna id.' USING ERRCODE = '22023';
  END IF;

  EXECUTE format(
    'INSERT INTO public.%I (%s) OVERRIDING SYSTEM VALUE SELECT %s FROM jsonb_populate_recordset(NULL::public.%I, $1) ON CONFLICT DO NOTHING',
    p_tabela, colunas, colunas, p_tabela)
  USING p_linhas;
  GET DIAGNOSTICS inseridas = ROW_COUNT;

  INSERT INTO public.auditoria (tenant_id, usuario_id, entidade, operacao, valor_novo)
  VALUES (p_tenant, p_usuario, 'backup_restauracao', 'restaurar',
          jsonb_build_object('tabela', p_tabela, 'enviadas', enviadas, 'inseridas', inseridas, 'origem', 'equipe_ze_tech'));

  RETURN jsonb_build_object('enviadas', enviadas, 'inseridas', inseridas, 'ja_existiam', enviadas - inseridas);
END;
$$;

REVOKE ALL ON FUNCTION public.backup_restaurar_tabela(uuid, text, jsonb, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.backup_restaurar_tabela(uuid, text, jsonb, uuid) TO service_role;
