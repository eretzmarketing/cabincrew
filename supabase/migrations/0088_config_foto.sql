-- 0088 · Foto de perfil: chaves em Configurações › Geral
--   foto_comentar           exigir foto para comentar questões (padrão: ligado)
--   foto_ranking            exigir foto para aparecer no ranking (padrão: ligado)
--   foto_simulado_a_partir  exigir foto nos Simulados ANAC a partir do N-ésimo simulado (0 = nunca)
-- Pode rodar mais de uma vez.

insert into configuracoes (chave, valor, descricao) values
  ('foto_comentar', 'true'::jsonb, 'Exigir foto de perfil para comentar questões'),
  ('foto_ranking', 'true'::jsonb, 'Exigir foto de perfil para aparecer no ranking'),
  ('foto_simulado_a_partir', '0'::jsonb, 'Exigir foto nos Simulados ANAC a partir deste simulado (0 = nunca)')
on conflict (chave) do nothing;

create or replace function config_ligada(p_chave text, p_padrao boolean)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select valor = 'true'::jsonb from configuracoes where chave = p_chave), p_padrao);
$$;
grant execute on function config_ligada(text, boolean) to authenticated;

-- Comentar: respeita a chave foto_comentar
create or replace function comentar_questao(p_questao uuid, p_pai bigint, p_texto text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_pai bigint := p_pai; v_texto text := left(trim(coalesce(p_texto, '')), 2000);
begin
  if auth.uid() is null then raise exception 'Entre na sua conta para continuar.'; end if;
  if esta_bloqueado() then raise exception 'Conta bloqueada.'; end if;
  if not is_admin() and config_ligada('foto_comentar', true) and (select avatar_em from profiles where id = auth.uid()) is null then raise exception 'foto'; end if;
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

-- Ranking: respeita a chave foto_ranking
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
       and (p.avatar_em is not null or p.id = auth.uid() or not config_ligada('foto_ranking', true))  -- só aparece para os outros quem tem foto
  )
  select r.pos::int, r.apelido, r.pontos, r.id = auth.uid()
    from r where r.pos <= 20 or r.id = auth.uid()
   order by r.pos, r.apelido;
$$;
revoke all on function ranking_semana(integer) from public, anon;
grant execute on function ranking_semana(integer) to authenticated;

notify pgrst, 'reload schema';
select chave, valor from configuracoes where chave like 'foto_%' order by chave;
