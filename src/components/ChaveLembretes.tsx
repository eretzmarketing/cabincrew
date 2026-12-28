"use client";

import { useState, useTransition } from "react";
import { meusLembretes } from "@/app/lembretes-actions";

/** Aluno: receber ou não lembretes para voltar a estudar (WhatsApp e celular). */
export default function ChaveLembretes({ ligado }: { ligado: boolean }) {
  const [on, setOn] = useState(ligado);
  const [msg, setMsg] = useState("");
  const [pend, iniciar] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-white p-5">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <strong className="font-display text-[17px]">⏰ Lembretes para estudar</strong>
        <span className="text-[14px] text-ink-2">Se você ficar alguns dias sem treinar, mandamos um lembrete no WhatsApp e no celular.</span>
        {msg && <span role="status" className="text-[13px] font-semibold text-[#0f6b3a]">{msg}</span>}
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label="Receber lembretes para estudar" disabled={pend}
        onClick={() => { const v = !on; setOn(v); iniciar(async () => { const r = await meusLembretes(v); if (r.erro) { setOn(!v); setMsg(r.erro); } else setMsg(r.msg ?? ""); }); }}
        className={`relative h-8 w-14 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-60 ${on ? "bg-[#1f9d55]" : "bg-[#c9cdd6]"}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-7" : "left-1"}`} />
      </button>
    </div>
  );
}
