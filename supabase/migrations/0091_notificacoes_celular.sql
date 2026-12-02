-- 0091 · Notificações no celular (Web Push)
-- Cada aparelho em que o aluno tocou em "Ativar notificações" vira uma inscrição.
-- Pode rodar mais de uma vez.

create table if not exists push_inscricoes (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references profiles(id) on delete cascade,
  endpoint    text not null unique check (char_length(endpoint) <= 1000),
  p256dh      text not null check (char_length(p256dh) <= 300),
  auth        text not null check (char_length(auth) <= 100),
  aparelho    text check (char_length(aparelho) <= 300),
  created_at  timestamptz not null default now(),
  ultimo_envio timestamptz
);
create index if not exists push_inscricoes_user on push_inscricoes (user_id);

alter table push_inscricoes enable row level security;
drop policy if exists "push: o próprio aluno" on push_inscricoes;
create policy "push: o próprio aluno" on push_inscricoes for all to authenticated
  using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid() or is_admin());
grant select, insert, update, delete on push_inscricoes to authenticated;

notify pgrst, 'reload schema';
select 'notificações no celular prontas' as status;
