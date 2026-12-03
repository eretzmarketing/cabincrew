import type { Metadata } from "next";
import { getConfig } from "@/lib/config";
import { notFound, redirect } from "next/navigation";
import Prova from "@/components/Prova";
import { exigirLogin } from "@/lib/supabase/server";
import { contarComentarios, plusStatus } from "@/lib/plus";
import type { QuestaoProva, Simulado, Tentativa } from "@/lib/crew";

export const metadata: Metadata = { title: "Simulado · Head Hunter", robots: { index: false } };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function SimuladoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aula?: string }> }) {
  const { id } = await params;
  const { aula } = await searchParams;
  if (!UUID.test(id)) notFound();
  const aulaId = aula && UUID.test(aula) ? aula : "";
  // o banco só deixa abrir tentativas do próprio aluno, criadas quando ele tinha acesso (ANAC é grátis)
  const { supabase } = await exigirLogin(`/head-hunter/simulado/${id}`);

  const { data: t } = await supabase.from("tentativas").select("*").eq("id", id).maybeSingle();
  const tentativa = t as Tentativa | null;
  if (!tentativa) notFound();

  const resultado = `/head-hunter/simulado/${id}/resultado${aulaId ? `?aula=${aulaId}` : ""}`;
  if (tentativa.finalizada_em) redirect(resultado);
  if (tentativa.prazo && new Date(tentativa.prazo).getTime() < Date.parse(new Date().toISOString())) {
    await supabase.rpc("finalizar_tentativa", { p_tentativa: id });
    redirect(resultado);
  }

  const [{ data: questoes }, { data: sim }] = await Promise.all([
    supabase.rpc("questoes_da_tentativa", { p_tentativa: id }),
    supabase.from("simulados").select("*").eq("id", tentativa.simulado_id).single(),
  ]);

  const lista = (questoes ?? []) as QuestaoProva[];
  const plus = await plusStatus(supabase);
  const embaralhar = (await getConfig()).embaralhar_alternativas && !!(sim as Simulado | null)?.bancos?.includes("anac");
  const comentarios = plus.pronto ? await contarComentarios(supabase, lista.map((q) => q.id)) : {};

  return (
    <main className="min-h-[70vh] bg-soft px-4 py-6 pb-16 md:px-6">
      <Prova
        tentativaId={id}
        aulaId={aulaId}
        embaralhar={embaralhar}
        simulado={sim as Simulado}
        prazo={tentativa.prazo}
        questoes={lista}
        modo={(tentativa as Tentativa & { modo?: string }).modo === "treino" ? "treino" : "prova"}
        saidasIniciais={(tentativa as Tentativa & { saidas_aba?: number }).saidas_aba ?? 0}
        gabaritoImediato={!!(tentativa as Tentativa & { gabarito_imediato?: boolean }).gabarito_imediato}
        autoProxima={!!(tentativa as Tentativa & { auto_proxima?: boolean }).auto_proxima}
        plus={plus.pronto ? { cobrar: plus.cobrar, preco: plus.preco, tem: plus.tem, semFoto: plus.semFoto } : null}
        comentarios={comentarios}
      />
    </main>
  );
}
