create or replace function public.nfe_painel_emissoes(p_de date, p_ate date)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with n as (
    select situacao,
           coalesce(modelo, 'nfe') as modelo,
           coalesce(ambiente, 'homologacao') as ambiente,
           coalesce(valor_total, 0) as valor,
           (created_at at time zone 'America/Sao_Paulo')::date as dia,
           transmitida_em, autorizada_em,
           coalesce(contingencia, false) as contingencia
      from public.nfe
     where created_at >= (p_de::timestamp at time zone 'America/Sao_Paulo')
       and created_at < ((p_ate + 1)::timestamp at time zone 'America/Sao_Paulo')
  )
  select jsonb_build_object(
    'situacoes', coalesce((
      select jsonb_agg(jsonb_build_object('situacao', situacao, 'qtd', qtd, 'valor', valor))
        from (select situacao, count(*) qtd, sum(valor) valor from n group by situacao) s), '[]'::jsonb),
    'modelos', coalesce((
      select jsonb_agg(jsonb_build_object('modelo', modelo, 'qtd', qtd, 'valor', valor))
        from (select modelo, count(*) qtd, sum(valor) valor from n where situacao = 'autorizada' group by modelo) m), '[]'::jsonb),
    'ambientes', coalesce((
      select jsonb_agg(jsonb_build_object('ambiente', ambiente, 'qtd', qtd))
        from (select ambiente, count(*) qtd from n group by ambiente) a), '[]'::jsonb),
    'dias', coalesce((
      select jsonb_agg(jsonb_build_object('dia', dia, 'autorizadas', autorizadas, 'rejeitadas', rejeitadas,
                                          'canceladas', canceladas, 'pendentes', pendentes, 'valor', valor) order by dia)
        from (select dia,
                     count(*) filter (where situacao = 'autorizada') autorizadas,
                     count(*) filter (where situacao = 'rejeitada') rejeitadas,
                     count(*) filter (where situacao = 'cancelada') canceladas,
                     count(*) filter (where situacao not in ('autorizada', 'rejeitada', 'cancelada')) pendentes,
                     coalesce(sum(valor) filter (where situacao = 'autorizada'), 0) valor
                from n group by dia) d), '[]'::jsonb),
    'segundos_autorizacao', (
      select round(avg(extract(epoch from (autorizada_em - transmitida_em))))
        from n
       where situacao = 'autorizada' and autorizada_em is not null and transmitida_em is not null
         and autorizada_em >= transmitida_em),
    'contingencia', (select count(*) from n where contingencia)
  );
$$;

revoke all on function public.nfe_painel_emissoes(date, date) from public, anon;
grant execute on function public.nfe_painel_emissoes(date, date) to authenticated;