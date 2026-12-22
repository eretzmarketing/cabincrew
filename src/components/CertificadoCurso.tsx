import Link from "next/link";
import { requisitosCert, situacaoCertificado } from "@/lib/certificado-situacao";

/** Cartão do certificado na página do curso: o que falta ou o botão para emitir. Some quando o certificado está desligado. */
export default async function CertificadoCurso({ curso }: { curso: string }) {
  const s = await situacaoCertificado(curso);
  if (!s || s === "sem-sql" || (!s.ativo && !s.codigo)) return null;
  const pronto = !!s.codigo || !!s.pode;
  return (
    <section aria-label="Certificado" className={`flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[20px] border bg-white px-6 py-5 text-navy ${pronto ? "border-[#2fa36b]" : "border-line"}`}>
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2">
        <h2 className="font-display text-[20px] font-extrabold">{pronto ? "Seu certificado está pronto" : "Certificado"}</h2>
        {pronto ? <p className="text-[15px] text-ink-2">{s.codigo ? "Abra para baixar em PDF ou colocar no LinkedIn." : "Você cumpriu o que o curso pede. Confira seu nome em Minha conta antes de emitir."}</p> : (
          <ul className="flex flex-col gap-2 text-[15px]">
            {requisitosCert(s).map((r) => (
              <li key={r.texto} className="flex flex-col"><span className="font-semibold">{r.texto}</span><span className={r.ok ? "text-[#0f6b3a]" : "text-ink-2"}>{r.agora}{r.ok ? ". Feito" : ""}</span></li>
            ))}
          </ul>
        )}
      </div>
      {pronto && <Link href={`/certificado/novo/${curso}`} prefetch={false} className="inline-flex min-h-12 items-center rounded-full bg-[#0f6b3a] px-6 font-display font-bold text-white hover:bg-[#0b5430]">{s.codigo ? "Abrir certificado" : "Emitir certificado"}</Link>}
    </section>
  );
}

/** Link "Baixar meu certificado": só para quem já pode emitir. */
export async function LinkCertificado({ curso, className, children = "🎓 Baixar meu certificado" }: { curso: string; className?: string; children?: React.ReactNode }) {
  const s = await situacaoCertificado(curso);
  if (!s || (s !== "sem-sql" && !s.codigo && !s.pode)) return null;
  return <Link href={`/certificado/novo/${curso}`} prefetch={false} className={className}>{children}</Link>;
}
