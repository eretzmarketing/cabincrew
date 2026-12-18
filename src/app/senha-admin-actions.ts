"use server";

import { revalidatePath } from "next/cache";
import { enviarSMS, numeroSMS, smsConfigurado } from "@/lib/sms";
import { getUser } from "@/lib/supabase/server";
import { normalizarTelefone } from "@/lib/telefone";
import { enviarWhatsapp } from "@/lib/whatsapp";

type Estado = { ok?: boolean; msg?: string; erro?: string };
const ID = /^[0-9a-f-]{36}$/i;
const OCULTA = "••••••••";

async function admin() {
  const ctx = await getUser();
  if (!ctx.profile?.is_admin) throw new Error("Acesso negado");
  return ctx;
}

/** Admin: define uma nova senha para o aluno. A senha não é guardada (só o hash, no Supabase Auth). */
export async function trocarSenhaAluno(alunoId: string, senha: string): Promise<Estado> {
  const { supabase } = await admin();
  if (!ID.test(alunoId)) return { erro: "Aluno inválido." };
  if (senha.length < 8 || senha.length > 72) return { erro: "A senha precisa ter de 8 a 72 caracteres." };
  if (/\s/.test(senha)) return { erro: "A senha não pode ter espaços." };
  const { error } = await supabase.rpc("admin_trocar_senha", { p_user: alunoId, p_senha: senha });
  if (error) {
    if (error.message.includes("admin_trocar_senha")) return { erro: "Falta rodar o SQL 0096_admin_trocar_senha.sql no Supabase." };
    return { erro: "Não foi possível trocar a senha." };
  }
  return { ok: true, msg: "Senha trocada ✓ O aluno já entra com a nova senha." };
}

/** Admin: manda a nova senha ao aluno por WhatsApp ou SMS. No histórico a senha aparece escondida. */
export async function enviarSenhaAluno(alunoId: string, senha: string, canal: "whatsapp" | "sms"): Promise<Estado> {
  const { supabase } = await admin();
  if (!ID.test(alunoId) || senha.length < 8 || senha.length > 72) return { erro: "Dados inválidos." };
  const [{ data: p }, { data: linha }] = await Promise.all([
    supabase.from("profiles").select("nome, apelido, whatsapp").eq("id", alunoId).maybeSingle(),
    supabase.rpc("admin_hh_alunos", { p_busca: "", p_id: alunoId }),
  ]);
  if (!p) return { erro: "Aluno não encontrado." };
  const telefone = normalizarTelefone(p.whatsapp ?? "");
  if (!telefone) return { erro: "O aluno não tem um WhatsApp válido no perfil." };
  const email = ((linha ?? []) as { email: string | null }[])[0]?.email ?? null;
  const nome = (p.nome || p.apelido || "").split(" ")[0];
  const ref = `senha-${Date.now()}`;

  if (canal === "sms") {
    if (!smsConfigurado()) return { erro: "O SMS não está ligado (Configurações › WhatsApp e SMS)." };
    if (!numeroSMS(telefone)) return { erro: "SMS só vai para celulares do Brasil." };
    const texto = (s: string) => `Cabin Crew: sua nova senha e ${s} . Entre em cabincrew.com.br/entrar com seu e-mail. Depois voce pode troca-la em Minha conta.`;
    const r = await enviarSMS(telefone, texto(senha), ref);
    await supabase.rpc("sms_registrar", { p_evento: "senha", p_telefone: telefone, p_texto: texto(OCULTA), p_status: r.ok ? "enviada" : "erro", p_erro: r.ok ? null : r.erro });
    revalidatePath("/admin/whatsapp/historico");
    return r.ok ? { ok: true, msg: `SMS com a nova senha enviado para ${telefone} ✓` } : { erro: `SMS não enviado: ${r.erro}` };
  }

  const texto = (s: string) =>
    `Olá${nome ? `, ${nome}` : ""}! A equipe Cabin Crew criou uma nova senha para você.\n\n` +
    (email ? `E-mail de acesso: ${email}\n` : "") +
    `Nova senha: *${s}*\n\n` +
    `Entre em https://cabincrew.com.br/entrar\nSe quiser, troque a senha depois em Minha conta.`;
  const r = await enviarWhatsapp(telefone, texto(senha));
  await supabase.from("whatsapp_envios").insert({
    user_id: alunoId, evento: "senha", ref, telefone, texto: texto(OCULTA),
    status: r.ok ? "enviada" : r.status, erro: r.ok ? null : r.erro,
  });
  revalidatePath("/admin/whatsapp/historico");
  return r.ok ? { ok: true, msg: `WhatsApp com a nova senha enviado para ${telefone} ✓` } : { erro: `WhatsApp não enviado: ${r.erro}` };
}
