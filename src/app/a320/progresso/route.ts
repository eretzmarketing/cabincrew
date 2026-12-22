import { NextResponse, type NextRequest } from "next/server";
import { ITEM_A320, resumoA320, type ItemA320 } from "@/lib/a320";
import { carregarA320 } from "@/lib/a320-conteudo";
import { situacaoA320 } from "@/lib/a320-gate";

export const runtime = "nodejs";

/** Grava uma aula ouvida, um quiz ou o simulado do aluno logado (o banco guarda o melhor resultado). */
export async function POST(req: NextRequest) {
  // só aceita JSON enviado pelo próprio site
  if (!req.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ ok: false }, { status: 415 });
  const { supabase, user, estado, cfg, pago } = await situacaoA320();
  if (!user || estado !== "liberado") return NextResponse.json({ ok: false }, { status: 403 });
  const d = (await req.json().catch(() => null)) as { item?: unknown; acertos?: unknown; total?: unknown } | null;
  if (typeof d?.item !== "string" || !ITEM_A320.test(d.item)) return NextResponse.json({ ok: false }, { status: 400 });
  const num = (v: unknown) => (Number.isInteger(v) ? (v as number) : null);
  const { error } = await supabase.rpc("a320_registrar", { p_item: d.item, p_acertos: num(d.acertos), p_total: num(d.total) });
  if (error) console.error("[a320] progresso:", error.message);
  // curso comprado e concluído: começam a contar os dias extras para revisar (a função ignora quem não tem compra)
  if (!error && pago) {
    const [{ curso }, { data: itens }] = await Promise.all([carregarA320(supabase, cfg), supabase.from("a320_progresso").select("item, acertos, total").eq("user_id", user.id)]);
    if (resumoA320((itens ?? []) as ItemA320[], curso.visiveis).pct === 100) await supabase.rpc("concluir_acesso", { p_produto: "a320" });
  }
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 });
}
