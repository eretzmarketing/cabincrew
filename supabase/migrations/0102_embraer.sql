-- 0102 · Curso "Familiarização Embraer" (/embraer), com o mesmo funcionamento da Familiarização A320
--   • tabelas próprias: embraer_progresso, embraer_conteudo, embraer_alunos e embraer_convites
--   • chaves: embraer_publicado (começa DESLIGADA: só o admin vê), foto_embraer (exigir foto, ligada) e embraer_preco (grátis até você mudar)
--   • certificado: regra própria, desligado até você ligar no painel do curso
--   • correção: o banco recusava salvar preço nos cursos de familiarização (A320 e Embraer), porque eles não ficam na tabela cursos
-- Não muda nem apaga dados dos outros cursos. Rode depois do 0101. Pode rodar mais de uma vez.

-- ---------------------------------------------------------------- tabelas
create table if not exists embraer_progresso (
  user_id       uuid not null references profiles(id) on delete cascade,
  item          text not null check (item ~ '^(aula-(10|[1-9])-[1-9][0-9]?|quiz-(10|[1-9])|simulado)$'),
  acertos       int check (acertos between 0 and 100),
  total         int check (total between 1 and 100),
  vezes         int not null default 1,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, item)
);

alter table embraer_progresso enable row level security;
drop policy if exists "embraer: aluno vê o próprio progresso" on embraer_progresso;
create policy "embraer: aluno vê o próprio progresso" on embraer_progresso for select to authenticated using (user_id = auth.uid() or is_admin());
drop policy if exists "embraer: admin apaga progresso" on embraer_progresso;
create policy "embraer: admin apaga progresso" on embraer_progresso for delete to authenticated using (is_admin());
grant select, delete on embraer_progresso to authenticated;

-- aula 0 = quiz do módulo; 1 a 5 = aulas originais (só o que mudou); 6 em diante = aulas criadas no admin
create table if not exists embraer_conteudo (
  modulo        int not null check (modulo between 1 and 10),
  aula          int not null check (aula between 0 and 99),
  dados         jsonb not null default '{}'::jsonb,
  oculto        boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (modulo, aula)
);

create table if not exists embraer_alunos (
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
alter table embraer_alunos enable row level security;
drop policy if exists "embraer_alunos: vê o próprio ou admin" on embraer_alunos;
create policy "embraer_alunos: vê o próprio ou admin" on embraer_alunos for select to authenticated using (user_id = auth.uid() or is_admin());
grant select on embraer_alunos to authenticated;

create table if not exists embraer_convites (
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
alter table embraer_convites enable row level security;
drop policy if exists "embraer_convites: admin" on embraer_convites;
create policy "embraer_convites: admin" on embraer_convites for all to authenticated using (is_admin()) with check (is_admin());
grant select, insert, update, delete on embraer_convites to authenticated;


insert into configuracoes (chave, valor, descricao) values
  ('embraer_publicado', 'false'::jsonb, 'Familiarização Embraer: curso visível para os alunos'),
  ('foto_embraer', 'true'::jsonb, 'Familiarização Embraer: exigir foto de perfil')
on conflict (chave) do nothing;

-- ---------------------------------------------------------------- acesso
create or replace function embraer_pago() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select c.valor->>'pago' = 'true' from configuracoes c where c.chave = 'embraer_preco'), false);
$$;
revoke all on function embraer_pago() from public, anon;
grant execute on function embraer_pago() to authenticated;

create or replace function _embraer_tem(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from acessos a where a.user_id = p_user and a.produto = 'embraer' and a.status = 'ativo' and (a.expira_em is null or a.expira_em > now()))
      or exists (select 1 from embraer_alunos x where x.user_id = p_user and (x.convidado
                 or x.criado_em < (select (c.valor->>'desde')::timestamptz from configuracoes c where c.chave = 'embraer_preco')));
$$;
revoke all on function _embraer_tem(uuid) from public, anon, authenticated;

create or replace function embraer_aberto_para(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from embraer_alunos where user_id = p_user and status = 'bloqueado')
     and (exists (select 1 from embraer_alunos where user_id = p_user and convidado)
          or case when embraer_pago()
             then _embraer_tem(p_user)
               or (exists (select 1 from configuracoes c where c.chave = 'embraer_publicado' and c.valor = 'true'::jsonb)
                   and exists (select 1 from configuracoes c where c.chave = 'crew_select_aberto' and c.valor = 'true'::jsonb))
             else exists (select 1 from configuracoes c where c.chave = 'embraer_publicado' and c.valor = 'true'::jsonb) end);
$$;
revoke all on function embraer_aberto_para(uuid) from public, anon;
grant execute on function embraer_aberto_para(uuid) to authenticated;

alter table embraer_conteudo enable row level security;
drop policy if exists "embraer_conteudo: logado lê publicado" on embraer_conteudo;
create policy "embraer_conteudo: logado lê publicado" on embraer_conteudo for select to authenticated
  using (is_admin() or (not oculto and embraer_aberto_para(auth.uid())));
drop policy if exists "embraer_conteudo: admin altera" on embraer_conteudo;
create policy "embraer_conteudo: admin altera" on embraer_conteudo for all to authenticated using (is_admin()) with check (is_admin());
grant select, insert, update, delete on embraer_conteudo to authenticated;

-- lista de aulas (só título e situação), também para visitantes quando o curso está ativo
create or replace function embraer_indice()
returns table (modulo int, aula int, titulo text, oculto boolean) language sql stable security definer set search_path = public as $$
  select c.modulo, c.aula, c.dados->>'titulo', c.oculto from embraer_conteudo c
  where c.aula > 0 and (is_admin() or exists (select 1 from configuracoes x where x.chave = 'embraer_publicado' and x.valor = 'true'::jsonb)
                        or (auth.uid() is not null and embraer_aberto_para(auth.uid())))
  order by c.modulo, c.aula;
$$;
revoke all on function embraer_indice() from public;
grant execute on function embraer_indice() to anon, authenticated;

create or replace function _embraer_usar(p_user uuid, p_token text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into embraer_alunos (user_id, convidado) values (p_user, true)
  on conflict (user_id) do update set convidado = true, atualizado_em = now();   -- não desbloqueia quem o admin bloqueou
  update embraer_convites set usado_por = p_user, usado_em = now() where token = p_token;
end $$;
revoke all on function _embraer_usar(uuid, text) from public, anon, authenticated;

-- situação do aluno logado; se havia convite para o e-mail ou o telefone dele, já aceita
create or replace function embraer_situacao()
returns table (status text, convidado boolean, ciente_em timestamptz, tem boolean)
language plpgsql security definer set search_path = public, auth as $$
declare v_token text;
begin
  if auth.uid() is null then return; end if;
  if not exists (select 1 from embraer_alunos a where a.user_id = auth.uid() and a.convidado) then
    select c.token into v_token from embraer_convites c
      join profiles p on p.id = auth.uid() join auth.users u on u.id = p.id
     where c.usado_em is null and (c.email = lower(u.email) or (c.telefone is not null and c.telefone = p.whatsapp))
     order by c.criado_em limit 1;
    if v_token is not null then perform _embraer_usar(auth.uid(), v_token); end if;
  end if;
  -- acesso reservado pelo admin para o e-mail desta conta
  if exists (select 1 from acessos_pendentes r join auth.users u on lower(u.email) = r.email where u.id = auth.uid() and r.produto = 'embraer') then
    perform hh_resgatar_acesso();
  end if;
  return query select coalesce(a.status, 'ativo'), coalesce(a.convidado, false), a.ciente_em, _embraer_tem(auth.uid())
    from (select 1) um left join embraer_alunos a on a.user_id = auth.uid();
end $$;
revoke all on function embraer_situacao() from public, anon;
grant execute on function embraer_situacao() to authenticated;

-- "Estou ciente": guarda quando, qual versão do aviso, IP e navegador
create or replace function embraer_estou_ciente(p_versao text, p_ip text default null, p_navegador text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'login necessário' using errcode = '42501'; end if;
  insert into embraer_alunos as a (user_id, ciente_em, ciente_versao, ciente_ip, ciente_navegador)
  values (auth.uid(), now(), left(p_versao, 20), left(p_ip, 100), left(p_navegador, 300))
  on conflict (user_id) do update set ciente_em = now(), ciente_versao = excluded.ciente_versao, ciente_ip = excluded.ciente_ip,
    ciente_navegador = excluded.ciente_navegador, atualizado_em = now()
  where a.ciente_em is null;   -- o primeiro registro não é trocado
end $$;
revoke all on function embraer_estou_ciente(text, text, text) from public, anon;
grant execute on function embraer_estou_ciente(text, text, text) to authenticated;

-- grava uma aula ouvida, um quiz ou o simulado (fica o melhor resultado)
create or replace function embraer_registrar(p_item text, p_acertos int default null, p_total int default null)
returns void language plpgsql security definer set search_path = public as $$
declare aula boolean := p_item like 'aula-%';
begin
  if auth.uid() is null then raise exception 'login necessário' using errcode = '42501'; end if;
  if p_item is null or p_item !~ '^(aula-(10|[1-9])-[1-9][0-9]?|quiz-(10|[1-9])|simulado)$' then raise exception 'item inválido'; end if;
  if not aula and (p_acertos is null or p_total is null or p_acertos < 0 or p_acertos > p_total
     or not (case when p_item = 'simulado' then p_total between 4 and 40 and p_total % 4 = 0 else p_total = 10 end)) then raise exception 'resultado inválido'; end if;
  insert into embraer_progresso as a (user_id, item, acertos, total)
  values (auth.uid(), p_item, case when aula then null else p_acertos end, case when aula then null else p_total end)
  -- guarda o melhor resultado (em porcentagem)
  on conflict (user_id, item) do update set
    acertos = case when aula or excluded.acertos * a.total >= a.acertos * excluded.total then excluded.acertos else a.acertos end,
    total   = case when aula or excluded.acertos * a.total >= a.acertos * excluded.total then excluded.total else a.total end,
    vezes = a.vezes + 1, atualizado_em = now();
end $$;
revoke all on function embraer_registrar(text, int, int) from public, anon;
grant execute on function embraer_registrar(text, int, int) to authenticated;

create or replace function embraer_convite_ver(p_token text)
returns table (nome text, usado boolean) language sql stable security definer set search_path = public as $$
  select split_part(coalesce(btrim(c.nome), ''), ' ', 1), c.usado_em is not null from embraer_convites c where c.token = p_token;
$$;
revoke all on function embraer_convite_ver(text) from public;
grant execute on function embraer_convite_ver(text) to anon, authenticated;

create or replace function embraer_convite_usar(p_token text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  perform 1 from embraer_convites where token = p_token and usado_em is null for update;
  if not found then return exists (select 1 from embraer_convites where token = p_token and usado_por = auth.uid()); end if;
  perform _embraer_usar(auth.uid(), p_token);
  return true;
end $$;
revoke all on function embraer_convite_usar(text) from public, anon;
grant execute on function embraer_convite_usar(text) to authenticated;

-- ---------------------------------------------------------------- painel do admin
create or replace function admin_embraer_resumo()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  return (select jsonb_build_object(
    'alunos', count(distinct user_id),
    'aulas', count(*) filter (where item like 'aula-%'),
    'quizzes', count(*) filter (where item like 'quiz-%'),
    'simulados', count(*) filter (where item = 'simulado'),
    'media_simulado', round(avg(acertos * 100.0 / total) filter (where item = 'simulado'))
  ) from embraer_progresso);
end $$;
revoke all on function admin_embraer_resumo() from public, anon;
grant execute on function admin_embraer_resumo() to authenticated;

create or replace function admin_embraer_buscar(p_busca text, p_exato boolean default false)
returns table (id uuid, nome text, email text, whatsapp text, no_curso boolean)
language plpgsql stable security definer set search_path = public, auth as $$
declare b text := lower(btrim(coalesce(p_busca, ''))); d text := regexp_replace(coalesce(p_busca, ''), '\D', '', 'g');
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  if length(b) < 3 then return; end if;
  return query select p.id, coalesce(p.nome, p.apelido), u.email::text, p.whatsapp, exists (select 1 from embraer_alunos a where a.user_id = p.id)
    from profiles p join auth.users u on u.id = p.id
   where case when p_exato then lower(u.email) = b or p.whatsapp = b
              else lower(coalesce(p.nome, '') || ' ' || coalesce(p.apelido, '') || ' ' || coalesce(u.email, '')) like '%' || replace(replace(b, '%', ''), '_', '\_') || '%'
                   or (length(d) >= 6 and regexp_replace(coalesce(p.whatsapp, ''), '\D', '', 'g') like '%' || d || '%') end
   order by p.nome limit 20;
end $$;
revoke all on function admin_embraer_buscar(text, boolean) from public, anon;
grant execute on function admin_embraer_buscar(text, boolean) to authenticated;

create or replace function admin_embraer_alunos()
returns table (id uuid, nome text, apelido text, email text, whatsapp text, avatar_em timestamptz, banido boolean, status text, convidado boolean,
  ciente_em timestamptz, inicio timestamptz, ultima timestamptz, itens text[], acertos int, total int, comprou boolean)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  return query
  with pr as (
    select g.user_id, array_agg(g.item) as itens, min(g.criado_em) as inicio, max(g.atualizado_em) as ultima,
           max(g.acertos) filter (where g.item = 'simulado') as acertos, max(g.total) filter (where g.item = 'simulado') as total
      from embraer_progresso g group by g.user_id
  ), ac as (select x.user_id, x.liberado_em, x.compra_id from acessos x where x.produto = 'embraer' and x.status = 'ativo'),
  quem as (select a.user_id from embraer_alunos a union select pr.user_id from pr union select ac.user_id from ac)
  select p.id, p.nome, p.apelido, u.email::text, p.whatsapp, p.avatar_em, coalesce(p.bloqueado, false), coalesce(a.status, 'ativo'), coalesce(a.convidado, false),
         a.ciente_em, least(a.criado_em, pr.inicio, ac.liberado_em), greatest(pr.ultima, a.ciente_em), coalesce(pr.itens, '{}'), pr.acertos, pr.total, ac.compra_id is not null
    from quem join profiles p on p.id = quem.user_id
    left join auth.users u on u.id = p.id left join embraer_alunos a on a.user_id = p.id left join pr on pr.user_id = p.id left join ac on ac.user_id = p.id
   order by greatest(pr.ultima, a.ciente_em, a.criado_em, ac.liberado_em) desc nulls last;
end $$;
revoke all on function admin_embraer_alunos() from public, anon;
grant execute on function admin_embraer_alunos() to authenticated;

create or replace function admin_embraer_acao(p_ids uuid[], p_acao text) returns int
language plpgsql security definer set search_path = public as $$
declare v_ids uuid[]; n int;
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  if p_acao not in ('adicionar', 'bloquear', 'desbloquear', 'resetar', 'remover') then raise exception 'ação inválida'; end if;
  if coalesce(array_length(p_ids, 1), 0) > 5000 then raise exception 'no máximo 5000 alunos por vez'; end if;
  select array_agg(id) into v_ids from profiles where id = any(p_ids);
  if v_ids is null then return 0; end if;
  if p_acao in ('resetar', 'remover') then delete from embraer_progresso where user_id = any(v_ids); end if;
  if p_acao = 'remover' then
    delete from embraer_alunos where user_id = any(v_ids);
    update acessos set status = 'revogado', encerrado_em = now(), motivo = 'removido do curso pelo administrador'
     where user_id = any(v_ids) and produto = 'embraer' and status = 'ativo';
    -- convite antigo não coloca a pessoa de volta
    update embraer_convites set usado_por = null where usado_por = any(v_ids);
  else
    insert into embraer_alunos as a (user_id, status, convidado)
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
revoke all on function admin_embraer_acao(uuid[], text) from public, anon;
grant execute on function admin_embraer_acao(uuid[], text) to authenticated;

create or replace function admin_embraer_preco(p_pago boolean, p_nome text default null, p_descricao text default null, p_preco numeric default null,
  p_desconto numeric default 0, p_dias int default 30, p_topicos text[] default '{}') returns void
language plpgsql security definer set search_path = public as $$
declare v_ativo boolean := exists (select 1 from configuracoes c where c.chave = 'embraer_publicado' and c.valor = 'true'::jsonb);
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  if p_pago then
    insert into produtos (slug, nome, descricao, preco, desconto_pix, dias_apos_conclusao, topicos, ativo, inclui, endereco, ordem)
    values ('embraer', p_nome, p_descricao, p_preco, p_desconto, p_dias, p_topicos, v_ativo, array['embraer'], '/embraer', 21)
    on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, preco = excluded.preco, desconto_pix = excluded.desconto_pix,
      dias_apos_conclusao = excluded.dias_apos_conclusao, topicos = excluded.topicos, ativo = excluded.ativo, inclui = excluded.inclui,
      endereco = excluded.endereco, excluido = false, updated_at = now();
  else
    update produtos set ativo = false, updated_at = now() where slug = 'embraer';
  end if;
  insert into configuracoes as c (chave, valor, descricao)
  values ('embraer_preco', jsonb_build_object('pago', p_pago, 'desde', now()), 'Familiarização Embraer: grátis ou pago (mude em Cursos › Familiarização Embraer)')
  on conflict (chave) do update set updated_at = now(),
    valor = jsonb_build_object('pago', p_pago, 'desde', case when p_pago and c.valor->>'pago' = 'true' then c.valor->'desde' else to_jsonb(now()) end);
end $$;
revoke all on function admin_embraer_preco(boolean, text, text, numeric, numeric, int, text[]) from public, anon;
grant execute on function admin_embraer_preco(boolean, text, text, numeric, numeric, int, text[]) to authenticated;

-- ---------------------------------------------------------------- planos: aceita os cursos de familiarização
create or replace function produtos_confere_inclui() returns trigger language plpgsql as $$
begin
  if new.inclui is null or cardinality(new.inclui) = 0
     or not (new.inclui <@ (select coalesce(array_agg(slug), '{}') || array['a320', 'embraer'] from cursos)) then
    raise exception 'O plano precisa incluir pelo menos um curso.';
  end if;
  if new.slug in ('head-hunter', 'english', 'spanish') and new.excluido then
    raise exception 'Os cursos Head Hunter, Flight Attendant English e Flight Attendant Spanish não podem ser excluídos, só desativados.';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------- certificado
-- funções usadas por todos os cursos: iguais às do 0101, com o Embraer incluído
insert into certificado_regras (curso) values ('embraer') on conflict do nothing;

create or replace function _certificado_situacao(p_user uuid, p_curso text)
returns table (ativo boolean, modo text, min_progresso int, min_nota int, progresso int, prova text, nota_prova int, concluido_em timestamptz, pode boolean, codigo text)
language plpgsql stable security definer set search_path = public as $$
declare r certificado_regras; ac acessos; tot int := 0; fez int := 0; v_sim int; dentro boolean; livre boolean; legado boolean;
begin
  select * into r from certificado_regras x where x.curso = p_curso;
  modo := coalesce(r.modo, 'progresso'); min_progresso := coalesce(r.min_progresso, 100); min_nota := coalesce(r.min_nota, 70);
  select m.ativo into ativo from certificado_modelos m where m.curso = p_curso;
  ativo := coalesce(ativo, p_curso not in ('a320', 'embraer'));
  select c.codigo into codigo from certificados c where c.user_id = p_user and c.curso = p_curso and not c.revogado;
  select * into ac from acessos a where a.user_id = p_user and a.produto = p_curso;
  concluido_em := ac.concluido_em;
  livre := coalesce((select c.valor = 'true'::jsonb from configuracoes c where c.chave = 'crew_select_aberto'), false);

  if p_curso = 'a320' then
    with ocultos as (select k::int as n from configuracoes c, jsonb_each(coalesce(c.valor->'modulos', '{}')) e(k, v) where c.chave = 'a320_ajustes' and e.v->>'oculto' = 'true'),
    itens as (
      select 'aula-' || n || '-' || x as i from generate_series(1, 10) n, generate_series(1, 5) x
       where n not in (select o.n from ocultos o) and not exists (select 1 from a320_conteudo k where k.modulo = n and k.aula = x and k.oculto)
      union all select 'aula-' || k.modulo || '-' || k.aula from a320_conteudo k where k.aula > 5 and not k.oculto and k.modulo not in (select o.n from ocultos o)
      union all select 'quiz-' || n from generate_series(1, 10) n where n not in (select o.n from ocultos o)
      union all select 'simulado')
    select count(*), count(g.item) into tot, fez from itens left join a320_progresso g on g.item = itens.i and g.user_id = p_user;
    prova := 'Simulado final';
    select floor(g.acertos * 100.0 / nullif(g.total, 0)) into nota_prova from a320_progresso g where g.user_id = p_user and g.item = 'simulado';
    dentro := (not a320_pago() or livre or ac.user_id is not null or _a320_tem(p_user))
              and not exists (select 1 from a320_alunos x where x.user_id = p_user and x.status = 'bloqueado')
              and exists (select 1 from a320_alunos x where x.user_id = p_user);
  elsif p_curso = 'embraer' then
    with ocultos as (select k::int as n from configuracoes c, jsonb_each(coalesce(c.valor->'modulos', '{}')) e(k, v) where c.chave = 'embraer_ajustes' and e.v->>'oculto' = 'true'),
    itens as (
      select 'aula-' || n || '-' || x as i from generate_series(1, 10) n, generate_series(1, 5) x
       where n not in (select o.n from ocultos o) and not exists (select 1 from embraer_conteudo k where k.modulo = n and k.aula = x and k.oculto)
      union all select 'aula-' || k.modulo || '-' || k.aula from embraer_conteudo k where k.aula > 5 and not k.oculto and k.modulo not in (select o.n from ocultos o)
      union all select 'quiz-' || n from generate_series(1, 10) n where n not in (select o.n from ocultos o)
      union all select 'simulado')
    select count(*), count(g.item) into tot, fez from itens left join embraer_progresso g on g.item = itens.i and g.user_id = p_user;
    prova := 'Simulado final';
    select floor(g.acertos * 100.0 / nullif(g.total, 0)) into nota_prova from embraer_progresso g where g.user_id = p_user and g.item = 'simulado';
    dentro := (not embraer_pago() or livre or ac.user_id is not null or _embraer_tem(p_user))
              and not exists (select 1 from embraer_alunos x where x.user_id = p_user and x.status = 'bloqueado')
              and exists (select 1 from embraer_alunos x where x.user_id = p_user);
  elsif p_curso in ('english', 'spanish') then
    with p as (select i.aula, i.nota, i.concluida from ingles_progresso i where p_curso = 'english' and i.user_id = p_user
               union all select e.aula, e.nota, e.concluida from espanhol_progresso e where p_curso = 'spanish' and e.user_id = p_user)
    select count(*), count(*) filter (where p.concluida), (array_agg(l.aula order by l.pos desc))[1], (array_agg(p.nota order by l.pos desc))[1]
      into tot, fez, prova, nota_prova from _idioma_aulas(p_curso) l left join p on p.aula = l.aula;
    dentro := ac.user_id is not null or livre;
  else
    select count(*), count(pr.aula_id) into tot, fez from aulas a join modulos m on m.id = a.modulo_id
      left join progresso pr on pr.aula_id = a.id and pr.user_id = p_user where a.curso = p_curso and a.publicado and m.publicado;
    -- prova final: o último simulado ligado a uma aula do curso
    select a.titulo, a.simulado_id into prova, v_sim from aulas a join modulos m on m.id = a.modulo_id
     where a.curso = p_curso and a.publicado and m.publicado and a.simulado_id is not null order by m.ordem desc, m.id desc, a.ordem desc, a.titulo desc limit 1;
    select max(t.nota) into nota_prova from tentativas t where t.user_id = p_user and t.simulado_id = v_sim and t.finalizada_em is not null;
    dentro := ac.user_id is not null or livre;
  end if;

  -- 100 só com tudo feito
  progresso := case when tot = 0 then 0 when fez = tot then 100 else least(99, round(fez * 100.0 / tot)) end;
  -- compra devolvida não emite; acesso encerrado pelo admin só emite se o curso já estava concluído
  if ac.status = 'revogado' and p_curso not in ('a320', 'embraer') and not livre then dentro := ac.concluido_em is not null and coalesce(ac.motivo, '') not like 'compra %'; end if;
  if ac.status = 'revogado' and p_curso = 'a320' then dentro := dentro and (not a320_pago() or livre or _a320_tem(p_user)); end if;
  if ac.status = 'revogado' and p_curso = 'embraer' then dentro := dentro and (not embraer_pago() or livre or _embraer_tem(p_user)); end if;
  dentro := dentro or exists (select 1 from profiles x where x.id = p_user and x.is_admin);
  legado := ac.concluido_em is not null and ac.concluido_em < r.desde;   -- concluiu quando valia a regra antiga
  pode := ativo and dentro and tot > 0 and (legado or case modo
    when 'jornada' then ac.concluido_em is not null
    when 'prova' then coalesce(nota_prova, -1) >= min_nota
    when 'ambos' then progresso >= min_progresso and coalesce(nota_prova, -1) >= min_nota
    else progresso >= min_progresso end);
  return next;
end $$;
revoke all on function _certificado_situacao(uuid, text) from public, anon, authenticated;

create or replace function _nota_curso(p_user uuid, p_curso text) returns numeric
language sql stable security definer set search_path = public as $$
  select round(avg(n)::numeric, 1) from (
    select t.nota::numeric as n from tentativas t where p_curso = 'head-hunter' and t.user_id = p_user and t.finalizada_em is not null and t.nota is not null
    union all
    select ip.nota::numeric from ingles_progresso ip where p_curso = 'english' and ip.user_id = p_user and ip.concluida
    union all
    select ep.nota::numeric from espanhol_progresso ep where p_curso = 'spanish' and ep.user_id = p_user and ep.concluida
    union all
    select g.acertos * 100.0 / nullif(g.total, 0) from a320_progresso g where p_curso = 'a320' and g.user_id = p_user and g.item = 'simulado'
    union all
    select g.acertos * 100.0 / nullif(g.total, 0) from embraer_progresso g where p_curso = 'embraer' and g.user_id = p_user and g.item = 'simulado'
    union all
    select t.nota::numeric from tentativas t
     where p_curso not in ('head-hunter', 'english', 'spanish', 'a320', 'embraer') and t.user_id = p_user and t.finalizada_em is not null and t.nota is not null
       and t.simulado_id in (select a.simulado_id from aulas a where a.curso = p_curso and a.simulado_id is not null)
  ) x;
$$;

create or replace function certificado_cursos_desligados() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(curso), '{}') from (
    select m.curso from certificado_modelos m where not m.ativo
    union select f from unnest(array['a320', 'embraer']) f where not exists (select 1 from certificado_modelos m where m.curso = f)) x;
$$;
revoke all on function certificado_cursos_desligados() from public;
grant execute on function certificado_cursos_desligados() to anon, authenticated;

notify pgrst, 'reload schema';
select 'curso Embraer pronto (escondido até você ativar em Admin › Cursos › Familiarização Embraer)' as status;
