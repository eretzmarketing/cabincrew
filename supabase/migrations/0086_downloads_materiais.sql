-- 0086 · Downloads dos materiais grátis (/materiais)
-- Registra quem baixou cada material e permite só 1 download por pessoa (o admin pode liberar de novo).
-- Pode rodar mais de uma vez.

create table if not exists material_downloads (
  user_id    uuid not null references profiles(id) on delete cascade,
  material   text not null,
  baixado_em timestamptz not null default now(),
  primary key (user_id, material)
);
create index if not exists material_downloads_data on material_downloads (material, baixado_em desc);

alter table material_downloads enable row level security;
drop policy if exists "aluno vê os próprios downloads" on material_downloads;
create policy "aluno vê os próprios downloads" on material_downloads for select to authenticated using (user_id = auth.uid() or is_admin());
drop policy if exists "admin apaga downloads" on material_downloads;
create policy "admin apaga downloads" on material_downloads for delete to authenticated using (is_admin());
grant select, delete on material_downloads to authenticated;

-- Registra o download do aluno logado.
-- Devolve: 'novo' (primeiro download), 'repetido' (dentro de 10 minutos do primeiro: cobre download que falhou) ou 'bloqueado'.
create or replace function registrar_download(p_material text)
returns text language plpgsql security definer set search_path = public as $$
declare v_em timestamptz;
begin
  if auth.uid() is null then raise exception 'login necessário' using errcode = '42501'; end if;
  if p_material !~ '^[a-z0-9-]{1,80}$' then raise exception 'material inválido'; end if;
  insert into material_downloads (user_id, material) values (auth.uid(), p_material)
  on conflict (user_id, material) do nothing;
  if found then return 'novo'; end if;
  select baixado_em into v_em from material_downloads where user_id = auth.uid() and material = p_material;
  if v_em > now() - interval '10 minutes' then return 'repetido'; end if;
  return 'bloqueado';
end $$;
revoke all on function registrar_download(text) from public;
grant execute on function registrar_download(text) to authenticated;

notify pgrst, 'reload schema';
select 'downloads de materiais prontos' as status;
