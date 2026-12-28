import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requisitosCert, situacaoCertificado } from "@/lib/certificado-situacao";
import { exigirLogin } from "@/lib/supabase/server";
import { enderecoCurso, infoCurso, nomesCursos } from "@/lib/cursos-dados";

export const dynamic = "force-dynamic";

/** O aluno pede o certificado: emite (ou reaproveita o já emitido) e abre a página dele. */
export default async function NovoCertificado({ params }: { params: Promise<{ curso: string }> }) {
  const { curso } = await params;
  const nomes = await nomesCursos();
  if (!Object.hasOwn(nomes, curso)) notFound();
  const { supabase } = await exigirLogin(`/certificado/novo/${curso}`);
  const s = await situacaoCertificado(curso);
  if (s && s !== "sem-sql" && s.codigo) redirect(`/certificado/${s.codigo}`);
  const falta = s && s !== "sem-sql" && s.ativo && !s.pode ? requisitosCert(s) : null;
  const { data: mod } = await supabase.from("certificado_modelos").select("ativo").eq("curso", curso).maybeSingle();
  const { data, error } = falta ? { data: null, error: null }
    : mod?.ativo === false ? { data: null, error: { message: "O certificado deste curso ainda não está disponível." } }
    : await supabase.rpc("certificado_emitir", { p_curso: curso });
  if (data) redirect(`/certificado/${data}`);
  const endereco = curso === "a320" || curso === "embraer" ? `/${curso}` : (await infoCurso(curso))?.endereco ?? enderecoCurso(curso);
  return (
    <main className="bg-soft">
      <div className="mx-auto flex max-w-[640px] flex-col items-center gap-5 px-6 py-20 text-center">
        <h1 className="font-display text-[28px] font-extrabold">Certificado de {nomes[curso]}</h1>
        {falta ? (
          <>
            <p className="text-[17px] text-ink-2">{falta.every((f) => f.ok) ? "Seu acesso atual não permite emitir este certificado. Fale com o suporte se achar que é um engano." : "Para receber o certificado, você precisa:"}</p>
            <ul className="flex w-full flex-col divide-y divide-line rounded-[20px] border border-line bg-white px-6 text-left">
              {falta.map((f) => <li key={f.texto} className="flex flex-col py-4 text-[16px]"><span className="font-semibold">{f.texto}</span><span className={f.ok ? "text-[#0f6b3a]" : "text-ink-2"}>{f.agora}{f.ok ? ". Feito" : ""}</span></li>)}
            </ul>
          </>
        ) : <p className="text-[17px] text-ink-2">{error?.message?.includes("Conclua") ? "O certificado fica disponível quando você conclui o curso." : error?.message ?? "Não foi possível emitir agora."}</p>}
        <Link href={endereco} className="inline-flex min-h-12 items-center rounded-xl bg-navy px-6 font-semibold text-white">Voltar ao curso</Link>
      </div>
    </main>
  );
}
