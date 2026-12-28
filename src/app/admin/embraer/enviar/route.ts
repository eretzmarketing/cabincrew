import { appendFile, mkdir, rm, stat } from "node:fs/promises";
import { NextResponse, type NextRequest } from "next/server";
import { caminhoEnvio, instalarPacote, LIMITE_PACOTE, PASTA_CURSOS } from "@/lib/embraer-pacote";
import { getUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 600;

const erro = (msg: string, status = 400) => NextResponse.json({ erro: msg }, { status });
const PARTE_MAX = 5 * 1024 * 1024;

/** Recebe o pacote do curso Embraer em partes de até 5 MB (x-envio, x-inicio, x-total). Na última, confere e instala. */
export async function POST(req: NextRequest) {
  const { user, profile } = await getUser();
  if (!user || !profile?.is_admin) return erro("Somente administradores.", 403);
  const id = req.headers.get("x-envio") ?? "";
  const inicio = Number(req.headers.get("x-inicio"));
  const total = Number(req.headers.get("x-total"));
  if (!/^[a-f0-9]{16}$/.test(id) || !Number.isSafeInteger(inicio) || inicio < 0 || !Number.isSafeInteger(total) || total < 1 || total > LIMITE_PACOTE) return erro("Envio inválido.");
  if (Number(req.headers.get("content-length") || 0) > PARTE_MAX) return erro("Parte grande demais.", 413);

  const parte = Buffer.from(await req.arrayBuffer());
  if (!parte.length || parte.length > PARTE_MAX || inicio + parte.length > total) return erro("Parte inválida.");
  await mkdir(PASTA_CURSOS, { recursive: true, mode: 0o700 });
  const arquivo = caminhoEnvio(id);
  const tem = await stat(arquivo).then((s) => s.size).catch(() => 0);
  // parte repetida (a conexão caiu depois de gravar): não grava de novo
  if (tem !== inicio + parte.length) {
    if (tem !== inicio) return erro("O envio saiu de ordem. Comece de novo.", 409);
    try {
      await appendFile(arquivo, parte);
    } catch {
      await rm(arquivo, { force: true });
      return erro("Não foi possível gravar no servidor. Pode ter faltado espaço em disco.", 500);
    }
  }
  if (inicio + parte.length < total) return NextResponse.json({ recebido: inicio + parte.length });

  const r = await instalarPacote(arquivo);
  await rm(arquivo, { force: true });
  return r.ok ? NextResponse.json({ pronto: true, versao: r.ok.versao }) : erro(r.erro ?? "Pacote inválido.");
}
