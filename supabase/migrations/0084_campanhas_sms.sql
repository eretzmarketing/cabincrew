-- 0084 · Campanhas por SMS + filtro "veio do Papo de Galley"
-- Pode rodar mais de uma vez.

-- canal da campanha: whatsapp (como antes) ou sms
alter table whatsapp_campanhas add column if not exists canal text not null default 'whatsapp';
do $$ begin
  alter table whatsapp_campanhas add constraint whatsapp_campanhas_canal_chk check (canal in ('whatsapp', 'sms'));
exception when duplicate_object then null; end $$;

-- público das campanhas: agora devolve também a origem da conta (ex.: 'papo-de-galley')
drop function if exists admin_publico_campanha();
create function admin_publico_campanha()
returns table (
  id uuid, nome text, email text, whatsapp text, escola text, cadastro timestamptz, bloqueado boolean,
  companhia text, ultima timestamptz, aulas integer, ingles integer, compras integer, produtos text[], origem text
)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  perform _exige_admin();
  return query
  with ev as (
    select pr.user_id, pr.concluida_em as em from progresso pr
    union all select t.user_id, coalesce(t.finalizada_em, t.iniciada_em) from tentativas t
    union all select ip.user_id, ip.updated_at from ingles_progresso ip
    union all select o.user_id, o.created_at from opq_tentativas o
    union all select v.user_id, v.created_at from video_treinos v
  ),
  ult as (select ev.user_id, max(ev.em) as m from ev group by ev.user_id),
  au as (select pr.user_id, count(*)::int as n from progresso pr group by pr.user_id),
  ing as (select ip.user_id, count(*) filter (where ip.concluida)::int as n from ingles_progresso ip group by ip.user_id),
  cp as (select c.user_id, count(*)::int as n, array_agg(distinct c.produto) as prods from compras c where c.status = 'aprovada' and c.user_id is not null group by c.user_id)
  select p.id, coalesce(nullif(trim(p.nome), ''), p.apelido), u.email::text, p.whatsapp, p.escola, p.created_at, coalesce(p.bloqueado, false),
         p.alvo_companhias[1], ult.m, coalesce(au.n, 0), coalesce(ing.n, 0), coalesce(cp.n, 0), coalesce(cp.prods, '{}'), u.raw_app_meta_data->>'origem'
  from profiles p
  left join auth.users u on u.id = p.id
  left join ult on ult.user_id = p.id
  left join au on au.user_id = p.id
  left join ing on ing.user_id = p.id
  left join cp on cp.user_id = p.id
  where not p.is_admin
  order by p.created_at desc;
end $$;
revoke all on function admin_publico_campanha() from public, anon;
grant execute on function admin_publico_campanha() to authenticated;

notify pgrst, 'reload schema';
select 'campanhas por SMS prontas' as status;
