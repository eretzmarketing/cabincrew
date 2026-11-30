import type { SupabaseClient } from "@supabase/supabase-js";

/** Conta marcada como instrutor (Admin › ficha do aluno › Acessos). Sem o SQL 0083, ninguém é instrutor. */
export async function ehInstrutor(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase.from("instrutores").select("user_id").eq("user_id", userId).maybeSingle();
  return !error && !!data;
}
