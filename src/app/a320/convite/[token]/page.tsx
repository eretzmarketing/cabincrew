import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { usarConviteA320 } from "@/app/a320-actions";
import { cursoA320 } from "@/lib/a320";
import { linkEntrarA320 } from "@/lib/a320-gate";
import { getConfig } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Convite: Familiarização A320", description: "Curso grátis da Cabin Crew.", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";
const botao = "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-brand-strong px-7 font-display font-bold text-white hover:bg-brand-deep";

/** Página do link enviado pelo admin a quem ainda não tem cadastro. */
export default async function Convite({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ erro?: string }> }) {
  const [{ token }, { erro }] = await Promise.all([params, searchParams]);
  if (!/^[a-f0-9]{24}$/.test(token)) notFound();
  const [{ supabase, user }, cfg] = await Promise.all([getUser(), getConfig()]);
  const { data } = await supabase.rpc("a320_convite_ver", { p_token: token });
  const c = ((data ?? []) as { nome: string; usado: boolean }[])[0];
  if (!c) notFound();
  const curso = cursoA320(cfg);
  const aqui = `/a320/convite/${token}`;
  return (
    <main className="flex min-h-[60vh] items-center bg-navy text-white">
      <section className="mx-auto flex w-full max-w-[680px] flex-col items-start gap-5 px-6 py-16">
        <h1 className="font-display text-[34px] leading-tight font-extrabold text-balance md:text-[44px]">{c.nome && !c.usado ? `${c.nome}, seu curso está liberado` : curso.titulo}</h1>
        {c.usado || erro ? (
          <>
            <p className="text-[17px] leading-relaxed text-[#d7dbe6]">Este convite já foi usado. Se foi por você, é só entrar com a sua conta e continuar o curso.</p>
            <Link href={user ? "/a320" : linkEntrarA320("entrar")} className={botao}>{user ? "Abrir o curso" : "Entrar"}</Link>
          </>
        ) : (
          <>
            <p className="text-[17px] leading-relaxed text-[#d7dbe6]"><strong className="text-white">{curso.titulo}.</strong> {curso.descricao} É grátis.</p>
            {user ? (
              <form action={usarConviteA320}><input type="hidden" name="token" value={token} /><button className={botao}>Entrar no curso</button></form>
            ) : (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href={linkEntrarA320("cadastro", aqui)} className={botao}>Criar conta grátis</Link>
                <Link href={linkEntrarA320("entrar", aqui)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Já tenho conta</Link>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
