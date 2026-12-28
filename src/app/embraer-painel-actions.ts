"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { EMBRAER, INTRODUCAO_EMBRAER, cursoEmbraer, MODULOS_EMBRAER, type AjustesEmbraer } from "@/lib/embraer";
import { quizOriginal, type QuizMudado } from "@/lib/embraer-conteudo";
import { getConfig } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

async function admin() {
  const ctx = await getUser();
  if (!ctx.profile?.is_admin) redirect("/");
  return ctx;
}

const txt = (form: FormData, k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
const int = (form: FormData, k: string) => {
  const n = Number(form.get(k));
  return Number.isInteger(n) ? n : NaN;
};
/** Imagem: caminho do próprio site (galeria de Mídia ou imagens do site). */
const imagemValida = (v: string) => /^\/[A-Za-z0-9/_.\-]+$/.test(v) && !v.includes("..");

/* ------------------------------------------------------------------ Familiarização Embraer (curso grátis) */

const DESCRICAO_EMBRAER = { embraer_capa: "Familiarização Embraer: imagem de capa (vazio = desenho padrão)", embraer_ajustes: "Familiarização Embraer: textos e módulos mudados no painel" };
type Banco = Awaited<ReturnType<typeof admin>>["supabase"];

async function gravarEmbraer(supabase: Banco, chave: keyof typeof DESCRICAO_EMBRAER, valor: unknown) {
  const { error } = await supabase.from("configuracoes")
    .upsert({ chave, valor, descricao: DESCRICAO_EMBRAER[chave], updated_at: new Date().toISOString() }, { onConflict: "chave" });
  return !error;
}
/** Lê direto do banco antes de mudar; null = falha na leitura (não grava por cima do que já existe). */
async function lerAjustesEmbraer(supabase: Banco): Promise<AjustesEmbraer | null> {
  const { data, error } = await supabase.from("configuracoes").select("valor").eq("chave", "embraer_ajustes").maybeSingle();
  return error ? null : ((data?.valor ?? {}) as AjustesEmbraer);
}
function atualizarEmbraer() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/cursos/embraer", "layout");
}

/** Título, descrição e capa. Campo igual ao original não é guardado. */
export async function salvarInfoEmbraer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const titulo = txt(form, "titulo", 120);
  const descricao = txt(form, "descricao", 1000);
  const imagem = form.get("padrao") === "1" ? "" : txt(form, "imagem", 300);
  if (titulo.length < 2) return { erro: "Informe o título do curso." };
  if (imagem && !imagemValida(imagem)) return { erro: "Escolha a imagem pelo botão “Trocar imagem”." };
  const a = await lerAjustesEmbraer(supabase);
  if (!a) return { erro: "Não foi possível salvar. Tente de novo." };
  const ok = await gravarEmbraer(supabase, "embraer_ajustes", { ...a, titulo: titulo === EMBRAER.titulo ? "" : titulo, descricao: descricao === EMBRAER.descricao ? "" : descricao })
    && await gravarEmbraer(supabase, "embraer_capa", imagem === EMBRAER.imagem ? "" : imagem);
  if (!ok) return { erro: "Não foi possível salvar. Tente de novo." };
  // o nome e a descrição do plano (Planos e checkout) acompanham o curso
  await supabase.from("produtos").update({ nome: titulo, descricao, updated_at: new Date().toISOString() }).eq("slug", "embraer");
  atualizarEmbraer();
  return { ok: true, msg: "Informações salvas." };
}

/** Grátis ou pago. O banco grava tudo junto (plano + regra de acesso). */
export async function salvarPrecoEmbraer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const pago = form.get("tipo") === "pago";
  const v = pago ? lerVenda(form) : null;
  if (v && "erro" in v) return { erro: v.erro };
  const cfg = await getConfig();
  const c = cursoEmbraer(cfg);
  const { error } = await supabase.rpc("admin_embraer_preco", v?.dados
    ? { p_pago: true, p_nome: c.titulo, p_descricao: c.descricao, p_preco: v.dados.preco, p_desconto: v.dados.desconto_pix, p_dias: v.dados.dias_apos_conclusao, p_topicos: v.dados.topicos }
    : { p_pago: false });
  if (error) return { erro: /admin_embraer_preco|schema cache/i.test(error.message) ? "Falta rodar o SQL 0102_embraer.sql no Supabase." : "Não foi possível salvar o preço." };
  atualizarEmbraer();
  if (!pago) return { ok: true, msg: "Salvo ✓ O curso está grátis." };
  return { ok: true, msg: cfg.embraer_publicado ? "Salvo ✓ O curso está à venda na página Planos." : "Salvo ✓ A venda começa quando você ativar o curso." };
}

/** Aviso inicial do curso. Com o texto mudado, a narração original (que fala outro texto) deixa de aparecer. */
export async function salvarIntroducaoEmbraer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const a = await lerAjustesEmbraer(supabase);
  if (!a) return { erro: "Não foi possível salvar. Tente de novo." };
  const original = form.get("original") === "1";
  const blocos = [0, 1, 2, 3, 4, 5].map((i) => ({ titulo: txt(form, `t${i}`, 160), texto: txt(form, `x${i}`, 1500) })).filter((b) => b.titulo || b.texto);
  const audio = txt(form, "audio", 300);
  if (!original && !blocos.length) return { erro: "Escreva pelo menos um bloco do aviso." };
  if (audio && !imagemValida(audio)) return { erro: "Escolha o áudio pela galeria." };
  const igual = !audio && JSON.stringify(blocos) === JSON.stringify(INTRODUCAO_EMBRAER.blocos);
  const introducao = original || igual ? null : { blocos, audio: audio || (JSON.stringify(blocos) === JSON.stringify(INTRODUCAO_EMBRAER.blocos) ? INTRODUCAO_EMBRAER.audio : ""), versao: new Date().toISOString().slice(0, 16) };
  if (!(await gravarEmbraer(supabase, "embraer_ajustes", { ...a, introducao }))) return { erro: "Não foi possível salvar. Tente de novo." };
  atualizarEmbraer();
  if (original) redirect(`/admin/cursos/embraer/introducao?original=${Date.now()}`);
  return { ok: true, msg: "Introdução salva. Já vale para os alunos." };
}

const moduloEmbraer = (form: FormData) => {
  const n = int(form, "modulo");
  return n >= 1 && n <= MODULOS_EMBRAER.length ? n : null;
};

export async function salvarModuloEmbraer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const n = moduloEmbraer(form);
  const titulo = txt(form, "titulo", 120);
  const resumo = txt(form, "resumo", 400);
  if (!n) return { erro: "Módulo inválido." };
  if (titulo.length < 2) return { erro: "Informe o título do módulo." };
  const a = await lerAjustesEmbraer(supabase);
  const o = MODULOS_EMBRAER[n - 1];
  const novo = a && { ...a, modulos: { ...a.modulos, [n]: { ...a.modulos?.[n], titulo: titulo === o.titulo ? "" : titulo, resumo: resumo === o.resumo ? "" : resumo } } };
  if (!novo || !(await gravarEmbraer(supabase, "embraer_ajustes", novo))) return { erro: "Não foi possível salvar o módulo." };
  atualizarEmbraer();
  return { ok: true, msg: "Módulo salvo." };
}

export async function alternarModuloEmbraer(form: FormData) {
  const { supabase } = await admin();
  const n = moduloEmbraer(form);
  const a = n && await lerAjustesEmbraer(supabase);
  if (!n || !a) return;
  await gravarEmbraer(supabase, "embraer_ajustes", { ...a, modulos: { ...a.modulos, [n]: { ...a.modulos?.[n], oculto: form.get("oculto") === "1" } } });
  atualizarEmbraer();
}

type LinhaEmbraer = { dados: Record<string, unknown>; oculto: boolean };
const SQL_EMBRAER = "Rode o SQL 0102_embraer.sql no Supabase para editar as aulas e os quizzes da Familiarização Embraer.";
const aulaEmbraer = (form: FormData) => {
  const n = int(form, "aula");
  return n >= 1 && n <= 99 ? n : null;
};
async function linhaEmbraer(supabase: Banco, modulo: number, aula: number) {
  const { data, error } = await supabase.from("embraer_conteudo").select("dados, oculto").match({ modulo, aula }).maybeSingle();
  return { linha: data as LinhaEmbraer | null, falhou: !!error };
}
const gravarLinhaEmbraer = async (supabase: Banco, modulo: number, aula: number, l: LinhaEmbraer) =>
  !(await supabase.from("embraer_conteudo").upsert({ modulo, aula, ...l, atualizado_em: new Date().toISOString() }, { onConflict: "modulo,aula" })).error;

/** Aula original: só o título. Aula criada no admin: título, resumo, vídeo, áudio, PDF e texto. */
export async function salvarAulaEmbraer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const modulo = moduloEmbraer(form);
  if (!modulo) return { erro: "Módulo inválido." };
  const nova = form.get("aula") === "nova";
  const titulo = txt(form, "titulo", 120);
  if (titulo.length < 2) return { erro: "Informe o título da aula." };
  let aula = aulaEmbraer(form);
  if (nova) {
    const { data, error } = await supabase.from("embraer_conteudo").select("aula").eq("modulo", modulo).order("aula", { ascending: false }).limit(1).maybeSingle();
    if (error) return { erro: SQL_EMBRAER };
    aula = Math.max(5, Number(data?.aula) || 0) + 1;
  }
  if (!aula || aula > 99) return { erro: "Aula inválida." };
  const { linha, falhou } = await linhaEmbraer(supabase, modulo, aula);
  if (falhou) return { erro: SQL_EMBRAER };
  let dados: Record<string, unknown>;
  if (aula <= 5) dados = { titulo: titulo === MODULOS_EMBRAER[modulo - 1].aulas[aula - 1] ? "" : titulo };
  else {
    const video = txt(form, "video", 500), audio = txt(form, "audio", 300), pdf = txt(form, "pdf", 300), texto = txt(form, "texto", 40000);
    if (video && !imagemValida(video) && !/^https:\/\/\S+$/.test(video)) return { erro: "O vídeo precisa ser da galeria ou um link que comece com https://" };
    if ((audio && !imagemValida(audio)) || (pdf && !imagemValida(pdf))) return { erro: "Escolha o áudio e o PDF pela galeria." };
    if (!video && !audio && !pdf && !texto) return { erro: "Coloque pelo menos um conteúdo: vídeo, áudio, PDF ou texto." };
    dados = { titulo, resumo: txt(form, "resumo", 400), video, audio, pdf, texto };
  }
  // aula nova começa oculta, para você revisar antes
  if (!(await gravarLinhaEmbraer(supabase, modulo, aula, { dados, oculto: linha?.oculto ?? nova }))) return { erro: "Não foi possível salvar a aula." };
  atualizarEmbraer();
  if (nova) redirect(`/admin/cursos/embraer/aula/${modulo}.${aula}?criada=1`);
  return { ok: true, msg: "Aula salva." };
}

export async function alternarAulaEmbraer(form: FormData) {
  const { supabase } = await admin();
  const modulo = moduloEmbraer(form), aula = aulaEmbraer(form);
  if (!modulo || !aula) return;
  const { linha, falhou } = await linhaEmbraer(supabase, modulo, aula);
  if (falhou || (!linha && aula > 5)) redirect("/admin/cursos/embraer?erro=sql");
  await gravarLinhaEmbraer(supabase, modulo, aula, { dados: linha?.dados ?? {}, oculto: form.get("oculto") === "1" });
  atualizarEmbraer();
}

export async function excluirAulaEmbraer(form: FormData) {
  const { supabase } = await admin();
  const modulo = moduloEmbraer(form), aula = aulaEmbraer(form);
  if (!modulo || !aula || aula <= 5) return;
  const { error } = await supabase.from("embraer_conteudo").delete().match({ modulo, aula });
  if (!error) await supabase.from("embraer_progresso").delete().eq("item", `aula-${modulo}-${aula}`);
  atualizarEmbraer();
}

/** Guarda só as perguntas diferentes das originais. */
export async function salvarQuizEmbraer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const modulo = moduloEmbraer(form);
  const originais = modulo ? await quizOriginal(modulo) : [];
  if (!modulo || !originais.length) return { erro: "Envie o arquivo das aulas antes de editar o quiz." };
  const quiz: QuizMudado = {};
  if (form.get("original") !== "1") {
    for (const [i, o] of originais.entries()) {
      const p = { q: txt(form, `q${i}`, 400), o: o.o.map((_x, k) => txt(form, `o${i}-${k}`, 200)), a: int(form, `a${i}`), e: txt(form, `e${i}`, 500) };
      if (!p.q || p.o.some((x) => !x) || !(p.a >= 0 && p.a < p.o.length)) return { erro: `Complete a pergunta ${i + 1}: o texto, as respostas e qual é a certa.` };
      if (new Set(p.o.map((x) => x.toLowerCase())).size < p.o.length) return { erro: `A pergunta ${i + 1} tem respostas repetidas.` };
      if (JSON.stringify(p) !== JSON.stringify(o)) quiz[i] = p;
    }
  }
  if (!(await gravarLinhaEmbraer(supabase, modulo, 0, { dados: { quiz }, oculto: false }))) return { erro: SQL_EMBRAER };
  atualizarEmbraer();
  if (form.get("original") === "1") redirect(`/admin/cursos/embraer/quiz/${modulo}?original=${Date.now()}`);
  const n = Object.keys(quiz).length;
  return { ok: true, msg: n ? `Quiz salvo. ${n} ${n === 1 ? "pergunta diferente" : "perguntas diferentes"} do original.` : "O quiz está com as perguntas originais." };
}

function lerVenda(form: FormData) {
  const preco = Number(String(form.get("preco") ?? "").replace(/\./g, "").replace(",", "."));
  const desconto = Number(String(form.get("desconto_pix") ?? "0").replace(",", ".") || 0);
  const dias = Number(form.get("dias") ?? 30);
  const topicos = String(form.get("topicos") ?? "").split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 12).map((t) => t.slice(0, 140));
  if (!Number.isFinite(preco) || preco < 1 || preco > 100000) return { erro: "Informe o preço (ex.: 197,00)." } as const;
  if (!Number.isFinite(desconto) || desconto < 0 || desconto > 50) return { erro: "O desconto no Pix vai de 0 a 50%." } as const;
  if (!Number.isInteger(dias) || dias < 0 || dias > 365) return { erro: "Os dias de acesso depois de concluir vão de 0 a 365." } as const;
  return { dados: { preco: Math.round(preco * 100) / 100, desconto_pix: desconto, dias_apos_conclusao: dias, topicos, ativo: form.get("ativo") === "on" } } as const;
}
