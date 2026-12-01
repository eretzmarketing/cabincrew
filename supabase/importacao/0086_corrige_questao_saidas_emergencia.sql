-- Corrige a questão "PARA QUE UMA AERONAVE RECEBA A HOMOLOGAÇÃO PARA VOO CONSIDERA-SE O NÚMERO DE:"
-- (Bloco 1 · Segurança e Emergência). Gabarito passa de C para A, com enunciado e alternativas reescritos.
-- Pode rodar mais de uma vez.

update questoes set
  enunciado = 'DURANTE A CERTIFICAÇÃO DE UMA AERONAVE DE CATEGORIA TRANSPORTE, O NÚMERO E O TIPO DE SAÍDAS DE EMERGÊNCIA DEVEM SER COMPATÍVEIS COM:',
  alternativas = jsonb_build_array(
    jsonb_build_object('letra', 'A', 'texto', 'o número máximo de assentos de passageiros autorizado', 'imagem_url', null),
    jsonb_build_object('letra', 'B', 'texto', 'o número de galleys instalados na aeronave', 'imagem_url', null),
    jsonb_build_object('letra', 'C', 'texto', 'o número de luzes existentes na cabine', 'imagem_url', null),
    jsonb_build_object('letra', 'D', 'texto', 'o número de tripulantes técnicos (pilotos) a bordo', 'imagem_url', null)
  ),
  correta = 'A',
  explicacao = E'A alternativa A está correta. Durante a certificação de uma aeronave de categoria transporte, a quantidade, o tipo e a disposição das saídas de emergência devem ser compatíveis com o número máximo de passageiros autorizado.\n\nPara aeronaves com capacidade superior a 44 assentos de passageiros, deve ser demonstrada a possibilidade de evacuação de todos os ocupantes em até 90 segundos, conforme as condições estabelecidas na regulamentação aplicável.\n\nA quantidade de luzes e de galleys não determina a capacidade de passageiros relacionada às saídas de emergência.\n\nReferência: RBAC 25.803, RBAC 25.807 e RBAC 121.291.',
  explicacao_revisada = true,
  explicacao_alerta = null
where id = '1a2d1df8-09d9-41a7-95b7-4031f4ecf828'
   or enunciado ilike 'PARA QUE UMA AERONAVE RECEBA A HOMOLOGA%O PARA VOO CONSIDERA-SE O N%MERO DE%';

select id, correta, left(enunciado, 80) as enunciado from questoes
where id = '1a2d1df8-09d9-41a7-95b7-4031f4ecf828' or enunciado ilike 'DURANTE A CERTIFICAÇÃO DE UMA AERONAVE DE CATEGORIA TRANSPORTE%';
