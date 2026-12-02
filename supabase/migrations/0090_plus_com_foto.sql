-- 0090 · Questões Plus (comentários e favoritas) liberado para quem tem foto de perfil, em vez de cobrar.
-- Chave foto_plus (Configurações › Geral): ligada = para usar o Plus precisa de foto de perfil.
-- A cobrança (plus_cobrar) continua existindo e pode ser usada junto, se um dia quiser.
-- Pode rodar mais de uma vez. Depende do 0088 (config_ligada).

insert into configuracoes (chave, valor, descricao) values
  ('foto_plus', 'true'::jsonb, 'Questões Plus: exigir foto de perfil para usar (comentários e favoritas)')
on conflict (chave) do nothing;

-- quem precisa colocar foto para usar o Plus
create or replace function plus_falta_foto(p_user uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select p_user is not null
     and config_ligada('foto_plus', true)
     and not coalesce((select is_admin from profiles where id = p_user), false)
     and (select avatar_em from profiles where id = p_user) is null;
$$;
revoke all on function plus_falta_foto(uuid) from public, anon;
grant execute on function plus_falta_foto(uuid) to authenticated;

create or replace function tem_plus(p_user uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select p_user is not null and (
    exists (select 1 from profiles where id = p_user and is_admin)
    or (
      not plus_falta_foto(p_user)
      and (
        coalesce((select valor = 'true'::jsonb from configuracoes where chave = 'plus_cobrar'), false) = false
        or exists (select 1 from plus_assinantes s where s.user_id = p_user and (s.ate is null or s.ate > now()))
      )
    )
  );
$$;
revoke all on function tem_plus(uuid) from public, anon;
grant execute on function tem_plus(uuid) to authenticated;

create or replace function plus_status() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'cobrar', coalesce((select valor = 'true'::jsonb from configuracoes where chave = 'plus_cobrar'), false),
    'preco', coalesce((select (valor #>> '{}')::numeric from configuracoes where chave = 'plus_preco'), 29.90),
    'tem', tem_plus(auth.uid()),
    'ate', (select ate from plus_assinantes where user_id = auth.uid()),
    'sem_foto', plus_falta_foto(auth.uid())
  );
$$;
revoke all on function plus_status() from public, anon;
grant execute on function plus_status() to authenticated;

notify pgrst, 'reload schema';
select 'Questões Plus: liberado com foto de perfil' as status;
