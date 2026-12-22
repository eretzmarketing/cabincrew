import { getConfig } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

/**
 * Quem pode abrir o curso Familiarização A320 (grátis):
 *   oculto    curso ainda não publicado (só o admin vê)
 *   visitante precisa criar conta ou entrar
 *   bloqueado conta banida
 *   foto      falta a foto de perfil (chave foto_a320)
 *   liberado  pode estudar
 */
export async function situacaoA320() {
  const [ctx, cfg] = await Promise.all([getUser(), getConfig()]);
  const admin = !!ctx.profile?.is_admin;
  const estado = admin ? "liberado" as const
    : !cfg.a320_publicado || cfg.manutencao ? "oculto" as const
    : !ctx.user || !ctx.profile ? "visitante" as const
    : ctx.profile.bloqueado ? "bloqueado" as const
    : cfg.foto_a320 && !ctx.profile.avatar_em ? "foto" as const
    : "liberado" as const;
  return { ...ctx, cfg, admin, estado };
}

export const linkEntrarA320 = (modo: "cadastro" | "entrar", destino = "/a320") => `/entrar?modo=${modo}&next=${encodeURIComponent(destino)}`;
export const linkFotoA320 = (destino = "/a320") => `/conta?foto=1&next=${encodeURIComponent(destino)}#foto`;
