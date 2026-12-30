import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PlayerInterativo, { type AtualInterativo } from "@/components/PlayerInterativo";
import { carregarA320 } from "@/lib/a320-conteudo";
import { desvioA320, situacaoA320 } from "@/lib/a320-gate";
import { pacoteAtual } from "@/lib/a320-pacote";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Familiarização A320", robots: { index: false } };

/** Tela padrão do curso (lista lateral, como nos idiomas) com a aula interativa do módulo à direita. */
export default async function ModuloA320({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: Promise<{ aula?: string }> }) {
  const [{ n }, { aula }] = await Promise.all([params, searchParams]);
  if (!/^(10|[1-9]|simulado)$/.test(n)) notFound();
  const { supabase, user, estado, admin, cfg } = await situacaoA320();
  if (estado === "oculto") notFound();
  const aqui = `/a320/modulo/${n}${aula ? `?aula=${encodeURIComponent(aula)}` : ""}`;
  if (estado !== "liberado") redirect(desvioA320(estado, aqui));
  const [{ curso }, pacote, { data }] = await Promise.all([
    carregarA320(supabase, cfg), pacoteAtual(),
    user ? supabase.from("a320_progresso").select("item").eq("user_id", user.id) : Promise.resolve({ data: [] }),
  ]);
  if (!pacote) redirect("/a320");
  const modulos = curso.visiveis.map((m) => ({ n: m.n, titulo: m.titulo, aulas: m.aulas.filter((a) => !a.oculta).map((a) => ({ n: a.n, titulo: a.titulo, extra: a.extra })) }));
  let atual: AtualInterativo;
  if (n === "simulado") atual = { modulo: "simulado" };
  else {
    const m = modulos.find((x) => String(x.n) === n);
    if (!m) redirect("/a320");
    const pedida = aula === "quiz" ? "quiz" : Number(aula);
    const primeira = m.aulas.find((a) => !a.extra)?.n ?? 1;
    atual = { modulo: m.n, aula: pedida === "quiz" ? "quiz" : m.aulas.some((a) => !a.extra && a.n === pedida) ? pedida : primeira };
  }
  const feitas = ((data ?? []) as { item: string }[]).map((x) => x.item);
  return <PlayerInterativo key={`${n}-${aula ?? ""}`} base="/a320" nome={curso.titulo} modulos={modulos} feitasIniciais={feitas} atual={atual} livre={admin} />;
}
