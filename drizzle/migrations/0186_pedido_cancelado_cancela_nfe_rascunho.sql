CREATE OR REPLACE FUNCTION public.pedido_cancelado_cancela_nfe()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.situacao = 'cancelado' AND OLD.situacao IS DISTINCT FROM 'cancelado' THEN
    UPDATE public.nfe n
       SET situacao = 'cancelada',
           cancelada_em = now(),
           motivo_cancelamento = 'Pedido cancelado: ' || coalesce(nullif(trim(NEW.motivo_cancelamento), ''), 'sem motivo informado'),
           mensagem = 'Nota cancelada junto com o pedido, antes de ser autorizada pela Receita'
     WHERE n.tenant_id = NEW.tenant_id
       AND n.situacao IN ('rascunho', 'pronta', 'rejeitada')
       AND n.chave IS NULL
       AND n.protocolo IS NULL
       AND (n.pedido_id = NEW.id
            OR EXISTS (SELECT 1 FROM public.nfe_pedidos np WHERE np.nfe_id = n.id AND np.pedido_id = NEW.id))
       AND NOT EXISTS (
             SELECT 1 FROM public.nfe_pedidos np
               JOIN public.pedidos p ON p.id = np.pedido_id
              WHERE np.nfe_id = n.id AND p.id <> NEW.id AND p.situacao <> 'cancelado');
  END IF;
  RETURN NULL;
END $$;

REVOKE ALL ON FUNCTION public.pedido_cancelado_cancela_nfe() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS pedidos_cancelado_nfe ON public.pedidos;
CREATE TRIGGER pedidos_cancelado_nfe AFTER UPDATE OF situacao ON public.pedidos
FOR EACH ROW EXECUTE FUNCTION public.pedido_cancelado_cancela_nfe();