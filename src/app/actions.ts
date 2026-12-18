"use server";

import { revalidatePath } from "next/cache";
import { avisarAluno, avisarInteressado, clienteDaSessao, enviarReservaPublica } from "@/lib/whatsapp";
import { after } from "next/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { VERSAO_LEGAL } from "@/lib/legal";
import { createClient, getUser } from "@/lib/supabase/server";
import { enviarEmailRecuperacao } from "@/lib/supabase/recuperacao";
import { slugify } from "@/lib/forum";
import { getConfig } from "@/lib/config";
import { paisPorIso, telefoneInternacional } from "@/lib/paises";

export type FormState = { ok?: boolean; erro?: string; msg?: string } | undefined;

/* ---------- Lista de espera do Head Hunter ---------- */
export async function entrarListaEspera(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { erro: "Digite um e-mail válido." };
  const supabase = await createClient();
  const { error } = await supabase.from("lista_espera").insert({ email });
  if (error && error.code !== "23505") return { erro: "Não foi possível salvar agora. Tente de novo." };
  return { ok: true, msg: "Pronto! Avisaremos você quando o Head Hunter abrir." };
}

/* ---------- "Quero ser avisado(a)" da página Em breve ---------- */
export async function queroSerAvisado(_: FormState, form: FormData): Promise<FormState> {
  if (String(form.get("site") ?? "")) return { ok: true }; // campo invisível: só robôs preenchem
  const nome = String(form.get("nome") ?? "").trim().replace(/\s+/g, " ");
  const pais = paisPorIso(String(form.get("pais") ?? "BR")) ?? paisPorIso("BR")!;
  if (nome.length < 3 || !nome.includes(" ")) return { erro: "Digite seu nome completo." };
  const telefone = telefoneInternacional(pais, String(form.get("telefone") ?? ""));
  if (!telefone) return { erro: "Confira o número do celular, com DDD." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("quero_ser_avisado", { p_nome: nome.slice(0, 120), p_telefone: telefone, p_pais: pais.iso });
  if (error) {
    console.error("[quero_ser_avisado]", error.message);
    return { erro: "Não foi possível salvar agora. Tente de novo em instantes." };
  }
  avisarInteressado(supabase, telefone);
  return { ok: true, msg: nome.split(" ")[0] };
}

/* ---------- Cadastro e login (e-mail + senha, sem confirmação por e-mail) ---------- */
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function destinoSeguro(form: FormData) {
  return seguro(String(form.get("next") || "/inicio"));
}

/** Aceita (11) 98765-4321, 11987654321, +55 11 98765-4321… e devolve +5511987654321 */
/** WhatsApp no formato internacional (+5511987654321), validado pela máscara do país escolhido. */
function normalizarWhatsapp(form: FormData) {
  const bruto = String(form.get("whatsapp") ?? "");
  const pais = paisPorIso(String(form.get("whatsapp_pais") ?? ""));
  const d = bruto.replace(/\D/g, "");
  if (pais) return d.startsWith(pais.ddi) ? telefoneInternacional(pais, d.slice(pais.ddi.length)) : null;
  // formulários antigos (só Brasil, sem o país)
  const local = d.startsWith("55") && d.length >= 12 ? d.slice(2) : d;
  return local.length === 10 || local.length === 11 ? `+55${local}` : null;
}

const MSG_BLOQUEADO = "Não é possível criar uma conta com este número de WhatsApp. Se acha que é um engano, escreva para hello@cabincrew.com.br.";

export async function cadastrar(_: FormState, form: FormData): Promise<FormState> {
  if ((await getConfig()).manutencao) return { erro: "Os cadastros estão fechados no momento. Volte em breve." };
  const nome = String(form.get("nome") ?? "").trim().replace(/\s+/g, " ");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const whatsapp = normalizarWhatsapp(form);
  const escolaSel = String(form.get("escola") ?? "");
  const escola = (escolaSel === "__outra" ? String(form.get("escola_outra") ?? "") : escolaSel).trim();
  const senha = String(form.get("senha") ?? "");

  if (nome.length < 2 || nome.length > 80) return { erro: "Informe seu nome." };
  if (!EMAIL_RE.test(email)) return { erro: "Digite um e-mail válido." };
  if (!whatsapp) return { erro: "Digite um WhatsApp válido, com o DDD (ou o código de área do país)." };
  if (escola.length < 2) return { erro: "Informe sua escola de aviação." };
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (form.get("aceite") !== "on") return { erro: "Para criar a conta, aceite os Termos de Uso, a Política de Privacidade e as Regras do fórum." };

  const supabase = await createClient();
  // WhatsApp de conta banida não abre conta nova (SQL 0092; o banco também barra)
  const { data: banido } = await supabase.rpc("whatsapp_banido", { p_whatsapp: whatsapp });
  if (banido === true) return { erro: MSG_BLOQUEADO };
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: { nome, whatsapp, escola: escola.slice(0, 120) } },
  });
  if (error) {
    if (/registered|already/i.test(error.message)) return { erro: "Este e-mail já tem cadastro. Use a aba Entrar." };
    if (/cadastro_bloqueado/.test(error.message)) return { erro: MSG_BLOQUEADO };
    if (/password/i.test(error.message)) return { erro: "Escolha uma senha mais forte (letras e números, 8+ caracteres)." };
    return { erro: "Não foi possível criar a conta agora. Tente de novo em instantes." };
  }
  if (!data.session) {
    return { erro: "Conta criada, mas o login automático está desativado no Supabase (desligue “Confirm email”)." };
  }
  const sessao = clienteDaSessao(data.session.access_token);
  // prova do aceite: quem, quando, versão dos textos, IP e navegador
  const h = await headers();
  await sessao.from("aceites").insert({
    user_id: data.user!.id, email, documentos: ["termos", "privacidade", "regras"], versao: VERSAO_LEGAL, contexto: "cadastro",
    ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim().slice(0, 100) || null, navegador: (h.get("user-agent") ?? "").slice(0, 300) || null,
  });
  avisarAluno(sessao, "boas_vindas");
  revalidatePath("/", "layout");
  // tela de boas-vindas (simulados ANAC grátis); quem veio de uma página específica (ex.: comprar) continua para lá depois
  const destino = destinoSeguro(form);
  redirect(destino === "/inicio" || destino === "/head-hunter" ? "/boas-vindas" : `/boas-vindas?next=${encodeURIComponent(destino)}`);
}

export async function entrar(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const senha = String(form.get("senha") ?? "");
  if (!EMAIL_RE.test(email) || !senha) return { erro: "Preencha e-mail e senha." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { erro: "E-mail ou senha incorretos." };
  revalidatePath("/", "layout");
  redirect(destinoSeguro(form));
}

export async function esqueciSenha(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { erro: "Digite um e-mail válido." };
  const h = await headers();
  const origem = process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  await enviarEmailRecuperacao(email, origem);
  return { ok: true, msg: "Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha. Confira também o spam." };
}

export async function definirNovaSenha(_: FormState, form: FormData): Promise<FormState> {
  const senha = String(form.get("senha") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  const { supabase, user } = await getUser();
  if (!user) redirect("/entrar?modo=esqueci");
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) return { erro: "Não foi possível trocar a senha. Escolha outra e tente de novo." };
  return { ok: true, msg: "Senha atualizada." };
}

export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function salvarPerfil(_: FormState, form: FormData): Promise<FormState> {
  const nome = String(form.get("nome") ?? "").trim().replace(/\s+/g, " ");
  if (nome.length < 2 || nome.length > 80) return { erro: "Informe seu nome." };
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/entrar?modo=entrar");
  // admin editando o perfil de um aluno
  const alunoId = String(form.get("aluno_id") ?? "");
  const alvo = alunoId && profile?.is_admin && /^[0-9a-f-]{36}$/i.test(alunoId) ? alunoId : user.id;
  // o aluno não troca WhatsApp nem escola depois de preenchidos (só o admin; SQL 0095 garante no banco)
  const podeZap = alvo !== user.id || !!profile?.is_admin || !profile?.whatsapp;
  const podeEscola = alvo !== user.id || !!profile?.is_admin || !profile?.escola?.trim();
  const dados: Record<string, string> = { nome };
  if (podeZap) {
    const whatsapp = normalizarWhatsapp(form);
    if (!whatsapp) return { erro: "WhatsApp inválido. Confira o país e o número com DDD." };
    dados.whatsapp = whatsapp;
  }
  if (podeEscola) {
    const escolaSel = String(form.get("escola") ?? "");
    const escola = (escolaSel === "__outra" ? String(form.get("escola_outra") ?? "") : escolaSel).trim();
    if (escola.length < 2) return { erro: "Informe sua escola de aviação." };
    dados.escola = escola.slice(0, 120);
  }
  if (alvo !== user.id) {
    const apelido = String(form.get("apelido") ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
    if (apelido.length >= 2) dados.apelido = apelido;
  }
  const { error } = await supabase.from("profiles").update(dados).eq("id", alvo);
  if (error) return { erro: /cadastro_bloqueado/.test(error.message) ? "Este número de WhatsApp não pode ser usado. Se acha que é um engano, fale com o suporte." : "Não foi possível salvar." };
  revalidatePath("/", "layout");
  return { ok: true, msg: alvo !== user.id ? "Dados do aluno atualizados." : "Dados atualizados." };
}

/* ---------- Relatos ---------- */
export async function publicarRelato(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await getUser();
  if (!user) redirect("/entrar?modo=entrar");

  const slug = String(form.get("slug") ?? "");
  const fase = Number(form.get("fase"));
  const texto = String(form.get("texto") ?? "").trim();
  const data = String(form.get("data_etapa") ?? "");
  const participantes = form.get("participantes") ? Number(form.get("participantes")) : null;

  if (!(fase >= 1 && fase <= 7)) return { erro: "Escolha a fase que você está relatando." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return { erro: "Informe a data da etapa." };
  if (new Date(data) > new Date()) return { erro: "A data da etapa não pode estar no futuro." };
  if (!form.get("resultado")) return { erro: "Informe o resultado até agora." };
  if (texto.length < 40) return { erro: "Conte um pouco mais: o relato precisa de pelo menos 40 caracteres." };
  if (texto.length > 3000) return { erro: "O relato pode ter no máximo 3.000 caracteres." };
  if (form.get("declaracao") !== "on") return { erro: "Confirme que não reproduziu questões e que viveu o que relatou." };
  if (participantes !== null && !(participantes >= 1 && participantes <= 500)) return { erro: "Número de participantes inválido." };

  const { data: sel } = await supabase.from("selecoes").select("id").eq("slug", slug).single();
  if (!sel) return { erro: "Seleção não encontrada." };

  const { error } = await supabase.from("relatos").insert({
    selecao_id: sel.id,
    fase_id: fase,
    autor_id: user.id,
    anonimo: form.get("anonimo") === "on",
    base: String(form.get("base") ?? "").trim().toUpperCase().slice(0, 10) || null,
    data_etapa: data,
    formato: form.get("formato") === "presencial" ? "presencial" : "online",
    duracao: String(form.get("duracao") ?? "").trim().slice(0, 40) || null,
    participantes,
    resultado: form.get("resultado"),
    texto,
  });
  if (error) return { erro: "Não foi possível publicar agora. Tente de novo." };

  revalidatePath(`/forum/${slug}`);
  redirect(`/forum/${slug}?fase=${fase}&publicado=1`);
}

export async function alternarConfirmacao(form: FormData) {
  const { supabase, user } = await getUser();
  const slug = String(form.get("slug"));
  if (!user) redirect(`/entrar?modo=cadastro&next=/forum/${slug}`);
  const relatoId = String(form.get("relato_id"));
  if (form.get("confirmei") === "true") {
    await supabase.from("confirmacoes").delete().eq("relato_id", relatoId).eq("user_id", user.id);
  } else {
    await supabase.from("confirmacoes").insert({ relato_id: relatoId, user_id: user.id });
  }
  revalidatePath(`/forum/${slug}`);
}

export async function denunciar(form: FormData) {
  const { supabase, user } = await getUser();
  const slug = String(form.get("slug"));
  if (!user) redirect(`/entrar?modo=cadastro&next=/forum/${slug}`);
  await supabase.from("denuncias").insert({
    relato_id: String(form.get("relato_id")),
    user_id: user.id,
    motivo: String(form.get("motivo") || "Denúncia pelo site"),
  });
  revalidatePath(`/forum/${slug}`);
  redirect(`/forum/${slug}?fase=${form.get("fase")}&denunciado=1`);
}

export async function apagarMeuRelato(form: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/entrar?modo=entrar");
  const slug = String(form.get("slug"));
  await supabase.from("relatos").delete().eq("id", String(form.get("relato_id"))).eq("autor_id", user.id);
  revalidatePath(`/forum/${slug}`);
}

/* ---------- Moderação (somente admin; o banco também bloqueia) ---------- */
async function exigirAdmin() {
  const ctx = await getUser();
  if (!ctx.profile?.is_admin) redirect("/");
  return ctx;
}

export async function criarSelecao(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await exigirAdmin();
  const companhiaId = Number(form.get("companhia_id"));
  const base = String(form.get("base") ?? "").trim().toUpperCase();
  const mes = String(form.get("mes") ?? ""); // AAAA-MM
  if (!companhiaId || !base || !/^\d{4}-\d{2}$/.test(mes)) return { erro: "Preencha companhia, base e mês." };

  const { data: comp } = await supabase.from("companhias").select("slug").eq("id", companhiaId).single();
  const slug = slugify(`${comp?.slug ?? "selecao"}-${base}-${mes}`);
  const { error } = await supabase.from("selecoes").insert({
    companhia_id: companhiaId,
    base,
    base_nome: String(form.get("base_nome") ?? "").trim() || null,
    cargo: String(form.get("cargo") ?? "").trim() || "Comissários de voo",
    mes_ref: `${mes}-01`,
    status: String(form.get("status") ?? "andamento"),
    aberta_em: String(form.get("aberta_em") ?? "") || null,
    ...(form.get("encerrada_em") ? { encerrada_em: String(form.get("encerrada_em")) } : {}),
    slug,
  });
  if (error) return { erro: error.code === "23505" ? "Já existe uma seleção com essa companhia, base e mês." : "Erro ao criar a seleção." };
  revalidatePath("/", "layout");
  return { ok: true, msg: `Seleção criada: /forum/${slug}` };
}

export async function mudarStatusSelecao(form: FormData) {
  const { supabase } = await exigirAdmin();
  const dados: Record<string, string | null> = { status: String(form.get("status")) };
  if (form.has("encerrada_em")) dados.encerrada_em = String(form.get("encerrada_em") ?? "") || null;
  await supabase.from("selecoes").update(dados).eq("id", String(form.get("id")));
  revalidatePath("/", "layout");
}

/** Admin: exclui várias seleções de uma vez (os relatos delas são apagados junto). */
export async function excluirSelecoes(ids: string[]): Promise<{ ok?: boolean; msg?: string; erro?: string }> {
  const { supabase } = await exigirAdmin();
  const lista = ids.filter((i) => /^[0-9a-f-]{36}$/i.test(i)).slice(0, 500);
  if (!lista.length) return { erro: "Marque pelo menos uma seleção." };
  const { error } = await supabase.from("selecoes").delete().in("id", lista);
  if (error) return { erro: "Não foi possível excluir agora." };
  revalidatePath("/", "layout");
  return { ok: true, msg: `${lista.length} ${lista.length === 1 ? "seleção excluída" : "seleções excluídas"} ✓` };
}

export async function moderarRelato(form: FormData) {
  const { supabase } = await exigirAdmin();
  const id = String(form.get("relato_id"));
  const acao = String(form.get("acao"));
  if (acao === "apagar") {
    await supabase.from("relatos").delete().eq("id", id);
  } else {
    await supabase.from("relatos").update({ status: acao === "ocultar" ? "oculto" : "publicado" }).eq("id", id);
    await supabase.from("denuncias").update({ resolvida: true }).eq("relato_id", id);
  }
  revalidatePath("/", "layout");
}

function seguro(caminho: string) {
  return caminho.startsWith("/") && !caminho.startsWith("//") ? caminho : "/inicio";
}

/* ---------- Foto de perfil (avatar) ---------- */
// WebP (Chrome/Android) ou JPEG (Safari do iPhone, que não gera WebP). O arquivo continua em avatar.webp;
// o navegador usa o tipo real gravado no Storage, então a foto abre normalmente.
const FOTO_TIPOS = ["image/webp", "image/jpeg"];
export async function enviarAvatar(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/entrar?modo=entrar&next=/conta");
  const alunoId = String(form.get("aluno_id") ?? "");
  if (alunoId && profile?.is_admin && /^[0-9a-f-]{36}$/i.test(alunoId) && alunoId !== user.id) return enviarAvatarAluno(supabase, alunoId, form);
  const foto = form.get("foto");
  if (!(foto instanceof File) || foto.size === 0) return { erro: "Escolha uma foto." };
  if (!FOTO_TIPOS.includes(foto.type) || foto.size > 600 * 1024) return { erro: "Não foi possível preparar a foto. Tente outra imagem." };

  const { error } = await supabase.storage
    .from("avatares")
    .upload(`${user.id}/avatar.webp`, foto, { upsert: true, contentType: foto.type, cacheControl: "3600" });
  if (error) {
    console.error("[avatar] upload", error.message);
    return { erro: "Não foi possível enviar a foto agora. Tente de novo em instantes." };
  }
  const { error: e2 } = await supabase.rpc("confirmar_avatar");
  if (e2) {
    console.error("[avatar] confirmar", e2.message);
    return { erro: "A foto foi enviada, mas não conseguimos salvar no seu perfil. Tente de novo." };
  }
  revalidatePath("/", "layout");
  return { ok: true, msg: "Foto salva." };
}

/** Admin: envia ou troca a foto de um aluno. */
async function enviarAvatarAluno(supabase: Awaited<ReturnType<typeof getUser>>["supabase"], alunoId: string, form: FormData): Promise<FormState> {
  const foto = form.get("foto");
  if (!(foto instanceof File) || foto.size === 0) return { erro: "Escolha uma foto." };
  if (!FOTO_TIPOS.includes(foto.type) || foto.size > 600 * 1024) return { erro: "Não foi possível preparar a foto. Tente outra imagem." };
  const { error } = await supabase.storage.from("avatares").upload(`${alunoId}/avatar.webp`, foto, { upsert: true, contentType: foto.type, cacheControl: "3600" });
  if (error) return { erro: error.message.toLowerCase().includes("policy") ? "Falta rodar o SQL 0081_admin_editar_perfil.sql no Supabase." : "Não foi possível enviar a foto agora." };
  const { error: e2 } = await supabase.rpc("admin_confirmar_avatar", { p_user: alunoId, p_tem: true });
  if (e2) return { erro: "A foto foi enviada, mas não conseguimos salvar no perfil do aluno." };
  revalidatePath("/", "layout");
  return { ok: true, msg: "Foto do aluno salva." };
}

/** Admin: remove a foto de um aluno. */
export async function removerAvatarAluno(alunoId: string): Promise<FormState> {
  const { supabase, profile } = await getUser();
  if (!profile?.is_admin || !/^[0-9a-f-]{36}$/i.test(alunoId)) return { erro: "Acesso negado." };
  await supabase.storage.from("avatares").remove([`${alunoId}/avatar.webp`]);
  const { error } = await supabase.rpc("admin_confirmar_avatar", { p_user: alunoId, p_tem: false });
  if (error) return { erro: "Falta rodar o SQL 0081_admin_editar_perfil.sql no Supabase." };
  revalidatePath("/", "layout");
  return { ok: true, msg: "Foto removida." };
}

/** Admin: troca o e-mail de acesso (login) do aluno. */
export async function trocarEmailAluno(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, profile } = await getUser();
  const alunoId = String(form.get("aluno_id") ?? "");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!profile?.is_admin || !/^[0-9a-f-]{36}$/i.test(alunoId)) return { erro: "Acesso negado." };
  if (!EMAIL_RE.test(email)) return { erro: "Digite um e-mail válido." };
  const { error } = await supabase.rpc("admin_trocar_email", { p_user: alunoId, p_email: email });
  if (error) {
    if (error.message.includes("já é usado")) return { erro: "Esse e-mail já é usado por outra conta." };
    if (error.message.includes("admin_trocar_email")) return { erro: "Falta rodar o SQL 0081_admin_editar_perfil.sql no Supabase." };
    return { erro: "Não foi possível trocar o e-mail." };
  }
  revalidatePath("/admin/usuarios", "layout");
  return { ok: true, msg: `E-mail trocado ✓ O aluno agora entra com ${email} (a senha continua a mesma).` };
}

/** Admin: manda para o aluno o link de criar uma nova senha. */
export async function enviarLinkSenhaAluno(email: string): Promise<FormState> {
  const { profile } = await getUser();
  if (!profile?.is_admin) return { erro: "Acesso negado." };
  if (!EMAIL_RE.test(email)) return { erro: "O aluno não tem um e-mail válido." };
  const h = await headers();
  const origem = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const { error } = await enviarEmailRecuperacao(email, origem);
  if (error) return { erro: "Não foi possível enviar agora. Tente de novo em alguns minutos." };
  return { ok: true, msg: `Link enviado para ${email} ✓` };
}

/** Link de nova senha (fluxo implícito): abre a sessão no servidor com os tokens que vieram no link. */
export async function entrarComTokens(access: string, refresh: string): Promise<{ ok: boolean }> {
  if (!access || !refresh || access.length > 4000 || refresh.length > 400) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.auth.setSession({ access_token: access, refresh_token: refresh });
  return { ok: !error };
}

/* ---------- Excluir a própria conta ---------- */
export async function excluirMinhaConta(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/entrar?modo=entrar");
  if (profile?.is_admin) return { erro: "Contas de administrador não podem ser excluídas por aqui." };
  if (String(form.get("confirmacao") ?? "").trim().toUpperCase() !== "EXCLUIR") return { erro: "Digite EXCLUIR para confirmar." };
  if (form.get("ciente") !== "on") return { erro: "Marque que você está ciente de que perde o acesso, sem reembolso." };

  await supabase.storage.from("avatares").remove([`${user.id}/avatar.webp`]).catch(() => {}); // foto de perfil
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || null;
  const { data, error } = await supabase.rpc("excluir_minha_conta", { p_ip: ip, p_navegador: h.get("user-agent") });
  if (error) {
    console.error("[excluir_minha_conta]", error.message);
    return { erro: "Não foi possível excluir agora. Tente de novo em instantes." };
  }
  await supabase.auth.signOut().catch(() => {});
  const reserva = ((data ?? []) as { envio_id: number; telefone: string; nome: string; texto: string }[])[0];
  after(() => enviarReservaPublica(supabase, "conta_excluida", reserva));
  revalidatePath("/", "layout");
  redirect("/entrar?conta=excluida");
}

/** Aluno: marca as próprias notificações como lidas. */
export async function marcarNotificacoesLidas() {
  const { supabase, user } = await getUser();
  if (!user) return;
  await supabase.rpc("marcar_notificacoes_lidas", { p_id: null });
}
