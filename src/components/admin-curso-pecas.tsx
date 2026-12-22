/** Peças da tela de edição de curso (Admin › Cursos), usadas também no curso Familiarização A320. */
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
