REVOKE ALL ON public.financeiro_lotes FROM anon,authenticated;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.financeiro_recorrencias FROM anon,authenticated;
REVOKE SELECT ON public.financeiro_recorrencias FROM anon;
GRANT SELECT ON public.financeiro_recorrencias TO authenticated;