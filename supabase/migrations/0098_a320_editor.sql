-- 0098 · Familiarização A320 editável no admin (mesmo painel dos outros cursos)
--   • a320_conteudo: título e situação das aulas, aulas novas criadas no admin e perguntas alteradas do quiz
--   • progresso passa a aceitar aulas novas; o simulado final acompanha os módulos visíveis
-- Rode depois do 0097. Pode rodar mais de uma vez.

-- aula 0 = quiz do módulo; 1 a 5 = aulas originais (só o que mudou); 6 em diante = aulas criadas no admin
create table if not exists a320_conteudo (
  modulo        int not null check (modulo between 1 and 10),
  aula          int not null check (aula between 0 and 99),
  dados         jsonb not null default '{}'::jsonb,
  oculto        boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (modulo, aula)
);
alter table a320_conteudo enable row level security;
drop policy if exists "a320_conteudo: logado lê publicado" on a320_conteudo;
create policy "a320_conteudo: logado lê publicado" on a320_conteudo for select to authenticated
  using (is_admin() or (not oculto and exists (select 1 from configuracoes c where c.chave = 'a320_publicado' and c.valor = 'true'::jsonb)));
drop policy if exists "a320_conteudo: admin altera" on a320_conteudo;
create policy "a320_conteudo: admin altera" on a320_conteudo for all to authenticated using (is_admin()) with check (is_admin());
grant select, insert, update, delete on a320_conteudo to authenticated;

-- lista de aulas (só título e situação), também para visitantes quando o curso está ativo
create or replace function a320_indice()
returns table (modulo int, aula int, titulo text, oculto boolean) language sql stable security definer set search_path = public as $$
  select c.modulo, c.aula, c.dados->>'titulo', c.oculto from a320_conteudo c
  where c.aula > 0 and (is_admin() or exists (select 1 from configuracoes x where x.chave = 'a320_publicado' and x.valor = 'true'::jsonb))
  order by c.modulo, c.aula;
$$;
revoke all on function a320_indice() from public;
grant execute on function a320_indice() to anon, authenticated;

-- progresso: aulas novas (6 a 99)
do $$ declare r record; begin
  for r in select conname from pg_constraint where conrelid = 'a320_progresso'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%item%' loop
    execute format('alter table a320_progresso drop constraint %I', r.conname);
  end loop;
end $$;
alter table a320_progresso add constraint a320_progresso_item_check check (item ~ '^(aula-(10|[1-9])-[1-9][0-9]?|quiz-(10|[1-9])|simulado)$');
drop policy if exists "a320: admin apaga progresso" on a320_progresso;
create policy "a320: admin apaga progresso" on a320_progresso for delete to authenticated using (is_admin());
grant delete on a320_progresso to authenticated;

create or replace function a320_registrar(p_item text, p_acertos int default null, p_total int default null)
returns void language plpgsql security definer set search_path = public as $$
declare aula boolean := p_item like 'aula-%';
begin
  if auth.uid() is null then raise exception 'login necessário' using errcode = '42501'; end if;
  if p_item is null or p_item !~ '^(aula-(10|[1-9])-[1-9][0-9]?|quiz-(10|[1-9])|simulado)$' then raise exception 'item inválido'; end if;
  if not aula and (p_acertos is null or p_total is null or p_acertos < 0 or p_acertos > p_total
     or not (case when p_item = 'simulado' then p_total between 4 and 40 and p_total % 4 = 0 else p_total = 10 end)) then raise exception 'resultado inválido'; end if;
  insert into a320_progresso as a (user_id, item, acertos, total)
  values (auth.uid(), p_item, case when aula then null else p_acertos end, case when aula then null else p_total end)
  -- guarda o melhor resultado (em porcentagem)
  on conflict (user_id, item) do update set
    acertos = case when aula or excluded.acertos * a.total >= a.acertos * excluded.total then excluded.acertos else a.acertos end,
    total   = case when aula or excluded.acertos * a.total >= a.acertos * excluded.total then excluded.total else a.total end,
    vezes = a.vezes + 1, atualizado_em = now();
end $$;
revoke all on function a320_registrar(text, int, int) from public, anon;
grant execute on function a320_registrar(text, int, int) to authenticated;

notify pgrst, 'reload schema';
select 'editor do A320 pronto' as status;
