import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { estouCienteEmbraer } from "@/app/embraer-actions";
import { cursoEmbraer } from "@/lib/embraer";
import { desvioEmbraer, situacaoEmbraer } from "@/lib/embraer-gate";

export const metadata: Metadata = { title: "Antes de começar", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Aula de introdução: o que o curso é e o que ele não é. O curso só abre depois do "Estou ciente". */
export default async function Introducao({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string }> }) {
  const { next = "", erro } = await searchParams;
  const { estado, cienteEm, admin, cfg } = await situacaoEmbraer();
  if (estado === "oculto") notFound();
  if (estado !== "introducao" && estado !== "liberado") redirect(desvioEmbraer(estado, "/embraer/introducao"));
  const { introducao } = cursoEmbraer(cfg);
  // o áudio da galeria (/midia/) foi escolhido no painel; o do site só aparece se o arquivo existir
  const audio = introducao.audio && (introducao.audio.startsWith("/midia/") || existsSync(path.join(process.cwd(), "public", introducao.audio))) ? introducao.audio : null;
  const falta = estado === "introducao";
  return (
    <main className="bg-soft pb-20">
      <article className="mx-auto flex max-w-[760px] flex-col gap-6 px-5 pt-8 md:pt-12">
        <Link href="/embraer" className="inline-flex min-h-11 items-center self-start font-semibold">← Voltar ao curso</Link>
        <header className="flex flex-col gap-3">
          <h1 className="font-display text-[32px] leading-tight font-extrabold text-balance md:text-[42px]">Antes de começar</h1>
          <p className="text-[18px] leading-relaxed text-ink-2">{audio ? "Ouça ou leia este aviso." : "Leia este aviso."} Leva cerca de um minuto.</p>
        </header>
        {audio && <audio controls preload="metadata" src={audio} className="w-full" aria-label="Ouvir a introdução" />}
        <div className="flex flex-col gap-6 rounded-[20px] border border-line bg-white p-6 text-[17px] leading-relaxed md:p-9">
          {introducao.blocos.map((b) => (
            <section key={b.titulo + b.texto} className="flex flex-col gap-1.5">
              {b.titulo && <h2 className="font-display text-[20px] font-extrabold">{b.titulo}</h2>}
              {b.texto && <p className="whitespace-pre-line">{b.texto}</p>}
            </section>
          ))}
        </div>
        <section role="note" aria-labelledby="regra-audio" className="flex gap-4 rounded-[20px] border-2 border-[#e0a100] bg-[#fff8e1] p-6 md:p-8">
          <span aria-hidden className="text-[28px] leading-none">⚠️</span>
          <div className="flex flex-col gap-2 text-[17px] leading-relaxed">
            <h2 id="regra-audio" className="font-display text-[20px] font-extrabold text-navy-deep">Atenção: ouça cada aula até o final</h2>
            <p>Uma aula só é marcada como <strong>concluída</strong> quando a narração é ouvida <strong>até o fim</strong>. Se você pular, adiantar ou pausar o áudio antes de terminar, a aula não conta.</p>
            <p>Por isso, o botão para seguir para a próxima aula só fica disponível <strong>depois que o áudio da aula termina</strong>.</p>
            <p>Sem todas as aulas concluídas, o curso não chega a 100% e o <strong>certificado não é liberado</strong>, mesmo que você faça os quizzes e o simulado final.</p>
          </div>
        </section>
        {falta ? (
          <form action={estouCienteEmbraer} className="flex flex-col items-start gap-3">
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
