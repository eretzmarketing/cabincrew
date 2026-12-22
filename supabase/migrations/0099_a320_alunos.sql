-- 0099 · Familiarização A320: aviso inicial ("Estou ciente"), gestão dos alunos e convites
--   • a320_alunos: situação de cada aluno no curso e quando ele confirmou o aviso inicial
--   • a320_convites: pessoas sem cadastro chamadas pelo admin (WhatsApp, SMS ou e-mail)
-- Rode depois do 0098. Pode rodar mais de uma vez.

create table if not exists a320_alunos (
  user_id        uuid primary key references profiles(id) on delete cascade,
  status         text not null default 'ativo' check (status in ('ativo', 'bloqueado')),
  convidado      boolean not null default false,   -- adicionado pelo admin: entra mesmo com o curso desativado
  ciente_em      timestamptz,
  ciente_versao  text,
  ciente_ip      text,
  ciente_navegador text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
alter table a320_alunos enable row level security;
drop policy if exists "a320_alunos: vê o próprio ou admin" on a320_alunos;
create policy "a320_alunos: vê o próprio ou admin" on a320_alunos for select to authenticated using (user_id = auth.uid() or is_admin());
grant select on a320_alunos to authenticated;

create table if not exists a320_convites (
  token        text primary key check (token ~ '^[a-f0-9]{24}$'),
  nome         text,
  telefone     text,
  email        text check (email = lower(email)),
  envio        text,                                -- último envio: whatsapp, sms, email, erro ou nenhum
  envio_erro   text,
  enviado_em   timestamptz,
  criado_em    timestamptz not null default now(),
  usado_por    uuid references profiles(id) on delete set null,
  usado_em     timestamptz,
  check (telefone is not null or email is not null)
);
alter table a320_convites enable row level security;
drop policy if exists "a320_convites: admin" on a320_convites;
create policy "a320_convites: admin" on a320_convites for all to authenticated using (is_admin()) with check (is_admin());
grant select, insert, update, delete on a320_convites to authenticated;

-- ---------------------------------------------------------------- acesso
create or replace function a320_aberto_para(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from a320_alunos where user_id = p_user and status = 'bloqueado')
     and (exists (select 1 from configuracoes c where c.chave = 'a320_publicado' and c.valor = 'true'::jsonb)
          or exists (select 1 from a320_alunos where user_id = p_user and convidado));
$$;
revoke all on function a320_aberto_para(uuid) from public, anon;
grant execute on function a320_aberto_para(uuid) to authenticated;

drop policy if exists "a320_conteudo: logado lê publicado" on a320_conteudo;
create policy "a320_conteudo: logado lê publicado" on a320_conteudo for select to authenticated
  using (is_admin() or (not oculto and a320_aberto_para(auth.uid())));

create or replace function a320_indice()
returns table (modulo int, aula int, titulo text, oculto boolean) language sql stable security definer set search_path = public as $$
  select c.modulo, c.aula, c.dados->>'titulo', c.oculto from a320_conteudo c
  where c.aula > 0 and (is_admin() or exists (select 1 from configuracoes x where x.chave = 'a320_publicado' and x.valor = 'true'::jsonb)
                        or (auth.uid() is not null and a320_aberto_para(auth.uid())))
  order by c.modulo, c.aula;
$$;

create or replace function _a320_usar(p_user uuid, p_token text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into a320_alunos (user_id, convidado) values (p_user, true)
  on conflict (user_id) do update set convidado = true, atualizado_em = now();   -- não desbloqueia quem o admin bloqueou
  update a320_convites set usado_por = p_user, usado_em = now() where token = p_token;
end $$;
revoke all on function _a320_usar(uuid, text) from public, anon, authenticated;

-- Situação do aluno logado. Se havia convite para o e-mail ou o telefone dele, já aceita.
drop function if exists a320_situacao();
create or replace function a320_situacao()
returns table (status text, convidado boolean, ciente_em timestamptz)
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
  return query select a.status, a.convidado, a.ciente_em from a320_alunos a where a.user_id = auth.uid();
end $$;
revoke all on function a320_situacao() from public, anon;
grant execute on function a320_situacao() to authenticated;

-- "Estou ciente": guarda quando, qual versão do aviso, IP e navegador
create or replace function a320_estou_ciente(p_versao text, p_ip text default null, p_navegador text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'login necessário' using errcode = '42501'; end if;
  insert into a320_alunos as a (user_id, ciente_em, ciente_versao, ciente_ip, ciente_navegador)
  values (auth.uid(), now(), left(p_versao, 20), left(p_ip, 100), left(p_navegador, 300))
  on conflict (user_id) do update set ciente_em = now(), ciente_versao = excluded.ciente_versao, ciente_ip = excluded.ciente_ip,
    ciente_navegador = excluded.ciente_navegador, atualizado_em = now()
  where a.ciente_em is null;   -- o primeiro registro não é trocado
end $$;
revoke all on function a320_estou_ciente(text, text, text) from public, anon;
grant execute on function a320_estou_ciente(text, text, text) to authenticated;

-- ---------------------------------------------------------------- convite pelo link
create or replace function a320_convite_ver(p_token text)
returns table (nome text, usado boolean) language sql stable security definer set search_path = public as $$
  select split_part(coalesce(btrim(c.nome), ''), ' ', 1), c.usado_em is not null from a320_convites c where c.token = p_token;
$$;
revoke all on function a320_convite_ver(text) from public;
grant execute on function a320_convite_ver(text) to anon, authenticated;

create or replace function a320_convite_usar(p_token text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  perform 1 from a320_convites where token = p_token and usado_em is null for update;
  if not found then return exists (select 1 from a320_convites where token = p_token and usado_por = auth.uid()); end if;
  perform _a320_usar(auth.uid(), p_token);
  return true;
end $$;
revoke all on function a320_convite_usar(text) from public, anon;
grant execute on function a320_convite_usar(text) to authenticated;

-- ---------------------------------------------------------------- painel do admin
drop function if exists admin_a320_alunos();
create or replace function admin_a320_alunos()
returns table (id uuid, nome text, apelido text, email text, whatsapp text, avatar_em timestamptz, banido boolean, status text, convidado boolean,
  ciente_em timestamptz, inicio timestamptz, ultima timestamptz, itens text[], acertos int, total int)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  return query
  with pr as (
    select g.user_id, array_agg(g.item) as itens, min(g.criado_em) as inicio, max(g.atualizado_em) as ultima,
           max(g.acertos) filter (where g.item = 'simulado') as acertos, max(g.total) filter (where g.item = 'simulado') as total
      from a320_progresso g group by g.user_id
  ), quem as (select a.user_id from a320_alunos a union select pr.user_id from pr)
  select p.id, p.nome, p.apelido, u.email::text, p.whatsapp, p.avatar_em, coalesce(p.bloqueado, false), coalesce(a.status, 'ativo'), coalesce(a.convidado, false),
         a.ciente_em, least(a.criado_em, pr.inicio), greatest(pr.ultima, a.ciente_em), coalesce(pr.itens, '{}'), pr.acertos, pr.total
    from quem join profiles p on p.id = quem.user_id
    left join auth.users u on u.id = p.id left join a320_alunos a on a.user_id = p.id left join pr on pr.user_id = p.id
   order by greatest(pr.ultima, a.ciente_em, a.criado_em) desc nulls last;
end $$;
revoke all on function admin_a320_alunos() from public, anon;
grant execute on function admin_a320_alunos() to authenticated;

-- Procura alunos cadastrados por nome, e-mail ou telefone (só algarismos), para adicionar ao curso
create or replace function admin_a320_buscar(p_busca text, p_exato boolean default false)
returns table (id uuid, nome text, email text, whatsapp text, no_curso boolean)
language plpgsql stable security definer set search_path = public, auth as $$
declare b text := lower(btrim(coalesce(p_busca, ''))); d text := regexp_replace(coalesce(p_busca, ''), '\D', '', 'g');
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  if length(b) < 3 then return; end if;
  return query select p.id, coalesce(p.nome, p.apelido), u.email::text, p.whatsapp, exists (select 1 from a320_alunos a where a.user_id = p.id)
    from profiles p join auth.users u on u.id = p.id
   where case when p_exato then lower(u.email) = b or p.whatsapp = b
              else lower(coalesce(p.nome, '') || ' ' || coalesce(p.apelido, '') || ' ' || coalesce(u.email, '')) like '%' || replace(replace(b, '%', ''), '_', '\_') || '%'
                   or (length(d) >= 6 and regexp_replace(coalesce(p.whatsapp, ''), '\D', '', 'g') like '%' || d || '%') end
   order by p.nome limit 20;
end $$;
revoke all on function admin_a320_buscar(text, boolean) from public, anon;
grant execute on function admin_a320_buscar(text, boolean) to authenticated;

-- Ações para um ou vários alunos. Devolve quantos mudaram.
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
select 'alunos e convites do A320 prontos' as status;
