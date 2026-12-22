import { cache } from "react";
import { cursoIdioma } from "@/lib/cursos-dados";
import { ehProdutoIdioma } from "@/lib/idioma-conteudo";
import { getUser } from "@/lib/supabase/server";

export type ModoCert = "jornada" | "progresso" | "prova" | "ambos";
export type SituacaoCert = {
  ativo: boolean; modo: ModoCert; min_progresso: number; min_nota: number; progresso: number;
  prova: string | null; nota_prova: number | null; concluido_em: string | null; pode: boolean | null; codigo: string | null;
};

/** Certificado do aluno logado num curso (SQL 0101). null = visitante; "sem-sql" = o banco ainda não tem a regra. */
export const situacaoCertificado = cache(async (curso: string): Promise<SituacaoCert | null | "sem-sql"> => {
  const { supabase, user } = await getUser();
  if (!user) return null;
  const { data, error } = await supabase.rpc("certificado_situacao", { p_curso: curso });
  if (error) return "sem-sql";
  const s = ((data ?? []) as SituacaoCert[])[0] ?? null;
  // idiomas: a prova final é o quiz da última aula (o banco devolve o número dela)
  if (s?.prova && ehProdutoIdioma(curso)) {
    const a = (await cursoIdioma(curso)).todas.find((x) => `${x.modulo}.${x.numero}` === s.prova);
    s.prova = `Quiz da aula ${s.prova}${a ? `, ${a.titulo}` : ""}`;
  }
  return s;
});

/** O que o aluno precisa fazer, com a posição dele em cada item. */
export function requisitosCert(s: SituacaoCert) {
  const itens: { texto: string; agora: string; ok: boolean }[] = [];
  if (s.modo === "jornada") itens.push({ texto: "Concluir toda a jornada do curso", agora: s.concluido_em ? "Concluída" : "Em andamento", ok: !!s.concluido_em });
  if (s.modo === "progresso" || s.modo === "ambos") itens.push({ texto: s.min_progresso === 100 ? "Concluir o curso inteiro" : `Concluir ${s.min_progresso}% do curso`, agora: `Você está em ${s.progresso}%`, ok: s.progresso >= s.min_progresso });
  if (s.modo === "prova" || s.modo === "ambos") itens.push({
    texto: `Tirar pelo menos ${s.min_nota}% na prova final${s.prova ? ` (${s.prova})` : ""}`,
    agora: s.nota_prova === null ? "Você ainda não fez" : `Sua melhor nota: ${s.nota_prova}%`, ok: (s.nota_prova ?? -1) >= s.min_nota,
  });
  return itens;
}
