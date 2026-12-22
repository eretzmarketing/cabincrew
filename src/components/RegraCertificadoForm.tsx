"use client";

import { useState, useTransition } from "react";
import { salvarRegraCertificado } from "@/app/certificados-actions";

type Modo = "jornada" | "progresso" | "prova" | "ambos";
const input = "min-h-12 w-[120px] rounded-xl border border-[#c9cedb] px-4 text-[16px] font-normal";

/** O que o aluno precisa para receber o certificado. */
export default function RegraCertificadoForm({ curso, modo, minProgresso, minNota, prova }: { curso: string; modo: Modo; minProgresso: number; minNota: number; prova: string | null }) {
  const [m, setM] = useState<Modo>(modo);
  const [prog, setProg] = useState(String(minProgresso));
  const [nota, setNota] = useState(String(minNota));
  const [res, setRes] = useState<{ ok?: boolean; msg?: string; erro?: string }>({});
  const [salvando, iniciar] = useTransition();
  const opcoes: [Modo, string, string][] = [
    ...(curso === "head-hunter" ? [["jornada", "Ao concluir a jornada", "Todas as etapas da jornada do Head Hunter."] as [Modo, string, string]] : []),
    ["progresso", "Pela porcentagem do curso", "Recebe quando concluir a parte que você definir."],
    ["prova", "Pela nota na prova final", "Recebe só se tirar a nota mínima."],
    ["ambos", "Os dois", "Porcentagem do curso e nota mínima na prova final."],
  ];
  const usaProg = m === "progresso" || m === "ambos", usaProva = m === "prova" || m === "ambos";
  return (
    <form className="flex flex-col gap-4 border-t border-line pt-5" onSubmit={(e) => { e.preventDefault(); iniciar(async () => setRes(await salvarRegraCertificado(curso, { modo: m, minProgresso: Number(prog), minNota: Number(nota) }).catch(() => ({ erro: "A conexão caiu. Tente de novo." })))); }}>
      <fieldset className="flex flex-col gap-3">
        <legend className="pb-3 font-display text-[17px] font-bold">O aluno recebe o certificado</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {opcoes.map(([v, t, d]) => {
            const semProva = !prova && (v === "prova" || v === "ambos");
            return (
              <label key={v} className={`flex min-h-16 items-start gap-3 rounded-2xl border-2 px-4 py-3 ${semProva ? "cursor-not-allowed border-line opacity-55" : `cursor-pointer ${m === v ? "border-navy bg-[#f4f6fb]" : "border-line hover:border-[#9aa3b8]"}`}`}>
                <input type="radio" name="modo" value={v} checked={m === v} disabled={semProva} onChange={() => setM(v)} className="mt-1 h-5 w-5 shrink-0 accent-brand-strong" />
                <span className="flex flex-col"><strong className="font-display text-[16px]">{t}</strong><span className="text-[14px] text-ink-2">{d}</span></span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {(usaProg || usaProva) && (
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          {usaProg && <label className="flex flex-col gap-1.5 text-sm font-semibold">Quanto do curso concluir (%)<input type="number" min={1} max={100} required value={prog} onChange={(e) => setProg(e.target.value)} className={input} /></label>}
          {usaProva && <label className="flex flex-col gap-1.5 text-sm font-semibold">Nota mínima na prova final (%)<input type="number" min={1} max={100} required value={nota} onChange={(e) => setNota(e.target.value)} className={input} /></label>}
        </div>
      )}
      <p className="text-[14px] text-ink-2">{prova ? <>Prova final deste curso: <strong className="text-navy">{prova}</strong>. Vale a melhor nota do aluno.</> : "Este curso ainda não tem prova final. Para usar a nota, coloque um simulado em uma das aulas: vale o último do curso."}</p>
      {res.msg && <p role="status" className="rounded-xl bg-[#e5f6ec] px-4 py-3 text-[15px] font-semibold text-[#0f6b3a]">{res.msg}</p>}
      {res.erro && <p role="alert" className="rounded-xl bg-brand-soft px-4 py-3 text-[15px] text-brand-deep">{res.erro}</p>}
      <div><button disabled={salvando} className="inline-flex min-h-12 cursor-pointer items-center rounded-full bg-brand-strong px-7 font-display font-bold text-white hover:bg-brand-deep disabled:opacity-60">{salvando ? "Salvando…" : "Salvar regra"}</button></div>
    </form>
  );
}
