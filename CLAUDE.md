# Cabin Crew · guia para quem continuar o trabalho

Plataforma preparatória para seleções de comissário(a) de voo: **cabincrew.com.br**.
Dono: Daniel. Fale com ele em **português do Brasil**, passo a passo e simples. Ele não é programador.

## Stack
- Next.js 16 (App Router, server actions) + Tailwind 4 · leia `AGENTS.md` antes de mexer no Next.
- Supabase (Postgres + RLS + RPCs `security definer`). Projeto: `elqhaivhpxrhmogjkkay`.
- Servidor: VPS Hostinger com CloudPanel, usuário `cabincrew`.

## Como entregar mudanças
1. Banco: crie `supabase/migrations/00NN_nome.sql` (próximo número depois do último), que possa rodar mais de uma vez
   (`if not exists`, `create or replace`, `on conflict`). Combinado com o Daniel em 22/12/2026: se a conexão com o Supabase estiver disponível, quem roda é o Claude. Teste antes numa cópia,
   explique em uma frase o que muda, espere o "sim" dele a CADA SQL (com destaque se apagar dados), rode e confira o resultado.
   Sem a conexão, mande o arquivo para ele rodar no **SQL Editor do Supabase**.
   Cargas de conteúdo ficam em `supabase/importacao/`.
2. Código: commit e push na `main` (GitHub `eretzmarketing/cabincrew`).
3. Deploy: o Daniel cola no console da Hostinger:
   ```
   su - cabincrew -c "SB_URL=https://elqhaivhpxrhmogjkkay.supabase.co SB_KEY=sb_publishable_RZu6lWbQA7K1R1HKQHxZnQ_f6zlXaRG bash <(curl -fsSL https://raw.githubusercontent.com/eretzmarketing/cabincrew/main/deploy/cloudpanel.sh)"
   ```
   (A chave `sb_publishable_…` é pública; pode aparecer.) Não rode `instalar-vps.sh` no CloudPanel.
4. Antes de entregar: `npx tsc --noEmit -p .`, `npx eslint src`, `next build`, e teste a tela (Playwright) no computador e no celular.

## Segredos: nunca no chat nem no código
Ficam em arquivos do servidor (modo 600), gravados pelas telas do admin:
- Mercado Pago `~/.cabincrew-mercadopago.json` (Admin › Configurações › Pagamentos; tem a chave do site usada por `_confere_chave`)
- SuperFrete `~/.cabincrew-superfrete.json` (Configurações › Envios)
- OpenAI `~/.cabincrew-openai.json` (Configurações › Inteligência artificial)
- E-mail SMTP e WhatsApps da equipe `~/.cabincrew-suporte.json` (Suporte › E-mail e avisos)
- Notificações no celular (chaves VAPID) `~/.cabincrew-push.json` (Configurações › Notificações no celular)
- WhatsApp (Wawp) e ElevenLabs: pelo admin / console da Hostinger.
Nunca peça senha do banco, tokens ou chaves no chat. Se o Daniel colar um, avise para trocar.

## Regras de produto combinadas
- **Não mostrar quantidade de questões/perguntas** do banco em nenhuma tela de aluno ou material
  (o formato da prova, como “20 questões em 30 min”, pode).
- **Não anunciar “garantia de 7 dias”** (a Política de Reembolso legal continua nas páginas de Termos/Reembolso).
- Conteúdo importado entra como rascunho, salvo pedido contrário.
- Horsky (horsky.com.br) também é do Daniel (único dono, confirmado em 30/11/2026). Migrar alunos de lá foi autorizado
  (só quem fez simulados ANAC), com marca `origem = 'horsky'` e aviso claro de que a Horsky agora faz parte do Cabin Crew.
- Prints e materiais de divulgação usam a conta de exemplo, nunca dados de aluno real.
- Posts de Instagram "Você acertaria?" (Simulado ANAC): modelo e passo a passo em `marketing/posts-anac/` (README.md, `gerar.py`,
  questões já usadas em `questoes-lote*.json`). Imagens públicas na branch `zernio-cc-assets`; agendamento pela API do Zernio.

## Mapa rápido
- Cursos: Head Hunter (`modulos`/`aulas`, curso `head-hunter`), English/Spanish (conteúdo em código + ajustes em `idioma_conteudo`),
  cursos novos criados no admin (`/curso/[slug]`). Acesso: tabela `acessos` + RPC `tem_acesso`.
- Áudios curtos dos cursos de idioma (vocabulário, expressões, ditado, exercícios): ElevenLabs via `deploy/gerar-audios.sh --frases [--curso spanish] [--com-dialogo]`,
  arquivos em `<pastaAudios>/frases/<chaveFrase>.mp3` (`src/lib/frases-audio.ts`); sem arquivo, o site usa a voz do aparelho.
- IA: vídeo (`src/lib/ia-video.ts`) e currículo (`src/lib/ia-curriculo.ts`), limite por compra + liberação na ficha do aluno.
- Admin: `src/app/admin/*`, menu em `src/components/AdminNav.tsx`. Gestão de alunos em Usuários.
  Toda liberação de acesso do aluno fica em `/admin/usuarios/[id]/acessos` (cursos, Questões Plus, IA, reset de módulos).
  Editar perfil do aluno (dados, apelido, foto, e-mail de login, link de nova senha): `/admin/usuarios/[id]/editar` (SQL 0081, RPCs `admin_trocar_email`, `admin_confirmar_avatar`).
  Senha pelo admin (SQL 0096, RPC `admin_trocar_senha`): `TrocarSenha` em `EditarAlunoForms.tsx` + `src/app/senha-admin-actions.ts`
  (gera/digita, salva, envia por WhatsApp ou SMS; no histórico a senha fica escondida). Links de nova senha usam fluxo implícito
  (`src/lib/supabase/recuperacao.ts` → `/auth/callback` → `/auth/recuperar` lê o #fragmento e chama `entrarComTokens`), para funcionar em qualquer navegador.
  Acompanhamento por curso (quem estuda/parou/em risco): `/admin/acompanhamento?curso=…` + RPC `admin_acompanhamento` (SQL 0072);
  `/admin/head-hunter/alunos` redireciona para a aba Head Hunter.
- Questões que mais erram (SQL 0073, paginação 0082 com `p_offset`): `/admin/questoes/erros` + RPC `admin_questoes_erros` (por bloco, período, alternativa mais marcada; 50/100/500 por página).
  Explicações (SQL 0085): `/admin/questoes/explicacoes` gera com a OpenAI as que faltam, em lotes, na ordem dos blocos (`ORDEM_BLOCOS` em `src/lib/explicacoes.ts`,
  ações em `src/app/explicacoes-actions.ts`) e permite revisar (`explicacao_revisada`, `explicacao_alerta`). Aluno vê no botão `ExplicacaoInstrutor` (sem selo de IA, por decisão do Daniel).
  Liga/desliga para os alunos (SQL 0094): chave `explicacoes_alunos` (card no topo de `/admin/questoes/explicacoes`); desligada, o aluno só vê as revisadas
  (`explicacoesLiberadas` em `src/lib/explicacoes.ts` + RPC `explicacoes_revisadas`; filtro em `responderComCorrecao`, `conferirQuestao` e na página de resultado).
  Instrutores (SQL 0083, tabela `instrutores`): veem o mesmo painel só leitura em `/instrutor/questoes` (`src/components/QuestoesErrosPainel.tsx` com `editar={false}`, sem totais do banco).
  Liga/desliga na ficha do aluno › Acessos › Instrutor (`marcarInstrutor`).
- Visão geral do admin (`src/app/admin/page.tsx`): indicadores, gráficos (`src/components/PainelGraficos.tsx`), cursos via `admin_acompanhamento`, rankings.
- Painel do aluno: `src/app/conta/page.tsx` + `src/lib/painel-aluno.ts`.
- Materiais grátis: `/materiais` (lista em `src/lib/materiais.ts`). PDFs em `materiais/` (fora do public); download só logado em `/materiais/<slug>/baixar`.
  Downloads (SQL 0086): tabela `material_downloads`, 1 por aluno e material (RPC `registrar_download`, 10 min de tolerância; admin baixa sempre).
  Painel `/admin/materiais` (lista, filtros, CSV, "Liberar novo download" apaga o registro).
  Guia SHL: fonte em `materiais/fonte/guia-testes-shl.html`, gerar com `NODE_PATH=<playwright> node scripts/gerar-guia-shl.cjs` (PDF + capa em `public/img/materiais/`).
- App (PWA): `src/app/manifest.ts`, ícones em `public/icons/`, service worker `public/sw.js` (só guarda `public/offline.html`; o resto sempre da rede).
  Registro + convite de instalação: `RegistrarApp` (layout) e `InstalarApp` (cartão em /conta e passo a passo em `/app`).
- Notificações no celular (SQL 0091, Web Push com `web-push`): chaves VAPID em `~/.cabincrew-push.json` (geradas em `/admin/push`, modo 600),
  inscrições em `push_inscricoes`, envio por `enviarPush()` em `src/lib/push.ts` (apaga inscrição 404/410). Aluno ativa em `AtivarNotificacoes`
  (/conta e /conta/notificacoes; iPhone só com o app instalado). Automático hoje: resposta de reporte (`resolverReporte`). Admin envia aviso para todos em `/admin/push`.
  Segredos: adicionar `~/.cabincrew-push.json` à lista acima.
- Central de ajuda pública: `/ajuda` (perguntas em `src/lib/ajuda.ts`, busca em `src/components/CentralAjuda.tsx`). Atualize ao mudar regras.
- Foto de perfil (SQL 0087/0088): chaves em Configurações › Geral: `foto_comentar` e `foto_ranking` (padrão ligado; SQL usa `config_ligada`)
  e `foto_simulado_a_partir` (N; 0 = nunca; checado em `iniciarSimulado` só para simulados `cc-anac%`, conta as tentativas ANAC do aluno).
  Sem foto ao comentar: `comentar_questao` levanta 'foto' → aviso com "Colocar foto" em `AcoesQuestao`. Head Hunter/cursos pagos sempre pedem foto (`crew-gate`).
- Reportar questão (SQL 0089): a janela mostra antes a explicação e as respostas da equipe a reportes anteriores (RPC `respostas_reportes`, só para quem viu o gabarito);
  "Ainda quero reportar" abre o formulário. Foto obrigatória para reportar com a chave `foto_reportar` (padrão ligado).
- Questões (SQL 0070): Reportar erro (grátis, `questao_reportes`), Comentários e Favoritas = "Questões Plus"
  (`src/components/AcoesQuestao.tsx`, `src/app/questoes-actions.ts`, `src/lib/plus.ts`). Cobrança: chave `plus_cobrar`
  (desligada = grátis para todos); liberação manual em `plus_assinantes` (Admin › Simulados ANAC › Questões Plus ou ficha do aluno).
  Desde o SQL 0090 o Plus é liberado por foto de perfil (chave `foto_plus`, padrão ligado; `plus_falta_foto`, `plus_status.sem_foto`): sem foto, `AvisoPlus` convida a colocar foto.
  Cobrança automática mensal pelo Mercado Pago ainda não existe (origem 'compra' já prevista na tabela).
  Simulado de favoritas (SQL 0071): por bloco, 20 sorteadas das favoritas do bloco, 30 min; libera com 20 favoritas no bloco.
- Alternativas embaralhadas nos Simulados ANAC (sem SQL): chave `embaralhar_alternativas` (padrão ligado, Configurações › Geral).
  Ordem fixa por tentativa+questão (`src/lib/embaralhar.ts`); a resposta continua gravada pela letra ORIGINAL, só o rótulo muda
  (Prova, resultado, Reportar). "Todas/nenhuma das anteriores" ficam no lugar; questão que cita letras não embaralha.
  Letras citadas nas explicações e respostas de reporte são trocadas na tela (`trocarLetras`).
  Explicações que citam letra/posição: filtro "Cita letra" e botão "Reescrever sem citar letras" em `/admin/questoes/explicacoes`
  (regra `EXPLICACAO_CITA_LETRA[_PG]` em `src/lib/embaralhar.ts`, IA em `reescreverSemLetras`, ações `reescreverLoteLetras`/`reescreverExplicacaoSemLetras`;
  volta para "A revisar" com aviso). O prompt de geração já proíbe citar letras.
- Dados do aluno (SQL 0095): em Minha conta o aluno troca foto, nome e senha; WhatsApp e escola ficam travados depois de preenchidos
  (`PerfilForm` mostra 🔒, `salvarPerfil` ignora, trigger `profiles_trava_contato` garante; admin/sistema passam). E-mail: só pelo admin (`/admin/usuarios/[id]/editar`).
- Cupom de escola (SQL 0093): `cupons.escola` (Admin › Cupons, campo "Só para alunos desta escola"). `cupom_validar` recusa quem não tem essa escola no perfil;
  o checkout (`Checkout.tsx`) pede "Confirmo que sou aluno(a) da …" (`confirmaEscola` na rota de pagamento, prova em `aceites` com contexto `cupom_escola`)
  e, no fim, avisa que os dados vão à escola. Lista de quem usou: `/admin/compras/csv?cupom=CODIGO`. Apostilas: só a trava do banco, sem a confirmação.
- Banidos (SQL 0092): `profiles.bloqueado` (botão Banir em Usuários, RPC `admin_bloquear_usuario`). WhatsApp de conta banida não cria conta nova
  nem pode ser colocado em outra conta (RPC `whatsapp_banido`, checado em `cadastrar`; trigger `profiles_barra_banido` garante no banco; admin passa).
  Comparação tolerante via `_zap_chave` (55 + DDD + últimos 8 dígitos).
- Liberação em massa e regras por escola (SQL 0075): botão "🎁 Liberar em massa" em `/admin/usuarios` (marcados ou todos do filtro)
  e `/admin/usuarios/escolas` (pacote automático no cadastro: trigger `profiles_regra_escola`, só quando a escola é preenchida pela 1ª vez).
  Lógica em `_liberar_pacote` (nunca diminui acesso existente), `src/app/massa-actions.ts`, `src/components/LiberacaoMassa.tsx`.
- Escolas de aviação (SQL 0076): tabela `escolas` editável em Configurações › Escolas de aviação (`/admin/configuracoes/escolas`,
  colar várias, renomear com correção nos alunos via RPC `admin_renomear_escola`, excluir várias). O cadastro e Minha conta
  usam `listaEscolas()` (`src/lib/escolas-dados.ts`); `src/lib/escolas.ts` é só o reserva se a tabela não existir.
- SMS (smsmais): token em `~/.cabincrew-sms.json` (Configurações › WhatsApp e SMS, `/admin/whatsapp#sms`), envio em `src/lib/sms.ts`
  (`enviarSMS`, POST https://smsmais.com/api/enviar_sms.php; 403 = opt-out, `held_no_balance` = sem saldo). Evite emoji no texto (vira UCS-2, 70 caracteres).
- Avisos automáticos (SQL 0077): cada `whatsapp_modelos` tem `canal` (whatsapp | sms | ambos | reserva) e `texto_sms`.
  Todo aviso de modelo passa por `enviarAviso()` em `src/lib/whatsapp.ts` (histórico de SMS em `sms_envios`, RPC `sms_registrar`).
  Campanhas (SQL 0084): coluna `canal` em `whatsapp_campanhas` (whatsapp | sms); SMS sai a cada 5–8 s via `enviarSMS` e fica em `sms_envios` (evento `campanha`).
  Filtro "Origem da conta" usa `raw_app_meta_data->>'origem'` (`papo-de-galley` = 92 contas importadas do site antigo em 30/11/2026).
  Mensagem avulsa com texto livre: `/admin/campanhas/avulsa` (aluno ou número digitado, WhatsApp ou SMS, contador de caracteres; ação `enviarMensagemLivre`, evento `manual`).
  Avisos da equipe continuam só no WhatsApp.
  Histórico unificado com reenvio por WhatsApp ou SMS: `/admin/whatsapp/historico` (ação `reenviarPorCanal`).
- Notificações do aluno (SQL 0078): tabela `notificacoes` (sininho no topo, `/conta/notificacoes`, lidas via RPC `marcar_notificacoes_lidas`).
  Admin cria com insert (RLS is_admin). Resposta de questão reportada (`resolverReporte`) avisa no painel + WhatsApp/SMS (aviso `reporte_respondido`) + e-mail.
- Curso grátis Familiarização A320 (SQL 0097): `/a320` (10 módulos + simulado final; estrutura em `src/lib/a320.ts`, regras de acesso em `src/lib/a320-gate.ts`).
  Só cadastrado com foto (chave `foto_a320`); chave `a320_publicado` (padrão desligado = só admin vê); capa trocável no painel (chave `a320_capa`, vazio = `/img/a320.jpg`); título, descrição e título/resumo/ocultar de cada módulo em `a320_ajustes` (só o que difere do original; use sempre `cursoA320(cfg)`). Painel `/admin/cursos/a320`.
  O CONTEÚDO (páginas, narrações, vídeos) NÃO fica no GitHub, que é público: vai no pacote `curso-a320.dat`, enviado em `/admin/a320` em partes de 4 MB e guardado
  em `~/cursos-interativos` (`src/lib/a320-pacote.ts`). Entregue por `/a320/aula/<módulo|simulado>/abrir` com a mesma trava de acesso; a barra "Voltar ao curso" e o
  registro de progresso são colocados na hora da entrega (`src/lib/a320-barra.ts`), gravando em `a320_progresso` via RPC `a320_registrar`.
- Painel de curso padrão para todos (`/admin/cursos/<slug>` e `/admin/cursos/a320`, peças em `src/components/admin-curso-pecas.tsx`): interruptor Ativo/Desativado (`alternarCurso`,
  coluna `cursos.publicado`, no A320 a chave `a320_publicado`). Desativado: some do site, dos menus e da venda; quem já tem acesso continua (`exigirCurso`). A venda pausada volta ao ativar (`cursos_venda_pausada`).
- A320 editável (SQL 0098, tabela `a320_conteudo`: aula 0 = quiz mudado, 1 a 5 = título/ocultar das originais, 6+ = aulas criadas no admin, em `/a320/extra/<m>.<n>`).
  As mudanças entram na hora da entrega (`ajustarModulo`/`ajustarSimulado` em `a320-barra.ts`); narração e simulador só mudam com pacote novo.
- Alunos do A320 (SQL 0099): `/admin/cursos/a320/alunos` (bloquear, resetar, remover, adicionar; convites por WhatsApp, SMS ou e-mail em `/a320/convite/<token>`), ações em `src/app/a320-actions.ts`.
  Tabela `a320_alunos` (status, convidado = entra mesmo com o curso desativado, "Estou ciente"). O curso só abre depois do aviso em `/a320/introducao` (texto em `INTRODUCAO_A320`, editável em `/admin/cursos/a320/introducao`).
- Preço do A320 (SQL 0100): em `/admin/cursos/a320` › Preço e acesso (`PrecoA320Form` → RPC `admin_a320_preco`, grava `produtos.a320` + chave `a320_preco` {pago, desde}).
  Pago: entra quem comprou (`acessos`), quem o admin adicionou/convidou e quem começou antes de `desde`; estado `comprar` em `a320-gate.ts`. Não entra em combos nem em Planos e preços do admin.
- Certificado por curso (SQL 0101): seção Certificado em todos os painéis de curso (`SecaoCertificado`, `RegraCertificadoForm`). Liga/desliga = `certificado_modelos.ativo` (A320 sem linha = desligado);
  regra em `certificado_regras` (modo jornada só no Head Hunter | progresso | prova | ambos). O banco confere tudo em `_certificado_situacao` (progresso, prova final, acesso); `certificado_emitir` usa a mesma função.
  Prova final: A320 = simulado final; idiomas = quiz da última aula visível; outros = último simulado ligado a uma aula. Se mudar a lista de aulas dos idiomas no CÓDIGO, atualize `aulas_base` (salvar a regra no painel já regrava).
  Tela do aluno: `CertificadoCurso` / `LinkCertificado` (`src/lib/certificado-situacao.ts`).
- QR code no certificado (sem SQL): campo tipo `qr` (`CAMPO_QR` em `src/lib/certificados.ts`, desenho em `src/components/QrCertificado.tsx` com o pacote `qrcode`).
  Abre `/autenticar?codigo=<código>` (`linkAutenticacao`). No editor: botão "+ QR code de verificação"; tamanho = lado em % da largura.
- Trava das aulas (A320 e Embraer, sem SQL): a próxima aula, o botão "Próximo" do módulo e qualquer botão "Próxima" da página só liberam depois que a narração da aula atual chega ao fim; nunca dá para adiantar o áudio (voltar pode), nem para o admin. Feito na entrega (`barraA320`/`barraEmbraer` recebem `{ feitas, livre }`; admin passa livre). Aviso fixo (não editável) na introdução.
- Familiarização Embraer (SQL 0102, `/embraer`): espelho do A320, com os mesmos recursos (progresso, editor, alunos, convites, introdução, preço, certificado).
  Arquivos iguais trocando `a320` por `embraer` (`src/lib/embraer*.ts`, `src/app/embraer/*`, `src/app/embraer-actions.ts`, `/admin/cursos/embraer`, tabelas e RPCs `embraer_*`, chaves `embraer_publicado`,
  `foto_embraer`, `embraer_capa`, `embraer_ajustes`, `embraer_preco`). Ações do painel em `src/app/embraer-painel-actions.ts`; os formulários são os do A320 (`AdminCursosForms.tsx`) recebendo `acao`.
  Corrigiu algo no A320? Avalie corrigir também no Embraer. Conteúdo no pacote `curso-embraer.dat` (fora do GitHub); o índice do pacote traz `curso: "embraer"` e cada painel recusa o pacote do outro.
  No simulado do pacote, as 10 primeiras perguntas de cada módulo são as do quiz (o editor de quiz depende disso) e as 10 seguintes são só do simulado.
  Regras do conteúdo: textos e desenhos próprios, sem marca, foto ou frase padrão de empresa aérea, e sem detalhes de segurança da porta da cabine de comando.
- Lembretes automáticos (SQL 0103, `/admin/lembretes`): regras na chave `lembretes` (padrão DESLIGADO), quem recebe em `_lembretes_lista` (cursos pagos parados e Simulados ANAC),
  envio em `src/lib/lembretes.ts` (`rodarLembretes`: WhatsApp/SMS pelo aviso `lembrete_curso|lembrete_anac`, push com `enviarParaAparelhos`, sininho), chamado de hora em hora (9h–19h)
  por `scripts/lembretes.mjs` → `/api/lembretes` (chave do site). Registro em `whatsapp_envios` (1 por pessoa por dia). Aluno desliga em /conta/notificacoes (`profiles.lembretes_off`, RPC `meus_lembretes`).
- Desempenho: o Supabase fica em us-west-2 (EUA) e o servidor em São Paulo; cada chamada ao banco custa ~250 ms. Login conferido com `auth.getClaims()` (assinatura ES256 conferida no servidor,
  sem ida ao Supabase) no `proxy.ts` e no `getUser()`; não volte a usar `auth.getUser()` em páginas. Links do menu do admin com `prefetch={false}`. Junte consultas em `Promise.all`.
