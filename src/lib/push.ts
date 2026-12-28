import "server-only";
import os from "node:os";
import path from "node:path";
import { readFileSync } from "node:fs";
import webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Notificações no celular (Web Push).
 * As chaves VAPID ficam só no servidor (~/.cabincrew-push.json, modo 600), geradas em Admin › Notificações no celular.
 * A chave pública vai para o navegador; a privada nunca sai do servidor.
 */
export const ARQUIVO_PUSH = process.env.PUSH_CONFIG_FILE || path.join(os.homedir(), ".cabincrew-push.json");
export type ConfigPush = { publicKey: string; privateKey: string; contato: string; gerado_em?: string };

export function configPush(): ConfigPush | null {
  try {
    const j = JSON.parse(readFileSync(ARQUIVO_PUSH, "utf8")) as Partial<ConfigPush>;
    return j.publicKey && j.privateKey ? { publicKey: j.publicKey, privateKey: j.privateKey, contato: j.contato || "mailto:contato@cabincrew.com.br", gerado_em: j.gerado_em } : null;
  } catch {
    return null;
  }
}

export const novasChaves = () => webpush.generateVAPIDKeys();

export type AvisoPush = { titulo: string; texto: string; url?: string };

/**
 * Envia a notificação para todos os aparelhos dos alunos indicados (ou de todos, com userIds = "todos").
 * Precisa de um cliente com permissão de ler as inscrições (admin, ou o próprio aluno para ele mesmo).
 * Inscrições que o celular cancelou (404/410) são apagadas.
 */
export async function enviarPush(supabase: SupabaseClient, userIds: string[] | "todos", aviso: AvisoPush) {
  const cfg = configPush();
  if (!cfg || (Array.isArray(userIds) && !userIds.length)) return { enviados: 0, falhas: 0, aparelhos: 0 };
  let q = supabase.from("push_inscricoes").select("id, endpoint, p256dh, auth");
  if (userIds !== "todos") q = q.in("user_id", userIds);
  const { data, error } = await q;
  if (error || !data?.length) return { enviados: 0, falhas: 0, aparelhos: 0 };

  const r = await enviarParaAparelhos(data, aviso, cfg);
  const { mortas, vivas } = r;
  const { enviados, falhas } = r;
  if (mortas.length) await supabase.from("push_inscricoes").delete().in("id", mortas);
  if (vivas.length) await supabase.from("push_inscricoes").update({ ultimo_envio: new Date().toISOString() }).in("id", vivas);
  return { enviados, falhas, aparelhos: data.length };
}

export type Aparelho = { id: number; endpoint: string; p256dh: string; auth: string };

/** Envia para uma lista de aparelhos já conhecida (usado pelos lembretes automáticos, que não leem a tabela). */
export async function enviarParaAparelhos(aparelhos: Aparelho[], aviso: AvisoPush, cfg: ConfigPush | null = configPush()) {
  let enviados = 0, falhas = 0;
  const mortas: number[] = [], vivas: number[] = [];
  if (!cfg || !aparelhos.length) return { enviados, falhas, mortas, vivas };
  const corpo = JSON.stringify({ titulo: aviso.titulo.slice(0, 120), texto: aviso.texto.slice(0, 400), url: aviso.url || "/conta/notificacoes" });
  // em blocos, para não abrir centenas de conexões ao mesmo tempo
  for (let i = 0; i < aparelhos.length; i += 50) {
    await Promise.all(aparelhos.slice(i, i + 50).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, corpo,
          { vapidDetails: { subject: cfg.contato, publicKey: cfg.publicKey, privateKey: cfg.privateKey }, TTL: 60 * 60 * 24 });
        enviados++; vivas.push(s.id);
      } catch (e) {
        falhas++;
        const st = (e as { statusCode?: number }).statusCode;
        if (st === 404 || st === 410) mortas.push(s.id);
      }
    }));
  }
  return { enviados, falhas, mortas, vivas };
}
