import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { SITE } from "@/lib/supabase/recuperacao";

/** Destino dos links enviados por e-mail (link mágico e nova senha). */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = SITE; // o Host da requisição vem como localhost atrás do proxy
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/inicio";
  const destino = next.startsWith("/") && !next.startsWith("//") ? next : "/inicio";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${destino}`);
    return NextResponse.redirect(`${origin}/entrar?modo=esqueci&erro=link`);
  }
  // Fluxo implícito: os tokens vêm no #fragmento, que só o navegador vê.
  // O navegador mantém o fragmento no redirecionamento, e /auth/recuperar o lê.
  return NextResponse.redirect(`${origin}/auth/recuperar?next=${encodeURIComponent(destino)}`);
}
