import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { cursoEmbraer } from "@/lib/embraer";
import { ajustarModulo, ajustarSimulado, barraEmbraer } from "@/lib/embraer-barra";
import { carregarEmbraer, quizMudado } from "@/lib/embraer-conteudo";
import { desvioEmbraer, situacaoEmbraer } from "@/lib/embraer-gate";
import { arquivoEmbraer } from "@/lib/embraer-pacote";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME: Record<string, string> = { mp3: "audio/mpeg", mp4: "video/mp4", jpg: "image/jpeg", woff2: "font/woff2" };
const vai = (url: string) => new NextResponse(null, { status: 307, headers: { Location: url, "Cache-Control": "private, no-store" } });

/**
 * Páginas, narrações e vídeos do curso Embraer. Endereços: /embraer/aula/<1-10|simulado>/abrir e, ao lado dela, audio/… e video/….
 * Só para quem tem cadastro e foto de perfil (ver embraer-gate.ts), inclusive os arquivos.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ caminho: string[] }> }) {
  const { caminho } = await params;
  const [qual, ...resto] = caminho;
  if (!/^(10|[1-9]|simulado)$/.test(qual)) return new Response("Não encontrado", { status: 404 });
  const pasta = qual === "simulado" ? "simulado" : `modulo-${qual}`;
  const pagina = resto.length === 1 && resto[0] === "abrir";

  const { estado, admin, cfg, supabase } = await situacaoEmbraer();
  const curso = cursoEmbraer(cfg);
  if (!admin && curso.modulos.some((m) => m.oculto && String(m.n) === qual)) return pagina ? vai("/embraer") : new Response("Não encontrado", { status: 404 });
  if (estado !== "liberado") {
    if (!pagina || estado === "oculto") return new Response("Não encontrado", { status: 404 });
    const aqui = `/embraer/aula/${qual}/abrir`;
    return vai(desvioEmbraer(estado, aqui));
  }

  if (pagina) {
    // o aluno estuda pela tela padrão do curso (lista lateral); a página solta fica para o admin revisar
    if (!admin && req.nextUrl.searchParams.get("embed") !== "1") {
      const aula = req.nextUrl.searchParams.get("aula");
      return vai(`/embraer/modulo/${qual}${aula ? `?aula=${encodeURIComponent(aula)}` : ""}`);
    }
    const a = await arquivoEmbraer(`${pasta}/index.html`);
    if (!a) return vai("/embraer");
    const n = qual === "simulado" ? null : Number(qual);
    const [{ curso: c }, quizzes, original, feitos] = await Promise.all([
      carregarEmbraer(supabase, cfg), quizMudado(supabase), readFile(a.caminho, "utf8"),
      n === null || admin ? Promise.resolve({ data: [] }) : supabase.from("embraer_progresso").select("item").like("item", `aula-${n}-%`),
    ]);
    // trava: a próxima aula só abre depois que a narração da atual chega ao fim (admin passa livre)
    const feitas = ((feitos.data ?? []) as { item: string }[]).map((x) => Number(x.item.split("-")[2])).filter((x) => x >= 1 && x <= 5);
    const html = barraEmbraer(n === null ? ajustarSimulado(original, c.modulos, quizzes) : ajustarModulo(original, c.modulos[n - 1], quizzes.get(n) ?? {}), n, c.visiveis, { feitas, livre: admin, embed: req.nextUrl.searchParams.get("embed") === "1" });
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN" } });
  }

  const nome = `${pasta}/${resto.join("/")}`;
  const mime = MIME[nome.match(/\.([a-z0-9]+)$/)?.[1] ?? ""];
  const a = mime ? await arquivoEmbraer(nome) : null;
  if (!a) return new Response("Não encontrado", { status: 404 });
  const base = { "Content-Type": mime, "Cache-Control": "private, max-age=86400", "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" };
  const corpo = (o?: { start: number; end: number }) => Readable.toWeb(createReadStream(a.caminho, o)) as ReadableStream;
  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] || range[2])) {
    const inicio = Math.max(0, range[1] ? Number(range[1]) : a.tamanho - Number(range[2]));
    const fim = Math.min(range[1] && range[2] ? Number(range[2]) : a.tamanho - 1, a.tamanho - 1);
    if (inicio > fim) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${a.tamanho}` } });
    return new Response(corpo({ start: inicio, end: fim }), { status: 206, headers: { ...base, "Content-Range": `bytes ${inicio}-${fim}/${a.tamanho}`, "Content-Length": String(fim - inicio + 1) } });
  }
  return new Response(corpo(), { headers: { ...base, "Content-Length": String(a.tamanho) } });
}
