"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { A320, INTRODUCAO_A320, cursoA320, MODULOS_A320, type AjustesA320 } from "@/lib/a320";
import { quizOriginal, type QuizMudado } from "@/lib/a320-conteudo";
import { getConfig } from "@/lib/config";
import { CURSOS } from "@/lib/cursos";
import { CURSOS_IDIOMA, type ProdutoIdioma } from "@/lib/cursos-idioma";
import { cursoIdioma, infoCurso } from "@/lib/cursos-dados";
import { aulaEmBranco, ehProdutoIdioma } from "@/lib/idioma-conteudo";
import { textoParaAtividades, textoParaExpressoes, textoParaFalas, textoParaQuiz, textoParaVocab } from "@/lib/idioma-editor";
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
const semSql = (msg: string) => /idioma_conteudo|cursos|treino_pos_curso|relation|schema cache/i.test(msg);
const ERRO_SQL = "Rode o SQL 0058_cursos_admin.sql no Supabase para editar os cursos.";

function atualizar(slug: string) {
  revalidatePath("/", "layout");
  revalidatePath(`/admin/cursos/${slug}`, "layout");
}

/* ------------------------------------------------------------------ informações do curso */

export async function salvarInfoCurso(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const slug = txt(form, "slug", 60);
  if (!(await infoCurso(slug))) return { erro: "Curso inválido." };
  const titulo = txt(form, "titulo", 120);
  const descricao = txt(form, "descricao", 4000);
  const imagem = txt(form, "imagem", 300);
  if (titulo.length < 2) return { erro: "Informe o título do curso." };
  if (imagem && !imagemValida(imagem)) return { erro: "Escolha a imagem pelo botão “Enviar imagem” (ou use um endereço do próprio site, começando com /)." };
  const { error } = await supabase.from("cursos").upsert({ slug, titulo, descricao, imagem: imagem || null, atualizado_em: new Date().toISOString() }, { onConflict: "slug" });
  if (error) return { erro: semSql(error.message) ? ERRO_SQL : "Não foi possível salvar." };
  atualizar(slug);
  return { ok: true, msg: "Informações salvas. Já aparecem no site." };
}

/* ------------------------------------------------------------------ Familiarização A320 (curso grátis) */

const DESCRICAO_A320 = { a320_capa: "Familiarização A320: imagem de capa (vazio = desenho padrão)", a320_ajustes: "Familiarização A320: textos e módulos mudados no painel" };
type Banco = Awaited<ReturnType<typeof admin>>["supabase"];

async function gravarA320(supabase: Banco, chave: keyof typeof DESCRICAO_A320, valor: unknown) {
  const { error } = await supabase.from("configuracoes")
    .upsert({ chave, valor, descricao: DESCRICAO_A320[chave], updated_at: new Date().toISOString() }, { onConflict: "chave" });
  return !error;
}
/** Lê direto do banco antes de mudar; null = falha na leitura (não grava por cima do que já existe). */
async function lerAjustesA320(supabase: Banco): Promise<AjustesA320 | null> {
  const { data, error } = await supabase.from("configuracoes").select("valor").eq("chave", "a320_ajustes").maybeSingle();
  return error ? null : ((data?.valor ?? {}) as AjustesA320);
}
function atualizarA320() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/cursos/a320", "layout");
}

/** Título, descrição e capa. Campo igual ao original não é guardado. */
export async function salvarInfoA320(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const titulo = txt(form, "titulo", 120);
  const descricao = txt(form, "descricao", 1000);
  const imagem = form.get("padrao") === "1" ? "" : txt(form, "imagem", 300);
  if (titulo.length < 2) return { erro: "Informe o título do curso." };
  if (imagem && !imagemValida(imagem)) return { erro: "Escolha a imagem pelo botão “Trocar imagem”." };
  const a = await lerAjustesA320(supabase);
  if (!a) return { erro: "Não foi possível salvar. Tente de novo." };
  const ok = await gravarA320(supabase, "a320_ajustes", { ...a, titulo: titulo === A320.titulo ? "" : titulo, descricao: descricao === A320.descricao ? "" : descricao })
    && await gravarA320(supabase, "a320_capa", imagem === A320.imagem ? "" : imagem);
  if (!ok) return { erro: "Não foi possível salvar. Tente de novo." };
  // o nome e a descrição do plano (Planos e checkout) acompanham o curso
  await supabase.from("produtos").update({ nome: titulo, descricao, updated_at: new Date().toISOString() }).eq("slug", "a320");
  atualizarA320();
  return { ok: true, msg: "Informações salvas." };
}

/** Grátis ou pago. O banco grava tudo junto (plano + regra de acesso). */
export async function salvarPrecoA320(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const pago = form.get("tipo") === "pago";
  const v = pago ? lerVenda(form) : null;
  if (v && "erro" in v) return { erro: v.erro };
  const cfg = await getConfig();
  const c = cursoA320(cfg);
  const { error } = await supabase.rpc("admin_a320_preco", v?.dados
    ? { p_pago: true, p_nome: c.titulo, p_descricao: c.descricao, p_preco: v.dados.preco, p_desconto: v.dados.desconto_pix, p_dias: v.dados.dias_apos_conclusao, p_topicos: v.dados.topicos }
    : { p_pago: false });
  if (error) return { erro: /admin_a320_preco|schema cache/i.test(error.message) ? "Falta rodar o SQL 0100_a320_preco.sql no Supabase." : "Não foi possível salvar o preço." };
  atualizarA320();
  if (!pago) return { ok: true, msg: "Salvo ✓ O curso está grátis." };
  return { ok: true, msg: cfg.a320_publicado ? "Salvo ✓ O curso está à venda na página Planos." : "Salvo ✓ A venda começa quando você ativar o curso." };
}

/** Aviso inicial do curso. Com o texto mudado, a narração original (que fala outro texto) deixa de aparecer. */
export async function salvarIntroducaoA320(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const a = await lerAjustesA320(supabase);
  if (!a) return { erro: "Não foi possível salvar. Tente de novo." };
  const original = form.get("original") === "1";
  const blocos = [0, 1, 2, 3, 4, 5].map((i) => ({ titulo: txt(form, `t${i}`, 160), texto: txt(form, `x${i}`, 1500) })).filter((b) => b.titulo || b.texto);
  const audio = txt(form, "audio", 300);
  if (!original && !blocos.length) return { erro: "Escreva pelo menos um bloco do aviso." };
  if (audio && !imagemValida(audio)) return { erro: "Escolha o áudio pela galeria." };
  const igual = !audio && JSON.stringify(blocos) === JSON.stringify(INTRODUCAO_A320.blocos);
  const introducao = original || igual ? null : { blocos, audio: audio || (JSON.stringify(blocos) === JSON.stringify(INTRODUCAO_A320.blocos) ? INTRODUCAO_A320.audio : ""), versao: new Date().toISOString().slice(0, 16) };
  if (!(await gravarA320(supabase, "a320_ajustes", { ...a, introducao }))) return { erro: "Não foi possível salvar. Tente de novo." };
  atualizarA320();
  if (original) redirect(`/admin/cursos/a320/introducao?original=${Date.now()}`);
  return { ok: true, msg: "Introdução salva. Já vale para os alunos." };
}

const moduloA320 = (form: FormData) => {
  const n = int(form, "modulo");
  return n >= 1 && n <= MODULOS_A320.length ? n : null;
};

export async function salvarModuloA320(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const n = moduloA320(form);
  const titulo = txt(form, "titulo", 120);
  const resumo = txt(form, "resumo", 400);
  if (!n) return { erro: "Módulo inválido." };
  if (titulo.length < 2) return { erro: "Informe o título do módulo." };
  const a = await lerAjustesA320(supabase);
  const o = MODULOS_A320[n - 1];
  const novo = a && { ...a, modulos: { ...a.modulos, [n]: { ...a.modulos?.[n], titulo: titulo === o.titulo ? "" : titulo, resumo: resumo === o.resumo ? "" : resumo } } };
  if (!novo || !(await gravarA320(supabase, "a320_ajustes", novo))) return { erro: "Não foi possível salvar o módulo." };
  atualizarA320();
  return { ok: true, msg: "Módulo salvo." };
}

export async function alternarModuloA320(form: FormData) {
  const { supabase } = await admin();
  const n = moduloA320(form);
  const a = n && await lerAjustesA320(supabase);
  if (!n || !a) return;
  await gravarA320(supabase, "a320_ajustes", { ...a, modulos: { ...a.modulos, [n]: { ...a.modulos?.[n], oculto: form.get("oculto") === "1" } } });
  atualizarA320();
}

type LinhaA320 = { dados: Record<string, unknown>; oculto: boolean };
const SQL_A320 = "Rode o SQL 0098_a320_editor.sql no Supabase para editar as aulas e os quizzes do A320.";
const aulaA320 = (form: FormData) => {
  const n = int(form, "aula");
  return n >= 1 && n <= 99 ? n : null;
};
async function linhaA320(supabase: Banco, modulo: number, aula: number) {
  const { data, error } = await supabase.from("a320_conteudo").select("dados, oculto").match({ modulo, aula }).maybeSingle();
  return { linha: data as LinhaA320 | null, falhou: !!error };
}
const gravarLinhaA320 = async (supabase: Banco, modulo: number, aula: number, l: LinhaA320) =>
  !(await supabase.from("a320_conteudo").upsert({ modulo, aula, ...l, atualizado_em: new Date().toISOString() }, { onConflict: "modulo,aula" })).error;

/** Aula original: só o título. Aula criada no admin: título, resumo, vídeo, áudio, PDF e texto. */
export async function salvarAulaA320(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const modulo = moduloA320(form);
  if (!modulo) return { erro: "Módulo inválido." };
  const nova = form.get("aula") === "nova";
  const titulo = txt(form, "titulo", 120);
  if (titulo.length < 2) return { erro: "Informe o título da aula." };
  let aula = aulaA320(form);
  if (nova) {
    const { data, error } = await supabase.from("a320_conteudo").select("aula").eq("modulo", modulo).order("aula", { ascending: false }).limit(1).maybeSingle();
    if (error) return { erro: SQL_A320 };
    aula = Math.max(5, Number(data?.aula) || 0) + 1;
  }
  if (!aula || aula > 99) return { erro: "Aula inválida." };
  const { linha, falhou } = await linhaA320(supabase, modulo, aula);
  if (falhou) return { erro: SQL_A320 };
  let dados: Record<string, unknown>;
  if (aula <= 5) dados = { titulo: titulo === MODULOS_A320[modulo - 1].aulas[aula - 1] ? "" : titulo };
  else {
    const video = txt(form, "video", 500), audio = txt(form, "audio", 300), pdf = txt(form, "pdf", 300), texto = txt(form, "texto", 40000);
    if (video && !imagemValida(video) && !/^https:\/\/\S+$/.test(video)) return { erro: "O vídeo precisa ser da galeria ou um link que comece com https://" };
    if ((audio && !imagemValida(audio)) || (pdf && !imagemValida(pdf))) return { erro: "Escolha o áudio e o PDF pela galeria." };
    if (!video && !audio && !pdf && !texto) return { erro: "Coloque pelo menos um conteúdo: vídeo, áudio, PDF ou texto." };
    dados = { titulo, resumo: txt(form, "resumo", 400), video, audio, pdf, texto };
  }
  // aula nova começa oculta, para você revisar antes
  if (!(await gravarLinhaA320(supabase, modulo, aula, { dados, oculto: linha?.oculto ?? nova }))) return { erro: "Não foi possível salvar a aula." };
  atualizarA320();
  if (nova) redirect(`/admin/cursos/a320/aula/${modulo}.${aula}?criada=1`);
  return { ok: true, msg: "Aula salva." };
}

export async function alternarAulaA320(form: FormData) {
  const { supabase } = await admin();
  const modulo = moduloA320(form), aula = aulaA320(form);
  if (!modulo || !aula) return;
  const { linha, falhou } = await linhaA320(supabase, modulo, aula);
  if (falhou || (!linha && aula > 5)) redirect("/admin/cursos/a320?erro=sql");
  await gravarLinhaA320(supabase, modulo, aula, { dados: linha?.dados ?? {}, oculto: form.get("oculto") === "1" });
  atualizarA320();
}

export async function excluirAulaA320(form: FormData) {
  const { supabase } = await admin();
  const modulo = moduloA320(form), aula = aulaA320(form);
  if (!modulo || !aula || aula <= 5) return;
  const { error } = await supabase.from("a320_conteudo").delete().match({ modulo, aula });
  if (!error) await supabase.from("a320_progresso").delete().eq("item", `aula-${modulo}-${aula}`);
  atualizarA320();
}

/** Guarda só as perguntas diferentes das originais. */
export async function salvarQuizA320(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const modulo = moduloA320(form);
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
  if (!(await gravarLinhaA320(supabase, modulo, 0, { dados: { quiz }, oculto: false }))) return { erro: SQL_A320 };
  atualizarA320();
  if (form.get("original") === "1") redirect(`/admin/cursos/a320/quiz/${modulo}?original=${Date.now()}`);
  const n = Object.keys(quiz).length;
  return { ok: true, msg: n ? `Quiz salvo. ${n} ${n === 1 ? "pergunta diferente" : "perguntas diferentes"} do original.` : "O quiz está com as perguntas originais." };
}

/* ------------------------------------------------------------------ ativar e desativar (todos os cursos) */

/**
 * Desativado: some do site e sai de venda; quem já tem acesso continua (crew-gate.ts).
 * A venda pausada fica anotada em cursos_venda_pausada para voltar sozinha quando o curso for ativado.
 */
export async function alternarCurso(form: FormData) {
  const { supabase } = await admin();
  const slug = txt(form, "slug", 60);
  const ativo = form.get("ativo") === "1";
  if (slug === "a320" || slug === "embraer") {
    await supabase.from("configuracoes").upsert({ chave: `${slug}_publicado`, valor: ativo, updated_at: new Date().toISOString() }, { onConflict: "chave" });
    // pago: a venda acompanha a situação do curso
    const { data } = await supabase.from("configuracoes").select("valor").eq("chave", `${slug}_preco`).maybeSingle();
    if ((data?.valor as { pago?: boolean } | null)?.pago) await supabase.from("produtos").update({ ativo, updated_at: new Date().toISOString() }).eq("slug", slug);
    return atualizar(slug);
  }
  const info = await infoCurso(slug);
  if (!info) return;
  const { error } = await supabase.from("cursos").upsert({ slug, titulo: info.titulo, publicado: ativo, atualizado_em: new Date().toISOString() }, { onConflict: "slug" });
  if (error) redirect(`/admin/cursos/${slug}?erro=sql`);
  const [{ data: cfg, error: e1 }, { data: prod }] = await Promise.all([
    supabase.from("configuracoes").select("valor").eq("chave", "cursos_venda_pausada").maybeSingle(),
    supabase.from("produtos").select("ativo").eq("slug", slug).maybeSingle(),
  ]);
  const pausados = { ...((cfg?.valor ?? {}) as Record<string, boolean>) };
  const venda = (v: boolean) => supabase.from("produtos").update({ ativo: v, updated_at: new Date().toISOString() }).eq("slug", slug);
  if (!ativo && prod?.ativo) { pausados[slug] = true; await venda(false); }
  else if (ativo && pausados[slug]) { delete pausados[slug]; await venda(true); }
  else return atualizar(slug);
  if (!e1) await supabase.from("configuracoes").upsert({ chave: "cursos_venda_pausada", valor: pausados, descricao: "Cursos desativados que estavam à venda (voltam à venda ao ativar)", updated_at: new Date().toISOString() }, { onConflict: "chave" });
  atualizar(slug);
}

/* ------------------------------------------------------------------ Head Hunter: ordem e visibilidade */

export async function moverModuloHH(form: FormData) {
  const { supabase } = await admin();
  const id = int(form, "id");
  const dir = form.get("dir") === "cima" ? -1 : 1;
  const { data: este } = await supabase.from("modulos").select("curso").eq("id", id).maybeSingle();
  const curso = (este as { curso?: string } | null)?.curso ?? "head-hunter";
  const { data } = await supabase.from("modulos").select("id, ordem").eq("curso", curso).order("ordem").order("id");
  const lista = (data ?? []) as { id: number; ordem: number }[];
  const i = lista.findIndex((m) => m.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= lista.length) return;
  const [a, b] = [lista[i], lista[j]];
  // troca as posições (os números dos módulos continuam em sequência)
  await supabase.from("modulos").update({ ordem: b.ordem === a.ordem ? a.ordem + dir : b.ordem }).eq("id", a.id);
  await supabase.from("modulos").update({ ordem: a.ordem }).eq("id", b.id);
  atualizar("head-hunter");
}

export async function alternarModuloHH(form: FormData) {
  const { supabase } = await admin();
  const id = int(form, "id");
  const { data } = await supabase.from("modulos").select("publicado").eq("id", id).maybeSingle();
  if (!data) return;
  await supabase.from("modulos").update({ publicado: !data.publicado }).eq("id", id);
  atualizar("head-hunter");
}

export async function alternarTreinoHH(form: FormData) {
  const { supabase } = await admin();
  const id = int(form, "id");
  const { data } = await supabase.from("modulos").select("treino_pos_curso").eq("id", id).maybeSingle();
  if (!data) return;
  await supabase.from("modulos").update({ treino_pos_curso: !data.treino_pos_curso }).eq("id", id);
  atualizar("head-hunter");
}

export async function moverAulaHH(form: FormData) {
  const { supabase } = await admin();
  const id = txt(form, "id", 40);
  const dir = form.get("dir") === "cima" ? -1 : 1;
  const { data: a } = await supabase.from("aulas").select("modulo_id").eq("id", id).maybeSingle();
  if (!a) return;
  const { data } = await supabase.from("aulas").select("id, ordem").eq("modulo_id", a.modulo_id).order("ordem").order("titulo");
  const lista = ((data ?? []) as { id: string; ordem: number }[]).map((x) => x.id);
  const i = lista.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  // renumera o módulo inteiro na nova ordem (1, 2, 3…)
  await Promise.all(lista.map((aid, k) => supabase.from("aulas").update({ ordem: k + 1 }).eq("id", aid)));
  atualizar("head-hunter");
}

export async function alternarAulaHH(form: FormData) {
  const { supabase } = await admin();
  const id = txt(form, "id", 40);
  const { data } = await supabase.from("aulas").select("publicado").eq("id", id).maybeSingle();
  if (!data) return;
  await supabase.from("aulas").update({ publicado: !data.publicado }).eq("id", id);
  atualizar("head-hunter");
}

/* ------------------------------------------------------------------ cursos de idioma */

type Supa = Awaited<ReturnType<typeof getUser>>["supabase"];

async function gravar(supabase: Supa, linha: { curso: ProdutoIdioma; modulo: number; aula: number } & Record<string, unknown>) {
  const { error } = await supabase.from("idioma_conteudo").upsert({ ...linha, atualizado_em: new Date().toISOString() }, { onConflict: "curso,modulo,aula" });
  return error;
}

function lerAlvo(form: FormData) {
  const curso = txt(form, "curso", 20);
  const modulo = int(form, "modulo");
  const aula = form.has("aula") ? int(form, "aula") : 0;
  if (!ehProdutoIdioma(curso) || !(modulo >= 1 && modulo <= 99) || !(aula >= 0 && aula <= 99)) return null;
  return { curso, modulo, aula };
}

/** Todas as linhas já gravadas do curso (para achar o próximo número livre e o que é novo). */
async function linhasDoCurso(supabase: Supa, curso: ProdutoIdioma) {
  const { data } = await supabase.from("idioma_conteudo").select("modulo, aula, novo, excluido, dados").eq("curso", curso);
  return (data ?? []) as { modulo: number; aula: number; novo: boolean; excluido: boolean; dados: Record<string, unknown> }[];
}

export async function salvarModuloIdioma(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const alvo = lerAlvo(form);
  if (!alvo) return { erro: "Módulo inválido." };
  const foto = txt(form, "foto", 300);
  const dados = { titulo: txt(form, "titulo", 120), tituloEn: txt(form, "tituloEn", 120), resumo: txt(form, "resumo", 600), foto };
  if (dados.titulo.length < 2) return { erro: "Informe o título do módulo." };
  if (foto && !imagemValida(foto)) return { erro: "Escolha a imagem pelo botão “Enviar imagem”." };
  if (!foto) delete (dados as Partial<typeof dados>).foto;
  const error = await gravar(supabase, { ...alvo, aula: 0, dados });
  if (error) return { erro: semSql(error.message) ? ERRO_SQL : "Não foi possível salvar o módulo." };
  atualizar(alvo.curso);
  return { ok: true, msg: "Módulo salvo." };
}

export async function novoModuloIdioma(form: FormData) {
  const { supabase } = await admin();
  const curso = txt(form, "curso", 20);
  if (!ehProdutoIdioma(curso)) return;
  const linhas = await linhasDoCurso(supabase, curso);
  const numero = Math.max(0, ...CURSOS_IDIOMA[curso].modulos.map((m) => m.numero), ...linhas.map((l) => l.modulo)) + 1;
  if (numero > 99) return;
  const error = await gravar(supabase, { curso, modulo: numero, aula: 0, novo: true, oculto: true, ordem: 9000 + numero, dados: { titulo: "Novo módulo", tituloEn: "", resumo: "" } });
  if (error) redirect(`/admin/cursos/${curso}?erro=sql`);
  atualizar(curso);
  redirect(`/admin/cursos/${curso}?editar=${numero}#m-${numero}`);
}

export async function alternarIdioma(form: FormData) {
  const { supabase } = await admin();
  const alvo = lerAlvo(form);
  if (!alvo) return;
  const { data } = await supabase.from("idioma_conteudo").select("oculto").match(alvo).maybeSingle();
  const error = await gravar(supabase, { ...alvo, oculto: !data?.oculto });
  if (error) redirect(`/admin/cursos/${alvo.curso}?erro=sql`);
  atualizar(alvo.curso);
}

export async function excluirIdioma(form: FormData) {
  const { supabase } = await admin();
  const alvo = lerAlvo(form);
  if (!alvo) return;
  const linhas = await linhasDoCurso(supabase, alvo.curso);
  const esta = linhas.find((l) => l.modulo === alvo.modulo && l.aula === alvo.aula);
  if (esta?.novo) {
    // criado no admin: apaga de vez (módulo novo leva junto as aulas dele)
    const q = supabase.from("idioma_conteudo").delete().eq("curso", alvo.curso).eq("modulo", alvo.modulo);
    await (alvo.aula ? q.eq("aula", alvo.aula) : q);
  } else {
    const error = await gravar(supabase, { ...alvo, excluido: true });
    if (error) redirect(`/admin/cursos/${alvo.curso}?erro=sql`);
  }
  atualizar(alvo.curso);
  redirect(`/admin/cursos/${alvo.curso}${alvo.aula ? `#m-${alvo.modulo}` : ""}`);
}

export async function restaurarIdioma(form: FormData) {
  const { supabase } = await admin();
  const alvo = lerAlvo(form);
  if (!alvo) return;
  // "excluido": volta a aparecer; "texto": desfaz as edições e volta ao texto original
  const o = form.get("o") === "texto" ? { dados: {} } : { excluido: false };
  await gravar(supabase, { ...alvo, ...o });
  atualizar(alvo.curso);
  if (form.get("o") === "texto") redirect(`/admin/cursos/${alvo.curso}/aula/${alvo.modulo}.${alvo.aula}?restaurada=1`);
}

export async function moverIdioma(form: FormData) {
  const { supabase } = await admin();
  const alvo = lerAlvo(form);
  if (!alvo) return;
  const dir = form.get("dir") === "cima" ? -1 : 1;
  const c = await cursoIdioma(alvo.curso, true);
  if (!alvo.aula) {
    const nums = c.modulos.map((m) => m.numero);
    const i = nums.indexOf(alvo.modulo);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= nums.length) return;
    [nums[i], nums[j]] = [nums[j], nums[i]];
    for (const [k, n] of nums.entries()) await gravar(supabase, { curso: alvo.curso, modulo: n, aula: 0, ordem: (k + 1) * 10 });
  } else {
    const m = c.modulos.find((x) => x.numero === alvo.modulo);
    const nums = (m?.aulas ?? []).map((a) => a.numero);
    const i = nums.indexOf(alvo.aula);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= nums.length) return;
    [nums[i], nums[j]] = [nums[j], nums[i]];
    for (const [k, n] of nums.entries()) await gravar(supabase, { curso: alvo.curso, modulo: alvo.modulo, aula: n, ordem: (k + 1) * 10 });
  }
  atualizar(alvo.curso);
}

export async function novaAulaIdioma(form: FormData) {
  const { supabase } = await admin();
  const alvo = lerAlvo(form);
  if (!alvo) return;
  const c = await cursoIdioma(alvo.curso, true);
  const m = c.modulos.find((x) => x.numero === alvo.modulo);
  if (!m) return;
  const linhas = await linhasDoCurso(supabase, alvo.curso);
  const original = CURSOS_IDIOMA[alvo.curso].modulos.find((x) => x.numero === alvo.modulo);
  const numero = Math.max(0, ...(original?.aulas ?? []).map((a) => a.numero), ...linhas.filter((l) => l.modulo === alvo.modulo).map((l) => l.aula)) + 1;
  if (numero > 99) return;
  const { modulo: _m, numero: _n, ...dados } = aulaEmBranco(alvo.modulo, numero, m.foto);
  void _m; void _n;
  const error = await gravar(supabase, { curso: alvo.curso, modulo: alvo.modulo, aula: numero, novo: true, oculto: true, ordem: (m.aulas.length + 1) * 10 + 5000, dados });
  if (error) redirect(`/admin/cursos/${alvo.curso}?erro=sql`);
  atualizar(alvo.curso);
  redirect(`/admin/cursos/${alvo.curso}/aula/${alvo.modulo}.${numero}?criada=1`);
}

export async function salvarAulaIdioma(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const alvo = lerAlvo(form);
  if (!alvo || !alvo.aula) return { erro: "Aula inválida." };
  const foto = txt(form, "foto", 300);
  const minutos = int(form, "minutos");
  const falas = textoParaFalas(String(form.get("falas") ?? ""));
  const vocab = textoParaVocab(String(form.get("vocabulario") ?? ""));
  const expr = textoParaExpressoes(String(form.get("expressoes") ?? ""));
  const quiz = textoParaQuiz(String(form.get("quiz") ?? ""));
  const ativ = textoParaAtividades(String(form.get("atividades") ?? ""));
  const erros = [...falas.erros, ...vocab.erros, ...expr.erros, ...quiz.erros, ...ativ.erros];
  const titulo = txt(form, "titulo", 160);
  if (titulo.length < 2) erros.unshift("Informe o título da aula.");
  if (!(minutos >= 1 && minutos <= 600)) erros.push("Duração entre 1 e 600 minutos.");
  if (!foto || !imagemValida(foto)) erros.push("Escolha a foto da aula pelo botão “Enviar imagem”.");
  if (!quiz.questoes.length) erros.push("Coloque pelo menos 1 pergunta no quiz (é ele que libera a próxima aula).");
  if (erros.length) return { erro: erros.slice(0, 6).join(" ") };

  const quem = [...new Set(falas.falas.map((f) => f.quem))];
  const dados = {
    titulo, tituloEn: txt(form, "tituloEn", 160), objetivo: txt(form, "objetivo", 600), foto, fotoAlt: txt(form, "fotoAlt", 200), minutos,
    intro: txt(form, "intro", 4000), dica: txt(form, "dica", 1500) || undefined,
    dialogo: { titulo: txt(form, "dialogoTitulo", 160), contexto: txt(form, "dialogoContexto", 600), personagens: quem, falas: falas.falas },
    vocabulario: vocab.itens, expressoes: expr.itens, atividades: ativ.atividades, quiz: quiz.questoes,
  };
  const error = await gravar(supabase, { ...alvo, dados: JSON.parse(JSON.stringify(dados)) });
  if (error) return { erro: semSql(error.message) ? ERRO_SQL : "Não foi possível salvar a aula." };
  atualizar(alvo.curso);
  return { ok: true, msg: "Aula salva. Já aparece para os alunos." };
}

/* ------------------------------------------------------------------ galeria (para escolher mídia nas aulas) */

export type MidiaEscolha = { id: string; tipo: string; arquivo: string; miniatura: string | null; nome: string; titulo: string | null; pasta: string | null; tamanho: number; created_at: string };

export async function listarMidias(tipo: string): Promise<MidiaEscolha[]> {
  const { supabase } = await admin();
  if (!["imagem", "video", "audio", "documento"].includes(tipo)) return [];
  const { data } = await supabase.from("midias").select("id, tipo, arquivo, miniatura, nome, titulo, pasta, tamanho, created_at").eq("tipo", tipo).order("created_at", { ascending: false }).limit(1000);
  return (data ?? []) as MidiaEscolha[];
}


/* ------------------------------------------------------------------ cursos criados no admin */

const paraSlug = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 34);
const RESERVADOS = ["head-hunter", "english", "spanish", "a320", "embraer", "combo", "combo-completo", "novo", "loja", "planos", "admin"];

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

/** Cria um curso novo (começa como rascunho, fora de venda) e abre a página dele para montar os módulos. */
export async function criarCurso(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const titulo = txt(form, "titulo", 120);
  const descricao = txt(form, "descricao", 4000);
  const imagem = txt(form, "imagem", 300);
  if (titulo.length < 3) return { erro: "Dê um nome ao curso." };
  if (imagem && !imagemValida(imagem)) return { erro: "Escolha a imagem pelo botão “Enviar imagem”." };
  const v = lerVenda(form);
  if ("erro" in v) return { erro: v.erro };
  const base = paraSlug(titulo).replace(/-+$/, "") || "curso";
  let slug = base.length < 3 ? `curso-${base}` : base;
  for (let n = 2; n < 60; n++) {
    const [{ data: c }, { data: p }] = await Promise.all([
      supabase.from("cursos").select("slug").eq("slug", slug).maybeSingle(),
      supabase.from("produtos").select("slug").eq("slug", slug).maybeSingle(),
    ]);
    if (!c && !p && !RESERVADOS.includes(slug)) break;
    slug = `${base}-${n}`;
  }
  const { data: ult } = await supabase.from("cursos").select("ordem").order("ordem", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("cursos").insert({ slug, titulo, descricao, imagem: imagem || null, tipo: "padrao", publicado: false, ordem: (Number(ult?.ordem) || 3) + 1 });
  if (error) return { erro: semSql(error.message) || /tipo|publicado|slug_check/.test(error.message) ? "Rode o SQL 0060_cursos_novos.sql no Supabase para criar cursos." : "Não foi possível criar o curso." };
  const { error: e2 } = await supabase.from("produtos").insert({
    slug, nome: titulo, descricao: descricao.split(/\n/)[0].slice(0, 500) || null, ...v.dados, ativo: false,
    inclui: [slug], endereco: `/curso/${slug}`, ordem: 20,
  });
  if (e2) {
    await supabase.from("cursos").delete().eq("slug", slug);
    return { erro: "Não foi possível cadastrar o preço do curso. Rode o SQL 0060_cursos_novos.sql no Supabase." };
  }
  revalidatePath("/", "layout");
  redirect(`/admin/cursos/${slug}?criado=1`);
}

/** Preço, desconto no Pix, dias de acesso depois de concluir, tópicos e se está à venda. */
export async function salvarVendaCurso(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await admin();
  const slug = txt(form, "slug", 60);
  const info = await infoCurso(slug);
  if (!info) return { erro: "Curso inválido." };
  const v = lerVenda(form);
  if ("erro" in v) return { erro: v.erro };
  if (v.dados.ativo && !info.publicado) return { erro: "O curso está desativado. Ative no topo da página antes de colocar à venda." };
  const { data: existe } = await supabase.from("produtos").select("slug").eq("slug", slug).maybeSingle();
  const { error } = existe
    ? await supabase.from("produtos").update({ ...v.dados, updated_at: new Date().toISOString() }).eq("slug", slug)
    : await supabase.from("produtos").insert({ slug, nome: info.titulo, ...v.dados, inclui: [slug], endereco: info.endereco, ordem: 20 });
  if (error) return { erro: "Não foi possível salvar o preço." };
  revalidatePath("/", "layout");
  return { ok: true, msg: v.dados.ativo ? "Salvo ✓ O curso está à venda na página Planos." : "Salvo ✓ O curso está fora de venda." };
}

/** Exclui um curso criado no admin (os 3 cursos originais não podem ser excluídos). */
export async function excluirCurso(form: FormData) {
  const { supabase } = await admin();
  const slug = txt(form, "slug", 60);
  const info = await infoCurso(slug);
  if (!info || info.tipo !== "padrao" || CURSOS.some((c) => c.slug === slug)) return;
  if (txt(form, "confirmacao", 20).toUpperCase() !== "EXCLUIR") redirect(`/admin/cursos/${slug}?erro=confirmar`);
  await supabase.from("produtos").update({ excluido: true, ativo: false, updated_at: new Date().toISOString() }).eq("slug", slug);
  await supabase.from("cursos").delete().eq("slug", slug);
  revalidatePath("/", "layout");
  redirect("/admin/cursos?excluido=1");
}
