import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { salvarAulaEmbraer } from "@/app/embraer-painel-actions";
import { AulaA320Form } from "@/components/AdminCursosForms";
import { Card, Titulo, btnSecundario } from "@/components/admin-ui";
import { carregarEmbraer, type AulaExtra } from "@/lib/embraer-conteudo";
import { getConfig } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Aula da Familiarização Embraer" };
export const dynamic = "force-dynamic";

/** <módulo>.<aula> (ex.: 3.2) ou <módulo>.nova */
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ criada?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const m = id.match(/^(10|[1-9])\.([1-9][0-9]?|nova)$/);
  if (!m) notFound();
  const { supabase } = await getUser();
  const { curso } = await carregarEmbraer(supabase, await getConfig());
  const modulo = curso.modulos[Number(m[1]) - 1];
  const nova = m[2] === "nova";
  const aula = nova ? null : modulo.aulas.find((a) => a.n === Number(m[2]));
  if (!nova && !aula) notFound();
  const extra = nova || !!aula?.extra;
  const { data } = aula?.extra ? await supabase.from("embraer_conteudo").select("dados").match({ modulo: modulo.n, aula: aula.n }).maybeSingle() : { data: null };
  const d = (data?.dados ?? {}) as AulaExtra;
  return (
    <>
      <Link href={`/admin/cursos/embraer?editar=${modulo.n}#m-${modulo.n}`} className="text-sm font-semibold text-muted hover:text-navy">← Módulo {modulo.n}: {modulo.titulo}</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo sub={nova ? "A aula começa oculta. Revise e depois mostre para os alunos." : extra ? "Mudanças valem na hora para os alunos." : "Nesta aula, a narração e o simulador vêm prontos no arquivo das aulas. Aqui você muda o título."}>{nova ? "Nova aula" : aula!.titulo}</Titulo>
        {aula && <Link href={aula.extra ? `/embraer/extra/${id}` : `/embraer/aula/${modulo.n}/abrir?aula=${aula.n}`} target="_blank" prefetch={false} className={btnSecundario}>Ver aula ↗</Link>}
      </div>
      {sp.criada && aula?.oculta && <p role="status" className="rounded-2xl bg-[#e5f6ec] px-5 py-4 font-semibold text-[#0f6b3a]">Aula criada. Ela está oculta: quando estiver pronta, volte ao módulo e clique em Mostrar.</p>}
      <Card><AulaA320Form acao={salvarAulaEmbraer} modulo={modulo.n} aula={aula?.n ?? null} extra={extra} a={{ titulo: aula?.titulo ?? "", resumo: d.resumo ?? "", video: d.video ?? "", audio: d.audio ?? "", pdf: d.pdf ?? "", texto: d.texto ?? "" }} /></Card>
    </>
  );
}
