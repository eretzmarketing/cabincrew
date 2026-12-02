"use server";

import { writeFile } from "node:fs/promises";
import { revalidatePath } from "next/cache";
import { ARQUIVO_PUSH, configPush, enviarPush, novasChaves } from "@/lib/push";
import { getUser } from "@/lib/supabase/server";

type Inscricao = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

/** O aluno ativou as notificações neste aparelho. */
export async function salvarInscricao(sub: Inscricao, aparelho: string): Promise<{ ok?: boolean; erro?: string }> {
  const { supabase, user } = await getUser();
  if (!user) return { erro: "Entre na sua conta para ativar as notificações." };
  const endpoint = String(sub?.endpoint ?? ""), p256dh = String(sub?.keys?.p256dh ?? ""), auth = String(sub?.keys?.auth ?? "");
  if (!/^https:\/\//.test(endpoint) || !p256dh || !auth) return { erro: "Não foi possível ativar neste aparelho." };
  // o mesmo aparelho pode trocar de conta: a inscrição passa a ser de quem está logado agora
  await supabase.from("push_inscricoes").delete().eq("endpoint", endpoint);
  const { error } = await supabase.from("push_inscricoes").insert({ user_id: user.id, endpoint: endpoint.slice(0, 1000), p256dh: p256dh.slice(0, 300), auth: auth.slice(0, 100), aparelho: aparelho.slice(0, 300) });
  return error ? { erro: "Não foi possível ativar agora. Tente de novo." } : { ok: true };
}

export async function removerInscricao(endpoint: string) {
  const { supabase, user } = await getUser();
  if (!user || !endpoint) return;
  await supabase.from("push_inscricoes").delete().eq("endpoint", endpoint).eq("user_id", user.id);
}

async function admin() {
  const { supabase, user, profile } = await getUser();
  if (!profile?.is_admin || !user) throw new Error("Acesso negado.");
  return { supabase, user };
}

/** Gera as chaves do servidor (só na primeira vez; gerar de novo desativa os aparelhos já inscritos). */
export async function gerarChavesPush(form: FormData) {
  const { supabase } = await admin();
  const trocar = form.get("trocar") === "sim";
  if (configPush() && !trocar) return;
  const k = novasChaves();
  await writeFile(ARQUIVO_PUSH, JSON.stringify({ publicKey: k.publicKey, privateKey: k.privateKey, contato: "mailto:contato@cabincrew.com.br", gerado_em: new Date().toISOString() }), { mode: 0o600 });
  if (trocar) await supabase.from("push_inscricoes").delete().neq("id", 0); // inscrições antigas não funcionam com as chaves novas
  revalidatePath("/admin/push");
}

export type ResultadoPush = { ok?: string; erro?: string };

export async function testarPush(): Promise<ResultadoPush> {
  const { supabase, user } = await admin();
  const r = await enviarPush(supabase, [user.id], { titulo: "Cabin Crew ✈️", texto: "Teste: as notificações no celular estão funcionando!", url: "/admin/push" });
  return r.aparelhos ? { ok: `Enviada para ${r.enviados} aparelho(s) seu(s).` } : { erro: "Você ainda não ativou as notificações em nenhum aparelho. Abra Minha conta no celular e toque em “Ativar notificações”." };
}

export async function enviarPushTodos(_: ResultadoPush, form: FormData): Promise<ResultadoPush> {
  const { supabase } = await admin();
  const titulo = String(form.get("titulo") ?? "").trim(), texto = String(form.get("texto") ?? "").trim();
  let url = String(form.get("url") ?? "").trim() || "/conta";
  if (!titulo || !texto) return { erro: "Preencha o título e a mensagem." };
  if (/^https?:\/\/(www\.)?cabincrew\.com\.br/i.test(url)) url = url.replace(/^https?:\/\/(www\.)?cabincrew\.com\.br/i, "") || "/";
  if (!url.startsWith("/") || url.startsWith("//")) return { erro: "O link precisa ser uma página do site (ex.: /simulados-anac)." };
  const r = await enviarPush(supabase, "todos", { titulo, texto, url });
  return { ok: `Enviada para ${r.enviados} aparelho(s)${r.falhas ? ` · ${r.falhas} não receberam (aparelho desligou as notificações)` : ""}.` };
}
