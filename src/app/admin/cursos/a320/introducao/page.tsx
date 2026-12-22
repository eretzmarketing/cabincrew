import type { Metadata } from "next";
import Link from "next/link";
import { IntroducaoA320Form } from "@/components/AdminCursosForms";
import { Titulo, btnSecundario } from "@/components/admin-ui";
import { cursoA320 } from "@/lib/a320";
import { getConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Introdução do A320" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ original?: string }> }) {
  const [{ original }, cfg] = await Promise.all([searchParams, getConfig()]);
  const { introducao, titulo } = cursoA320(cfg);
  return (
    <>
      <Link href="/admin/cursos/a320#conteudo" className="text-sm font-semibold text-muted hover:text-navy">← {titulo}</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo sub="O aluno lê este aviso e clica em “Estou ciente” antes da primeira aula. Quem já confirmou não precisa confirmar de novo.">Introdução</Titulo>
        <Link href="/a320/introducao" target="_blank" prefetch={false} className={btnSecundario}>Ver introdução ↗</Link>
      </div>
      {original && <p role="status" className="rounded-2xl bg-[#e5f6ec] px-5 py-4 font-semibold text-[#0f6b3a]">A introdução voltou ao texto original.</p>}
      <IntroducaoA320Form key={original ?? ""} blocos={introducao.blocos} audio={introducao.audio.startsWith("/midia/") ? introducao.audio : ""} />
    </>
  );
}
