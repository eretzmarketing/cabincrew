import { readFile } from "node:fs/promises";
import { cursoEmbraer, type IndiceEmbraer } from "@/lib/embraer";
import { arquivoEmbraer } from "@/lib/embraer-pacote";
import type { Config } from "@/lib/config";
import type { getUser } from "@/lib/supabase/server";

type Banco = Awaited<ReturnType<typeof getUser>>["supabase"];
export type PerguntaEmbraer = { q: string; o: string[]; a: number; e: string };
export type QuizMudado = Record<string, PerguntaEmbraer>;
export type AulaExtra = { titulo?: string; resumo?: string; video?: string; audio?: string; pdf?: string; texto?: string };

/** Curso com os textos e aulas mudados no admin. Sem o SQL 0102, vem com as aulas originais. */
export async function carregarEmbraer(supabase: Banco, cfg: Config) {
  const { data, error } = await supabase.rpc("embraer_indice");
  return { curso: cursoEmbraer(cfg, error ? [] : ((data ?? []) as IndiceEmbraer[])), semSql: !!error };
}

/** Perguntas mudadas no admin, por módulo. */
export async function quizMudado(supabase: Banco) {
  const { data } = await supabase.from("embraer_conteudo").select("modulo, dados").eq("aula", 0);
  return new Map(((data ?? []) as { modulo: number; dados: { quiz?: QuizMudado } }[]).map((l) => [l.modulo, l.dados?.quiz ?? {}]));
}

/** As 10 perguntas originais de um módulo (no simulado do pacote, as 10 primeiras de cada módulo são as do quiz). */
export async function quizOriginal(modulo: number): Promise<PerguntaEmbraer[]> {
  const a = await arquivoEmbraer("simulado/index.html");
  if (!a) return [];
  try {
    const m = (await readFile(a.caminho, "utf8")).match(/const B=(\[\[.*?\]\]),N=/);
    return (JSON.parse(m![1]) as [number, string, string[], number, string][]).filter((x) => x[0] === modulo).slice(0, 10).map(([, q, o, certa, e]) => ({ q, o, a: certa, e }));
  } catch {
    return [];
  }
}
