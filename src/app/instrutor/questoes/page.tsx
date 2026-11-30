import type { Metadata } from "next";
import { redirect } from "next/navigation";
import QuestoesErrosPainel, { type BuscaErros } from "@/components/QuestoesErrosPainel";
import { ehInstrutor } from "@/lib/instrutor";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Questões que mais erram · Instrutor", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Painel do instrutor: só leitura das questões que os alunos mais erram (para gravar vídeos explicando). */
export default async function InstrutorQuestoes({ searchParams }: { searchParams: Promise<BuscaErros> }) {
  const { supabase, user, profile } = await getUser();
  if (!user) redirect("/entrar?modo=entrar&next=/instrutor/questoes");
  if (!profile?.is_admin && !(await ehInstrutor(supabase, user.id))) redirect("/conta");
  return (
    <main className="bg-soft px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-6">
        <QuestoesErrosPainel sp={await searchParams} base="/instrutor/questoes" editar={false} />
      </div>
    </main>
  );
}
