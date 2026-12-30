DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.comissoes;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.comissoes
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant('pedido_id', 'pedidos', 'vendedor_id', 'profiles');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.compra_itens;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.compra_itens
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant('compra_id', 'compras', 'produto_id', 'produtos');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.compra_cotacao_itens;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.compra_cotacao_itens
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'compra_item_id', 'compra_itens', 'cotacao_id', 'compra_cotacoes', 'produto_id', 'produtos');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.banco_movimentos;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.banco_movimentos
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'conta_id', 'contas_bancarias', 'conta_destino_id', 'contas_bancarias');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.locacoes;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.locacoes
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'cliente_id', 'clientes', 'equipamento_id', 'locacao_equipamentos', 'conta_receber_id', 'contas_receber',
    'avarias_conta_receber_id', 'contas_receber', 'nfe_id', 'nfe', 'obra_id', 'obras');

DROP TRIGGER IF EXISTS trg_vinculos_do_tenant ON public.locacao_itens;
CREATE TRIGGER trg_vinculos_do_tenant BEFORE INSERT OR UPDATE ON public.locacao_itens
  FOR EACH ROW EXECUTE FUNCTION public._vinculos_do_tenant(
    'locacao_id', 'locacoes', 'equipamento_id', 'locacao_equipamentos');