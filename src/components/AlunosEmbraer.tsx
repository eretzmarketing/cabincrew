"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { acaoAlunosEmbraer, type AcaoEmbraer } from "@/app/embraer-actions";
import AvatarAluno from "@/components/AvatarAluno";

export type AlunoEmbraer = {
  id: string; nome: string; email: string | null; whatsapp: string | null; foto: string | null; semFoto: boolean; bloqueado: boolean; banido: boolean;
  convidado: boolean; comprou: boolean; ciente: string | null; ultima: string | null; aulas: number; quizzes: number; simulado: string | null; pct: number;
};

const FILTROS = [
  { id: "todos", rotulo: "Todos", f: () => true },
  { id: "estudando", rotulo: "Estudando", f: (a: AlunoEmbraer) => !a.bloqueado && a.pct > 0 && a.pct < 100 },
  { id: "nao", rotulo: "Não começaram", f: (a: AlunoEmbraer) => !a.bloqueado && a.pct === 0 },
  { id: "fim", rotulo: "Concluíram", f: (a: AlunoEmbraer) => !a.bloqueado && a.pct === 100 },
  { id: "bloq", rotulo: "Bloqueados", f: (a: AlunoEmbraer) => a.bloqueado },
];
const dia = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : null);
const mini = "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-navy hover:border-navy disabled:cursor-default disabled:opacity-45";
const PERGUNTA: Record<AcaoEmbraer, { titulo: string; texto: string; botao: string }> = {
  bloquear: { titulo: "Bloquear", texto: "não abre mais o curso. O progresso fica guardado e você pode desbloquear quando quiser.", botao: "Bloquear" },
  desbloquear: { titulo: "Desbloquear", texto: "volta a abrir o curso de onde parou.", botao: "Desbloquear" },
  resetar: { titulo: "Resetar o curso", texto: "recomeça do zero: as aulas ouvidas, as notas e o “Estou ciente” são apagados. Não dá para desfazer.", botao: "Resetar" },
  remover: { titulo: "Remover do curso", texto: "sai desta lista e perde o progresso. Não dá para desfazer. Com o curso ativo, a pessoa ainda pode começar de novo por conta própria. Para impedir a entrada, use Bloquear.", botao: "Remover" },
};

/** Quem está no curso: busca, filtros e ações para um ou vários alunos. */
export default function AlunosEmbraer({ alunos, totalAulas, totalQuizzes, pago }: { pago: boolean; alunos: AlunoEmbraer[]; totalAulas: number; totalQuizzes: number }) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [pedido, setPedido] = useState<{ acao: AcaoEmbraer; ids: string[] } | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; erro?: string }>({});
  const [enviando, iniciar] = useTransition();
  const [limite, setLimite] = useState(50);

  const visiveis = useMemo(() => {
    const b = busca.trim().toLowerCase(), n = b.replace(/\D/g, "");
    const f = FILTROS.find((x) => x.id === filtro)!.f;
    return alunos.filter((a) => f(a) && (!b || `${a.nome} ${a.email ?? ""}`.toLowerCase().includes(b) || (n.length >= 4 && (a.whatsapp ?? "").replace(/\D/g, "").includes(n))));
  }, [alunos, busca, filtro]);
  // só vale o que está na tela com o filtro atual
  const escolhidos = visiveis.filter((a) => marcados.has(a.id));
  const todos = visiveis.length > 0 && escolhidos.length === visiveis.length;
  const marca = (id: string) => setMarcados((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const pede = (acao: AcaoEmbraer, ids: string[]) => { setMsg({}); setPedido({ acao, ids }); };

  function confirmar() {
    if (!pedido) return;
    iniciar(async () => {
      const r = await acaoAlunosEmbraer(pedido.ids, pedido.acao).catch(() => ({ erro: "A conexão caiu. Tente de novo." }));
      setMsg(r);
      setPedido(null);
      if (!r.erro) setMarcados(new Set());
    });
  }

  return (
    <section aria-labelledby="alunos" className="flex flex-col gap-4">
      <h2 id="alunos" className="font-display text-2xl font-extrabold">Quem está no curso ({alunos.length})</h2>
      <div className="flex flex-wrap items-center gap-2">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}
            className={`min-h-11 cursor-pointer rounded-xl border-2 px-4 text-[14px] font-bold ${filtro === f.id ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy"}`}>
            {f.rotulo} ({alunos.filter(f.f).length})
          </button>
        ))}
      </div>
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, e-mail ou telefone" aria-label="Buscar aluno" className="min-h-12 rounded-xl border border-[#c9cedb] bg-white px-4 text-[15px]" />
      {msg.ok && <p role="status" className="rounded-2xl bg-[#e5f6ec] px-5 py-4 font-semibold text-[#0f6b3a]">{msg.ok}</p>}
      {msg.erro && <p role="alert" className="rounded-2xl bg-brand-soft px-5 py-4 text-brand-deep">{msg.erro}</p>}

      {!visiveis.length ? (
        <p className="rounded-2xl border border-dashed border-[#c9cedb] bg-white p-8 text-center text-ink-2">{alunos.length ? "Ninguém com esse filtro." : "Ninguém começou o curso ainda. Quem confirmar o aviso inicial ou for adicionado por você aparece aqui."}</p>
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-line bg-white">
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-line bg-soft px-4 py-3">
            <label className="flex min-h-10 cursor-pointer items-center gap-3 pr-2 text-[14px] font-semibold">
              <input type="checkbox" checked={todos} onChange={() => setMarcados(todos ? new Set() : new Set(visiveis.map((a) => a.id)))} className="h-5 w-5 accent-brand-strong" />
              {escolhidos.length ? `${escolhidos.length} marcado${escolhidos.length > 1 ? "s" : ""}` : "Marcar todos"}
            </label>
            {(["bloquear", "desbloquear", "resetar", "remover"] as const).map((x) => (
              <button key={x} type="button" disabled={!escolhidos.length || enviando} onClick={() => pede(x, escolhidos.map((a) => a.id))} className={mini}>{PERGUNTA[x].botao}</button>
            ))}
          </div>
          <ul>
            {visiveis.slice(0, limite).map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line px-4 py-4 last:border-b-0">
                <input type="checkbox" checked={marcados.has(a.id)} onChange={() => marca(a.id)} aria-label={`Marcar ${a.nome}`} className="h-5 w-5 shrink-0 cursor-pointer accent-brand-strong" />
                <AvatarAluno src={a.foto} nome={a.nome} />
                <span className="flex min-w-[180px] flex-[1_1_220px] flex-col">
                  <Link href={`/admin/usuarios/${a.id}`} className="font-semibold hover:underline">{a.nome}</Link>
                  <span className="text-[13px] break-all text-ink-2">{a.email}</span>
                  {a.whatsapp && <span className="text-[13px] text-ink-2">{a.whatsapp}</span>}
                </span>
                <span className="flex min-w-[190px] flex-[1_1_200px] flex-col gap-1.5">
                  <span className="flex items-center gap-2 text-[14px] font-semibold tabular-nums">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e3e6ee]" aria-hidden="true"><span className="block h-2 rounded-full bg-[#0f6b3a]" style={{ width: `${a.pct}%` }} /></span>{a.pct}%
                  </span>
                  <span className="text-[13px] text-ink-2 tabular-nums">Aulas {a.aulas}/{totalAulas}, quizzes {a.quizzes}/{totalQuizzes}{a.simulado ? `, simulado ${a.simulado}` : ""}</span>
                  <span className="text-[13px] text-ink-2">{a.ultima ? `Última atividade: ${dia(a.ultima)}` : "Ainda não entrou"}</span>
                </span>
                <span className="flex flex-[0_1_170px] flex-wrap gap-1.5 text-[12px] font-semibold">
                  {a.bloqueado && <Selo cor="bg-brand-soft text-brand-deep">Bloqueado</Selo>}
                  {a.banido && <Selo cor="bg-brand-soft text-brand-deep">Banido do site</Selo>}
                  {a.comprou && <Selo cor="bg-[#e5f6ec] text-[#0f6b3a]">Comprou</Selo>}
                  {a.convidado && <Selo cor="bg-[#e7efff] text-[#1d4ed8]">Adicionado por você</Selo>}
                  {a.semFoto && <Selo cor="bg-[#fff3e0] text-[#8a4b00]">Sem foto</Selo>}
                  {a.ciente ? <Selo cor="bg-[#e5f6ec] text-[#0f6b3a]">Ciente em {dia(a.ciente)}</Selo> : <Selo cor="bg-[#eceef3] text-ink-2">Aviso não confirmado</Selo>}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => pede(a.bloqueado ? "desbloquear" : "bloquear", [a.id])} className={mini}>{a.bloqueado ? "Desbloquear" : "Bloquear"}</button>
                  <button type="button" onClick={() => pede("resetar", [a.id])} className={mini}>Resetar</button>
                  <button type="button" onClick={() => pede("remover", [a.id])} className={`${mini} text-brand-deep`}>Remover</button>
                </span>
              </li>
            ))}
          </ul>
          {visiveis.length > limite && <button type="button" onClick={() => setLimite(limite + 100)} className="min-h-12 w-full cursor-pointer border-t border-line font-semibold hover:bg-soft">Mostrar mais ({visiveis.length - limite})</button>}
        </div>
      )}

      {pedido && (
        <div role="dialog" aria-modal="true" aria-labelledby="pedido" className="fixed inset-0 z-[70] flex items-center justify-center bg-[rgba(35,42,61,.6)] p-4" onClick={(e) => e.target === e.currentTarget && !enviando && setPedido(null)} onKeyDown={(e) => e.key === "Escape" && !enviando && setPedido(null)}>
          <div className="flex w-full max-w-[460px] flex-col gap-4 rounded-[22px] bg-white p-6">
            <h3 id="pedido" className="font-display text-xl font-extrabold">{PERGUNTA[pedido.acao].titulo}: {pedido.ids.length === 1 ? alunos.find((a) => a.id === pedido.ids[0])?.nome : `${pedido.ids.length} alunos`}</h3>
            <p className="text-[15px] leading-relaxed text-ink-2">{pedido.ids.length === 1 ? "O aluno " : "Cada aluno "}{pago && pedido.acao === "remover" ? "sai desta lista, perde o progresso e perde o acesso, mesmo se tiver comprado. O dinheiro não é devolvido por aqui. Não dá para desfazer." : PERGUNTA[pedido.acao].texto}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" autoFocus disabled={enviando} onClick={() => setPedido(null)} className="min-h-11 cursor-pointer rounded-full px-5 font-semibold hover:bg-soft">Cancelar</button>
              <button type="button" disabled={enviando} onClick={confirmar} className="min-h-11 cursor-pointer rounded-full bg-brand-strong px-6 font-bold text-white hover:bg-brand-deep disabled:opacity-60">{enviando ? "Aguarde…" : PERGUNTA[pedido.acao].botao}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

const Selo = ({ cor, children }: { cor: string; children: React.ReactNode }) => <span className={`rounded-full px-2.5 py-1 whitespace-nowrap ${cor}`}>{children}</span>;
