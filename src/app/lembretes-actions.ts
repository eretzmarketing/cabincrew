"use server";

import { revalidatePath } from "next/cache";
import { frasesLembrete, lerRegras, linkDoCurso, rodarLembretes } from "@/lib/lembretes";
import { configMP } from "@/lib/mercadopago";
import { enviarPush } from "@/lib/push";
import { getUser } from "@/lib/supabase/server";
import { enviarWhatsapp, whatsappConfigurado } from "@/lib/whatsapp";

type Estado = { ok?: boolean; msg?: string; erro?: string };

async function admin() {
  const ctx = await getUser();
  if (!ctx.profile?.is_admin) throw new Error("Acesso negado");
  return ctx;
}

/** Admin: salva as regras dos lembretes automáticos. */
export async function salvarRegrasLembretes(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase } = await admin();
  const regras = lerRegras({
    ligado: fd.get("ligado") === "on", cursos: fd.get("cursos") === "on", anac: fd.get("anac") === "on",
    whatsapp: fd.get("whatsapp") === "on", push: fd.get("push") === "on",
    dias_cursos: fd.get("dias_cursos"), dias_anac: fd.get("dias_anac"), intervalo: fd.get("intervalo"), maximo: fd.get("maximo"), por_rodada: fd.get("por_rodada"),
  });
  const { error } = await supabase.from("configuracoes").upsert({ chave: "lembretes", valor: regras, updated_at: new Date().toISOString() }, { onConflict: "chave" });
  if (error) return { erro: "Não foi possível salvar. Confira se o SQL 0103_lembretes.sql já foi rodado." };
  revalidatePath("/admin/lembretes");
  return { ok: true, msg: regras.ligado ? "Salvo ✓ Os lembretes saem de hora em hora, das 9h às 19h." : "Salvo ✓ Os lembretes estão desligados." };
}

/** Admin: manda uma rodada agora (mesmas regras, sem esperar o horário agendado). */
export async function enviarLembretesAgora(): Promise<Estado> {
  const { supabase } = await admin();
  const chave = configMP()?.chave;
  if (!chave) return { erro: "Falta a chave do site (Configurações › Pagamentos)." };
  const { data } = await supabase.from("configuracoes").select("valor").eq("chave", "lembretes").maybeSingle();
  const regras = lerRegras(data?.valor);
  if (!regras.ligado) return { erro: "Ligue os lembretes e salve antes de enviar." };
  const r = await rodarLembretes(chave, regras);
  revalidatePath("/admin/lembretes");
  if ("aviso" in r && r.aviso) return { erro: r.aviso };
  return { ok: true, msg: r.fila ? `Rodada feita ✓ ${r.whatsapp} por WhatsApp/SMS, ${r.celular} no celular${r.erros ? `, ${r.erros} com erro` : ""}.` : "Ninguém para lembrar agora." };
}

/** Admin: recebe um lembrete de exemplo no próprio WhatsApp e celular (não entra no histórico). */
export async function testarLembrete(numero?: string): Promise<Estado> {
  const { supabase, user, profile } = await admin();
  const f = frasesLembrete({ nome: (profile?.nome || "").split(" ")[0], publico: "curso", curso: "head-hunter", curso_nome: "Head Hunter", comecou: true, dias: 5 });
  const { data: m } = await supabase.from("whatsapp_modelos").select("texto").eq("evento", "lembrete_curso").maybeSingle();
  const { data: p } = await supabase.from("profiles").select("whatsapp").eq("id", user!.id).maybeSingle();
  const link = linkDoCurso("head-hunter");
  const texto = (m?.texto ?? `Oi, {nome}! {situacao} {dica}\n\n{link}`)
    .replaceAll("{nome}", (profile?.nome || "").split(" ")[0] || "tudo bem").replaceAll("{situacao}", f.situacao).replaceAll("{dica}", f.dica)
    .replaceAll("{curso}", "Head Hunter").replaceAll("{dias}", "5").replaceAll("{link}", link).replaceAll("{sair}", link.replace("/head-hunter", "/conta/notificacoes"));
  const partes: string[] = [];
  // número digitado na tela (ou o WhatsApp da conta do admin)
  const dig = (numero ?? "").replace(/\D/g, "");
  const destino = dig ? `+${dig.length <= 11 ? `55${dig}` : dig}` : p?.whatsapp ?? "";
  if (dig && (dig.length < 10 || dig.length > 13)) return { erro: "Número inválido. Digite com DDD, por exemplo (11) 98765-4321." };
  if (!destino) partes.push("sem WhatsApp: digite um número no campo");
  else if (!whatsappConfigurado()) partes.push("WhatsApp não está conectado no admin");
  else { const r = await enviarWhatsapp(destino, `[TESTE] ${texto}`); partes.push(r.ok ? `WhatsApp enviado para ${destino}` : `WhatsApp para ${destino}: ${r.erro}`); }
  const push = await enviarPush(supabase, [user!.id], { titulo: f.titulo, texto: f.texto, url: "/head-hunter" });
  partes.push(push.enviados ? "notificação enviada ao seu celular" : "sem celular com notificações ativas nesta conta");
  return { ok: true, msg: `Teste: ${partes.join(" · ")}.` };
}

/** Aluno: liga/desliga os lembretes para estudar. */
export async function meusLembretes(ligado: boolean): Promise<Estado> {
  const { supabase, user } = await getUser();
  if (!user) return { erro: "Entre na sua conta." };
  const { error } = await supabase.rpc("meus_lembretes", { p_ligado: ligado });
  if (error) return { erro: "Não foi possível salvar agora." };
  revalidatePath("/conta/notificacoes");
  return { ok: true, msg: ligado ? "Lembretes ligados ✓" : "Lembretes desligados ✓" };
}
