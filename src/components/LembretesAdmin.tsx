"use client";

import { useActionState, useState, useTransition } from "react";
import { enviarLembretesAgora, salvarRegrasLembretes, testarLembrete } from "@/app/lembretes-actions";
import type { RegrasLembretes } from "@/lib/lembretes";
import { btnPrimario, btnSecundario } from "@/components/admin-ui";

type Estado = { ok?: boolean; msg?: string; erro?: string };
const campo = "min-h-11 w-24 rounded-xl border-2 border-line bg-white px-3 text-[15px]";
const linha = "flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-semibold";

function Aviso({ s }: { s: Estado }) {
  if (s.erro) return <p role="alert" className="rounded-xl bg-brand-soft px-3 py-2 text-[14px] text-brand-deep">{s.erro}</p>;
  if (s.msg) return <p role="status" className="rounded-xl bg-[#e5f6ec] px-3 py-2 text-[14px] text-[#0f6b3a]">{s.msg}</p>;
  return null;
}

export function RegrasLembretesForm({ regras }: { regras: RegrasLembretes }) {
  const [s, acao, pend] = useActionState(salvarRegrasLembretes, {});
  const num = (nome: keyof RegrasLembretes, min: number, max: number) => (
    <input type="number" name={nome} min={min} max={max} defaultValue={regras[nome] as number} required className={campo} />
  );
  return (
    <form action={acao} className="flex flex-col gap-4">
      <label className={`${linha} text-[16px]`}><input type="checkbox" name="ligado" defaultChecked={regras.ligado} className="h-5 w-5 accent-[#c8102e]" /> Lembretes ligados</label>
      <fieldset className="flex flex-col gap-2 rounded-xl border border-line p-4">
        <legend className="px-1 text-[14px] font-semibold text-ink-2">Quem recebe</legend>
        <div className="flex flex-wrap items-center gap-3">
          <label className={linha}><input type="checkbox" name="cursos" defaultChecked={regras.cursos} className="h-5 w-5" /> Alunos de cursos pagos, depois de</label>
          {num("dias_cursos", 2, 60)} <span className="text-[15px]">dias sem estudar o curso</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className={linha}><input type="checkbox" name="anac" defaultChecked={regras.anac} className="h-5 w-5" /> Quem faz os Simulados ANAC grátis, depois de</label>
          {num("dias_anac", 2, 60)} <span className="text-[15px]">dias sem simulado</span>
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-2 rounded-xl border border-line p-4">
        <legend className="px-1 text-[14px] font-semibold text-ink-2">Para não incomodar</legend>
        <div className="flex flex-wrap items-center gap-3 text-[15px]">No mínimo {num("intervalo", 1, 60)} dias entre um lembrete e outro para a mesma pessoa</div>
        <div className="flex flex-wrap items-center gap-3 text-[15px]">No máximo {num("maximo", 1, 10)} lembretes seguidos; se a pessoa não voltar, para de receber até estudar de novo</div>
        <div className="flex flex-wrap items-center gap-3 text-[15px]">Até {num("por_rodada", 1, 100)} pessoas por hora</div>
      </fieldset>
      <fieldset className="flex flex-wrap gap-4 rounded-xl border border-line p-4">
        <legend className="px-1 text-[14px] font-semibold text-ink-2">Por onde</legend>
        <label className={linha}><input type="checkbox" name="whatsapp" defaultChecked={regras.whatsapp} className="h-5 w-5" /> WhatsApp ou SMS (como estiver no aviso)</label>
        <label className={linha}><input type="checkbox" name="push" defaultChecked={regras.push} className="h-5 w-5" /> Notificação no celular</label>
        <span className="text-[13px] text-ink-2">O lembrete sempre aparece também no sininho do site.</span>
      </fieldset>
      <Aviso s={s} />
      <button disabled={pend} className={`${btnPrimario} self-start disabled:opacity-60`}>{pend ? "Salvando…" : "Salvar regras"}</button>
    </form>
  );
}

export function BotoesLembretes({ ligado }: { ligado: boolean }) {
  const [s, setS] = useState<Estado>({});
  const [pend, iniciar] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pend} onClick={() => iniciar(async () => setS(await testarLembrete()))} className={`${btnSecundario} disabled:opacity-60`}>Mandar um teste para mim</button>
        <button type="button" disabled={pend || !ligado} onClick={() => { if (confirm("Enviar agora para quem está na lista? Pode levar alguns minutos.")) iniciar(async () => setS(await enviarLembretesAgora())); }}
          className={`${btnSecundario} disabled:opacity-50`}>{pend ? "Enviando…" : "Enviar uma rodada agora"}</button>
      </div>
      <Aviso s={s} />
    </div>
  );
}
