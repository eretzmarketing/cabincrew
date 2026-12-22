# Posts "Você acertaria?" · Simulado ANAC (Instagram da Cabin Crew)

Modelo usado nos posts agendados no Zernio (lote 1: 20 posts com pergunta + gabarito, 24/11–13/12/2026;
lote 2: 30 posts só com a pergunta, 16/12/2026–14/01/2027). Layout: fundo navy com brilho vermelho,
selo "SIMULADO ANAC · BLOCO N", "Você acertaria?", cartão branco com a questão e as alternativas,
rodapé "Treine grátis: cabincrew.com.br" + logo branco.

Blocos: 1 Segurança e Emergência · 2 Legislação Aeronáutica · 3 Primeiros Socorros · 4 Conhecimentos Técnicos.

## 1. Escolher as questões
- Preferir as que os alunos mais erram: RPC `admin_questoes_erros(null, null, 10, 'taxa', 400, 0)` (rodar como admin),
  com taxa de erro entre 40% e 85%, sem reportes, sem imagem, 4 alternativas, enunciado ≤ 200 caracteres e alternativas ≤ 85.
- Não repetir as já postadas: ver os JSON `questoes-lote*.json` desta pasta e as imagens do lote 1
  (branch `zernio-cc-assets`, pasta `zernio-cc-assets/`).
- Evitar gabarito duvidoso e números de lei que mudam (jornada, repouso).
- Salvar como `questoes-loteN.json` (mesmo formato de `questoes-lote2.json`; slug `anacN-NN-seg|leg|ps|tec`).

## 2. Gerar as imagens
`python3 marketing/posts-anac/gerar.py questoes-loteN.json` → `marketing/posts-anac/saida/` (não versionar a saída).
O texto diminui sozinho se a questão for longa; confira numa folha de miniaturas antes de publicar.

## 3. Publicar as imagens (link público para o Zernio)
Branch `zernio-cc-assets` do repositório, pasta `zernio-cc-assets/anacN/`. URL:
`https://raw.githubusercontent.com/eretzmarketing/cabincrew/zernio-cc-assets/zernio-cc-assets/anacN/<slug>.jpg`

## 4. Agendar no Zernio
- Conta Instagram `cabincrewoficial`: accountId `6b04834cd85bd7f3bcf0c3f5`.
- **API v2** (a v1 parou de ganhar novidades em 07/12/2026 e só recebe correções até 07/03/2027; guia: https://docs.zernio.com/resources/migrations/migrating-from-v1).
  `POST https://api.zernio.com/v2/posts` com cabeçalhos `Authorization: Bearer <chave>` e `Idempotency-Key: cc-anacN-NN`
  (chave nova por post; não reaproveitar chaves usadas na v1) e corpo
  `{content, mediaItems:[{url, type:"image"}], platforms:[{platform:"instagram", accountId:"<id em texto>"}],
  scheduledFor:"AAAA-MM-DDT19:00:00-03:00", timezone:"America/Sao_Paulo", externalId:"cc-anacN-NN"}`.
  Regras da v2: data ISO com "T" e fuso com dois-pontos (-03:00); campo desconhecido dá `400 unknown_field`
  (não mandar `crosspostingEnabled` nem `page`); ids vêm em `id` (não `_id`); listas usam `cursor`/`limit`;
  publicar na hora responde `202` com `Location: /v2/jobs/{jobId}`. Antes de agendar um lote, testar 1 post
  (ou `POST /v2/posts/validations`) e conferir os nomes dos campos na referência da v2.
- Posts já agendados pela v1 (lote 2, 16/12/2026 a 14/01/2027) continuam valendo; não precisa refazer.
- A rede do ambiente do Claude bloqueia zernio.com: as chamadas saem do navegador do app (página do zernio.com aberta).
- A chave da API NÃO fica no código nem no chat. O Daniel entra no Zernio no navegador do app ou fornece a chave na hora
  e a troca depois.
- Legenda padrão (lote 2):

```
Você acertaria essa da prova da ANAC? ✈️
Comenta a sua resposta: A, B, C ou D 👇

Na Cabin Crew você treina os 4 blocos da prova da ANAC de graça, com cronômetro e correção na hora.

👉 Simulados grátis: cabincrew.com.br (link na bio)

#comissariadevoo #provaanac #simuladoanac #anac #aviacao #cabincrew
```

Regras: não mostrar quantidade de questões do banco; não prometer aprovação nem sugerir vínculo com companhias aéreas.
