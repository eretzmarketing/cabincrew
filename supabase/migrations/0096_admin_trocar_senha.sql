-- 0096: o admin define uma nova senha para o aluno (Editar perfil › Senha).
-- A senha não fica guardada em lugar nenhum além do hash do próprio Supabase Auth.
-- Pode rodar mais de uma vez.

create or replace function admin_trocar_senha(p_user uuid, p_senha text) returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  perform _exige_admin();
  if p_senha is null or length(p_senha) < 8 or length(p_senha) > 72 then
    raise exception 'A senha precisa ter de 8 a 72 caracteres' using errcode = 'P0001';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_senha, extensions.gen_salt('bf')),
         updated_at = now(),
         recovery_token = ''
   where id = p_user;
  if not found then raise exception 'Conta não encontrada' using errcode = 'P0001'; end if;
end $$;
revoke all on function admin_trocar_senha(uuid, text) from public, anon;
grant execute on function admin_trocar_senha(uuid, text) to authenticated;

notify pgrst, 'reload schema';
