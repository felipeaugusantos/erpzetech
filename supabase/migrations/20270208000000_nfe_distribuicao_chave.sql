-- Consulta de uma nota pela chave na distribuição de DF-e: limite de 20 por hora (regra da Sefaz).

ALTER TABLE public.nfe_dist_estado ADD COLUMN IF NOT EXISTS chave_janela timestamptz;
ALTER TABLE public.nfe_dist_estado ADD COLUMN IF NOT EXISTS chave_consultas int NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.nfe_dist_reservar_chave(p_tenant uuid, p_cnpj text, p_ambiente text)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  INSERT INTO public.nfe_dist_estado (tenant_id, cnpj, ambiente) VALUES (p_tenant, p_cnpj, p_ambiente)
  ON CONFLICT DO NOTHING;
  UPDATE public.nfe_dist_estado SET
    chave_janela = CASE WHEN chave_janela > now() - interval '1 hour' THEN chave_janela ELSE now() END,
    chave_consultas = CASE WHEN chave_janela > now() - interval '1 hour' THEN chave_consultas + 1 ELSE 1 END
   WHERE tenant_id = p_tenant AND cnpj = p_cnpj AND ambiente = p_ambiente
     AND (chave_janela IS NULL OR chave_janela <= now() - interval '1 hour' OR chave_consultas < 20);
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.nfe_dist_reservar_chave(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nfe_dist_reservar_chave(uuid, text, text) TO service_role;

-- A Sefaz recusou por excesso (656): espera 1 hora nas duas buscas do CNPJ, sem mexer na numeração.
CREATE OR REPLACE FUNCTION public.nfe_dist_pausar(p_tenant uuid, p_cnpj text, p_ambiente text)
RETURNS void LANGUAGE sql SET search_path = public AS $$
  UPDATE public.nfe_dist_estado SET
    chave_janela = now(), chave_consultas = 20,
    bloqueado_ate = greatest(bloqueado_ate, now() + interval '1 hour')
   WHERE tenant_id = p_tenant AND cnpj = p_cnpj AND ambiente = p_ambiente
$$;
REVOKE ALL ON FUNCTION public.nfe_dist_pausar(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nfe_dist_pausar(uuid, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.nfe_dist_gravar(
  p_tenant uuid, p_cnpj text, p_ambiente text, p_documentos jsonb, p_ult_nsu text, p_max_nsu text)
RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE d jsonb;
BEGIN
  FOR d IN SELECT * FROM jsonb_array_elements(coalesce(p_documentos, '[]'::jsonb)) LOOP
    INSERT INTO public.nfe_dist_documentos AS n
      (tenant_id, cnpj, ambiente, chave_acesso, nsu, tipo, emitente, emitente_cnpj, emissao, valor, xml, cancelada)
    VALUES (p_tenant, p_cnpj, p_ambiente, d->>'chave', d->>'nsu', d->>'tipo', d->>'emitente', d->>'emitenteCnpj',
            (d->>'emissao')::timestamptz, (d->>'valor')::numeric, d->>'xml',
            d->>'tipo' = 'cancelamento' OR coalesce((d->>'cancelada')::boolean, false))
    ON CONFLICT (tenant_id, cnpj, ambiente, chave_acesso) DO UPDATE SET
      -- nunca rebaixa: completa > resumo > só o cancelamento
      tipo = CASE WHEN n.tipo = 'completa' OR excluded.tipo = 'cancelamento' THEN n.tipo ELSE excluded.tipo END,
      nsu = greatest(n.nsu, excluded.nsu),
      emitente = CASE WHEN n.tipo = 'completa' THEN n.emitente ELSE coalesce(excluded.emitente, n.emitente) END,
      emitente_cnpj = coalesce(n.emitente_cnpj, excluded.emitente_cnpj),
      emissao = coalesce(excluded.emissao, n.emissao),
      valor = coalesce(excluded.valor, n.valor),
      xml = coalesce(excluded.xml, n.xml),
      cancelada = n.cancelada OR excluded.cancelada,
      atualizado_em = now();
  END LOOP;
  UPDATE public.nfe_dist_estado SET
    ult_nsu = greatest(ult_nsu, coalesce(lpad(p_ult_nsu, 15, '0'), ult_nsu)),
    max_nsu = coalesce(lpad(p_max_nsu, 15, '0'), max_nsu),
    bloqueado_ate = now() + interval '2 minutes',
    nsu_recusado = NULL
   WHERE tenant_id = p_tenant AND cnpj = p_cnpj AND ambiente = p_ambiente
     -- nota buscada pela chave (sem NSU) não mexe na numeração nem na espera
     AND p_ult_nsu IS NOT NULL;
END $$;
