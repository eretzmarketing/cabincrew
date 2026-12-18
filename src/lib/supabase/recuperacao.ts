import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Manda o e-mail de "criar nova senha" no fluxo implícito (os tokens voltam no #fragmento do link).
 * Assim o link funciona em qualquer navegador ou celular: no fluxo PKCE o código só valia no navegador
 * que pediu o link (no caso do admin, o navegador do próprio admin), e o aluno caía em "link expirou".
 */
export async function enviarEmailRecuperacao(email: string, origem: string) {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return sb.auth.resetPasswordForEmail(email, { redirectTo: `${origem}/auth/callback?next=/conta/nova-senha` });
}
