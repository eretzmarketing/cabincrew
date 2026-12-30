-- Cabin Crew · 0104 · Escola só da lista
--   • o aluno não digita mais o nome da escola: ou escolhe da lista, ou fica "Minha escola não está na lista"
--   • quem está com "Minha escola não está na lista" pode escolher a escola UMA vez em Minha conta
--     (quando ela entrar na lista); nesse momento a regra automática da escola vale, como no cadastro
--   • os nomes digitados antes viram "Minha escola não está na lista" (cópia guardada em escolas_digitadas_backup)
-- Rode depois do 0103. Pode rodar mais de uma vez.

-- 1) Cópia dos nomes digitados (para consulta; nada usa esta tabela)
create table if not exists escolas_digitadas_backup (
  user_id uuid primary key,
  escola text not null,
  guardado_em timestamptz not null default now()
);
alter table escolas_digitadas_backup enable row level security;
drop policy if exists escolas_digitadas_backup_admin on escolas_digitadas_backup;
create policy escolas_digitadas_backup_admin on escolas_digitadas_backup for select using (is_admin());

insert into escolas_digitadas_backup (user_id, escola)
select p.id, p.escola from profiles p
where coalesce(btrim(p.escola), '') <> ''
  and p.escola <> 'Minha escola não está na lista'
  and not exists (select 1 from escolas e where lower(btrim(e.nome)) = lower(btrim(p.escola)))
on conflict (user_id) do nothing;

-- 2) Trava: escola preenchida não muda, exceto "Minha escola não está na lista" → escola da lista
create or replace function _profiles_trava_contato() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- admin, ou o próprio sistema (sem usuário logado: cadastro, importações, scripts) pode mudar
  if is_admin() or auth.uid() is null then return new; end if;
  if coalesce(btrim(old.whatsapp), '') <> '' and new.whatsapp is distinct from old.whatsapp then
    new.whatsapp := old.whatsapp;
  end if;
  if new.escola is distinct from old.escola then
    if coalesce(btrim(old.escola), '') <> '' and old.escola <> 'Minha escola não está na lista' then
      new.escola := old.escola;                                   -- já tem escola: só o admin troca
    elsif new.escola is not null and new.escola <> 'Minha escola não está na lista'
          and not exists (select 1 from escolas e where e.nome = new.escola) then
      new.escola := old.escola;                                   -- nome fora da lista não entra
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_trava_contato on profiles;
create trigger profiles_trava_contato before update of whatsapp, escola on profiles
  for each row execute function _profiles_trava_contato();

-- 3) Regra da escola: sair de "Minha escola não está na lista" conta como primeira escola
create or replace function _regra_escola_no_cadastro() returns trigger
language plpgsql security definer set search_path = public as $$
declare r escola_regras;
begin
  if coalesce(btrim(new.escola), '') = '' or new.escola = 'Minha escola não está na lista' then return new; end if;
  if tg_op = 'UPDATE' and coalesce(btrim(old.escola), '') <> ''
     and old.escola <> 'Minha escola não está na lista' then return new; end if;  -- trocar de escola não libera nada
  select * into r from escola_regras where lower(btrim(escola)) = lower(btrim(new.escola)) and ativa;
  if found then
    begin
      perform _liberar_pacote(new.id, r.cursos, r.curso_dias, r.plus, r.plus_dias, r.ia_video, r.ia_curriculo,
                              'Regra da escola: ' || r.escola, null);
    exception when others then
      raise warning 'regra da escola não aplicada: %', sqlerrm;  -- nunca impede o cadastro
    end;
  end if;
  return new;
end $$;

-- 4) Nomes digitados fora da lista → "Minha escola não está na lista"
update profiles p set escola = 'Minha escola não está na lista'
where coalesce(btrim(p.escola), '') <> ''
  and p.escola <> 'Minha escola não está na lista'
  and not exists (select 1 from escolas e where lower(btrim(e.nome)) = lower(btrim(p.escola)));

notify pgrst, 'reload schema';
