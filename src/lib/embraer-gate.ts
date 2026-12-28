import { cache } from "react";
import { getConfig } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

/**
 * Quem pode abrir o curso Familiarização Embraer (grátis ou pago, chave embraer_preco):
 *   oculto     curso desativado (só o admin e quem ele adicionou entram)
 *   visitante  precisa criar conta ou entrar
 *   bloqueado  conta banida do site
 *   suspenso   bloqueado neste curso pelo admin
 *   comprar    curso pago e o aluno ainda não tem acesso
 *   foto       falta a foto de perfil (chave foto_embraer)
 *   introducao falta confirmar o aviso inicial
 *   liberado   pode estudar
 */
export const situacaoEmbraer = cache(async () => {
  const [ctx, cfg] = await Promise.all([getUser(), getConfig()]);
  const admin = !!ctx.profile?.is_admin;
  const { data, error } = ctx.user && !admin ? await ctx.supabase.rpc("embraer_situacao") : { data: null, error: null };
  const aluno = ((data ?? []) as { status: string; convidado: boolean; ciente_em: string | null; tem?: boolean }[])[0] ?? null;
  const pago = cfg.embraer_preco.pago === true;
  // no curso pago, quem já tem acesso continua mesmo com o curso desativado
  const entra = !!aluno?.convidado || (pago && !!aluno?.tem);
  const estado = admin ? "liberado" as const
    : cfg.manutencao || (!cfg.embraer_publicado && !entra) ? "oculto" as const
    : !ctx.user || !ctx.profile ? "visitante" as const
    : ctx.profile.bloqueado ? "bloqueado" as const
    : aluno?.status === "bloqueado" ? "suspenso" as const
    : pago && !entra && !cfg.crew_select_aberto ? "comprar" as const
    : cfg.foto_embraer && !ctx.profile.avatar_em ? "foto" as const
    // sem o SQL 0102 não há onde registrar o aviso: o curso segue como antes
    : !error && !aluno?.ciente_em ? "introducao" as const
    : "liberado" as const;
  return { ...ctx, cfg, admin, estado, pago, cienteEm: aluno?.ciente_em ?? null };
});

export const linkEntrarEmbraer = (modo: "cadastro" | "entrar", destino = "/embraer") => `/entrar?modo=${modo}&next=${encodeURIComponent(destino)}`;
export const linkFotoEmbraer = (destino = "/embraer") => `/conta?foto=1&next=${encodeURIComponent(destino)}#foto`;
export const linkIntroducaoEmbraer = (destino = "/embraer") => `/embraer/introducao${destino === "/embraer" ? "" : `?next=${encodeURIComponent(destino)}`}`;

/** Para onde mandar quem ainda não pode abrir a página pedida. */
export function desvioEmbraer(estado: Awaited<ReturnType<typeof situacaoEmbraer>>["estado"], destino: string) {
  if (estado === "visitante") return linkEntrarEmbraer("cadastro", destino);
  if (estado === "bloqueado") return "/bloqueado";
  if (estado === "foto") return linkFotoEmbraer(destino);
  if (estado === "introducao") return linkIntroducaoEmbraer(destino);
  return "/embraer";
}
