import type { Metadata } from "next";
import Link from "next/link";
import AdicionarEmbraer from "@/components/AdicionarEmbraer";
import AlunosEmbraer, { type AlunoEmbraer } from "@/components/AlunosEmbraer";
import ConvitesEmbraer, { type ConviteEmbraer } from "@/components/ConvitesEmbraer";
import { Secao } from "@/components/admin-curso-pecas";
import { Titulo } from "@/components/admin-ui";
import { carregarEmbraer } from "@/lib/embraer-conteudo";
import { getConfig } from "@/lib/config";
import { smsConfigurado } from "@/lib/sms";
import { configSuporte } from "@/lib/suporte";
import { avatarUrl, getUser } from "@/lib/supabase/server";
import { whatsappConfigurado } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Alunos da Familiarização Embraer" };
export const dynamic = "force-dynamic";

type Linha = { id: string; nome: string | null; apelido: string | null; email: string | null; whatsapp: string | null; avatar_em: string | null; banido: boolean; status: string; convidado: boolean; comprou?: boolean; ciente_em: string | null; inicio: string | null; ultima: string | null; itens: string[]; acertos: number | null; total: number | null };

export default async function AlunosDoEmbraer() {
  const [{ supabase }, cfg] = await Promise.all([getUser(), getConfig()]);
  const [{ curso }, { data, error }, { data: conv }] = await Promise.all([
    carregarEmbraer(supabase, cfg),
    supabase.rpc("admin_embraer_alunos"),
    supabase.from("embraer_convites").select("token, nome, telefone, email, envio, envio_erro, enviado_em, criado_em").is("usado_em", null).order("criado_em", { ascending: false }).limit(500),
  ]);
  // só conta o que está visível no curso
  const aulas = new Set(curso.visiveis.flatMap((m) => m.aulas.filter((a) => !a.oculta).map((a) => `aula-${m.n}-${a.n}`)));
  const quizzes = new Set(curso.visiveis.map((m) => `quiz-${m.n}`));
  const alunos: AlunoEmbraer[] = ((data ?? []) as Linha[]).map((l) => {
    const a = l.itens.filter((i) => aulas.has(i)).length, q = l.itens.filter((i) => quizzes.has(i)).length, s = l.itens.includes("simulado");
    const pct = Math.round(((a + q + (s ? 1 : 0)) / (aulas.size + quizzes.size + 1)) * 100);
    return {
      id: l.id, nome: l.nome || l.apelido || l.email || "Sem nome", email: l.email, whatsapp: l.whatsapp, foto: avatarUrl(l.id, l.avatar_em) ?? null,
      semFoto: cfg.foto_embraer && !l.avatar_em, bloqueado: l.status === "bloqueado", banido: l.banido, convidado: l.convidado, comprou: !!l.comprou, ciente: l.ciente_em, ultima: l.ultima,
      aulas: a, quizzes: q, simulado: s ? `${l.acertos}/${l.total}` : null, pct,
    };
  });
  const canais = { whatsapp: whatsappConfigurado(), sms: smsConfigurado(), email: !!configSuporte().smtp };

  return (
    <>
      <Link href="/admin/cursos/embraer" className="text-sm font-semibold text-muted hover:text-navy">← {curso.titulo}</Link>
      <Titulo sub="Veja quem está fazendo o curso, adicione pessoas e cuide do acesso de cada uma.">Alunos do curso</Titulo>
      {error ? (
        <p role="alert" className="rounded-2xl bg-[#fff3e0] px-5 py-4 font-semibold text-[#8a4b00]">Falta rodar o SQL 0102_embraer.sql no Supabase para ativar esta página.</p>
      ) : (
        <>
          <Secao titulo="Adicionar pessoas" sub="Alunos do site ou quem ainda não tem cadastro">
            <AdicionarEmbraer canais={canais} />
          </Secao>
          <AlunosEmbraer pago={cfg.embraer_preco.pago === true} alunos={alunos} totalAulas={aulas.size} totalQuizzes={quizzes.size} />
          <ConvitesEmbraer convites={(conv ?? []) as ConviteEmbraer[]} site={(process.env.NEXT_PUBLIC_SITE_URL || "https://cabincrew.com.br").replace(/\/$/, "")} />
        </>
      )}
    </>
  );
}
