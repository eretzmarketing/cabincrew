-- 0100 · Familiarização A320: grátis ou pago, com o preço definido no painel
--   • chave a320_preco: { pago, desde }. Grátis continua sendo o padrão
--   • pago: entra quem comprou, quem o admin adicionou e quem já tinha começado quando era grátis
--   • a compra usa o mesmo caminho dos outros cursos (produtos, acessos, Mercado Pago e cupons)
-- Rode depois do 0099. Pode rodar mais de uma vez.

create or replace function a320_pago() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select c.valor->>'pago' = 'true' from configuracoes c where c.chave = 'a320_preco'), false);
$$;
revoke all on function a320_pago() from public, anon;
grant execute on function a320_pago() to authenticated;

-- Tem direito ao curso pago: comprou, foi adicionado pelo admin ou começou antes de virar pago
create or replace function _a320_tem(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from acessos a where a.user_id = p_user and a.produto = 'a320' and a.status = 'ativo' and (a.expira_em is null or a.expira_em > now()))
      or exists (select 1 from a320_alunos x where x.user_id = p_user and (x.convidado
                 or x.criado_em < (select (c.valor->>'desde')::timestamptz from configuracoes c where c.chave = 'a320_preco')));
$$;
revoke all on function _a320_tem(uuid) from public, anon, authenticated;

create or replace function a320_aberto_para(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from a320_alunos where user_id = p_user and status = 'bloqueado')
     and (exists (select 1 from a320_alunos where user_id = p_user and convidado)
          or case when a320_pago()
             then _a320_tem(p_user)
               or (exists (select 1 from configuracoes c where c.chave = 'a320_publicado' and c.valor = 'true'::jsonb)
                   and exists (select 1 from configuracoes c where c.chave = 'crew_select_aberto' and c.valor = 'true'::jsonb))
             else exists (select 1 from configuracoes c where c.chave = 'a320_publicado' and c.valor = 'true'::jsonb) end);
$$;
revoke all on function a320_aberto_para(uuid) from public, anon;
grant execute on function a320_aberto_para(uuid) to authenticated;

-- Situação do aluno logado (agora também diz se ele tem direito ao curso pago)
drop function if exists a320_situacao();
create function a320_situacao()
returns table (status text, convidado boolean, ciente_em timestamptz, tem boolean)
language plpgsql security definer set search_path = public, auth as $$
declare v_token text;
begin
  if auth.uid() is null then return; end if;
  if not exists (select 1 from a320_alunos a where a.user_id = auth.uid() and a.convidado) then
    select c.token into v_token from a320_convites c
      join profiles p on p.id = auth.uid() join auth.users u on u.id = p.id
     where c.usado_em is null and (c.email = lower(u.email) or (c.telefone is not null and c.telefone = p.whatsapp))
     order by c.criado_em limit 1;
    if v_token is not null then perform _a320_usar(auth.uid(), v_token); end if;
  end if;
  -- acesso reservado pelo admin para o e-mail desta conta
  if exists (select 1 from acessos_pendentes r join auth.users u on lower(u.email) = r.email where u.id = auth.uid() and r.produto = 'a320') then
    perform hh_resgatar_acesso();
  end if;
  return query select coalesce(a.status, 'ativo'), coalesce(a.convidado, false), a.ciente_em, _a320_tem(auth.uid())
    from (select 1) um left join a320_alunos a on a.user_id = auth.uid();
end $$;
revoke all on function a320_situacao() from public, anon;
grant execute on function a320_situacao() to authenticated;

-- Admin: salva grátis ou pago, e o plano que aparece em Planos e no checkout
create or replace function admin_a320_preco(p_pago boolean, p_nome text default null, p_descricao text default null, p_preco numeric default null,
  p_desconto numeric default 0, p_dias int default 30, p_topicos text[] default '{}') returns void
language plpgsql security definer set search_path = public as $$
declare v_ativo boolean := exists (select 1 from configuracoes c where c.chave = 'a320_publicado' and c.valor = 'true'::jsonb);
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  if p_pago then
    insert into produtos (slug, nome, descricao, preco, desconto_pix, dias_apos_conclusao, topicos, ativo, inclui, endereco, ordem)
    values ('a320', p_nome, p_descricao, p_preco, p_desconto, p_dias, p_topicos, v_ativo, array['a320'], '/a320', 20)
    on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, preco = excluded.preco, desconto_pix = excluded.desconto_pix,
      dias_apos_conclusao = excluded.dias_apos_conclusao, topicos = excluded.topicos, ativo = excluded.ativo, inclui = excluded.inclui,
      endereco = excluded.endereco, excluido = false, updated_at = now();
  else
    update produtos set ativo = false, updated_at = now() where slug = 'a320';
  end if;
  insert into configuracoes as c (chave, valor, descricao)
  values ('a320_preco', jsonb_build_object('pago', p_pago, 'desde', now()), 'Familiarização A320: grátis ou pago (mude em Cursos › A320)')
  on conflict (chave) do update set updated_at = now(),
    valor = jsonb_build_object('pago', p_pago, 'desde', case when p_pago and c.valor->>'pago' = 'true' then c.valor->'desde' else to_jsonb(now()) end);
end $$;
revoke all on function admin_a320_preco(boolean, text, text, numeric, numeric, int, text[]) from public, anon;
grant execute on function admin_a320_preco(boolean, text, text, numeric, numeric, int, text[]) to authenticated;

-- Lista de alunos: inclui quem comprou e ainda não entrou
drop function if exists admin_a320_alunos();
create function admin_a320_alunos()
returns table (id uuid, nome text, apelido text, email text, whatsapp text, avatar_em timestamptz, banido boolean, status text, convidado boolean,
  ciente_em timestamptz, inicio timestamptz, ultima timestamptz, itens text[], acertos int, total int, comprou boolean)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  return query
  with pr as (
    select g.user_id, array_agg(g.item) as itens, min(g.criado_em) as inicio, max(g.atualizado_em) as ultima,
           max(g.acertos) filter (where g.item = 'simulado') as acertos, max(g.total) filter (where g.item = 'simulado') as total
      from a320_progresso g group by g.user_id
  ), ac as (select x.user_id, x.liberado_em, x.compra_id from acessos x where x.produto = 'a320' and x.status = 'ativo'),
  quem as (select a.user_id from a320_alunos a union select pr.user_id from pr union select ac.user_id from ac)
  select p.id, p.nome, p.apelido, u.email::text, p.whatsapp, p.avatar_em, coalesce(p.bloqueado, false), coalesce(a.status, 'ativo'), coalesce(a.convidado, false),
         a.ciente_em, least(a.criado_em, pr.inicio, ac.liberado_em), greatest(pr.ultima, a.ciente_em), coalesce(pr.itens, '{}'), pr.acertos, pr.total, ac.compra_id is not null
    from quem join profiles p on p.id = quem.user_id
    left join auth.users u on u.id = p.id left join a320_alunos a on a.user_id = p.id left join pr on pr.user_id = p.id left join ac on ac.user_id = p.id
   order by greatest(pr.ultima, a.ciente_em, a.criado_em, ac.liberado_em) desc nulls last;
end $$;
revoke all on function admin_a320_alunos() from public, anon;
grant execute on function admin_a320_alunos() to authenticated;

-- "Remover" também encerra o acesso comprado ou liberado (a compra continua no livro)
create or replace function admin_a320_acao(p_ids uuid[], p_acao text) returns int
language plpgsql security definer set search_path = public as $$
declare v_ids uuid[]; n int;
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  if p_acao not in ('adicionar', 'bloquear', 'desbloquear', 'resetar', 'remover') then raise exception 'ação inválida'; end if;
  if coalesce(array_length(p_ids, 1), 0) > 5000 then raise exception 'no máximo 5000 alunos por vez'; end if;
  select array_agg(id) into v_ids from profiles where id = any(p_ids);
  if v_ids is null then return 0; end if;
  if p_acao in ('resetar', 'remover') then delete from a320_progresso where user_id = any(v_ids); end if;
  if p_acao = 'remover' then
    delete from a320_alunos where user_id = any(v_ids);
    update acessos set status = 'revogado', encerrado_em = now(), motivo = 'removido do curso pelo administrador'
     where user_id = any(v_ids) and produto = 'a320' and status = 'ativo';
    -- convite antigo não coloca a pessoa de volta
    update a320_convites set usado_por = null where usado_por = any(v_ids);
  else
    insert into a320_alunos as a (user_id, status, convidado)
    select x, case when p_acao = 'bloquear' then 'bloqueado' else 'ativo' end, p_acao = 'adicionar' from unnest(v_ids) x
    on conflict (user_id) do update set
      status = case when p_acao = 'bloquear' then 'bloqueado' when p_acao in ('desbloquear', 'adicionar') then 'ativo' else a.status end,
      convidado = a.convidado or p_acao = 'adicionar',
      ciente_em = case when p_acao = 'resetar' then null else a.ciente_em end,
      atualizado_em = now();
  end if;
  n := array_length(v_ids, 1);
  return n;
end $$;
revoke all on function admin_a320_acao(uuid[], text) from public, anon;
grant execute on function admin_a320_acao(uuid[], text) to authenticated;

notify pgrst, 'reload schema';
select 'preço do A320 pronto' as status;
