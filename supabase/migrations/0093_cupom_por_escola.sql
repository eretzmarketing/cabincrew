-- Cabin Crew · 0093 · Cupom exclusivo de uma escola
--   • cupons.escola: se preenchida, só vale para quem tem essa escola no perfil (sem diferença de maiúsculas/espaços)
--   • aluno de outra escola vê: "Este cupom é exclusivo para alunos da <escola>..."
--   • no checkout o aluno confirma "Sou aluno(a) da <escola>"; a confirmação fica guardada em aceites (contexto 'cupom_escola')
-- Rode depois do 0092. Pode rodar mais de uma vez.

alter table cupons add column if not exists escola text;

-- aceites: novo contexto para a confirmação do aluno
do $$
declare r record;
begin
  for r in select conname from pg_constraint
            where conrelid = 'public.aceites'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%contexto%'
  loop
    execute format('alter table aceites drop constraint %I', r.conname);
  end loop;
end $$;
alter table aceites add constraint aceites_contexto_check check (contexto in ('cadastro', 'checkout', 'cupom_escola'));

-- mesma função de antes + a regra da escola (vale para cursos, cupom de 100% e apostilas)
create or replace function cupom_validar(p_codigo text, p_produto text)
returns table (ok boolean, motivo text, codigo text, tipo text, valor numeric)
language plpgsql stable security definer set search_path = public as $$
declare c cupons; v_usos int; v_loja boolean := p_produto like 'loja:%';
begin
  select * into c from cupons where cupons.codigo = upper(trim(coalesce(p_codigo, '')));
  if not found or not c.ativo then return query select false, 'Cupom inválido.', null::text, null::text, null::numeric; return; end if;
  if c.inicio is not null and now() < c.inicio then return query select false, 'Este cupom ainda não está valendo.', null::text, null::text, null::numeric; return; end if;
  if c.fim is not null and now() > c.fim then return query select false, 'Este cupom expirou.', null::text, null::text, null::numeric; return; end if;
  if v_loja then
    if not (coalesce(c.produtos, '{}') && array[p_produto, 'loja:*']) then
      return query select false, 'Este cupom não vale para esta apostila.', null::text, null::text, null::numeric; return;
    end if;
  elsif c.produtos is not null and cardinality(c.produtos) > 0 and not (p_produto = any (c.produtos)) then
    return query select false, 'Este cupom não vale para este plano.', null::text, null::text, null::numeric; return;
  end if;
  -- cupom de escola: só para quem é dessa escola no cadastro
  if coalesce(btrim(c.escola), '') <> '' then
    if auth.uid() is null then
      return query select false, 'Entre na sua conta para usar este cupom.', null::text, null::text, null::numeric; return;
    end if;
    if not exists (select 1 from profiles p where p.id = auth.uid() and lower(btrim(coalesce(p.escola, ''))) = lower(btrim(c.escola))) then
      return query select false, 'Este cupom é exclusivo para alunos da ' || btrim(c.escola) || '. Pelo seu cadastro, você não é aluno(a) dessa instituição.',
        null::text, null::text, null::numeric; return;
    end if;
  end if;
  if c.limite_usos is not null then
    select count(*) into v_usos from compras cp where cp.cupom = c.codigo and cp.status = 'aprovada';
    if v_usos >= c.limite_usos then return query select false, 'Os usos deste cupom se esgotaram.', null::text, null::text, null::numeric; return; end if;
  end if;
  return query select true, null::text, c.codigo, c.tipo, c.valor;
end $$;
revoke all on function cupom_validar(text, text) from public;
grant execute on function cupom_validar(text, text) to anon, authenticated;

-- escola do cupom (para o checkout pedir a confirmação "Sou aluno(a) da …")
create or replace function cupom_escola(p_codigo text) returns text
language sql stable security definer set search_path = public as $$
  select nullif(btrim(escola), '') from cupons where codigo = upper(trim(coalesce(p_codigo, ''))) and ativo
$$;
revoke all on function cupom_escola(text) from public;
grant execute on function cupom_escola(text) to anon, authenticated;

notify pgrst, 'reload schema';
