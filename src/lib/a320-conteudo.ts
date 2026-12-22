import { readFile } from "node:fs/promises";
import { cursoA320, type IndiceA320 } from "@/lib/a320";
import { arquivoA320 } from "@/lib/a320-pacote";
import type { Config } from "@/lib/config";
import type { getUser } from "@/lib/supabase/server";

type Banco = Awaited<ReturnType<typeof getUser>>["supabase"];
export type PerguntaA320 = { q: string; o: string[]; a: number; e: string };
export type QuizMudado = Record<string, PerguntaA320>;
export type AulaExtra = { titulo?: string; resumo?: string; video?: string; audio?: string; pdf?: string; texto?: string };

/** Curso com os textos e aulas mudados no admin. Sem o SQL 0098, vem com as aulas originais. */
export async function carregarA320(supabase: Banco, cfg: Config) {
  const { data, error } = await supabase.rpc("a320_indice");
  return { curso: cursoA320(cfg, error ? [] : ((data ?? []) as IndiceA320[])), semSql: !!error };
}

/** Perguntas mudadas no admin, por módulo. */
export async function quizMudado(supabase: Banco) {
  const { data } = await supabase.from("a320_conteudo").select("modulo, dados").eq("aula", 0);
  return new Map(((data ?? []) as { modulo: number; dados: { quiz?: QuizMudado } }[]).map((l) => [l.modulo, l.dados?.quiz ?? {}]));
}

/** As 10 perguntas originais de um módulo (o simulado do pacote traz todas). */
export async function quizOriginal(modulo: number): Promise<PerguntaA320[]> {
  const a = await arquivoA320("simulado/index.html");
  if (!a) return [];
  try {
    const m = (await readFile(a.caminho, "utf8")).match(/const B=(\[\[.*?\]\]),N=/);
    return (JSON.parse(m![1]) as [number, string, string[], number, string][]).filter((x) => x[0] === modulo).map(([, q, o, certa, e]) => ({ q, o, a: certa, e }));
  } catch {
    return [];
  }
}
