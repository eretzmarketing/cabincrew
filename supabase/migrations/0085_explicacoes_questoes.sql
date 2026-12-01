-- 0085 · Explicações das questões ("Me explique essa questão")
-- Pode rodar mais de uma vez.
--
-- explicacao_revisada: a equipe já conferiu a explicação (as que vocês escreveram à mão já contam como revisadas).
-- explicacao_ia:       a explicação foi escrita pela IA (só para a revisão no admin; o aluno não vê isso).
-- explicacao_alerta:   observação para a revisão (ex.: a IA desconfiou do gabarito, ou a questão depende de imagem).

alter table questoes add column if not exists explicacao_revisada boolean not null default false;
alter table questoes add column if not exists explicacao_ia boolean not null default false;
alter table questoes add column if not exists explicacao_alerta text;
alter table questoes add column if not exists explicacao_em timestamptz;

-- explicações que já existiam (escritas pela equipe) contam como revisadas
update questoes set explicacao_revisada = true
where coalesce(btrim(explicacao), '') <> '' and not explicacao_ia and not explicacao_revisada;

create index if not exists questoes_sem_explicacao on questoes (banco, categoria)
  where ativo and coalesce(btrim(explicacao), '') = '';

notify pgrst, 'reload schema';

select categoria as bloco,
       count(*) filter (where ativo) as questoes_ativas,
       count(*) filter (where ativo and coalesce(btrim(explicacao), '') <> '') as com_explicacao
from questoes where banco = 'anac' group by categoria order by categoria;
