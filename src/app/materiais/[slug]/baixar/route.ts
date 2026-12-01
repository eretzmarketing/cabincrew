import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { material } from "@/lib/materiais";
import { getUser } from "@/lib/supabase/server";

/** Download de um material gratuito: só para quem tem cadastro (quem não tem vai para o cadastro e volta para cá). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = material(slug);
  if (!m) return new NextResponse("Material não encontrado", { status: 404 });
  const { supabase, user, profile } = await getUser();
  if (!user) return NextResponse.redirect(new URL(`/entrar?next=${encodeURIComponent(`/materiais?baixar=${m.slug}`)}`, req.url));
  if (profile?.bloqueado && !profile.is_admin) return NextResponse.redirect(new URL("/bloqueado", req.url));
  // 1 download por pessoa (com 10 minutos de tolerância, caso o primeiro falhe). Admin baixa sempre.
  if (!profile?.is_admin) {
    const { data: situacao, error } = await supabase.rpc("registrar_download", { p_material: m.slug });
    if (!error && situacao === "bloqueado") return NextResponse.redirect(new URL(`/materiais?ja=${m.slug}`, req.url));
  }
  try {
    const pdf = await readFile(path.join(process.cwd(), "materiais", m.arquivo));
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${m.nomeDownload}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Arquivo indisponível no momento", { status: 404 });
  }
}
