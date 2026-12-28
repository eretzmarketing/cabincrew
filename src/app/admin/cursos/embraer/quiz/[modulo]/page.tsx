import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { salvarQuizEmbraer } from "@/app/embraer-painel-actions";
import { QuizA320Form } from "@/components/AdminCursosForms";
import { Titulo, btnSecundario } from "@/components/admin-ui";
import { cursoEmbraer } from "@/lib/embraer";
import { quizMudado, quizOriginal } from "@/lib/embraer-conteudo";
import { getConfig } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Quiz da Familiarização Embraer" };
export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { params: Promise<{ modulo: string }>; searchParams: Promise<{ original?: string }> }) {
  const [{ modulo }, { original }] = await Promise.all([params, searchParams]);
  if (!/^(10|[1-9])$/.test(modulo)) notFound();
  const n = Number(modulo);
  const { supabase } = await getUser();
  const [cfg, originais, mudados] = await Promise.all([getConfig(), quizOriginal(n), quizMudado(supabase)]);
  const m = cursoEmbraer(cfg).modulos[n - 1];
  const perguntas = originais.map((p, i) => mudados.get(n)?.[String(i)] ?? p);
  return (
    <>
      <Link href={`/admin/cursos/embraer?editar=${n}#m-${n}`} className="text-sm font-semibold text-muted hover:text-navy">← Módulo {n}: {m.titulo}</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo sub="As mudanças valem no quiz do módulo e no simulado final.">Quiz: {m.titulo}</Titulo>
        <Link href={`/embraer/aula/${n}/abrir#quiz`} target="_blank" prefetch={false} className={btnSecundario}>Ver quiz ↗</Link>
      </div>
      {original && <p role="status" className="rounded-2xl bg-[#e5f6ec] px-5 py-4 font-semibold text-[#0f6b3a]">O quiz voltou às perguntas originais.</p>}
      {perguntas.length ? <QuizA320Form acao={salvarQuizEmbraer} key={original ?? ""} modulo={n} perguntas={perguntas} /> : <p className="rounded-2xl border border-line bg-white p-5 text-ink-2">Envie o arquivo das aulas antes de editar o quiz.</p>}
    </>
  );
}
