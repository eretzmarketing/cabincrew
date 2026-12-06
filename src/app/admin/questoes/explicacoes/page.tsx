import Link from "next/link";
import { Card, Chave, Titulo } from "@/components/admin-ui";
import { getConfig } from "@/lib/config";
import { GerarExplicacoes, ReescreverLetras, RevisaoExplicacao } from "@/components/ExplicacoesAdmin";
import { EXPLICACAO_CITA_LETRA_PG, citaLetra } from "@/lib/embaralhar";
import { ORDEM_BLOCOS } from "@/lib/explicacoes";
import { exigirLogin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Busca = { bloco?: string; status?: string; pag?: string };
type Q = {
  id: string; categoria: string | null; enunciado: string; contexto: string | null;
  alternativas: { letra: string; texto: string }[]; correta: string | null;
  explicacao: string | null; explicacao_revisada: boolean; explicacao_ia: boolean; explicacao_alerta: string | null;
};
const POR_PAGINA = 20;
const STATUS: [string, string][] = [["revisar", "A revisar"], ["alerta", "Com alerta"], ["revisadas", "Revisadas"], ["sem", "Sem explicação"], ["letra", "Cita letra"], ["todas", "Todas"]];

export default async function ExplicacoesPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const sp = await searchParams;
  const { supabase } = await exigirLogin("/admin/questoes/explicacoes", true);
  const cfg = await getConfig();
  const bloco = ORDEM_BLOCOS.find((b) => b === sp.bloco) ?? ORDEM_BLOCOS[0];
  const status = STATUS.find(([k]) => k === sp.status)?.[0] ?? "revisar";
  const pag = Math.max(1, Number(sp.pag) || 1);

  // progresso por bloco
  const base = (b: string) => supabase.from("questoes").select("id", { count: "exact", head: true }).eq("banco", "anac").eq("ativo", true).eq("categoria", b);
  const progresso = await Promise.all(ORDEM_BLOCOS.map(async (b, i) => {
    const [t, s, r, a] = await Promise.all([
      base(b),
      base(b).or("explicacao.is.null,explicacao.eq."),
      base(b).eq("explicacao_revisada", true).not("explicacao", "is", null).neq("explicacao", ""),
      base(b).not("explicacao_alerta", "is", null),
    ]);
    const total = t.count ?? 0, sem = s.count ?? 0;
    return { n: i + 1, bloco: b, total, com: total - sem, sem, revisadas: r.count ?? 0, alerta: a.count ?? 0 };
  }));
  const faltamTotal = progresso.reduce((s, p) => s + p.sem, 0);
  const semColunas = progresso.every((p) => p.total === 0);
  // explicações que citam alternativa por letra/posição (atrapalham com as alternativas embaralhadas)
  const { count: citamLetra } = await supabase.from("questoes").select("id", { count: "exact", head: true })
    .eq("banco", "anac").eq("ativo", true).in("categoria", [...ORDEM_BLOCOS]).filter("explicacao", "match", EXPLICACAO_CITA_LETRA_PG);

  // lista para revisão
  let lista = supabase.from("questoes")
    .select("id, categoria, enunciado, contexto, alternativas, correta, explicacao, explicacao_revisada, explicacao_ia, explicacao_alerta", { count: "exact" })
    .eq("banco", "anac").eq("ativo", true).eq("categoria", bloco);
  if (status === "revisar") lista = lista.eq("explicacao_revisada", false).not("explicacao", "is", null).neq("explicacao", "");
  if (status === "alerta") lista = lista.not("explicacao_alerta", "is", null);
  if (status === "revisadas") lista = lista.eq("explicacao_revisada", true).not("explicacao", "is", null).neq("explicacao", "");
  if (status === "sem") lista = lista.or("explicacao.is.null,explicacao.eq.");
  if (status === "letra") lista = lista.filter("explicacao", "match", EXPLICACAO_CITA_LETRA_PG);
  const { data, count, error } = await lista.order("created_at").order("id").range((pag - 1) * POR_PAGINA, pag * POR_PAGINA - 1);
  const questoes = (data ?? []) as Q[];
  const paginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));
  const href = (o: Partial<Busca>) => {
    const p = new URLSearchParams({ bloco, status, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v)) } as Record<string, string>);
    if (!o.pag) p.delete("pag");
    return `/admin/questoes/explicacoes?${p}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/questoes" className="self-start text-sm font-semibold text-muted hover:text-navy">← Banco de questões</Link>
      <Titulo sub="Explicações que aparecem para o aluno no botão “Me explique essa questão”, nos simulados da ANAC. A IA escreve as que faltam, bloco por bloco, e vocês revisam aqui.">Explicações das questões</Titulo>
      <Card>
        <Chave chave="explicacoes_alunos" ligado={cfg.explicacoes_alunos}
          titulo="Mostrar as explicações para os alunos"
          descricao={cfg.explicacoes_alunos
            ? "Ligado: o aluno vê todas as explicações. Desligue para esconder todas de uma vez."
            : "Desligado: o aluno só vê as explicações que vocês marcaram como revisadas (botão “✓ Está certa, marcar revisada” em cada questão abaixo). As outras ficam escondidas."} />
      </Card>

      {error && <p role="alert" className="rounded-xl bg-brand-soft px-4 py-3 text-brand-deep">Falta rodar o SQL <strong>0085_explicacoes_questoes.sql</strong> no Supabase.</p>}

      <Card className="flex flex-col gap-5">
        <h2 className="font-display text-lg font-extrabold">Progresso por bloco</h2>
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4" aria-label="Progresso por bloco">
          {progresso.map((p) => {
            const pct = p.total ? Math.round((p.com / p.total) * 100) : 0;
            const pctRev = p.total ? Math.round((p.revisadas / p.total) * 100) : 0;
            return (
              <li key={p.bloco} className="flex flex-col gap-2 rounded-2xl border border-line p-4">
                <span className="text-xs font-bold tracking-[.08em] text-muted uppercase">Bloco {p.n}</span>
                <strong className="font-display text-[15px] leading-tight">{p.bloco}</strong>
                <div className="h-2.5 overflow-hidden rounded-full bg-soft" role="img" aria-label={`${pct}% com explicação, ${pctRev}% revisadas`}>
                  <div className="relative h-full rounded-full bg-[#bfe6cf]" style={{ width: `${pct}%` }}>
                    <div className="absolute inset-y-0 left-0 rounded-full bg-[#0f6b3a]" style={{ width: pct ? `${(pctRev / pct) * 100}%` : 0 }} />
                  </div>
                </div>
                <span className="text-[13px] text-ink-2">{p.com} de {p.total} com explicação · {p.revisadas} revisadas{p.alerta ? ` · ⚠ ${p.alerta} com alerta` : ""}</span>
              </li>
            );
          })}
        </ul>
        {!semColunas && <GerarExplicacoes faltam={faltamTotal} />}
        {!semColunas && <ReescreverLetras citam={citamLetra ?? 0} />}
      </Card>

      <Card className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-extrabold">Revisar</h2>
          <nav aria-label="Bloco" className="flex flex-wrap gap-2">
            {ORDEM_BLOCOS.map((b, i) => (
              <Link key={b} href={href({ bloco: b })} aria-current={b === bloco ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-full border-2 px-4 text-sm font-semibold ${b === bloco ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy"}`}>
                {i + 1}. {b}
              </Link>
            ))}
          </nav>
          <nav aria-label="Situação" className="flex flex-wrap gap-2">
            {STATUS.map(([k, r]) => (
              <Link key={k} href={href({ status: k })} aria-current={k === status ? "page" : undefined}
                className={`inline-flex min-h-9 items-center rounded-full px-3.5 text-[13px] font-semibold ${k === status ? "bg-brand-soft text-brand-strong" : "bg-soft text-ink-2 hover:text-navy"}`}>
                {r}
              </Link>
            ))}
          </nav>
        </div>

        {questoes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-ink-2">Nenhuma questão nesta lista.</p>
        ) : (
          <ol className="flex flex-col gap-4">
            {questoes.map((q, i) => <RevisaoExplicacao key={q.id} numero={(pag - 1) * POR_PAGINA + i + 1} q={q} citaLetra={citaLetra(q.explicacao)} />)}
          </ol>
        )}

        {paginas > 1 && (
          <nav aria-label="Páginas" className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-muted">Página {pag} de {paginas}</span>
            <span className="flex gap-2">
              {pag > 1 && <Link href={href({ pag: String(pag - 1) })} className="inline-flex min-h-10 items-center rounded-full border-2 border-line px-4 font-semibold text-navy hover:border-navy">← Anterior</Link>}
              {pag < paginas && <Link href={href({ pag: String(pag + 1) })} className="inline-flex min-h-10 items-center rounded-full border-2 border-line px-4 font-semibold text-navy hover:border-navy">Próxima →</Link>}
            </span>
          </nav>
        )}
      </Card>
    </div>
  );
}
