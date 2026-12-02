-- 0087 · Foto de perfil obrigatória para comentar questões e para aparecer no ranking
-- (fazer simulados continua livre, sem foto). Pode rodar mais de uma vez.

-- Comentar: sem foto, o site pede a foto antes ('foto').
create or replace function comentar_questao(p_questao uuid, p_pai bigint, p_texto text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_pai bigint := p_pai; v_texto text := left(trim(coalesce(p_texto, '')), 2000);
begin
  if auth.uid() is null then raise exception 'Entre na sua conta para continuar.'; end if;
  if esta_bloqueado() then raise exception 'Conta bloqueada.'; end if;
  if not is_admin() and (select avatar_em from profiles where id = auth.uid()) is null then raise exception 'foto'; end if;
  if not tem_plus() then raise exception 'plus'; end if;
  if not viu_gabarito(p_questao) then raise exception 'Responda a questão antes de comentar.'; end if;
  if v_texto = '' then raise exception 'Escreva o seu comentário.'; end if;
  if (select count(*) from questao_comentarios where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Muitos comentários em pouco tempo. Espere um pouco e tente de novo.';
  end if;
  if v_pai is not null then
    -- respostas ficam sempre no primeiro nível (resposta de resposta vai para o comentário principal)
    select coalesce(c.pai_id, c.id) into v_pai from questao_comentarios c where c.id = p_pai and c.questao_id = p_questao;
    if v_pai is null then raise exception 'Comentário não encontrado.'; end if;
  end if;
  insert into questao_comentarios (questao_id, user_id, pai_id, texto) values (p_questao, auth.uid(), v_pai, v_texto)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function comentar_questao(uuid, bigint, text) from public, anon;
grant execute on function comentar_questao(uuid, bigint, text) to authenticated;

-- Ranking: quem está sem foto não aparece para os outros (ele mesmo continua vendo a própria posição).
create or replace function ranking_semana(p_semanas_atras integer default 0)
returns table (posicao integer, apelido text, pontos integer, eu boolean)
language sql stable security definer set search_path = public as $$
  with semana as (
    select date_trunc('week', now() at time zone 'America/Sao_Paulo')
           - make_interval(weeks => greatest(0, least(coalesce(p_semanas_atras, 0), 1))) as ini
  ), pts as (
    select ps.* from semana,
      pontos_periodo(semana.ini at time zone 'America/Sao_Paulo', (semana.ini + interval '7 days') at time zone 'America/Sao_Paulo') ps
  ), r as (
    select p.id, p.apelido, pts.pontos, rank() over (order by pts.pontos desc) as pos
      from pts join profiles p on p.id = pts.user_id
     where pts.pontos > 0 and not p.is_admin and not coalesce(p.bloqueado, false)
       and (not p.ranking_oculto or p.id = auth.uid())
       and (p.avatar_em is not null or p.id = auth.uid())  -- só aparece para os outros quem tem foto
  )
  select r.pos::int, r.apelido, r.pontos, r.id = auth.uid()
    from r where r.pos <= 20 or r.id = auth.uid()
   order by r.pos, r.apelido;
$$;
revoke all on function ranking_semana(integer) from public, anon;
grant execute on function ranking_semana(integer) to authenticated;

notify pgrst, 'reload schema';
select 'foto obrigatória para comentar e no ranking' as status;
