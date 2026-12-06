import "server-only";
import type { ConfigIA } from "@/lib/ia-video";

/** Ordem em que as explicações são geradas: a mesma ordem dos blocos da prova da ANAC. */
export const ORDEM_BLOCOS = ["Segurança e Emergência", "Legislação Aeronáutica", "Primeiros Socorros", "Conhecimentos Técnicos"] as const;

export type QuestaoParaExplicar = {
  id: string;
  categoria: string | null;
  contexto: string | null;
  enunciado: string;
  imagem_url: string | null;
  alternativas: { letra: string; texto: string; imagem_url?: string | null }[];
  correta: string | null;
};

export type ExplicacaoGerada = { explicacao: string; alerta: string | null; tokens: number };

const API = () => process.env.OPENAI_API_BASE || "https://api.openai.com";

const ESQUEMA = {
  type: "object",
  additionalProperties: false,
  required: ["explicacao", "gabarito_duvidoso", "motivo_duvida"],
  properties: {
    explicacao: { type: "string", description: "Explicação curta para o aluno (2 a 4 frases)" },
    gabarito_duvidoso: { type: "boolean", description: "true só se você tiver bons motivos para achar que a alternativa marcada como correta está errada" },
    motivo_duvida: { type: "string", description: "Se gabarito_duvidoso for true, explique em uma frase; senão, string vazia" },
  },
};

const SISTEMA = [
  "Você é instrutor(a) do Cabin Crew, um preparatório para a prova da ANAC de comissário(a) de voo no Brasil.",
  "Escreva uma explicação curta (2 a 4 frases, no máximo 450 caracteres) para a questão, em português do Brasil, falando direto com o aluno (você), em tom claro, acolhedor e profissional.",
  "Explique por que a alternativa correta está certa, ensinando o conceito por trás dela. Se ajudar, diga em poucas palavras por que a alternativa errada mais tentadora não serve.",
  "A alternativa correta informada é o gabarito oficial da plataforma: explique a partir dela.",
  "Nunca cite alternativas por letra (A, B, C…) nem por posição (primeira, última): a ordem das alternativas muda a cada simulado. Fale do conteúdo da resposta. Não use títulos, listas nem markdown.",
  "Não cite número de artigo, lei, RBAC, parágrafo, portaria ou resolução, a não ser que esse número apareça no próprio enunciado ou nas alternativas. Não invente dados, valores ou procedimentos.",
  "Nunca mencione que você é uma inteligência artificial.",
  "Se tiver bons motivos para achar que o gabarito está errado, marque gabarito_duvidoso e explique o motivo; mesmo assim, escreva a explicação o melhor possível.",
].join("\n");

export async function gerarExplicacao(cfg: ConfigIA, q: QuestaoParaExplicar): Promise<ExplicacaoGerada> {
  const alts = q.alternativas.map((a) => `${a.letra}) ${a.texto || "(alternativa em imagem)"}`).join("\n");
  const temImagem = !!q.imagem_url || q.alternativas.some((a) => a.imagem_url);
  const texto = [
    q.categoria ? `Bloco da prova: ${q.categoria}.` : "",
    q.contexto ? `Texto de apoio:\n${q.contexto}` : "",
    `Enunciado:\n${q.enunciado}`,
    temImagem ? "(A questão tem uma imagem que você não consegue ver. Explique o conceito a partir do texto e da alternativa correta.)" : "",
    `Alternativas:\n${alts}`,
    `Alternativa correta (gabarito): ${q.correta}`,
  ].filter(Boolean).join("\n\n");

  const raciocina = /^(gpt-5|o\d)/.test(cfg.modelo);
  const r = await fetch(`${API()}/v1/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: cfg.modelo,
      messages: [{ role: "system", content: SISTEMA }, { role: "user", content: texto }],
      response_format: { type: "json_schema", json_schema: { name: "explicacao_questao", strict: true, schema: ESQUEMA } },
      ...(raciocina ? { reasoning_effort: "low" } : {}),
    }),
    signal: AbortSignal.timeout(90000),
  });
  if (!r.ok) {
    if (r.status === 401) throw new Error("A chave da OpenAI não é válida (Configurações › Inteligência artificial).");
    if (r.status === 429) throw new Error("A OpenAI pediu uma pausa (limite de uso ou sem créditos).");
    throw new Error(`A OpenAI respondeu com erro ${r.status}.`);
  }
  const j = (await r.json()) as { choices?: { message?: { content?: string } }[]; usage?: { total_tokens?: number } };
  const conteudo = j.choices?.[0]?.message?.content;
  if (!conteudo) throw new Error("A IA não devolveu a explicação.");
  const f = JSON.parse(conteudo) as { explicacao: string; gabarito_duvidoso: boolean; motivo_duvida: string };
  const explicacao = String(f.explicacao ?? "").replace(/\s+/g, " ").trim().slice(0, 1200);
  if (!explicacao) throw new Error("A IA devolveu uma explicação vazia.");
  const alertas = [
    f.gabarito_duvidoso ? `Conferir o gabarito: ${String(f.motivo_duvida ?? "").trim() || "a IA desconfiou da alternativa marcada."}` : null,
    temImagem ? "A questão tem imagem: confira se a explicação faz sentido com ela." : null,
  ].filter(Boolean);
  return { explicacao, alerta: alertas.length ? alertas.join(" ") : null, tokens: j.usage?.total_tokens ?? 0 };
}

const ESQUEMA_REESCRITA = {
  type: "object",
  additionalProperties: false,
  required: ["explicacao"],
  properties: { explicacao: { type: "string", description: "A explicação reescrita, sem citar alternativas por letra ou posição" } },
};

const SISTEMA_REESCRITA = [
  "Você revisa explicações de questões de um preparatório para a prova da ANAC de comissário(a) de voo no Brasil.",
  "Nos simulados, a ordem das alternativas muda a cada vez. Por isso a explicação NÃO pode citar alternativas por letra (A, B, C, D, E), nem por posição (primeira, última, de cima).",
  "Reescreva a explicação mudando o mínimo possível: troque cada menção a letra ou posição pelo conteúdo da alternativa, de forma curta e natural (por exemplo, “a alternativa que fala em ANAC” ou simplesmente “a ANAC”).",
  "Mantenha o sentido, o tom, o tamanho aproximado e todas as informações técnicas. Não acrescente informações novas. Português do Brasil, sem títulos, listas nem markdown.",
  "Letras que não se referem a alternativas (como “classe C” de espaço aéreo, “vitamina B”, siglas) devem ficar como estão.",
  "Nunca mencione que você é uma inteligência artificial.",
].join("\n");

/** Reescreve a explicação sem citar alternativas por letra/posição (para quando a ordem é embaralhada). */
export async function reescreverSemLetras(cfg: ConfigIA, q: QuestaoParaExplicar, explicacao: string): Promise<{ explicacao: string; tokens: number }> {
  const alts = q.alternativas.map((a) => `${a.letra}) ${a.texto || "(alternativa em imagem)"}`).join("\n");
  const texto = [
    q.contexto ? `Texto de apoio:\n${q.contexto}` : "",
    `Enunciado:\n${q.enunciado}`,
    `Alternativas (na ordem original):\n${alts}`,
    `Alternativa correta (gabarito): ${q.correta}`,
    `Explicação atual (reescreva):\n${explicacao}`,
  ].filter(Boolean).join("\n\n");
  const raciocina = /^(gpt-5|o\d)/.test(cfg.modelo);
  const r = await fetch(`${API()}/v1/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: cfg.modelo,
      messages: [{ role: "system", content: SISTEMA_REESCRITA }, { role: "user", content: texto }],
      response_format: { type: "json_schema", json_schema: { name: "explicacao_sem_letras", strict: true, schema: ESQUEMA_REESCRITA } },
      ...(raciocina ? { reasoning_effort: "low" } : {}),
    }),
    signal: AbortSignal.timeout(90000),
  });
  if (!r.ok) {
    if (r.status === 401) throw new Error("A chave da OpenAI não é válida (Configurações › Inteligência artificial).");
    if (r.status === 429) throw new Error("A OpenAI pediu uma pausa (limite de uso ou sem créditos).");
    throw new Error(`A OpenAI respondeu com erro ${r.status}.`);
  }
  const j = (await r.json()) as { choices?: { message?: { content?: string } }[]; usage?: { total_tokens?: number } };
  const conteudo = j.choices?.[0]?.message?.content;
  if (!conteudo) throw new Error("A IA não devolveu a explicação.");
  const nova = String((JSON.parse(conteudo) as { explicacao?: string }).explicacao ?? "").replace(/\s+/g, " ").trim().slice(0, 1200);
  if (!nova) throw new Error("A IA devolveu uma explicação vazia.");
  return { explicacao: nova, tokens: j.usage?.total_tokens ?? 0 };
}

type ClienteBanco = { rpc: (f: string, a: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };

/**
 * Explicações que o aluno pode ver. Com a chave `explicacoes_alunos` ligada (padrão): todas.
 * Desligada: só as revisadas (o admin ativa uma a uma marcando "revisada"). Devolve null = todas liberadas.
 */
export async function explicacoesLiberadas(supabase: unknown, ids: string[]): Promise<Set<string> | null> {
  const { getConfig } = await import("@/lib/config");
  if ((await getConfig()).explicacoes_alunos) return null;
  if (!ids.length) return new Set();
  const { data, error } = await (supabase as ClienteBanco).rpc("explicacoes_revisadas", { p_ids: ids });
  if (error) return new Set(); // sem o SQL 0094: na dúvida, esconde
  return new Set(((data ?? []) as (string | { explicacoes_revisadas: string })[]).map((x) => (typeof x === "string" ? x : x.explicacoes_revisadas)));
}
