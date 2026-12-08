-- Cabin Crew · 0095 · WhatsApp e escola: só o admin troca
--   • o aluno continua trocando a foto e o nome em Minha conta
--   • WhatsApp e escola ficam travados depois de preenchidos (conta antiga sem esses dados ainda pode completar uma vez)
--   • admin troca tudo pela ficha do aluno (Usuários › Editar)
-- Rode depois do 0094. Pode rodar mais de uma vez.

create or replace function _profiles_trava_contato() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- admin, ou o próprio sistema (sem usuário logado: cadastro, importações, scripts) pode mudar
  if is_admin() or auth.uid() is null then return new; end if;
  if coalesce(btrim(old.whatsapp), '') <> '' and new.whatsapp is distinct from old.whatsapp then
    new.whatsapp := old.whatsapp;
  end if;
  if coalesce(btrim(old.escola), '') <> '' and new.escola is distinct from old.escola then
    new.escola := old.escola;
  end if;
  return new;
end $$;

drop trigger if exists profiles_trava_contato on profiles;
create trigger profiles_trava_contato before update of whatsapp, escola on profiles
  for each row execute function _profiles_trava_contato();
