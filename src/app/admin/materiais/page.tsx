import Link from "next/link";
import AvatarAluno from "@/components/AvatarAluno";
import { Card, Titulo, btnSecundario } from "@/components/admin-ui";
import { liberarDownload } from "@/app/materiais-actions";
import { MATERIAIS } from "@/lib/materiais";
import { listaDownloads } from "@/lib/materiais-admin";
import { avatarUrl, exigirLogin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Busca = { material?: string; q?: string; de?: string; ate?: string; pag?: string };
const POR_PAGINA = 50;
/** hora atual (página dinâmica: calculada a cada acesso) */
const agora = () => Date.now();
const dataHora = (d: string) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const ORIGEM: Record<string, string> = { horsky: "Horsky", "papo-de-galley": "PdG" };

export default async function MateriaisAdminPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const sp = await searchParams;
  const { supabase } = await exigirLogin("/admin/materiais", true);
  const { linhas, erro } = await listaDownloads(supabase);
  const titulo = (slug: string) => MATERIAIS.find((m) => m.slug === slug)?.titulo ?? slug;

  const semana = agora() - 7 * 864e5;
  const resumo = MATERIAIS.map((m) => {
    const ls = linhas.filter((l) => l.material === m.slug);
    return { m, total: ls.length, semana: ls.filter((l) => new Date(l.baixado_em).getTime() >= semana).length };
  });

  const q = (sp.q ?? "").trim().toLowerCase();
  const filtradas = linhas
    .filter((l) => !sp.material || l.material === sp.material)
    .filter((l) => !q || [l.pessoa?.nome, l.pessoa?.email, l.pessoa?.whatsapp].some((v) => v?.toLowerCase().includes(q)))
    .filter((l) => !sp.de || l.baixado_em.slice(0, 10) >= sp.de)
    .filter((l) => !sp.ate || l.baixado_em.slice(0, 10) <= sp.ate);
  const pag = Math.max(1, Number(sp.pag) || 1);
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const pagina = filtradas.slice((pag - 1) * POR_PAGINA, pag * POR_PAGINA);
  const qs = (o: Partial<Busca>) => new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  const campo = "min-h-11 rounded-xl border-2 border-line bg-white px-3 text-[15px] focus:border-navy focus:outline-none";

  return (
    <div className="flex flex-col gap-6">
      <Titulo sub="Quem baixou os materiais grátis da página /materiais. Cada aluno baixa cada material uma vez; aqui você pode liberar um novo download.">Materiais grátis</Titulo>

      {erro && <p role="alert" className="rounded-xl bg-brand-soft px-4 py-3 text-brand-deep">Falta rodar o SQL <strong>0086_downloads_materiais.sql</strong> no Supabase.</p>}

      <ul className="grid gap-4 md:grid-cols-2" aria-label="Resumo por material">
        {resumo.map(({ m, total, semana }) => (
          <li key={m.slug}>
            <Card className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-muted">{m.titulo}</span>
              <strong className="font-display text-3xl font-extrabold">{total.toLocaleString("pt-BR")} <span className="text-base font-semibold text-ink-2">downloads</span></strong>
              <span className="text-sm text-ink-2">{semana} nos últimos 7 dias · <Link href={`/materiais`} className="font-semibold text-navy underline-offset-4 hover:underline">ver a página</Link></span>
            </Card>
          </li>
        ))}
      </ul>

      <Card className="flex flex-col gap-4">
        <form className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-[13px] font-semibold">Material
            <select name="material" defaultValue={sp.material ?? ""} className={campo}>
              <option value="">Todos</option>
              {MATERIAIS.map((m) => <option key={m.slug} value={m.slug}>{m.titulo}</option>)}
            </select>
          </label>
          <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-[13px] font-semibold">Buscar
            <input name="q" defaultValue={sp.q ?? ""} placeholder="Nome, e-mail ou WhatsApp" className={campo} />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-semibold">De
            <input type="date" name="de" defaultValue={sp.de ?? ""} className={campo} />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-semibold">Até
            <input type="date" name="ate" defaultValue={sp.ate ?? ""} className={campo} />
          </label>
          <button className="min-h-11 rounded-full bg-navy px-6 font-display font-bold text-white hover:bg-navy-deep">Filtrar</button>
          <a href={`/admin/materiais/csv?${qs({ pag: undefined })}`} className={btnSecundario}>⬇ Baixar planilha (CSV)</a>
        </form>

        <p className="text-sm text-ink-2">{filtradas.length.toLocaleString("pt-BR")} download(s) neste filtro.</p>

        {pagina.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-ink-2">Nenhum download por aqui ainda.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line" aria-label="Downloads">
            {pagina.map((l) => {
              const nome = l.pessoa?.nome || l.pessoa?.email || "Aluno";
              return (
                <li key={`${l.user_id}-${l.material}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <AvatarAluno src={avatarUrl(l.user_id, l.avatar_em ?? null)} nome={nome} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/admin/usuarios/${l.user_id}`} className="truncate font-semibold text-navy underline-offset-4 hover:underline">
                      {nome}
                      {l.pessoa?.origem && ORIGEM[l.pessoa.origem] && <span className="ml-2 rounded-md bg-[#f1ecff] px-1.5 py-0.5 text-[11px] font-bold text-[#4b2a9a]">{ORIGEM[l.pessoa.origem]}</span>}
                    </Link>
                    <span className="truncate text-[13px] text-muted">{[l.pessoa?.email, l.pessoa?.whatsapp, l.pessoa?.escola].filter(Boolean).join(" · ")}</span>
                  </div>
                  <div className="flex flex-col text-[13px] text-ink-2 sm:items-end">
                    <span>{dataHora(l.baixado_em)}</span>
                    {!sp.material && MATERIAIS.length > 1 && <span className="text-muted">{titulo(l.material)}</span>}
                  </div>
                  <form action={liberarDownload}>
                    <input type="hidden" name="user_id" value={l.user_id} />
                    <input type="hidden" name="material" value={l.material} />
                    <button className="min-h-10 rounded-full border-2 border-line px-4 text-[13px] font-semibold text-navy hover:border-navy" title="Apaga este registro: o aluno poderá baixar mais uma vez">↻ Liberar novo download</button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}

        {paginas > 1 && (
          <nav aria-label="Páginas" className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted">Página {pag} de {paginas}</span>
            <span className="flex gap-2">
              {pag > 1 && <Link href={`/admin/materiais?${qs({ pag: String(pag - 1) })}`} className={btnSecundario}>← Anterior</Link>}
              {pag < paginas && <Link href={`/admin/materiais?${qs({ pag: String(pag + 1) })}`} className={btnSecundario}>Próxima →</Link>}
            </span>
          </nav>
        )}
      </Card>
    </div>
  );
}
