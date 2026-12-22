import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuizA320Form } from "@/components/AdminCursosForms";
import { Titulo, btnSecundario } from "@/components/admin-ui";
import { cursoA320 } from "@/lib/a320";
import { quizMudado, quizOriginal } from "@/lib/a320-conteudo";
import { getConfig } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Quiz do A320" };
export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { params: Promise<{ modulo: string }>; searchParams: Promise<{ original?: string }> }) {
  const [{ modulo }, { original }] = await Promise.all([params, searchParams]);
  if (!/^(10|[1-9])$/.test(modulo)) notFound();
  const n = Number(modulo);
  const { supabase } = await getUser();
  const [cfg, originais, mudados] = await Promise.all([getConfig(), quizOriginal(n), quizMudado(supabase)]);
  const m = cursoA320(cfg).modulos[n - 1];
  const perguntas = originais.map((p, i) => mudados.get(n)?.[String(i)] ?? p);
  return (
    <>
      <Link href={`/admin/cursos/a320?editar=${n}#m-${n}`} className="text-sm font-semibold text-muted hover:text-navy">← Módulo {n}: {m.titulo}</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo sub="As mudanças valem no quiz do módulo e no simulado final.">Quiz: {m.titulo}</Titulo>
        <Link href={`/a320/aula/${n}/abrir#quiz`} target="_blank" prefetch={false} className={btnSecundario}>Ver quiz ↗</Link>
      </div>
      {original && <p role="status" className="rounded-2xl bg-[#e5f6ec] px-5 py-4 font-semibold text-[#0f6b3a]">O quiz voltou às perguntas originais.</p>}
      {perguntas.length ? <QuizA320Form key={original ?? ""} modulo={n} perguntas={perguntas} /> : <p className="rounded-2xl border border-line bg-white p-5 text-ink-2">Envie o arquivo das aulas antes de editar o quiz.</p>}
    </>
  );
}
