"use server";

import { revalidatePath } from "next/cache";
import { ORDEM_BLOCOS, gerarExplicacao, type QuestaoParaExplicar } from "@/lib/explicacoes";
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
