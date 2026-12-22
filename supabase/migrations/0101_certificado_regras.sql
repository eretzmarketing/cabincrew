-- 0101 · Certificado em todos os cursos: ligar/desligar e o que o aluno precisa para receber
--   • certificado_regras: por curso, porcentagem concluída, nota mínima na prova final ou os dois
--   • o banco confere a regra na hora de emitir (antes bastava o curso estar marcado como concluído)
--   • Familiarização A320 passa a ter certificado (começa desligado)
-- Quem já emitiu continua com o certificado. Quem já tinha concluído antes da mudança da regra também pode emitir.
-- Rode depois do 0100. Pode rodar mais de uma vez.

create table if not exists certificado_regras (
  curso         text primary key check (curso ~ '^[a-z0-9-]{3,50}$'),
  modo          text not null default 'progresso' check (modo in ('jornada', 'progresso', 'prova', 'ambos')),
  min_progresso int not null default 100 check (min_progresso between 1 and 100),
  min_nota      int not null default 70 check (min_nota between 1 and 100),
  aulas_base    jsonb,                              -- só cursos de idioma: módulos e aulas que vêm no código, em ordem
  desde         timestamptz not null default now()  -- quando a regra atual começou a valer
);
alter table certificado_regras enable row level security;
drop policy if exists "certificado_regras: admin" on certificado_regras;
create policy "certificado_regras: admin" on certificado_regras for all to authenticated using (is_admin()) with check (is_admin());
grant select, insert, update on certificado_regras to authenticated;

insert into certificado_regras (curso, modo) values ('head-hunter', 'jornada') on conflict do nothing;
insert into certificado_regras (curso, aulas_base) values
  ('english', '[{"m":1,"a":[1,2,3,4,5,6]},{"m":2,"a":[1,2,3,4]},{"m":3,"a":[1,2,3,4]},{"m":4,"a":[1,2,3,4]},{"m":5,"a":[1,2,3]},{"m":6,"a":[1,2,3,4]},{"m":7,"a":[1,2,3,4]},{"m":8,"a":[1,2,3,4]},{"m":9,"a":[1,2,3,4]},{"m":10,"a":[1,2,3,4]},{"m":11,"a":[1,2,3]}]'),
  ('spanish', '[{"m":1,"a":[1,2,3]},{"m":2,"a":[1,2,3]},{"m":3,"a":[1,2,3]},{"m":4,"a":[1,2,3]},{"m":5,"a":[1,2,3]},{"m":6,"a":[1,2,3]},{"m":7,"a":[1,2,3]},{"m":8,"a":[1,2,3]}]')
on conflict (curso) do update set aulas_base = excluded.aulas_base;
insert into certificado_regras (curso) values ('a320') on conflict do nothing;
insert into certificado_regras (curso) select slug from cursos on conflict do nothing;

-- aulas visíveis dos cursos de idioma (código + mudanças do admin), em ordem
create or replace function _idioma_aulas(p_curso text) returns table (aula text, pos bigint)
language sql stable security definer set search_path = public as $$
  with b as (select m.o as mp, (m.x->>'m')::int as mo, a.o as ap, a.x::int as au
               from certificado_regras r, jsonb_array_elements(r.aulas_base) with ordinality m(x, o), jsonb_array_elements_text(m.x->'a') with ordinality a(x, o)
              where r.curso = p_curso),
  c as (select * from idioma_conteudo i where i.curso = p_curso),
  t as (select mo, au, (ap - 1) * 10 as ord from b
        union select c.modulo, c.aula, (900 + c.aula) * 10 from c where c.aula > 0 and c.novo and not exists (select 1 from b where b.mo = c.modulo and b.au = c.aula)),
  mods as (select distinct mo, (mp - 1) * 10 as ord from b
           union select c.modulo, (900 + c.modulo) * 10 from c where c.aula = 0 and c.novo and not exists (select 1 from b where b.mo = c.modulo))
  select t.mo || '.' || t.au, row_number() over (order by coalesce(cm.ordem, m.ord), t.mo, coalesce(ca.ordem, t.ord), t.au)
    from t join mods m on m.mo = t.mo
    left join c cm on cm.modulo = t.mo and cm.aula = 0 left join c ca on ca.modulo = t.mo and ca.aula = t.au
   where not coalesce(cm.oculto or cm.excluido, false) and not coalesce(ca.oculto or ca.excluido, false);
$$;
revoke all on function _idioma_aulas(text) from public, anon, authenticated;

-- Situação de um aluno: o que a regra pede, onde ele está e se já pode emitir
create or replace function _certificado_situacao(p_user uuid, p_curso text)
returns table (ativo boolean, modo text, min_progresso int, min_nota int, progresso int, prova text, nota_prova int, concluido_em timestamptz, pode boolean, codigo text)
language plpgsql stable security definer set search_path = public as $$
declare r certificado_regras; ac acessos; tot int := 0; fez int := 0; v_sim int; dentro boolean; livre boolean; legado boolean;
begin
  select * into r from certificado_regras x where x.curso = p_curso;
  modo := coalesce(r.modo, 'progresso'); min_progresso := coalesce(r.min_progresso, 100); min_nota := coalesce(r.min_nota, 70);
  select m.ativo into ativo from certificado_modelos m where m.curso = p_curso;
  ativo := coalesce(ativo, p_curso <> 'a320');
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
  if ac.status = 'revogado' and p_curso <> 'a320' and not livre then dentro := ac.concluido_em is not null and coalesce(ac.motivo, '') not like 'compra %'; end if;
  if ac.status = 'revogado' and p_curso = 'a320' then dentro := dentro and (not a320_pago() or livre or _a320_tem(p_user)); end if;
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

create or replace function certificado_situacao(p_curso text)
returns table (ativo boolean, modo text, min_progresso int, min_nota int, progresso int, prova text, nota_prova int, concluido_em timestamptz, pode boolean, codigo text)
language sql stable security definer set search_path = public as $$
  select s.* from _certificado_situacao(auth.uid(), p_curso) s where auth.uid() is not null;
$$;
revoke all on function certificado_situacao(text) from public, anon;
grant execute on function certificado_situacao(text) to authenticated;

create or replace function certificado_emitir(p_curso text) returns text
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  if esta_bloqueado() then raise exception 'Conta bloqueada.'; end if;
  select * into s from _certificado_situacao(auth.uid(), p_curso);
  if s.codigo is not null then return s.codigo; end if;
  if not s.ativo then raise exception 'O certificado deste curso ainda não está disponível.'; end if;
  if not coalesce(s.pode, false) then raise exception 'Conclua o que o curso pede para emitir o certificado.'; end if;
  return _emitir_certificado(auth.uid(), p_curso, coalesce(s.concluido_em, now()), 'aluno');
end $$;
revoke all on function certificado_emitir(text) from public, anon;
grant execute on function certificado_emitir(text) to authenticated;

-- nota do certificado: média dos simulados ou quizzes; no A320, o simulado final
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
    select t.nota::numeric from tentativas t
     where p_curso not in ('head-hunter', 'english', 'spanish', 'a320') and t.user_id = p_user and t.finalizada_em is not null and t.nota is not null
       and t.simulado_id in (select a.simulado_id from aulas a where a.curso = p_curso and a.simulado_id is not null)
  ) x;
$$;

-- Cursos com certificado ligado (selo na página Cursos)
create or replace function certificado_cursos_desligados() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(curso), '{}') from (
    select m.curso from certificado_modelos m where not m.ativo
    union select 'a320' where not exists (select 1 from certificado_modelos m where m.curso = 'a320')) x;
$$;
revoke all on function certificado_cursos_desligados() from public;
grant execute on function certificado_cursos_desligados() to anon, authenticated;

notify pgrst, 'reload schema';
select 'certificados com regra prontos' as status;
