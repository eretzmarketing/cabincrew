import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PlayerInterativo, { type AtualInterativo } from "@/components/PlayerInterativo";
import { carregarEmbraer } from "@/lib/embraer-conteudo";
import { desvioEmbraer, situacaoEmbraer } from "@/lib/embraer-gate";
import { pacoteAtual } from "@/lib/embraer-pacote";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Familiarização Embraer", robots: { index: false } };

/** Tela padrão do curso (lista lateral, como nos idiomas) com a aula interativa do módulo à direita. */
export default async function ModuloEmbraer({ params, searchParams }: { params: Promise<{ n: string }>; searchParams: Promise<{ aula?: string }> }) {
  const [{ n }, { aula }] = await Promise.all([params, searchParams]);
  if (!/^(10|[1-9]|simulado)$/.test(n)) notFound();
  const { supabase, user, estado, admin, cfg } = await situacaoEmbraer();
  if (estado === "oculto") notFound();
  const aqui = `/embraer/modulo/${n}${aula ? `?aula=${encodeURIComponent(aula)}` : ""}`;
  if (estado !== "liberado") redirect(desvioEmbraer(estado, aqui));
  const [{ curso }, pacote, { data }] = await Promise.all([
    carregarEmbraer(supabase, cfg), pacoteAtual(),
    user ? supabase.from("embraer_progresso").select("item").eq("user_id", user.id) : Promise.resolve({ data: [] }),
  ]);
  if (!pacote) redirect("/embraer");
  const modulos = curso.visiveis.map((m) => ({ n: m.n, titulo: m.titulo, aulas: m.aulas.filter((a) => !a.oculta).map((a) => ({ n: a.n, titulo: a.titulo, extra: a.extra })) }));
  let atual: AtualInterativo;
  if (n === "simulado") atual = { modulo: "simulado" };
  else {
    const m = modulos.find((x) => String(x.n) === n);
    if (!m) redirect("/embraer");
    const pedida = aula === "quiz" ? "quiz" : Number(aula);
    const primeira = m.aulas.find((a) => !a.extra)?.n ?? 1;
    atual = { modulo: m.n, aula: pedida === "quiz" ? "quiz" : m.aulas.some((a) => !a.extra && a.n === pedida) ? pedida : primeira };
  }
  const feitas = ((data ?? []) as { item: string }[]).map((x) => x.item);
  return <PlayerInterativo key={`${n}-${aula ?? ""}`} base="/embraer" nome={curso.titulo} modulos={modulos} feitasIniciais={feitas} atual={atual} livre={admin} />;
}
