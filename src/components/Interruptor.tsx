"use client";

import { useFormStatus } from "react-dom";

/** Botão liga/desliga (envia o formulário em que está). Muda na hora do clique e mostra "Salvando…" até o servidor confirmar. */
export function Interruptor({ ligado, titulo, textos = ["Ligado", "Desligado"] }: { ligado: boolean; titulo: string; textos?: [string, string] }) {
  const { pending } = useFormStatus();
  const v = pending ? !ligado : ligado;
  return (
    <button type="submit" role="switch" aria-checked={v} aria-busy={pending} disabled={pending} aria-label={`${titulo}: ${pending ? "salvando" : `${ligado ? textos[0] : textos[1]}. Clique para mudar.`}`}
      className={`inline-flex min-h-11 items-center gap-3 rounded-full border-2 px-4 font-semibold ${pending ? "cursor-wait opacity-70" : "cursor-pointer"} ${v ? "border-[#0f6b3a] bg-[#e5f6ec] text-[#0f6b3a]" : "border-[#c9cedb] bg-white text-ink-2"}`}>
      <span className={`relative h-6 w-11 rounded-full transition ${v ? "bg-[#0f6b3a]" : "bg-[#c9cedb]"}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${v ? "left-[22px]" : "left-0.5"}`} />
      </span>
      {pending ? "Salvando…" : v ? textos[0] : textos[1]}
    </button>
  );
}
