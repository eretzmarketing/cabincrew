"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Apaga o registro do download: o aluno pode baixar aquele material mais uma vez. */
export async function liberarDownload(form: FormData) {
  const { supabase, profile } = await getUser();
  if (!profile?.is_admin) return;
  const id = String(form.get("user_id") ?? "");
  const material = String(form.get("material") ?? "");
  if (!UUID.test(id) || !/^[a-z0-9-]{1,80}$/.test(material)) return;
  await supabase.from("material_downloads").delete().eq("user_id", id).eq("material", material);
  revalidatePath("/admin/materiais");
}
