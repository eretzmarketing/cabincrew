-- 0089 · Antes de reportar uma questão: o aluno vê a explicação e as respostas que a equipe já deu
--         a outros reportes da mesma questão. E, para reportar, precisa ter foto de perfil (chave foto_reportar).
-- Pode rodar mais de uma vez. Depende do 0088 (função config_ligada).

insert into configuracoes (chave, valor, descricao) values
  ('foto_reportar', 'true'::jsonb, 'Exigir foto de perfil para reportar questões')
on conflict (chave) do nothing;

-- Respostas que a equipe já deu a reportes desta questão (sem mostrar quem reportou).
-- Só para quem já viu o gabarito da questão (não entrega resposta durante a prova).
create or replace function respostas_reportes(p_questao uuid)
returns table (resposta text, status text, respondido_em timestamptz)
language sql stable security definer set search_path = public as $$
  select r.resposta, r.status, coalesce(r.resolvido_em, r.created_at)
    from questao_reportes r
   where r.questao_id = p_questao
     and coalesce(btrim(r.resposta), '') <> ''
     and (is_admin() or viu_gabarito(p_questao))
   order by coalesce(r.resolvido_em, r.created_at) desc
   limit 3;
$$;
revoke all on function respostas_reportes(uuid) from public, anon;
grant execute on function respostas_reportes(uuid) to authenticated;

-- Reportar: exige foto de perfil quando a chave foto_reportar está ligada
create or replace function reportar_questao(p_questao uuid, p_tentativa uuid, p_tipo text, p_mensagem text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id bigint; q questoes;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta para continuar.'; end if;
  if esta_bloqueado() then raise exception 'Conta bloqueada.'; end if;
  if not viu_gabarito(p_questao) then raise exception 'Responda a questão antes de reportar.'; end if;
  if not is_admin() and config_ligada('foto_reportar', true) and (select avatar_em from profiles where id = auth.uid()) is null then raise exception 'foto'; end if;
  if (select count(*) from questao_reportes where user_id = auth.uid() and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Você já enviou muitos reportes hoje. Tente de novo amanhã.';
  end if;
  if exists (select 1 from questao_reportes where user_id = auth.uid() and questao_id = p_questao and status = 'aberto') then
    raise exception 'Você já reportou esta questão. Nossa equipe está verificando.';
  end if;
  insert into questao_reportes (questao_id, user_id, tentativa_id, tipo, mensagem)
  values (p_questao, auth.uid(),
          case when exists (select 1 from tentativas where id = p_tentativa and user_id = auth.uid()) then p_tentativa end,
          case when p_tipo in ('gabarito', 'enunciado', 'alternativas', 'explicacao', 'outro') then p_tipo else 'outro' end,
          nullif(left(trim(coalesce(p_mensagem, '')), 1500), ''))
  returning id into v_id;
  select * into q from questoes where id = p_questao;
  return jsonb_build_object('id', v_id, 'banco', q.banco, 'categoria', q.categoria, 'enunciado', q.enunciado,
                            'alternativas', q.alternativas, 'correta', q.correta, 'explicacao', q.explicacao);
end $$;
revoke all on function reportar_questao(uuid, uuid, text, text) from public, anon;
grant execute on function reportar_questao(uuid, uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
select 'reportes: explicação antes, respostas anteriores e foto obrigatória' as status;
