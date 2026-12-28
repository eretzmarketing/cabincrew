import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { horarioPermitido, lerRegras, rodarLembretes } from "@/lib/lembretes";
import { configMP } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Chamado pelo agendamento do servidor (scripts/lembretes.mjs), com a chave do site. */
export async function POST(req: Request) {
  const chave = configMP()?.chave;
  const enviada = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const ok = !!chave && enviada.length === chave.length && timingSafeEqual(Buffer.from(enviada), Buffer.from(chave));
  if (!ok) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  if (!horarioPermitido()) return NextResponse.json({ aviso: "fora do horário (9h às 20h)" });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { data } = await sb.rpc("lembretes_regras", { p_chave: chave });
  const regras = lerRegras(data);
  if (!regras.ligado) return NextResponse.json({ aviso: "lembretes desligados" });
  return NextResponse.json(await rodarLembretes(chave, regras));
}
