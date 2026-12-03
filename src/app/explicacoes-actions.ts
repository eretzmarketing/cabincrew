"use server";

import { revalidatePath } from "next/cache";
import { EXPLICACAO_CITA_LETRA_PG, questaoFixa } from "@/lib/embaralhar";
import { ORDEM_BLOCOS, gerarExplicacao, reescreverSemLetras, type QuestaoParaExplicar } from "@/lib/explicacoes";
import { configIA } from "@/lib/ia-video";
import { getUser } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOTE = 10;
const SEM_EXPLICACAO = "explicacao.is.null,explicacao.eq.";
const CAMPOS = "id, categoria, contexto, enunciado, imagem_url, alternativas, correta";

async function admin() {
  const { supabase, profile } = await getUser();
  if (!profile?.is_admin) throw new Error("Acesso negado.");
  return supabase;
}

export type ResultadoLote = { feitas: number; faltam: number; bloco: string | null; tokens: number; erros: string[]; erro?: string };

/** Gera as explicações do próximo lote de questões sem explicação, seguindo a ordem dos blocos. */
export async function gerarLoteExplicacoes(): Promise<ResultadoLote> {
  const supabase = await admin();
  const cfg = configIA();
  if (!cfg) return { feitas: 0, faltam: 0, bloco: null, tokens: 0, erros: [], erro: "A chave da OpenAI não está configurada (Configurações › Inteligência artificial)." };

  let lote: QuestaoParaExplicar[] = [];
  let bloco: string | null = null;
  for (const b of ORDEM_BLOCOS) {
    const { data, error } = await supabase.from("questoes").select(CAMPOS)
      .eq("banco", "anac").eq("ativo", true).eq("categoria", b).or(SEM_EXPLICACAO)
      .order("created_at").order("id").limit(LOTE);
    if (error) return { feitas: 0, faltam: 0, bloco: null, tokens: 0, erros: [], erro: "Não foi possível ler as questões. Confira se o SQL 0085 foi rodado." };
    if (data?.length) { lote = data as QuestaoParaExplicar[]; bloco = b; break; }
  }

  let feitas = 0, tokens = 0;
  const erros: string[] = [];
  await Promise.all(lote.map(async (q) => {
    if (!q.correta) { erros.push("Questão sem gabarito marcado (pulada)."); return; }
    try {
      const g = await gerarExplicacao(cfg, q);
      tokens += g.tokens;
      const { error } = await supabase.from("questoes").update({
        explicacao: g.explicacao, explicacao_ia: true, explicacao_revisada: false, explicacao_alerta: g.alerta, explicacao_em: new Date().toISOString(),
      }).eq("id", q.id).or(SEM_EXPLICACAO); // não sobrescreve se alguém escreveu nesse meio-tempo
      if (error) erros.push("Não foi possível salvar uma explicação.");
      else feitas++;
    } catch (e) {
      erros.push(e instanceof Error ? e.message : "Erro ao gerar.");
    }
  }));

  const { count } = await supabase.from("questoes").select("id", { count: "exact", head: true })
    .eq("banco", "anac").eq("ativo", true).in("categoria", [...ORDEM_BLOCOS]).or(SEM_EXPLICACAO);
  return { feitas, faltam: count ?? 0, bloco, tokens, erros: [...new Set(erros)] };
}

/** Salva a explicação editada pela equipe (e marca como revisada). */
export async function salvarExplicacao(_: unknown, form: FormData): Promise<{ ok?: boolean; erro?: string }> {
  const supabase = await admin();
  const id = String(form.get("id") ?? "");
  const texto = String(form.get("explicacao") ?? "").replace(/\r/g, "").trim().slice(0, 4000);
  if (!UUID.test(id)) return { erro: "Questão inválida." };
  if (!texto) return { erro: "Escreva a explicação (ou use “Gerar de novo”)." };
  const dados: Record<string, unknown> = { explicacao: texto, explicacao_revisada: true, explicacao_alerta: null };
  if (form.has("enunciado")) {
    const enunciado = String(form.get("enunciado") ?? "").replace(/\r/g, "").trim();
    const correta = String(form.get("correta") ?? "");
    if (!enunciado) return { erro: "O enunciado não pode ficar vazio." };
    const { data: atual } = await supabase.from("questoes").select("alternativas").eq("id", id).single();
    const antigas = (atual?.alternativas ?? []) as { letra: string; texto: string; imagem_url?: string | null }[];
    const alternativas = antigas.map((a) => ({ ...a, texto: String(form.get(`alt_${a.letra}`) ?? a.texto).replace(/\r/g, "").trim() }));
    if (alternativas.some((a) => !a.texto && !a.imagem_url)) return { erro: "Nenhuma alternativa pode ficar vazia." };
    if (!alternativas.some((a) => a.letra === correta)) return { erro: "Marque qual alternativa é a correta." };
    Object.assign(dados, { enunciado, alternativas, correta });
  }
  const { error } = await supabase.from("questoes").update(dados).eq("id", id);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath("/admin/questoes/explicacoes");
  return { ok: true };
}

export async function marcarRevisada(id: string, revisada: boolean) {
  const supabase = await admin();
  if (!UUID.test(id)) return;
  await supabase.from("questoes").update({ explicacao_revisada: revisada, ...(revisada ? { explicacao_alerta: null } : {}) }).eq("id", id);
  revalidatePath("/admin/questoes/explicacoes");
}

/** Escreve de novo a explicação de uma questão com a IA. */
export async function regerarExplicacao(id: string): Promise<{ ok?: boolean; erro?: string }> {
  const supabase = await admin();
  const cfg = configIA();
  if (!cfg) return { erro: "A chave da OpenAI não está configurada." };
  if (!UUID.test(id)) return { erro: "Questão inválida." };
  const { data } = await supabase.from("questoes").select(CAMPOS).eq("id", id).single();
  if (!data?.correta) return { erro: "A questão não tem gabarito marcado." };
  try {
    const g = await gerarExplicacao(cfg, data as QuestaoParaExplicar);
    await supabase.from("questoes").update({
      explicacao: g.explicacao, explicacao_ia: true, explicacao_revisada: false, explicacao_alerta: g.alerta, explicacao_em: new Date().toISOString(),
    }).eq("id", id);
  } catch (e) {
    return { erro: e instanceof Error ? e.message : "Erro ao gerar." };
  }
  revalidatePath("/admin/questoes/explicacoes");
  return { ok: true };
}

const AVISO_REESCRITA = "Reescrita pela IA para não citar letra da alternativa: confira se o sentido ficou igual.";
type QComExplicacao = QuestaoParaExplicar & { explicacao: string; explicacao_alerta: string | null };

async function reescreverUma(supabase: Awaited<ReturnType<typeof admin>>, cfg: NonNullable<ReturnType<typeof configIA>>, q: QComExplicacao) {
  const g = await reescreverSemLetras(cfg, q, q.explicacao);
  const alerta = [q.explicacao_alerta?.replace(AVISO_REESCRITA, "").trim() || null, AVISO_REESCRITA].filter(Boolean).join(" ");
  const { error } = await supabase.from("questoes").update({ explicacao: g.explicacao, explicacao_revisada: false, explicacao_alerta: alerta, explicacao_em: new Date().toISOString() })
    .eq("id", q.id).eq("explicacao", q.explicacao); // não sobrescreve se alguém editou nesse meio-tempo
  if (error) throw new Error("Não foi possível salvar uma explicação.");
  return { tokens: g.tokens };
}

export type ResultadoReescrita = { feitas: number; pular: string[]; restam: number; bloco: string | null; tokens: number; erros: string[]; erro?: string };

/**
 * Reescreve, em lotes e na ordem dos blocos, as explicações que citam alternativa por letra ou posição.
 * `pular`: questões já tentadas nesta rodada (ou que nunca embaralham), para não repetir na mesma rodada.
 */
export async function reescreverLoteLetras(pular: string[]): Promise<ResultadoReescrita> {
  const supabase = await admin();
  const cfg = configIA();
  const vazio = { feitas: 0, pular, restam: 0, bloco: null, tokens: 0, erros: [] };
  if (!cfg) return { ...vazio, erro: "A chave da OpenAI não está configurada (Configurações › Inteligência artificial)." };
  const jaFeitas = new Set(pular);

  // só os ids (leve), na ordem dos blocos; os detalhes são lidos só para o lote
  const { data: todas, error } = await supabase.from("questoes").select("id, categoria")
    .eq("banco", "anac").eq("ativo", true).in("categoria", [...ORDEM_BLOCOS]).filter("explicacao", "match", EXPLICACAO_CITA_LETRA_PG)
    .order("created_at").order("id").limit(5000);
  if (error) return { ...vazio, erro: "Não foi possível ler as questões." };
  const ordem = (c: string | null) => ORDEM_BLOCOS.indexOf(c as (typeof ORDEM_BLOCOS)[number]);
  const fila = (todas ?? []).filter((q) => !jaFeitas.has(q.id)).sort((a, b) => ordem(a.categoria) - ordem(b.categoria));
  const loteIds = fila.slice(0, LOTE).map((q) => q.id);
  if (!loteIds.length) return { ...vazio, pular: [...jaFeitas] };
  const { data } = await supabase.from("questoes").select(`${CAMPOS}, explicacao, explicacao_alerta`).in("id", loteIds);
  const lote = (data ?? []) as QComExplicacao[];

  let feitas = 0, tokens = 0;
  const erros: string[] = [];
  await Promise.all(lote.map(async (q) => {
    jaFeitas.add(q.id);
    if (questaoFixa(q.alternativas)) return; // ordem nunca muda: a letra continua certa
    try {
      const r = await reescreverUma(supabase, cfg, q);
      tokens += r.tokens; feitas++;
    } catch (e) {
      erros.push(e instanceof Error ? e.message : "Erro ao reescrever.");
    }
  }));
  revalidatePath("/admin/questoes/explicacoes");
  return { feitas, pular: [...jaFeitas], restam: Math.max(0, fila.length - loteIds.length), bloco: lote[0]?.categoria ?? null, tokens, erros: [...new Set(erros)] };
}

/** Reescreve uma explicação sem citar letras (botão no cartão). */
export async function reescreverExplicacaoSemLetras(id: string): Promise<{ ok?: boolean; erro?: string }> {
  const supabase = await admin();
  const cfg = configIA();
  if (!cfg) return { erro: "A chave da OpenAI não está configurada." };
  if (!UUID.test(id)) return { erro: "Questão inválida." };
  const { data } = await supabase.from("questoes").select(`${CAMPOS}, explicacao, explicacao_alerta`).eq("id", id).single();
  if (!data?.explicacao) return { erro: "A questão não tem explicação." };
  try {
    await reescreverUma(supabase, cfg, data as QComExplicacao);
  } catch (e) {
    return { erro: e instanceof Error ? e.message : "Erro ao reescrever." };
  }
  revalidatePath("/admin/questoes/explicacoes");
  return { ok: true };
}
