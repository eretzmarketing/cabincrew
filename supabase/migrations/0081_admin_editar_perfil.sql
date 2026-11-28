-- Cabin Crew · 0081 · Admin edita o perfil do aluno (dados, e-mail de acesso e foto)
-- Pode rodar mais de uma vez.

-- Foto: o admin pode enviar/trocar/apagar a foto de qualquer aluno
drop policy if exists "avatar: admin envia" on storage.objects;
create policy "avatar: admin envia" on storage.objects for insert to authenticated with check (bucket_id = 'avatares' and is_admin());
drop policy if exists "avatar: admin troca" on storage.objects;
create policy "avatar: admin troca" on storage.objects for update to authenticated using (bucket_id = 'avatares' and is_admin());
drop policy if exists "avatar: admin apaga" on storage.objects;
create policy "avatar: admin apaga" on storage.objects for delete to authenticated using (bucket_id = 'avatares' and is_admin());
drop policy if exists "avatar: admin ve" on storage.objects;
create policy "avatar: admin ve" on storage.objects for select to authenticated using (bucket_id = 'avatares' and is_admin());

-- Marca (ou tira) a foto no perfil do aluno
create or replace function admin_confirmar_avatar(p_user uuid, p_tem boolean default true) returns timestamptz
language plpgsql security definer set search_path = public, storage as $$
declare v timestamptz;
begin
  perform _exige_admin();
  if p_tem and not exists (select 1 from storage.objects where bucket_id = 'avatares' and name = p_user::text || '/avatar.webp') then
    raise exception 'Foto não encontrada' using errcode = 'P0001';
  end if;
  update profiles set avatar_em = case when p_tem then now() else null end where id = p_user returning avatar_em into v;
  return v;
end $$;
revoke all on function admin_confirmar_avatar(uuid, boolean) from public, anon;
grant execute on function admin_confirmar_avatar(uuid, boolean) to authenticated;

-- Troca o e-mail de acesso (login) do aluno. O novo e-mail já vale na hora, sem confirmação.
create or replace function admin_trocar_email(p_user uuid, p_email text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_email text := lower(btrim(p_email));
begin
  perform _exige_admin();
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 200 then raise exception 'E-mail inválido' using errcode = 'P0001'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email and id <> p_user) then
    raise exception 'Esse e-mail já é usado por outra conta' using errcode = 'P0001';
  end if;
  update auth.users set email = v_email where id = p_user;
  if not found then raise exception 'Conta não encontrada' using errcode = 'P0001'; end if;
  begin
    execute 'update auth.users set updated_at = now(), email_confirmed_at = coalesce(email_confirmed_at, now()), email_change = '''', email_change_token_new = '''', email_change_token_current = '''' where id = $1' using p_user;
  exception when undefined_column then null;
  end;
  if to_regclass('auth.identities') is not null then
    execute $q$update auth.identities set identity_data = jsonb_set(coalesce(identity_data, '{}'::jsonb), '{email}', to_jsonb($2::text)), updated_at = now()
               where user_id = $1 and provider = 'email'$q$ using p_user, v_email;
  end if;
end $$;
revoke all on function admin_trocar_email(uuid, text) from public, anon;
grant execute on function admin_trocar_email(uuid, text) to authenticated;

notify pgrst, 'reload schema';
