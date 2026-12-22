import Link from "next/link";
import { alternarCertificado } from "@/app/certificados-actions";
import RegraCertificadoForm from "@/components/RegraCertificadoForm";
import { Secao } from "@/components/admin-curso-pecas";
import { Interruptor } from "@/components/admin-ui";
import { situacaoCertificado } from "@/lib/certificado-situacao";
import { getUser } from "@/lib/supabase/server";

/** Certificado no painel do curso: ligar, regra para receber e link para a arte. Igual em todos os cursos. */
export default async function SecaoCertificado({ slug }: { slug: string }) {
  const s = await situacaoCertificado(slug);
  if (!s || s === "sem-sql") return (
    <Secao titulo="Certificado" sub="Falta rodar o SQL 0101"><p className="text-[15px]">Rode o SQL <strong>0101_certificado_regras.sql</strong> no Supabase para escolher quando o aluno recebe o certificado.</p></Secao>
  );
  const { supabase } = await getUser();
  const [{ count }, { data: mod }] = await Promise.all([
    supabase.from("certificados").select("codigo", { count: "exact", head: true }).eq("curso", slug).eq("revogado", false),
    supabase.from("certificado_modelos").select("imagem").eq("curso", slug).maybeSingle(),
  ]);
  const regra = s.modo === "jornada" ? "ao concluir a jornada" : s.modo === "progresso" ? `com ${s.min_progresso}% do curso` : s.modo === "prova" ? `com ${s.min_nota}% na prova final` : `com ${s.min_progresso}% do curso e ${s.min_nota}% na prova final`;
  return (
    <Secao titulo="Certificado" sub={s.ativo ? `Ligado · ${regra}` : "Desligado"}>
      <div className="flex flex-col gap-5">
        <form action={alternarCertificado} className="flex flex-wrap items-center justify-between gap-4">
          <input type="hidden" name="curso" value={slug} /><input type="hidden" name="ativo" value={s.ativo ? "0" : "1"} />
          <span className="flex max-w-[560px] flex-col gap-1">
            <strong className="font-display text-[17px]">Certificado para os alunos</strong>
            <span className="text-[15px] leading-relaxed text-ink-2">Desligado: ninguém emite certificado novo. Os que já foram emitidos continuam valendo.</span>
          </span>
          <Interruptor ligado={s.ativo} titulo="Certificado para os alunos" />
        </form>
        <RegraCertificadoForm curso={slug} modo={s.modo} minProgresso={s.min_progresso} minNota={s.min_nota} prova={s.prova} />
        <p className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line pt-4 text-[15px]">
          <Link href={`/admin/certificados?curso=${slug}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Editar a arte do certificado</Link>
          <span className="text-ink-2">{mod?.imagem ? "Com imagem de fundo." : "Ainda sem imagem de fundo: sai com a moldura simples."} {count ? `${count} ${count === 1 ? "emitido" : "emitidos"}.` : "Nenhum emitido."}</span>
        </p>
      </div>
    </Secao>
  );
}
