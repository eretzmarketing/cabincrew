"use client";

import { useActionState, useState, useTransition } from "react";
import { btnPrimario, btnSecundario } from "@/components/admin-ui";
import { enviarPushTodos, testarPush, type ResultadoPush } from "@/app/push-actions";

export function TestarPush() {
  const [r, setR] = useState<ResultadoPush>({});
  const [pend, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={pend} onClick={() => start(async () => setR(await testarPush()))} className={btnSecundario}>{pend ? "Enviando…" : "📱 Enviar um teste para mim"}</button>
      {r.ok && <span role="status" className="text-[14px] font-semibold text-[#0f6b3a]">{r.ok}</span>}
      {r.erro && <span role="alert" className="text-[14px] text-brand-deep">{r.erro}</span>}
    </div>
  );
}

export function EnviarPushTodos() {
  const [r, enviar, pend] = useActionState(enviarPushTodos, {});
  const campo = "min-h-11 w-full rounded-xl border-2 border-line px-3 py-2 text-[15px] focus:border-navy focus:outline-none";
  return (
    <form action={enviar} onSubmit={(e) => { if (!confirm("Enviar este aviso para todos os aparelhos inscritos?")) e.preventDefault(); }} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-[13px] font-semibold">Título
        <input name="titulo" maxLength={60} required placeholder="Ex.: Simulado novo no ar ✈️" className={campo} />
      </label>
      <label className="flex flex-col gap-1 text-[13px] font-semibold">Mensagem
        <textarea name="texto" maxLength={180} rows={2} required placeholder="Ex.: Já dá para treinar o bloco de Legislação com questões atualizadas." className={campo} />
      </label>
      <label className="flex flex-col gap-1 text-[13px] font-semibold">Abrir qual página ao tocar (opcional)
        <input name="url" placeholder="/simulados-anac" className={campo} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button className={btnPrimario} disabled={pend}>{pend ? "Enviando…" : "Enviar para todos"}</button>
        {r.ok && <span role="status" className="text-[14px] font-semibold text-[#0f6b3a]">{r.ok}</span>}
        {r.erro && <span role="alert" className="text-[14px] text-brand-deep">{r.erro}</span>}
      </div>
    </form>
  );
}
