import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { estouCienteA320 } from "@/app/a320-actions";
import { desvioA320, situacaoA320 } from "@/lib/a320-gate";

export const metadata: Metadata = { title: "Antes de começar", robots: { index: false } };
export const dynamic = "force-dynamic";

const AUDIO = "/audio/a320-introducao.mp3";
const temAudio = existsSync(path.join(process.cwd(), "public", AUDIO));

/** Aula de introdução: o que o curso é e o que ele não é. O curso só abre depois do "Estou ciente". */
export default async function Introducao({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string }> }) {
  const { next = "", erro } = await searchParams;
  const { estado, cienteEm, admin } = await situacaoA320();
  if (estado === "oculto") notFound();
  if (estado !== "introducao" && estado !== "liberado") redirect(desvioA320(estado, "/a320/introducao"));
  const falta = estado === "introducao";
  return (
    <main className="bg-soft pb-20">
      <article className="mx-auto flex max-w-[760px] flex-col gap-6 px-5 pt-8 md:pt-12">
        <Link href="/a320" className="inline-flex min-h-11 items-center self-start font-semibold">← Voltar ao curso</Link>
        <header className="flex flex-col gap-3">
          <h1 className="font-display text-[32px] leading-tight font-extrabold text-balance md:text-[42px]">Antes de começar</h1>
          <p className="text-[18px] leading-relaxed text-ink-2">{temAudio ? "Ouça ou leia este aviso." : "Leia este aviso."} Leva cerca de um minuto.</p>
        </header>
        {temAudio && <audio controls preload="metadata" src={AUDIO} className="w-full" aria-label="Ouvir a introdução" />}
        <div className="flex flex-col gap-6 rounded-[20px] border border-line bg-white p-6 text-[17px] leading-relaxed md:p-9">
          <section className="flex flex-col gap-1.5">
            <h2 className="font-display text-[20px] font-extrabold">Este é um curso de familiarização</h2>
            <p>Você vai conhecer o A320 em linhas gerais: as portas, a cabine, os equipamentos e as situações de emergência.</p>
          </section>
          <section className="flex flex-col gap-1.5">
            <h2 className="font-display text-[20px] font-extrabold">Ele não substitui o treinamento da sua empresa</h2>
            <p>O curso também não habilita ninguém a trabalhar a bordo. O treinamento obrigatório é sempre o da empresa aérea.</p>
          </section>
          <section className="flex flex-col gap-1.5">
            <h2 className="font-display text-[20px] font-extrabold">Ele não segue uma empresa aérea específica</h2>
            <p>As aulas tomaram como referência manuais do fabricante e de operação. Elas não representam os procedimentos de uma empresa específica. Este não é um material oficial da Airbus nem de nenhuma companhia.</p>
          </section>
          <section className="flex flex-col gap-1.5">
            <h2 className="font-display text-[20px] font-extrabold">Na operação, vale o manual da sua empresa</h2>
            <p>Cada empresa tem a sua configuração e os seus procedimentos. Siga sempre o manual e o checklist dela, na versão atual.</p>
          </section>
        </div>
        {falta ? (
          <form action={estouCienteA320} className="flex flex-col items-start gap-3">
            <input type="hidden" name="next" value={next} />
            {erro && <p role="alert" className="text-brand-deep">Não foi possível registrar agora. Tente de novo.</p>}
            <button className="inline-flex min-h-14 cursor-pointer items-center justify-center rounded-full bg-brand-strong px-9 font-display text-[18px] font-bold text-white hover:bg-brand-deep">Estou ciente</button>
            <p className="text-[14px] text-ink-2">A data e a hora da sua confirmação ficam registradas.</p>
          </form>
        ) : (
          <p role="status" className="font-semibold text-[#0f6b3a]">{cienteEm ? `Você confirmou este aviso em ${new Date(cienteEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}.` : admin ? "Você é administrador: o aluno vê aqui o botão “Estou ciente” antes da primeira aula." : ""}</p>
        )}
      </article>
    </main>
  );
}
