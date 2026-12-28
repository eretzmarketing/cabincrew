import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { usarConviteEmbraer } from "@/app/embraer-actions";
import { cursoEmbraer } from "@/lib/embraer";
import { linkEntrarEmbraer } from "@/lib/embraer-gate";
import { getConfig } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Convite: Familiarização Embraer", description: "Curso grátis da Cabin Crew.", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";
const botao = "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-brand-strong px-7 font-display font-bold text-white hover:bg-brand-deep";

/** Página do link enviado pelo admin a quem ainda não tem cadastro. */
export default async function Convite({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ erro?: string }> }) {
  const [{ token }, { erro }] = await Promise.all([params, searchParams]);
  if (!/^[a-f0-9]{24}$/.test(token)) notFound();
  const [{ supabase, user }, cfg] = await Promise.all([getUser(), getConfig()]);
  const { data } = await supabase.rpc("embraer_convite_ver", { p_token: token });
  const c = ((data ?? []) as { nome: string; usado: boolean }[])[0];
  if (!c) notFound();
  const curso = cursoEmbraer(cfg);
  const aqui = `/embraer/convite/${token}`;
  return (
    <main className="flex min-h-[60vh] items-center bg-navy text-white">
      <section className="mx-auto flex w-full max-w-[680px] flex-col items-start gap-5 px-6 py-16">
        <h1 className="font-display text-[34px] leading-tight font-extrabold text-balance md:text-[44px]">{c.nome && !c.usado ? `${c.nome}, seu curso está liberado` : curso.titulo}</h1>
        {c.usado || erro ? (
          <>
            <p className="text-[17px] leading-relaxed text-[#d7dbe6]">Este convite já foi usado. Se foi por você, é só entrar com a sua conta e continuar o curso.</p>
            <Link href={user ? "/embraer" : linkEntrarEmbraer("entrar")} className={botao}>{user ? "Abrir o curso" : "Entrar"}</Link>
          </>
        ) : (
          <>
            <p className="text-[17px] leading-relaxed text-[#d7dbe6]"><strong className="text-white">{curso.titulo}.</strong> {curso.descricao} É grátis.</p>
            {user ? (
              <form action={usarConviteEmbraer}><input type="hidden" name="token" value={token} /><button className={botao}>Entrar no curso</button></form>
            ) : (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href={linkEntrarEmbraer("cadastro", aqui)} className={botao}>Criar conta grátis</Link>
                <Link href={linkEntrarEmbraer("entrar", aqui)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Já tenho conta</Link>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
