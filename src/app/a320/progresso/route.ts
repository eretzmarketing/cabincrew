import { NextResponse, type NextRequest } from "next/server";
import { ITEM_A320 } from "@/lib/a320";
import { situacaoA320 } from "@/lib/a320-gate";

export const runtime = "nodejs";

/** Grava uma aula ouvida, um quiz ou o simulado do aluno logado (o banco guarda o melhor resultado). */
export async function POST(req: NextRequest) {
  // só aceita JSON enviado pelo próprio site
  if (!req.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ ok: false }, { status: 415 });
  const { supabase, user, estado } = await situacaoA320();
  if (!user || estado !== "liberado") return NextResponse.json({ ok: false }, { status: 403 });
  const d = (await req.json().catch(() => null)) as { item?: unknown; acertos?: unknown; total?: unknown } | null;
  if (typeof d?.item !== "string" || !ITEM_A320.test(d.item)) return NextResponse.json({ ok: false }, { status: 400 });
  const num = (v: unknown) => (Number.isInteger(v) ? (v as number) : null);
  const { error } = await supabase.rpc("a320_registrar", { p_item: d.item, p_acertos: num(d.acertos), p_total: num(d.total) });
  if (error) console.error("[a320] progresso:", error.message);
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 });
}
