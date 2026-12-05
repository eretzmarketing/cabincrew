-- Cabin Crew · 0092 · Quem foi banido não cria conta nova com o mesmo WhatsApp
--   • compara o WhatsApp de forma tolerante (com ou sem o 9 do celular, com ou sem +55)
--   • o cadastro confere antes (mensagem amigável) e o banco garante (trigger em profiles)
--   • o admin pode tudo (ex.: corrigir o número de alguém na ficha)
-- Rode depois do 0091. Pode rodar mais de uma vez.

-- "Chave" do número: Brasil = 55 + DDD + últimos 8 dígitos (ignora o 9 extra); outros países = só os dígitos
create or replace function _zap_chave(p text) returns text
language sql immutable as $$
  select case
    when p is null then null
    when d ~ '^55[0-9]{10,11}$' then '55' || substr(d, 3, 2) || right(d, 8)
    when d ~ '^[0-9]{10,11}$' then '55' || left(d, 2) || right(d, 8)   -- DDD + número, sem o 55
    when length(d) < 8 then null
    else d
  end
  from (select regexp_replace(p, '\D', '', 'g') as d) x
$$;

create index if not exists profiles_zap_chave_bloqueado on profiles (_zap_chave(whatsapp)) where bloqueado;

-- true se o número pertence a uma conta banida (diferente de p_ignorar)
create or replace function whatsapp_banido(p_whatsapp text, p_ignorar uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(_zap_chave(p_whatsapp) is not null and exists (
    select 1 from profiles
    where bloqueado and _zap_chave(whatsapp) = _zap_chave(p_whatsapp)
      and (p_ignorar is null or id <> p_ignorar)
  ), false)
$$;
revoke all on function whatsapp_banido(text, uuid) from public;
grant execute on function whatsapp_banido(text, uuid) to anon, authenticated;

-- Garantia no banco: conta nova (ou troca de número) com o WhatsApp de uma conta banida é recusada
create or replace function _profiles_barra_banido() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.whatsapp is null or is_admin() then return new; end if;
  if tg_op = 'UPDATE' and new.whatsapp is not distinct from old.whatsapp then return new; end if;
  if whatsapp_banido(new.whatsapp, new.id) then
    raise exception 'cadastro_bloqueado' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists profiles_barra_banido on profiles;
create trigger profiles_barra_banido before insert or update of whatsapp on profiles
  for each row execute function _profiles_barra_banido();
