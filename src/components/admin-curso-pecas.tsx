/** Peças da tela de edição de curso (Admin › Cursos), usadas também no curso Familiarização A320. */
import { alternarCurso } from "@/app/cursos-actions";
import { Interruptor } from "@/components/admin-ui";

export const mini = "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-full border border-line bg-white px-3 text-[13px] font-semibold text-navy hover:border-navy disabled:cursor-default disabled:opacity-35";
export const miniLink = `${mini} no-underline`;

export function Acao({ action, campos, children, rotulo, desativado }: {
  action: (f: FormData) => Promise<void>; campos: Record<string, string | number>; children: React.ReactNode; rotulo: string; desativado?: boolean;
}) {
  return (
    <form action={action}>
      {Object.entries(campos).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={mini} aria-label={rotulo} title={rotulo} disabled={desativado}>{children}</button>
    </form>
  );
}

export function Selo({ cor, children }: { cor: "verde" | "cinza" | "laranja" | "azul" | "rosa"; children: React.ReactNode }) {
  const c = { verde: "bg-[#e5f6ec] text-[#0f6b3a]", cinza: "bg-[#eceef3] text-ink-2", laranja: "bg-[#fff3e0] text-[#8a4b00]", azul: "bg-[#e7efff] text-[#1d4ed8]", rosa: "bg-brand-soft text-brand-deep" }[cor];
  return <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap ${c}`}>{children}</span>;
}

export function Excluir({ action, campos, texto }: { action: (f: FormData) => Promise<void>; campos: Record<string, string | number>; texto: string }) {
  return (
    <details className="group relative">
      <summary className={`${mini} list-none text-brand-deep hover:border-brand-deep`} title="Excluir">🗑 <span className="sr-only">Excluir</span></summary>
      <form action={action} className="absolute right-0 z-20 mt-2 flex w-[290px] flex-col gap-2 rounded-2xl border border-line bg-white p-4 text-[14px] shadow-lg">
        {Object.entries(campos).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <span>{texto}</span>
        <button className="min-h-10 cursor-pointer rounded-full bg-brand-deep px-4 font-semibold text-white">Sim, excluir</button>
      </form>
    </details>
  );
}

export function ModuloCaixa({ id, numero, titulo, sub, selos, aberto, barra, children }: {
  id: string; numero: string; titulo: string; sub: string; selos: React.ReactNode; aberto?: boolean; barra: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <details id={id} open={aberto} className="group scroll-mt-6 rounded-[20px] border border-line bg-white open:border-[#c9cedb]">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-4 py-3 md:px-5">
        <span className="inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-[#eceef3] px-2 font-display text-[14px] font-extrabold text-navy">{numero}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <strong className="font-display text-[17px] leading-snug">{titulo}</strong>
          <span className="text-[13px] text-muted">{sub}</span>
        </span>
        <span className="hidden flex-wrap justify-end gap-1.5 sm:flex">{selos}</span>
        <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="flex flex-col gap-3 border-t border-line px-4 pt-3 pb-4 md:px-5">
        <div className="flex flex-wrap items-center gap-1.5 sm:hidden">{selos}</div>
        <div className="flex flex-wrap items-start gap-1.5">{barra}</div>
        {children}
      </div>
    </details>
  );
}

export function LinhaAula({ titulo, sub, selos, acoes, apagada }: { titulo: string; sub: string; selos?: React.ReactNode; acoes: React.ReactNode; apagada?: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      <span className={`flex min-w-[200px] flex-1 flex-col ${apagada ? "opacity-55" : ""}`}>
        <span className="font-semibold leading-snug">{titulo}</span>
        <span className="text-[13px] text-muted">{sub}</span>
      </span>
      <span className="flex flex-wrap gap-1.5">{selos}</span>
      <span className="flex flex-wrap items-start gap-1.5">{acoes}</span>
    </li>
  );
}

/** Bloco que abre e fecha (Informações, Preço e venda…). */
export function Secao({ titulo, sub, aberta, children }: { titulo: string; sub: string; aberta?: boolean; children: React.ReactNode }) {
  return (
    <details open={aberta} className="group rounded-[22px] border border-line bg-white">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 md:px-6">
        <span className="flex flex-col">
          <strong className="font-display text-xl font-extrabold">{titulo}</strong>
          <span className="text-[14px] text-muted">{sub}</span>
        </span>
        <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="border-t border-line px-5 pt-5 pb-6 md:px-6">{children}</div>
    </details>
  );
}

/** Ativar e desativar: igual em todos os cursos. */
export function SituacaoCurso({ slug, ativo, gratis, aviso }: { slug: string; ativo: boolean; gratis?: boolean; aviso?: string }) {
  return (
    <form action={alternarCurso} className={`flex flex-wrap items-center justify-between gap-4 rounded-[22px] border px-5 py-4 md:px-6 ${ativo ? "border-line bg-white" : "border-[#ffe0b2] bg-[#fff8ee]"}`}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="ativo" value={ativo ? "0" : "1"} />
      <span className="flex max-w-[620px] flex-col gap-1">
        <strong className="font-display text-xl font-extrabold">{ativo ? "Curso ativo" : "Curso desativado"}</strong>
        <span className="text-[15px] leading-relaxed text-ink-2">
          {gratis
            ? ativo ? "Os alunos veem o curso no site e podem estudar. Ao desativar, só entram administradores e quem você adicionou. O progresso dos alunos fica guardado." : "Só entram administradores e quem você adicionou. Ative para todos os alunos verem."
            : ativo ? "Aparece no site. Ao desativar, some do site e sai de venda, mas quem já tem acesso continua estudando." : "Não aparece no site e não está à venda. Quem já tem acesso continua estudando."}
        </span>
        {aviso && <span className="text-[14px] font-semibold text-[#8a4b00]">{aviso}</span>}
      </span>
      <Interruptor ligado={ativo} titulo="Situação do curso" textos={["Ativo", "Desativado"]} />
    </form>
  );
}
