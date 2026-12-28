"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AVISO_A320, CURSOS_FAMILIARIZACAO, camposPadrao, type Campo } from "@/lib/certificados";
import { getUser } from "@/lib/supabase/server";
import { nomesCursos } from "@/lib/cursos-dados";
import { situacaoCertificado } from "@/lib/certificado-situacao";
import { CURSOS_IDIOMA } from "@/lib/cursos-idioma";
import { ehProdutoIdioma } from "@/lib/idioma-conteudo";
import { cargaDoCurso } from "@/lib/carga-curso";

type Estado = { ok?: boolean; msg?: string; erro?: string };
const cursoExiste = async (slug: string) => Object.hasOwn(await nomesCursos(), slug);

async function admin() {
  const ctx = await getUser();
  if (!ctx.profile?.is_admin) throw new Error("Acesso negado");
  return ctx;
}

const num = (v: unknown, min: number, max: number, padrao: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : padrao; };

/** Admin: salva o modelo de certificado de um curso (imagem, tamanho e campos). */
export async function salvarModeloCertificado(curso: string, m: { imagem: string | null; largura: number; altura: number; campos: Campo[]; ativo: boolean; carga_horaria?: string | null; descricao?: string | null }): Promise<Estado> {
  const { supabase } = await admin();
  if (!(await cursoExiste(curso))) return { erro: "Curso inválido." };
  if (m.imagem && !/^imagens\/certificados\/[a-f0-9]{16}\.jpg$/.test(m.imagem)) return { erro: "Imagem inválida. Envie de novo." };
  const campos = (Array.isArray(m.campos) ? m.campos : []).slice(0, 20).map((c) => ({
    id: String(c.id).slice(0, 30), tipo: ["nome", "curso", "data", "nota", "codigo", "qr", "livre"].includes(c.tipo) ? c.tipo : "livre",
    texto: String(c.texto ?? "").slice(0, 300), x: num(c.x, 0, 100, 50), y: num(c.y, 0, 100, 50), tamanho: num(c.tamanho, 0.3, 20, 2),
    cor: /^#[0-9a-fA-F]{6}$/.test(c.cor) ? c.cor : "#1f2a44", fonte: ["manuscrita", "classica", "titulo", "texto"].includes(c.fonte) ? c.fonte : "texto",
    negrito: !!c.negrito, alinhamento: ["left", "center", "right"].includes(c.alinhamento) ? c.alinhamento : "center",
    largura: num(c.largura, 5, 100, 60), visivel: c.visivel !== false,
  }));
  // carga horária em branco: o sistema calcula pelo conteúdo do curso
  const carga = String(m.carga_horaria ?? "").trim().slice(0, 60) || (await cargaDoCurso(supabase, curso));
  const { error } = await supabase.from("certificado_modelos").upsert({
    curso, imagem: m.imagem, largura: Math.round(num(m.largura, 100, 10000, 3508)), altura: Math.round(num(m.altura, 100, 10000, 2480)),
    campos, ativo: !!m.ativo, updated_at: new Date().toISOString(),
    carga_horaria: carga, descricao: String(m.descricao ?? "").trim().slice(0, 1000) || null,
  });
  if (error) return { erro: error.message.includes("carga_horaria") || error.message.includes("descricao") ? "Rode o SQL 0050_autenticar_certificado.sql no Supabase." : error.message.includes("certificado_modelos") ? "Rode o SQL 0049_certificados.sql no Supabase." : "Não foi possível salvar." };
  revalidatePath("/admin/certificados");
  return { ok: true, msg: "Modelo salvo ✓" };
}

function atualizarCurso(curso: string) {
  revalidatePath("/", "layout");
  revalidatePath(`/admin/cursos/${curso}`);
}

/** Liga ou desliga o certificado de um curso (os já emitidos continuam valendo). */
export async function alternarCertificado(form: FormData) {
  const { supabase } = await admin();
  const curso = String(form.get("curso") ?? "");
  if (!(await cursoExiste(curso))) return;
  const ativo = form.get("ativo") === "1";
  const { data: mod, error } = await supabase.from("certificado_modelos").select("curso").eq("curso", curso).maybeSingle();
  if (error) return;
  const agora = new Date().toISOString();
  if (mod) await supabase.from("certificado_modelos").update({ ativo, updated_at: agora }).eq("curso", curso);
  else await supabase.from("certificado_modelos").insert({ curso, ativo, campos: camposPadrao(curso), carga_horaria: await cargaDoCurso(supabase, curso), descricao: CURSOS_FAMILIARIZACAO.includes(curso) ? AVISO_A320 : null, updated_at: agora });
  atualizarCurso(curso);
}

/** O que o aluno precisa para receber: porcentagem do curso, nota na prova final ou os dois. */
export async function salvarRegraCertificado(curso: string, r: { modo: string; minProgresso: number; minNota: number }): Promise<Estado> {
  const { supabase } = await admin();
  if (!(await cursoExiste(curso))) return { erro: "Curso inválido." };
  const { modo } = r;
  if (!["progresso", "prova", "ambos"].includes(modo) && !(modo === "jornada" && curso === "head-hunter")) return { erro: "Escolha como o aluno recebe o certificado." };
  const valido = (n: number) => Number.isInteger(n) && n >= 1 && n <= 100;
  const usaProg = modo === "progresso" || modo === "ambos", usaProva = modo === "prova" || modo === "ambos";
  if ((usaProg && !valido(r.minProgresso)) || (usaProva && !valido(r.minNota))) return { erro: "Use um número inteiro de 1 a 100." };
  const s = await situacaoCertificado(curso);
  if (!s || s === "sem-sql") return { erro: "Rode o SQL 0101_certificado_regras.sql no Supabase." };
  if (usaProva && !s.prova) return { erro: "Este curso ainda não tem prova final. Coloque um simulado em uma das aulas." };
  const novo = { modo, min_progresso: usaProg ? r.minProgresso : s.min_progresso, min_nota: usaProva ? r.minNota : s.min_nota };
  const mudou = novo.modo !== s.modo || novo.min_progresso !== s.min_progresso || novo.min_nota !== s.min_nota;
  const { error } = await supabase.from("certificado_regras").upsert({
    curso, ...novo, ...(mudou ? { desde: new Date().toISOString() } : {}),
    ...(ehProdutoIdioma(curso) ? { aulas_base: CURSOS_IDIOMA[curso].modulos.map((m) => ({ m: m.numero, a: m.aulas.map((a) => a.numero) })) } : {}),
  }, { onConflict: "curso" });
  if (error) return { erro: "Não foi possível salvar a regra." };
  atualizarCurso(curso);
  return { ok: true, msg: "Regra salva ✓ Já vale para os alunos." };
}

export async function revogarCertificado(form: FormData) {
  const { supabase } = await admin();
  const codigo = String(form.get("codigo") ?? "").toUpperCase();
  const revogar = form.get("revogar") === "1";
  await supabase.from("certificados").update({ revogado: revogar }).eq("codigo", codigo);
  revalidatePath("/admin/certificados");
}

/** Admin: emite o certificado de um aluno (ex.: concluiu no presencial). */
export async function emitirCertificadoAdmin(form: FormData) {
  const { supabase } = await admin();
  const userId = String(form.get("user_id") ?? "");
  const curso = String(form.get("curso") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !(await cursoExiste(curso))) return;
  const dia = String(form.get("data") ?? "");
  const concluido = /^\d{4}-\d{2}-\d{2}$/.test(dia) ? new Date(`${dia}T12:00:00-03:00`).toISOString() : new Date().toISOString();
  const { data } = await supabase.rpc("certificado_emitir_admin", { p_user: userId, p_curso: curso, p_concluido: concluido });
  revalidatePath(`/admin/usuarios/${userId}`);
  revalidatePath("/admin/certificados");
  if (data) redirect(`/certificado/${data}`);
}
