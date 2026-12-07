CREATE FUNCTION public.financeiro_arquivo_permitido(p_nome text,p_escrita boolean DEFAULT false) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=public AS $$
DECLARE partes text[]:=string_to_array(p_nome,'/'); id_titulo uuid; t uuid:=public.current_tenant_id();
BEGIN
 IF auth.uid() IS NULL OR t IS NULL OR public.eh_salao_restrito() OR public.eh_contador_restrito() OR public._tenant_suspenso() THEN RETURN false; END IF;
 IF array_length(partes,1)<>4 OR partes[1] IS DISTINCT FROM t::text OR partes[2] NOT IN ('pagar','receber') OR partes[3] !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN RETURN false; END IF;
 IF p_escrita AND NOT (public.has_role(auth.uid(),'administrador') OR public.has_role(auth.uid(),'gestor') OR public.has_role(auth.uid(),'financeiro')) THEN RETURN false; END IF;
 id_titulo:=partes[3]::uuid;
 IF partes[2]='pagar' THEN RETURN EXISTS(SELECT 1 FROM public.contas_pagar WHERE id=id_titulo AND tenant_id=t); END IF;
 RETURN EXISTS(SELECT 1 FROM public.contas_receber WHERE id=id_titulo AND tenant_id=t);
END $$;
REVOKE ALL ON FUNCTION public.financeiro_arquivo_permitido(text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.financeiro_arquivo_permitido(text,boolean) TO authenticated;
CREATE POLICY financeiro_documentos_leitura ON storage.objects FOR SELECT TO authenticated USING(bucket_id='financeiro-documentos' AND public.financeiro_arquivo_permitido(name,false));
CREATE POLICY financeiro_documentos_envio ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='financeiro-documentos' AND public.financeiro_arquivo_permitido(name,true));
CREATE POLICY financeiro_documentos_exclusao ON storage.objects FOR DELETE TO authenticated USING(bucket_id='financeiro-documentos' AND public.financeiro_arquivo_permitido(name,true));