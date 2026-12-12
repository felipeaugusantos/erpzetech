CREATE OR REPLACE FUNCTION public._clinica_documento_json(p_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('id',d.id,'tipo',d.tipo,'ano',d.ano,'numero',d.numero,'titulo',d.titulo,'corpo',d.corpo,'itens',d.itens,
 'situacao',d.situacao,'emitido_em',d.emitido_em,'cancelado_em',d.cancelado_em,'cancelado_motivo',d.cancelado_motivo,'atendimento_id',d.atendimento_id,
 'controlado',d.controlado,'registro_mapa',d.registro_mapa,'numero_notificacao',d.numero_notificacao,'orgao_notificacao',d.orgao_notificacao,
 'veterinario',coalesce(d.identificacao_emissao->'veterinario',jsonb_build_object('id',v.id,'nome',coalesce(to_jsonb(d)->'snapshot'->'veterinario'->>'nome',v.nome),'crmv',d.crmv,'crmv_uf',d.crmv_uf)),
 'pet',coalesce(d.identificacao_emissao->'pet',to_jsonb(d)->'snapshot'->'pet',jsonb_build_object('nome',p.nome,'especie',p.especie,'raca',p.raca,'sexo',p.sexo,'peso_kg',p.peso_kg,'nascimento',p.nascimento)) || jsonb_build_object('id',p.id),
 'tutor',coalesce(d.tutor_identificacao,to_jsonb(d)->'snapshot'->'tutor',jsonb_build_object('nome',c.nome,'cpf',c.cpf,'cnpj',c.cnpj,'telefone',c.telefone)),
 'clinica',coalesce(to_jsonb(d)->'snapshot'->'clinica',(SELECT jsonb_build_object('nome',coalesce(nullif(e.nome_fantasia,''),e.razao_social),'razao_social',e.razao_social,'cnpj',e.cnpj,'telefone',e.telefone,'email',e.email,'endereco',e.endereco,'numero',e.numero,'bairro',e.bairro,'cidade',e.cidade,'estado',e.estado,'cep',e.cep) FROM public.empresas e WHERE e.tenant_id=d.tenant_id ORDER BY e.created_at LIMIT 1)))
 FROM public.pet_documentos d JOIN public.pet_profissionais v ON v.id=d.veterinario_id JOIN public.pets p ON p.id=d.pet_id JOIN public.clientes c ON c.id=d.cliente_id
 WHERE d.id=p_id AND d.tenant_id=public.current_tenant_id();
$$;
REVOKE ALL ON FUNCTION public._clinica_documento_json(uuid) FROM PUBLIC,anon,authenticated;