import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Conteudo from "@/components/Conteudo";
import ConcluirA320 from "@/components/ConcluirA320";
import { carregarA320, type AulaExtra } from "@/lib/a320-conteudo";
import { linkEntrarA320, linkFotoA320, situacaoA320 } from "@/lib/a320-gate";
import { arquivoDeMidia, videoEmbed } from "@/lib/crew";

export const metadata: Metadata = { title: "Aula", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Aula criada no admin (Familiarização A320): texto, vídeo, áudio e PDF. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = id.match(/^(10|[1-9])\.([1-9][0-9]?)$/);
  if (!p) notFound();
  const { supabase, user, estado, admin, cfg } = await situacaoA320();
  if (estado === "oculto") notFound();
  if (estado !== "liberado") redirect(estado === "visitante" ? linkEntrarA320("cadastro", `/a320/extra/${id}`) : estado === "bloqueado" ? "/bloqueado" : linkFotoA320(`/a320/extra/${id}`));
  const { curso } = await carregarA320(supabase, cfg);
  const m = curso.modulos[Number(p[1]) - 1];
  const aula = m.aulas.find((a) => a.extra && a.n === Number(p[2]));
  if (!aula || (!admin && (m.oculto || aula.oculta))) notFound();
  const item = `aula-${m.n}-${aula.n}`;
  const [{ data }, { data: feita }] = await Promise.all([
    supabase.from("a320_conteudo").select("dados").match({ modulo: m.n, aula: aula.n }).maybeSingle(),
    supabase.from("a320_progresso").select("item").eq("user_id", user!.id).eq("item", item).maybeSingle(),
  ]);
  const d = (data?.dados ?? {}) as AulaExtra;
  const embed = videoEmbed(d.video ?? null);
  return (
    <main className="bg-soft pb-20">
      <article className="mx-auto flex max-w-[820px] flex-col gap-6 px-4 pt-8 md:px-6 md:pt-10">
        <Link href="/a320" className="inline-flex min-h-11 items-center self-start font-semibold">← Voltar ao curso</Link>
        {aula.oculta && <p className="rounded-xl bg-[#fff3e0] px-4 py-3 text-[15px] font-semibold text-[#8a4b00]">Aula oculta: só administradores veem.</p>}
        <header className="flex flex-col gap-2">
          <span className="text-[15px] text-ink-2">Módulo {m.n}: {m.titulo}</span>
          <h1 className="font-display text-[30px] leading-tight font-extrabold text-balance md:text-[38px]">{aula.titulo}</h1>
          {d.resumo && <p className="text-[17px] leading-relaxed text-ink-2">{d.resumo}</p>}
        </header>
        {embed ? (
          <div className="relative aspect-video overflow-hidden rounded-[20px] bg-navy"><iframe src={embed} title={aula.titulo} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="absolute inset-0 h-full w-full" /></div>
        ) : arquivoDeMidia(d.video) ? <video src={d.video} controls preload="metadata" playsInline controlsList="nodownload" className="aspect-video w-full rounded-[20px] bg-navy" />
          : d.video ? <a href={d.video} target="_blank" rel="noreferrer" className="rounded-2xl border border-line bg-white p-5 font-semibold">Assistir ao vídeo ↗</a> : null}
        {d.audio && <audio controls preload="metadata" src={d.audio} className="w-full" />}
        {d.texto && <div className="aula-conteudo rounded-[20px] border border-line bg-white p-6 md:p-9"><Conteudo texto={d.texto} /></div>}
        {d.pdf && <a href={d.pdf} target="_blank" rel="noreferrer" className="flex min-h-14 items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5 font-semibold hover:border-navy">Abrir o material em PDF <span aria-hidden="true">↗</span></a>}
        <ConcluirA320 item={item} feita={!!feita} />
      </article>
    </main>
  );
}
