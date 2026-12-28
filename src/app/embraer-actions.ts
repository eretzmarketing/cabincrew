"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cursoEmbraer } from "@/lib/embraer";
import { situacaoEmbraer } from "@/lib/embraer-gate";
import { enviarSMS } from "@/lib/sms";
import { getUser } from "@/lib/supabase/server";
import { enviarEmail } from "@/lib/suporte";
import { normalizarTelefone } from "@/lib/telefone";
import { enviarWhatsapp } from "@/lib/whatsapp";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://cabincrew.com.br").replace(/\/$/, "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PAINEL = "/admin/cursos/embraer/alunos";

/* ------------------------------------------------------------------ aluno */

/** "Estou ciente" do aviso inicial. */
export async function estouCienteEmbraer(form: FormData) {
  const next = String(form.get("next") ?? "");
  const destino = /^\/embraer\/(aula\/(10|[1-9]|simulado)\/abrir|extra\/\d+\.\d+)$/.test(next) ? next : "/embraer";
  const { supabase, estado, cfg } = await situacaoEmbraer();
  if (estado === "introducao") {
    const h = await headers();
    const { error } = await supabase.rpc("embraer_estou_ciente", {
      p_versao: cursoEmbraer(cfg).introducao.versao, p_ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null, p_navegador: h.get("user-agent"),
    });
    if (error) redirect("/embraer/introducao?erro=1");
  }
  revalidatePath("/embraer", "layout");
  redirect(destino);
}

export async function usarConviteEmbraer(form: FormData) {
  const token = String(form.get("token") ?? "");
  const { supabase, user } = await getUser();
  if (!/^[a-f0-9]{24}$/.test(token) || !user) redirect(`/embraer/convite/${token}`);
  const { data } = await supabase.rpc("embraer_convite_usar", { p_token: token });
  if (data !== true) redirect(`/embraer/convite/${token}?erro=1`);
  revalidatePath("/embraer", "layout");
  redirect("/embraer");
}

/* ------------------------------------------------------------------ admin */

async function admin() {
  const ctx = await getUser();
  if (!ctx.profile?.is_admin) throw new Error("Acesso negado");
  return ctx;
}
type Banco = Awaited<ReturnType<typeof admin>>["supabase"];

export type AcaoEmbraer = "bloquear" | "desbloquear" | "resetar" | "remover";
const FEITO: Record<AcaoEmbraer, [string, string]> = {
  bloquear: ["aluno bloqueado", "alunos bloqueados"], desbloquear: ["aluno desbloqueado", "alunos desbloqueados"],
  resetar: ["aluno vai recomeçar do zero", "alunos vão recomeçar do zero"], remover: ["aluno removido", "alunos removidos"],
};

export async function acaoAlunosEmbraer(ids: string[], acao: AcaoEmbraer): Promise<{ ok?: string; erro?: string }> {
  const { supabase } = await admin();
  const lista = [...new Set(ids)].filter((i) => UUID.test(i));
  if (!lista.length || !FEITO[acao]) return { erro: "Marque pelo menos um aluno." };
  const { data, error } = await supabase.rpc("admin_embraer_acao", { p_ids: lista, p_acao: acao });
  if (error) return { erro: "Não foi possível fazer agora. Tente de novo." };
  revalidatePath(PAINEL);
  const n = Number(data ?? 0);
  return { ok: `${n} ${FEITO[acao][n === 1 ? 0 : 1]}.` };
}

export type Achado = { id: string; nome: string | null; email: string | null; whatsapp: string | null; no_curso: boolean };
export async function buscarParaEmbraer(busca: string): Promise<Achado[]> {
  const { supabase } = await admin();
  const { data } = await supabase.rpc("admin_embraer_buscar", { p_busca: busca.slice(0, 80) });
  return (data ?? []) as Achado[];
}

export type Canal = "auto" | "whatsapp" | "sms" | "email" | "nenhum";
type Envio = { envio: "whatsapp" | "sms" | "email" | "nenhum" | "erro"; erro?: string };

/** Avisa a pessoa pelo canal escolhido. Automático: WhatsApp; se falhar, SMS; se falhar, e-mail. */
async function avisar(supabase: Banco, canal: Canal, p: { nome: string; telefone: string | null; email: string | null; userId?: string }, link: string, novo: boolean): Promise<Envio> {
  if (canal === "nenhum") return { envio: "nenhum" };
  const primeiro = p.nome.split(" ")[0];
  const oi = primeiro ? `Oi, ${primeiro}!` : "Oi!";
  const passo = novo ? "Crie sua conta grátis para começar:" : "Entre com a sua conta para começar:";
  const erros: string[] = [];
  const tenta = (c: Canal) => canal === c || canal === "auto";
  if (tenta("whatsapp") && p.telefone) {
    const texto = `✈️ ${oi} A Cabin Crew liberou para você o curso *Familiarização Embraer*.\n\nÉ grátis: aulas narradas, simuladores e quizzes para você conhecer o avião.\n\n${passo}\n👉 ${link}`;
    const r = await enviarWhatsapp(p.telefone, texto);
    await supabase.from("whatsapp_envios").insert({ user_id: p.userId ?? null, evento: "manual", ref: `embraer-${Date.now()}`, telefone: p.telefone, texto, status: r.ok ? "enviada" : r.status, erro: r.ok ? null : r.erro });
    if (r.ok) return { envio: "whatsapp" };
    erros.push(`WhatsApp: ${r.erro}`);
  }
  if (tenta("sms") && p.telefone) {
    const texto = `Cabin Crew: ${primeiro ? `${primeiro}, voce` : "voce"} ganhou o curso gratis Familiarizacao Embraer. Acesse: ${link}`;
    const r = await enviarSMS(p.telefone, texto, "embraer");
    await supabase.rpc("sms_registrar", { p_evento: "manual", p_telefone: p.telefone, p_texto: texto, p_status: r.ok ? "enviada" : "erro", p_erro: r.ok ? null : r.erro });
    if (r.ok) return { envio: "sms" };
    erros.push(`SMS: ${r.erro}`);
  }
  if (tenta("email") && p.email) {
    const r = await enviarEmail({
      para: p.email, assunto: "Seu curso Familiarização Embraer está liberado", linhas: [],
      texto: `${oi}\n\nA Cabin Crew liberou para você o curso Familiarização Embraer. É grátis: aulas narradas, simuladores e quizzes para você conhecer o avião.\n\n${passo.replace(":", ", pelo botão abaixo.")}`,
      link: { url: link, rotulo: "Abrir o curso" },
    });
    if (r.ok) return { envio: "email" };
    erros.push(`E-mail: ${r.erro}`);
  }
  return { envio: "erro", erro: erros.join(" · ") || (canal === "email" ? "Falta o e-mail." : "Falta o telefone.") };
}

export type ResultadoPessoa = { nome: string; tipo?: "aluno" | "convite"; envio?: Envio["envio"]; erro?: string; link?: string };

/**
 * Adiciona uma pessoa ao curso. Cadastrada (pelo e-mail ou telefone): entra na hora. Sem cadastro: recebe um convite.
 * A tela chama uma vez por pessoa, para mostrar o andamento e não estourar o tempo da página.
 */
export async function adicionarPessoaEmbraer(d: { id?: string; nome?: string; telefone?: string; email?: string; canal: Canal }): Promise<ResultadoPessoa> {
  const { supabase } = await admin();
  const canal: Canal = ["auto", "whatsapp", "sms", "email", "nenhum"].includes(d.canal) ? d.canal : "auto";
  const nome = String(d.nome ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  const email = String(d.email ?? "").trim().toLowerCase().slice(0, 160) || null;
  const telefone = d.telefone?.trim() ? normalizarTelefone(d.telefone) : null;
  const rotulo = nome || email || d.telefone || "Pessoa";
  if (d.telefone?.trim() && !telefone) return { nome: rotulo, erro: "Telefone inválido. Use o DDD e o número." };
  if (email && !EMAIL.test(email)) return { nome: rotulo, erro: "E-mail inválido." };

  let aluno: Achado | undefined;
  if (d.id && UUID.test(d.id)) aluno = { id: d.id, nome, email, whatsapp: telefone, no_curso: false };
  else {
    if (!telefone && !email) return { nome: rotulo, erro: "Informe o telefone ou o e-mail." };
    for (const b of [email, telefone]) {
      if (aluno || !b) continue;
      const { data, error } = await supabase.rpc("admin_embraer_buscar", { p_busca: b, p_exato: true });
      if (error) return { nome: rotulo, erro: "Rode o SQL 0102_embraer.sql no Supabase." };
      aluno = ((data ?? []) as Achado[])[0];
    }
  }

  if (aluno) {
    const { data, error } = await supabase.rpc("admin_embraer_acao", { p_ids: [aluno.id], p_acao: "adicionar" });
    if (error || !data) return { nome: rotulo, erro: "Não foi possível adicionar agora." };
    const link = `${SITE}/embraer`;
    const e = await avisar(supabase, canal, { nome: aluno.nome || nome, telefone: aluno.whatsapp ?? telefone, email: aluno.email ?? email, userId: aluno.id }, link, false);
    revalidatePath(PAINEL);
    return { nome: aluno.nome || rotulo, tipo: "aluno", envio: e.envio, erro: e.erro, link };
  }

  // convite ainda aberto para o mesmo contato: usa o mesmo link
  const filtro = [email && `email.eq."${email}"`, telefone && `telefone.eq."${telefone}"`].filter(Boolean).join(",");
  const { data: aberto, error: e1 } = await supabase.from("embraer_convites").select("token").is("usado_em", null).or(filtro).limit(1).maybeSingle();
  if (e1) return { nome: rotulo, erro: "Não foi possível convidar agora." };
  const token = (aberto as { token: string } | null)?.token ?? randomBytes(12).toString("hex");
  const { error } = await supabase.from("embraer_convites").upsert({ token, nome: nome || null, telefone, email }, { onConflict: "token" });
  if (error) return { nome: rotulo, erro: "Não foi possível criar o convite." };
  return { nome: rotulo, tipo: "convite", ...(await enviarConvite(supabase, token, canal)) };
}

async function enviarConvite(supabase: Banco, token: string, canal: Canal) {
  const { data } = await supabase.from("embraer_convites").select("nome, telefone, email").eq("token", token).maybeSingle();
  const c = data as { nome: string | null; telefone: string | null; email: string | null } | null;
  const link = `${SITE}/embraer/convite/${token}`;
  if (!c) return { erro: "Convite não encontrado.", link };
  const e = await avisar(supabase, canal, { nome: c.nome ?? "", telefone: c.telefone, email: c.email }, link, true);
  await supabase.from("embraer_convites").update({ envio: e.envio, envio_erro: e.erro ?? null, enviado_em: e.envio === "nenhum" || e.envio === "erro" ? null : new Date().toISOString() }).eq("token", token);
  revalidatePath(PAINEL);
  return { envio: e.envio, erro: e.erro, link };
}

export async function reenviarConviteEmbraer(token: string, canal: Canal): Promise<ResultadoPessoa> {
  const { supabase } = await admin();
  if (!/^[a-f0-9]{24}$/.test(token)) return { nome: "", erro: "Convite inválido." };
  return { nome: "", tipo: "convite", ...(await enviarConvite(supabase, token, canal)) };
}

export async function cancelarConviteEmbraer(token: string) {
  const { supabase } = await admin();
  if (/^[a-f0-9]{24}$/.test(token)) await supabase.from("embraer_convites").delete().eq("token", token).is("usado_em", null);
  revalidatePath(PAINEL);
}
