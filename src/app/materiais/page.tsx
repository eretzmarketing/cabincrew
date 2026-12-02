import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import BaixarAuto from "@/components/BaixarAuto";
import { MATERIAIS } from "@/lib/materiais";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Materiais grátis",
  description: "E-books gratuitos do Cabin Crew para quem quer ser comissário(a) de voo: guia dos testes SHL e outros materiais para a seleção.",
};
export const dynamic = "force-dynamic";

const TOLERANCIA_MS = 10 * 60 * 1000;
/** hora atual (página dinâmica: calculada a cada acesso) */
const agora = () => Date.now();
const dataBR = (d: string) => new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

export default async function MateriaisPage({ searchParams }: { searchParams: Promise<{ baixar?: string; ja?: string }> }) {
  const { baixar, ja } = await searchParams;
  const { supabase, user, profile } = await getUser();
  // downloads já feitos por este aluno (1 por material; o admin pode liberar de novo)
  const baixados = new Map<string, string>();
  if (user && !profile?.is_admin) {
    const { data } = await supabase.from("material_downloads").select("material, baixado_em").eq("user_id", user.id);
    for (const d of data ?? []) baixados.set(d.material, d.baixado_em);
  }
  const bloqueado = (slug: string) => { const em = baixados.get(slug); return !!em && agora() - new Date(em).getTime() > TOLERANCIA_MS; };
  const pedido = user ? MATERIAIS.find((m) => m.slug === baixar && !bloqueado(m.slug)) : undefined;
  const jaBaixou = user ? MATERIAIS.find((m) => (m.slug === ja || m.slug === baixar) && bloqueado(m.slug)) : undefined;

  return (
    <main className="bg-soft pb-20">
      <section className="bg-navy text-white">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-5 px-6 pt-10 pb-14 text-center">
          <span className="rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm font-semibold">✈︎ Grátis para cadastrados</span>
          <h1 className="font-display text-[34px] leading-tight font-extrabold md:text-[48px]">Materiais <span className="text-[#ff5a7a]">grátis</span></h1>
          <p className="max-w-[640px] text-[17px] leading-relaxed text-[#d7dbe6]">
            E-books em PDF para você se preparar para a seleção de comissário(a) de voo. É só ter uma conta no Cabin Crew (gratuita) para baixar.
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1100px] flex-col gap-8 px-4 pt-10 md:px-6">
        {pedido && (
          <div role="status" className="flex flex-col gap-3 rounded-[20px] border border-[#bfe6cf] bg-[#eefaf2] p-5 md:flex-row md:items-center md:justify-between">
            <BaixarAuto href={`/materiais/${pedido.slug}/baixar`} />
            <p className="text-[16px] text-[#0f4d2c]"><strong>Pronto!</strong> O download de “{pedido.titulo}” começou. Se não começou, clique no botão.</p>
            <a href={`/materiais/${pedido.slug}/baixar`} className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-[#0f6b3a] px-6 font-display font-bold text-white hover:bg-[#0b5a30]">Baixar de novo</a>
          </div>
        )}

        {jaBaixou && (
          <p role="status" className="rounded-[20px] border border-[#f0c36d] bg-[#fffaf0] p-5 text-[16px] text-[#7a5a00]">
            Você já baixou “{jaBaixou.titulo}” em {dataBR(baixados.get(jaBaixou.slug)!)}. Cada material pode ser baixado uma vez por conta. Procure o arquivo na pasta <strong>Downloads</strong> do seu celular ou computador. Se não encontrar, fale com o <a href="/contato" className="font-semibold underline">suporte</a>.
          </p>
        )}

        <ul className="grid gap-6" aria-label="Materiais">
          {MATERIAIS.map((m) => (
            <li key={m.slug} className="grid overflow-hidden rounded-[24px] border border-line bg-white md:grid-cols-[300px_1fr]">
              <div className="relative bg-navy-deep p-6 md:p-8">
                <Image src={m.capa} alt={`Capa do ${m.titulo}`} width={600} height={848} className="mx-auto h-auto w-full max-w-[230px] rounded-lg shadow-[0_18px_40px_rgba(0,0,0,.35)]" />
              </div>
              <div className="flex flex-col gap-4 p-6 md:p-8">
                <div className="flex flex-wrap gap-2 text-[13px] font-semibold">
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-brand-strong">Grátis</span>
                  <span className="rounded-full bg-[#eef1ff] px-3 py-1 text-navy">PDF · {m.paginas} páginas</span>
                </div>
                <h2 className="font-display text-[26px] leading-tight font-extrabold">{m.titulo}</h2>
                <p className="text-[16px] leading-relaxed text-ink-2">{m.resumo}</p>
                <ul className="flex flex-col gap-1.5 text-[15px]">
                  {m.topicos.map((t) => <li key={t} className="flex gap-2"><span aria-hidden className="font-bold text-brand-strong">✓</span>{t}</li>)}
                </ul>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {user && bloqueado(m.slug) ? (
                    <span className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#e5f6ec] px-6 font-display font-bold text-[#0f6b3a]">✓ Você já baixou em {dataBR(baixados.get(m.slug)!)}</span>
                  ) : user ? (
                    <a href={`/materiais/${m.slug}/baixar`} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-strong px-7 font-display font-bold text-white hover:bg-brand-deep">⬇ Baixar grátis</a>
                  ) : (
                    <>
                      <Link href={`/entrar?next=${encodeURIComponent(`/materiais?baixar=${m.slug}`)}`} className="inline-flex min-h-12 items-center rounded-full bg-brand-strong px-7 font-display font-bold text-white hover:bg-brand-deep">Criar conta grátis e baixar</Link>
                      <Link href={`/entrar?modo=entrar&next=${encodeURIComponent(`/materiais?baixar=${m.slug}`)}`} className="inline-flex min-h-12 items-center px-2 font-semibold text-navy underline-offset-4 hover:underline">Já tenho conta</Link>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>

        <section aria-labelledby="hh" className="flex flex-col items-start gap-4 rounded-[24px] bg-navy p-6 text-white md:flex-row md:items-center md:justify-between md:p-8">
          <div className="flex flex-col gap-1.5">
            <h2 id="hh" className="font-display text-[22px] font-extrabold">Quer treinar para a seleção de verdade?</h2>
            <p className="max-w-[620px] text-[15px] leading-relaxed text-[#d7dbe6]">No Head Hunter você pratica testes de raciocínio com cronômetro, descobre o seu perfil comportamental e se prepara para dinâmicas e entrevista.</p>
          </div>
          <Link href="/head-hunter" className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-brand px-7 font-display font-bold text-white hover:bg-brand-strong">Conhecer o Head Hunter</Link>
        </section>
      </div>
    </main>
  );
}
