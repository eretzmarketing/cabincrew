-- 0097 · Curso grátis "Familiarização A320" (/a320)
--   • a320_progresso: aulas ouvidas, quizzes e simulado final de cada aluno
--   • chaves: a320_publicado (começa DESLIGADA: só o admin vê) e foto_a320 (exigir foto de perfil, ligada)
-- Rode depois do 0096. Pode rodar mais de uma vez.

create table if not exists a320_progresso (
  user_id       uuid not null references profiles(id) on delete cascade,
  item          text not null check (item ~ '^(aula-(10|[1-9])-[1-5]|quiz-(10|[1-9])|simulado)$'),
  acertos       int check (acertos between 0 and 100),
  total         int check (total between 1 and 100),
  vezes         int not null default 1,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, item)
);

alter table a320_progresso enable row level security;
drop policy if exists "a320: aluno vê o próprio progresso" on a320_progresso;
create policy "a320: aluno vê o próprio progresso" on a320_progresso for select to authenticated using (user_id = auth.uid() or is_admin());
grant select on a320_progresso to authenticated;

-- Grava uma aula ouvida, um quiz ou o simulado. Guarda sempre o melhor resultado.
create or replace function a320_registrar(p_item text, p_acertos int default null, p_total int default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'login necessário' using errcode = '42501'; end if;
  if p_item !~ '^(aula-(10|[1-9])-[1-5]|quiz-(10|[1-9])|simulado)$' then raise exception 'item inválido'; end if;
  if p_item !~ '^aula-' and (p_acertos is null or p_total is null or p_acertos < 0 or p_acertos > p_total
     or p_total <> case when p_item = 'simulado' then 40 else 10 end) then raise exception 'resultado inválido'; end if;
  insert into a320_progresso as a (user_id, item, acertos, total)
  values (auth.uid(), p_item, case when p_item like 'aula-%' then null else p_acertos end, case when p_item like 'aula-%' then null else p_total end)
  on conflict (user_id, item) do update
    set acertos = greatest(a.acertos, excluded.acertos), total = excluded.total, vezes = a.vezes + 1, atualizado_em = now();
end $$;
revoke all on function a320_registrar(text, int, int) from public, anon;
grant execute on function a320_registrar(text, int, int) to authenticated;

-- Números para o painel (Admin › Cursos › Familiarização A320)
create or replace function admin_a320_resumo()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'somente admin' using errcode = '42501'; end if;
  return (select jsonb_build_object(
    'alunos', count(distinct user_id),
    'aulas', count(*) filter (where item like 'aula-%'),
    'quizzes', count(*) filter (where item like 'quiz-%'),
    'simulados', count(*) filter (where item = 'simulado'),
    'media_simulado', round(avg(acertos * 100.0 / total) filter (where item = 'simulado'))
  ) from a320_progresso);
end $$;
revoke all on function admin_a320_resumo() from public, anon;
grant execute on function admin_a320_resumo() to authenticated;

insert into configuracoes (chave, valor, descricao) values
  ('a320_publicado', 'false'::jsonb, 'Familiarização A320: curso visível para os alunos'),
  ('foto_a320', 'true'::jsonb, 'Familiarização A320: exigir foto de perfil')
on conflict (chave) do nothing;

notify pgrst, 'reload schema';
select 'curso A320 pronto (escondido até você ligar em Admin › Cursos › Familiarização A320)' as status;
