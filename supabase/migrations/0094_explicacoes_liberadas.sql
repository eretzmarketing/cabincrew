-- Cabin Crew · 0094 · Desligar as explicações para os alunos, com liberação uma a uma
--   • a chave fica em configuracoes ('explicacoes_alunos'); desligada, o aluno só vê as explicações revisadas
--   • esta função diz quais das questões têm explicação revisada (o aluno não lê a tabela questoes direto)
-- Rode depois do 0093. Pode rodar mais de uma vez.

create or replace function explicacoes_revisadas(p_ids uuid[]) returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from questoes where id = any (coalesce(p_ids, '{}')) and explicacao_revisada
$$;
revoke all on function explicacoes_revisadas(uuid[]) from public;
grant execute on function explicacoes_revisadas(uuid[]) to authenticated;

-- já deixa as explicações DESLIGADAS para os alunos (pedido do Daniel em 06/12/2026); religa em Admin › Explicações
insert into configuracoes (chave, valor) values ('explicacoes_alunos', 'false'::jsonb)
on conflict (chave) do nothing;

notify pgrst, 'reload schema';
