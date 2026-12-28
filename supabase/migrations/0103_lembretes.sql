-- 0103: Lembretes automáticos para quem parou de estudar (WhatsApp/SMS + notificação no celular + sininho).
-- Regras em configuracoes, chave 'lembretes' (Admin › Lembretes). Começa DESLIGADO.
-- O envio é feito pelo servidor do site (agendamento de hora em hora), com a chave do site (_confere_chave).
-- Pode rodar mais de uma vez.

-- O aluno pode desligar os lembretes em Minha conta › Notificações
alter table profiles add column if not exists lembretes_off boolean not null default false;

create or replace function meus_lembretes(p_ligado boolean) returns void
language sql security definer set search_path = public as $$
  update profiles set lembretes_off = not coalesce(p_ligado, true) where id = auth.uid();
$$;
revoke all on function meus_lembretes(boolean) from public, anon;
grant execute on function meus_lembretes(boolean) to authenticated;

-- Regras (padrão desligado)
insert into configuracoes (chave, valor, descricao)
values ('lembretes', '{"ligado": false, "cursos": true, "dias_cursos": 5, "anac": true, "dias_anac": 7, "intervalo": 7, "maximo": 3, "whatsapp": true, "push": true, "por_rodada": 25}'::jsonb,
        'Lembretes automáticos para quem parou de estudar')
on conflict (chave) do nothing;

-- Textos (editáveis em Admin › WhatsApp › Avisos). Variáveis: {nome} {situacao} {dica} {curso} {dias} {link} {sair}
insert into whatsapp_modelos (evento, titulo, quando, texto, ativo, canal, texto_sms) values
('lembrete_curso', 'Lembrete: voltar a estudar um curso', 'Automático: quando o aluno fica alguns dias sem estudar um curso que tem (regras em Admin › Lembretes). Variáveis: {nome} {situacao} {dica} {curso} {dias} {link} {sair}; no SMS também {situacao_sms}',
 E'Oi, {nome}! {situacao} {dica} ✈️\n\nContinue por aqui: {link}\n\nNão quer mais lembretes? Desligue em {sair}', true, 'whatsapp',
 'Cabin Crew: {nome}, {situacao_sms} Continue em {link}'),
('lembrete_anac', 'Lembrete: voltar aos Simulados ANAC', 'Automático: quando o aluno fica alguns dias sem fazer Simulados ANAC (regras em Admin › Lembretes). Variáveis: {nome} {dias} {link} {sair}',
 E'Oi, {nome}! Faz {dias} dias que você não faz um Simulado ANAC. Que tal um hoje? São 20 questões em 30 minutos, grátis e quantas vezes quiser. ✈️\n\nTreine aqui: {link}\n\nNão quer mais lembretes? Desligue em {sair}', true, 'whatsapp',
 'Cabin Crew: {nome}, faz {dias} dias sem Simulado ANAC. Treine gratis hoje: {link}')
on conflict (evento) do nothing;

-- Quem está parado agora, conforme as regras (sem o limite de horário). Usado pelo envio e pela prévia do admin.
create or replace function _lembretes_lista()
returns table (user_id uuid, nome text, telefone text, publico text, curso text, curso_nome text, ultima timestamptz, comecou boolean,
               dias integer, enviados integer, ultimo_lembrete timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare
  c jsonb := coalesce((select valor from configuracoes where chave = 'lembretes'), '{}'::jsonb);
  d_cur int := greatest(2, coalesce((c->>'dias_cursos')::int, 5));
  d_anac int := greatest(2, coalesce((c->>'dias_anac')::int, 7));
begin
  return query
  with pagos as (   -- cursos com acesso ativo, ainda não concluídos
    select a.user_id, a.produto, a.liberado_em from acessos a
     where a.status = 'ativo' and (a.expira_em is null or a.expira_em > now()) and a.concluido_em is null
       and (a.produto in ('head-hunter', 'english', 'spanish') or a.produto in (select slug from cursos))
       and coalesce((c->>'cursos')::boolean, true)
  ),
  ev as (           -- momentos de estudo em cada curso (mesma regra do Acompanhamento)
    select pr.user_id, a.curso as produto, pr.concluida_em as em from progresso pr join aulas a on a.id = pr.aula_id
    union all select ip.user_id, 'english', ip.updated_at from ingles_progresso ip
    union all select ep.user_id, 'spanish', ep.updated_at from espanhol_progresso ep
    union all select t.user_id, 'head-hunter', coalesce(t.finalizada_em, t.iniciada_em) from tentativas t join simulados s on s.id = t.simulado_id
     where coalesce(s.origem, '') not like 'cc-anac%' and coalesce(s.origem, '') <> 'cc-favoritas'
    union all select o.user_id, 'head-hunter', o.created_at from opq_tentativas o
    union all select v.user_id, 'head-hunter', v.created_at from video_treinos v
  ),
  cur as (
    select p.user_id, 'curso'::text as publico, p.produto as curso, max(ev.em) as atividade, p.liberado_em
      from pagos p left join ev on ev.user_id = p.user_id and ev.produto = p.produto
     group by p.user_id, p.produto, p.liberado_em
  ),
  anac as (         -- Simulados ANAC: só para quem não tem curso pago ativo (esses recebem o lembrete do curso)
    select t.user_id, 'anac'::text as publico, 'simulados-anac'::text as curso, max(coalesce(t.finalizada_em, t.iniciada_em)) as atividade, null::timestamptz as liberado_em
      from tentativas t join simulados s on s.id = t.simulado_id
     where s.origem like 'cc-anac%' and coalesce((c->>'anac')::boolean, true)
       and not exists (select 1 from acessos a where a.user_id = t.user_id and a.status = 'ativo' and (a.expira_em is null or a.expira_em > now())
                         and (a.produto in ('head-hunter', 'english', 'spanish') or a.produto in (select slug from cursos)))
     group by t.user_id
  ),
  base as (
    select x.*, coalesce(x.atividade, x.liberado_em) as ref from cur x
    union all select y.*, y.atividade from anac y
  ),
  hist as (
    select w.user_id, max(w.created_at) as ultimo,
           array_agg(w.created_at) as quando
      from whatsapp_envios w where w.evento in ('lembrete_curso', 'lembrete_anac') and w.status <> 'erro'
     group by w.user_id
  )
  select b.user_id, split_part(coalesce(nullif(trim(p.nome), ''), p.apelido, ''), ' ', 1), nullif(p.whatsapp, ''),
         b.publico, b.curso,
         case b.curso when 'head-hunter' then coalesce((select k.titulo from cursos k where k.slug = b.curso), 'Head Hunter')
                      when 'english' then coalesce((select k.titulo from cursos k where k.slug = b.curso), 'Flight Attendant English')
                      when 'spanish' then coalesce((select k.titulo from cursos k where k.slug = b.curso), 'Flight Attendant Spanish')
                      when 'simulados-anac' then 'Simulados ANAC'
                      else coalesce((select k.titulo from cursos k where k.slug = b.curso), b.curso) end,
         b.ref, b.atividade is not null,
         ((now() at time zone 'America/Sao_Paulo')::date - (b.ref at time zone 'America/Sao_Paulo')::date)::int,
         coalesce((select count(*) from unnest(h.quando) q where q > b.ref), 0)::int,
         h.ultimo
    from base b
    join profiles p on p.id = b.user_id
    left join hist h on h.user_id = b.user_id
   where b.ref is not null
     and not p.is_admin and not coalesce(p.bloqueado, false) and not p.lembretes_off
     and ((now() at time zone 'America/Sao_Paulo')::date - (b.ref at time zone 'America/Sao_Paulo')::date)
         >= case b.publico when 'anac' then d_anac else d_cur end
     -- no máximo N lembretes seguidos sem o aluno voltar
     and coalesce((select count(*) from unnest(h.quando) q where q > b.ref), 0) < greatest(1, coalesce((c->>'maximo')::int, 3))
     -- intervalo mínimo entre lembretes para a mesma pessoa (qualquer curso)
     and (h.ultimo is null or h.ultimo < now() - make_interval(days => greatest(1, coalesce((c->>'intervalo')::int, 7))))
     and (nullif(p.whatsapp, '') is not null or exists (select 1 from push_inscricoes i where i.user_id = b.user_id))
   order by b.ref desc;
end $$;
revoke all on function _lembretes_lista() from public, anon, authenticated;

-- Prévia para o admin: quem receberia agora (um por pessoa)
create or replace function admin_lembretes_previa()
returns table (user_id uuid, nome text, telefone text, publico text, curso text, curso_nome text, ultima timestamptz, comecou boolean, dias integer, enviados integer, ultimo_lembrete timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _exige_admin();
  return query select distinct on (l.user_id) l.* from _lembretes_lista() l order by l.user_id, (l.publico = 'curso') desc, l.dias;
end $$;
revoke all on function admin_lembretes_previa() from public, anon;
grant execute on function admin_lembretes_previa() to authenticated;

-- Servidor: regras atuais
create or replace function lembretes_regras(p_chave text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform _confere_chave(p_chave);
  return coalesce((select valor from configuracoes where chave = 'lembretes'), '{}'::jsonb);
end $$;
revoke all on function lembretes_regras(text) from public;
grant execute on function lembretes_regras(text) to anon, authenticated;

-- Servidor: próximos da fila (um por pessoa), já com o texto e os aparelhos do aluno
create or replace function lembretes_fila(p_chave text)
returns table (user_id uuid, nome text, telefone text, publico text, curso text, curso_nome text, comecou boolean, dias integer, texto text, aparelhos jsonb)
language plpgsql security definer set search_path = public as $$
declare c jsonb := coalesce((select valor from configuracoes where chave = 'lembretes'), '{}'::jsonb);
begin
  perform _confere_chave(p_chave);
  if not coalesce((c->>'ligado')::boolean, false) then return; end if;
  return query
  select l.user_id, l.nome, l.telefone, l.publico, l.curso, l.curso_nome, l.comecou, l.dias,
         (select m.texto from whatsapp_modelos m where m.evento = 'lembrete_' || l.publico and m.ativo),
         coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'endpoint', i.endpoint, 'p256dh', i.p256dh, 'auth', i.auth))
                     from push_inscricoes i where i.user_id = l.user_id), '[]'::jsonb)
    from (select distinct on (x.user_id) x.* from _lembretes_lista() x order by x.user_id, (x.publico = 'curso') desc, x.dias) l
   order by l.dias
   limit greatest(1, least(100, coalesce((c->>'por_rodada')::int, 25)));
end $$;
revoke all on function lembretes_fila(text) from public;
grant execute on function lembretes_fila(text) to anon, authenticated;

-- Servidor: reserva o lembrete (um por pessoa por dia), com o sininho no site
create or replace function lembretes_reservar(p_chave text, p_user uuid, p_publico text, p_curso text, p_titulo text, p_texto text, p_link text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_tel text;
begin
  perform _confere_chave(p_chave);
  if p_publico not in ('curso', 'anac') then return null; end if;
  select nullif(whatsapp, '') into v_tel from profiles where id = p_user and not lembretes_off and not coalesce(bloqueado, false);
  if not found then return null; end if;
  insert into whatsapp_envios (user_id, evento, ref, telefone)
  values (p_user, 'lembrete_' || p_publico, left(coalesce(p_curso, ''), 60) || ':' || to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'), v_tel)
  on conflict do nothing returning id into v_id;
  if v_id is null then return null; end if;
  insert into notificacoes (user_id, tipo, titulo, texto, link)
  values (p_user, 'lembrete', left(p_titulo, 200), left(p_texto, 3000), left(p_link, 300));
  return v_id;
end $$;
revoke all on function lembretes_reservar(text, uuid, text, text, text, text, text) from public;
grant execute on function lembretes_reservar(text, uuid, text, text, text, text, text) to anon, authenticated;

-- Servidor: resultado do envio e limpeza de aparelhos que não existem mais
create or replace function lembretes_resultado(p_chave text, p_id bigint, p_status text, p_texto text, p_erro text, p_push_mortos bigint[] default '{}')
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _confere_chave(p_chave);
  update whatsapp_envios set status = case when p_status in ('enviada', 'erro', 'sem_whatsapp') then p_status else 'erro' end,
         texto = left(p_texto, 4000), erro = left(p_erro, 500)
   where id = p_id and evento in ('lembrete_curso', 'lembrete_anac');
  if coalesce(array_length(p_push_mortos, 1), 0) > 0 then delete from push_inscricoes where id = any(p_push_mortos); end if;
end $$;
revoke all on function lembretes_resultado(text, bigint, text, text, text, bigint[]) from public;
grant execute on function lembretes_resultado(text, bigint, text, text, text, bigint[]) to anon, authenticated;

notify pgrst, 'reload schema';
select 'lembretes automáticos prontos (desligados até ligar no admin)' as status;
