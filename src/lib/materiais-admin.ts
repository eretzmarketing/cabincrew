import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PessoaAluno } from "@/lib/campanhas";

export type LinhaDownload = { user_id: string; material: string; baixado_em: string; pessoa?: PessoaAluno; avatar_em?: string | null };

/** Downloads de materiais com os dados de cada aluno (nome, e-mail, WhatsApp, escola, origem). */
export async function listaDownloads(supabase: SupabaseClient) {
  const [{ data: d, error }, { data: pessoas }, { data: fotos }] = await Promise.all([
    supabase.from("material_downloads").select("user_id, material, baixado_em").order("baixado_em", { ascending: false }).limit(5000),
    supabase.rpc("admin_publico_campanha"),
    supabase.from("profiles").select("id, avatar_em").not("avatar_em", "is", null),
  ]);
  const porId = new Map(((pessoas ?? []) as PessoaAluno[]).map((p) => [p.id, p]));
  const foto = new Map(((fotos ?? []) as { id: string; avatar_em: string }[]).map((f) => [f.id, f.avatar_em]));
  const linhas: LinhaDownload[] = ((d ?? []) as LinhaDownload[]).map((l) => ({ ...l, pessoa: porId.get(l.user_id), avatar_em: foto.get(l.user_id) ?? null }));
  return { linhas, erro: !!error };
}
