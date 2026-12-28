import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import CertificadoCurso from "@/components/CertificadoCurso";
import { cursoEmbraer, resumoEmbraer, type ItemEmbraer } from "@/lib/embraer";
import { carregarEmbraer } from "@/lib/embraer-conteudo";
import { linkEntrarEmbraer, linkFotoEmbraer, situacaoEmbraer } from "@/lib/embraer-gate";
import { pacoteAtual } from "@/lib/embraer-pacote";
import { getConfig } from "@/lib/config";
import { precoPor } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cfg = await getConfig();
  const c = cursoEmbraer(cfg);
  return cfg.embraer_publicado
    ? { title: cfg.embraer_preco.pago === true ? c.titulo : `${c.titulo}: curso grátis`, description: c.descricao, openGraph: { images: [c.imagem] } }
    : { title: "Curso", robots: { index: false } };
}

const botao = "inline-flex min-h-12 items-center justify-center rounded-full bg-brand-strong px-7 font-display font-bold text-white hover:bg-brand-deep";

export default async function CursoEmbraer() {
  const { supabase, user, estado, admin, cfg, cienteEm, pago } = await situacaoEmbraer();
  if (estado === "oculto") notFound();
  if (estado === "bloqueado") redirect("/bloqueado");
  const { curso } = await carregarEmbraer(supabase, cfg);
  const pacote = await pacoteAtual();
  const { data: prod } = pago ? await supabase.from("produtos").select("preco, desconto_pix, ativo, topicos").eq("slug", "embraer").maybeSingle() : { data: null };
  const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const vende = pago && !!prod?.ativo && (estado === "visitante" || estado === "comprar");
  const { data } = user ? await supabase.from("embraer_progresso").select("item, acertos, total").eq("user_id", user.id) : { data: null };
  const r = resumoEmbraer((data ?? []) as ItemEmbraer[], curso.visiveis);
  const aberto = estado === "liberado" && !!pacote;
  const continuar = r.proximo ? `/embraer/aula/${r.proximo}/abrir` : "/embraer/aula/simulado/abrir";

  return (
    <main className="bg-soft pb-20">
      {admin && !cfg.embraer_publicado && (
        <p role="status" className="bg-[#fff3e0] px-6 py-3 text-center text-[15px] font-semibold text-[#8a4b00]">
          Curso desativado: só administradores e quem você adicionou veem esta página. <Link href="/admin/embraer" className="underline">Abrir o painel do curso</Link>
        </p>
      )}
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-[1100px] items-center gap-8 px-6 py-10 md:grid-cols-[1.1fr_1fr] md:py-14">
          <div className="flex flex-col items-start gap-4">
            <h1 className="font-display text-[34px] leading-tight font-extrabold text-balance md:text-[46px]">{curso.titulo}</h1>
            <p className="max-w-[52ch] whitespace-pre-line text-[17px] leading-relaxed text-[#d7dbe6]">{curso.descricao}{pago ? "" : " É grátis."}</p>
            {vende && (
              <p className="flex flex-col gap-0.5">
                <strong className="font-display text-[30px] leading-none font-extrabold">{reais(Number(prod.preco))}</strong>
                <span className="text-[15px] text-[#d7dbe6]">em até 12x no cartão{Number(prod.desconto_pix) > 0 ? ` ou ${reais(precoPor(Number(prod.preco), Number(prod.desconto_pix), "pix"))} no Pix` : ""}</span>
              </p>
            )}
            {estado === "visitante" ? (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
                <Link href={linkEntrarEmbraer("cadastro", vende ? "/comprar/embraer" : "/embraer")} className={botao}>{pago ? "Criar conta e comprar" : "Criar conta grátis"}</Link>
                <Link href={linkEntrarEmbraer("entrar")} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Já tenho conta</Link>
              </div>
            ) : estado === "comprar" ? (
              vende ? <Link href="/comprar/embraer" className={botao}>Comprar o curso</Link> : <p className="font-semibold">As vendas deste curso ainda não estão abertas.</p>
            ) : estado === "foto" ? (
              <div className="flex flex-col items-start gap-3 pt-1">
                <p className="max-w-[46ch] font-semibold">Falta só a sua foto de perfil para liberar as aulas.</p>
                <Link href={linkFotoEmbraer()} className={botao}>Colocar foto</Link>
              </div>
            ) : estado === "suspenso" ? (
              <p className="max-w-[46ch] font-semibold">Seu acesso a este curso está bloqueado. Se acha que é um engano, <Link href="/conta/suporte" className="underline">fale com o suporte</Link>.</p>
            ) : estado === "introducao" && pacote ? (
              <Link href="/embraer/introducao" className={botao}>Começar pela introdução</Link>
            ) : aberto ? (
              <div className="flex w-full max-w-[440px] flex-col items-start gap-4 pt-1">
                {r.feitos > 0 && (
                  <div className="flex w-full flex-col gap-1.5">
                    <span className="text-[15px]">{r.pct}% do curso concluído</span>
                    <span className="h-2 rounded-full bg-white/20" aria-hidden="true"><span className="block h-2 rounded-full bg-[#ff5a7a]" style={{ width: `${r.pct}%` }} /></span>
                  </div>
                )}
                <Link href={continuar} prefetch={false} className={botao}>{r.feitos === 0 ? "Começar o curso" : r.proximo ? `Continuar no módulo ${r.proximo}` : r.simulado ? "Refazer o simulado final" : "Fazer o simulado final"}</Link>
              </div>
            ) : (
              <p className="font-semibold">{admin ? <Link href="/admin/embraer" className="underline">Envie o conteúdo do curso no painel</Link> : "As aulas estão sendo atualizadas. Volte em alguns minutos."}</p>
            )}
          </div>
          <span className="relative block aspect-[16/10] w-full overflow-hidden rounded-[20px]">
            <Image src={curso.imagem} alt={cfg.embraer_capa ? "" : "Ilustração do avião visto de lado, com as portas e as saídas destacadas"} fill priority sizes="(min-width: 768px) 500px, 100vw" className="object-cover" />
          </span>
        </div>
      </section>

      {vende && ((prod.topicos ?? []) as string[]).length > 0 && (
        <section className="mx-auto max-w-[1100px] px-6 pt-10 md:px-8">
          <h2 className="pb-3 font-display text-[26px] font-extrabold">O que você recebe</h2>
          <ul className="grid list-disc gap-x-10 gap-y-2 pl-5 text-[16px] text-ink-2 sm:grid-cols-2">{(prod.topicos as string[]).map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}
      <section className="mx-auto max-w-[1100px] px-4 pt-10 md:px-6">
        <h2 className="px-2 pb-4 font-display text-[26px] font-extrabold">Módulos</h2>
        {(aberto || estado === "introducao") && (
          <Link href="/embraer/introducao" className="mb-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 rounded-[20px] border border-line bg-white px-5 py-5 hover:bg-soft md:px-7">
            <span className="flex min-w-0 flex-col gap-1"><strong className="font-display text-[19px] leading-tight">Introdução</strong><span className="text-[15px] text-ink-2">O que este curso é, e o que ele não é.</span></span>
            <span className={`text-[14px] font-semibold ${cienteEm ? "text-[#0f6b3a]" : "text-ink-2"}`}>{cienteEm ? "Confirmada" : "Abrir →"}</span>
          </Link>
        )}
        <ol className="overflow-hidden rounded-[20px] border border-line bg-white">
          {r.modulos.map((m) => {
            const ouvidas = m.ouvidas.filter(Boolean).length;
            const texto = (
              <>
                <span className="w-9 shrink-0 font-display text-[26px] leading-none font-extrabold text-brand-strong tabular-nums" aria-hidden="true">{m.n}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <strong className="font-display text-[19px] leading-tight">{m.titulo}</strong>
                  <span className="text-[15px] leading-relaxed text-ink-2">{m.resumo}</span>
                </span>
                {aberto && (
                  <span className={`basis-full pl-[52px] text-[14px] font-semibold sm:basis-auto sm:pl-0 sm:text-right ${m.completo ? "text-[#0f6b3a]" : "text-ink-2"}`}>
                    {m.completo ? `Concluído, quiz ${m.quiz!.acertos}/10` : ouvidas || m.quiz ? `${ouvidas} de ${m.abertas.length} aulas${m.quiz ? `, quiz ${m.quiz.acertos}/10` : ""}` : "Abrir →"}
                  </span>
                )}
              </>
            );
            const linha = "flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-5 sm:flex-nowrap sm:gap-x-5 md:px-7";
            return (
              <li key={m.n} className="border-b border-line last:border-b-0">
                {aberto ? <><Link href={`/embraer/aula/${m.n}/abrir`} prefetch={false} className={`${linha} hover:bg-soft`}>{texto}</Link>
                  {m.abertas.some((x) => x.extra) && (
                    <ul className="flex flex-wrap gap-2 px-5 pb-5 pl-[72px] md:pl-[84px]">
                      {m.abertas.map((x, k) => x.extra && <li key={x.n}><Link href={`/embraer/extra/${m.n}.${x.n}`} prefetch={false} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-[15px] font-semibold hover:border-navy">{m.ouvidas[k] ? "✓ " : ""}{x.titulo}</Link></li>)}
                    </ul>
                  )}</> : (
                  <details className="group">
                    <summary className={`${linha} cursor-pointer list-none hover:bg-soft [&::-webkit-details-marker]:hidden`}>{texto}<span className="hidden text-[14px] font-semibold text-ink-2 sm:inline"><span className="group-open:hidden">Ver aulas</span><span className="hidden group-open:inline">Fechar</span></span></summary>
                    <ul className="flex flex-col gap-1.5 px-5 pb-5 pl-[72px] text-[15px] text-ink-2 md:pl-[84px]">{m.abertas.map((a) => <li key={a.n}>{a.titulo}</li>)}</ul>
                  </details>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-navy px-6 py-6 text-white md:px-8">
          <div className="flex max-w-[56ch] flex-col gap-1">
            <h2 className="font-display text-[22px] font-extrabold">Simulado final</h2>
            <p className="text-[15px] text-[#d7dbe6]">{r.simulado ? `Seu melhor resultado: ${r.simulado.acertos} de ${r.simulado.total}.` : "Perguntas de todos os módulos, com correção na hora e o que revisar no fim."}</p>
          </div>
          {aberto && <Link href="/embraer/aula/simulado/abrir" prefetch={false} className="inline-flex min-h-11 items-center rounded-full border-2 border-white/50 px-6 font-semibold hover:bg-white hover:text-navy">{r.simulado ? "Refazer" : "Abrir simulado"}</Link>}
        </div>
        {estado === "liberado" && <div className="pt-5"><CertificadoCurso curso="embraer" /></div>}
        <p className="max-w-[85ch] px-2 pt-6 text-[14px] leading-relaxed text-ink-2">Material educativo independente da Cabin Crew, sem vínculo com companhias aéreas ou com a Embraer. Não substitui o treinamento obrigatório da empresa. Na operação, vale sempre o manual e o checklist vigentes da sua companhia.</p>
      </section>
    </main>
  );
}
