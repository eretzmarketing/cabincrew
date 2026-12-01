import { NextResponse, type NextRequest } from "next/server";
import { MATERIAIS } from "@/lib/materiais";
import { listaDownloads } from "@/lib/materiais-admin";
import { getUser } from "@/lib/supabase/server";

/** Planilha (CSV) de quem baixou os materiais grátis, com os mesmos filtros da tela. Somente administradores. */
export async function GET(req: NextRequest) {
  const { supabase, profile } = await getUser();
  if (!profile?.is_admin) return new NextResponse("Acesso negado", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const material = sp.get("material"), de = sp.get("de"), ate = sp.get("ate");
  const q = (sp.get("q") ?? "").trim().toLowerCase();
  const { linhas } = await listaDownloads(supabase);
  const titulo = (slug: string) => MATERIAIS.find((m) => m.slug === slug)?.titulo ?? slug;

  const tabela: string[][] = [["data", "material", "nome", "e-mail", "whatsapp", "escola", "origem"]];
  for (const l of linhas) {
    if (material && l.material !== material) continue;
    if (de && l.baixado_em.slice(0, 10) < de) continue;
    if (ate && l.baixado_em.slice(0, 10) > ate) continue;
    if (q && ![l.pessoa?.nome, l.pessoa?.email, l.pessoa?.whatsapp].some((v) => v?.toLowerCase().includes(q))) continue;
    tabela.push([
      new Date(l.baixado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }),
      titulo(l.material), l.pessoa?.nome ?? "", l.pessoa?.email ?? "", l.pessoa?.whatsapp ?? "", l.pessoa?.escola ?? "", l.pessoa?.origem ?? "cabincrew",
    ]);
  }
  // aspas em tudo e proteção contra fórmulas do Excel em nomes digitados pelos alunos
  const celula = (v: string) => `"${(/^[=@+-]/.test(v) && !/^\+\d/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const csv = tabela.map((r) => r.map(celula).join(";")).join("\r\n");
  return new NextResponse("﻿" + csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="downloads-materiais.csv"' },
  });
}
