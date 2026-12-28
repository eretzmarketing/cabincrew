import { NextResponse, type NextRequest } from "next/server";
import { ITEM_EMBRAER, resumoEmbraer, type ItemEmbraer } from "@/lib/embraer";
import { carregarEmbraer } from "@/lib/embraer-conteudo";
import { situacaoEmbraer } from "@/lib/embraer-gate";

export const runtime = "nodejs";

/** Grava uma aula ouvida, um quiz ou o simulado do aluno logado (o banco guarda o melhor resultado). */
export async function POST(req: NextRequest) {
  // só aceita JSON enviado pelo próprio site
  if (!req.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ ok: false }, { status: 415 });
  const { supabase, user, estado, cfg, pago } = await situacaoEmbraer();
  if (!user || estado !== "liberado") return NextResponse.json({ ok: false }, { status: 403 });
  const d = (await req.json().catch(() => null)) as { item?: unknown; acertos?: unknown; total?: unknown } | null;
  if (typeof d?.item !== "string" || !ITEM_EMBRAER.test(d.item)) return NextResponse.json({ ok: false }, { status: 400 });
  const num = (v: unknown) => (Number.isInteger(v) ? (v as number) : null);
  const { error } = await supabase.rpc("embraer_registrar", { p_item: d.item, p_acertos: num(d.acertos), p_total: num(d.total) });
  if (error) console.error("[embraer] progresso:", error.message);
  // curso comprado e concluído: começam a contar os dias extras para revisar (a função ignora quem não tem compra)
  if (!error && pago) {
    const [{ curso }, { data: itens }] = await Promise.all([carregarEmbraer(supabase, cfg), supabase.from("embraer_progresso").select("item, acertos, total").eq("user_id", user.id)]);
    if (resumoEmbraer((itens ?? []) as ItemEmbraer[], curso.visiveis).pct === 100) await supabase.rpc("concluir_acesso", { p_produto: "embraer" });
  }
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 });
}
