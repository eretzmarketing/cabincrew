"use client";

import { useActionState, useState, useTransition } from "react";
import { enviarLembretesAgora, salvarRegrasLembretes, testarLembrete } from "@/app/lembretes-actions";
import type { RegrasLembretes } from "@/lib/lembretes";
import { btnPrimario, btnSecundario } from "@/components/admin-ui";

type Estado = { ok?: boolean; msg?: string; erro?: string };
const caixa = "h-5 w-5 shrink-0 accent-[#c8102e]";
const grupo = "flex flex-col divide-y divide-line rounded-2xl border border-line";
const titulo = "mb-2 text-[13px] font-bold uppercase tracking-wide text-ink-2";
const linhaRegra = "flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between";

function Aviso({ s }: { s: Estado }) {
  if (s.erro) return <p role="alert" className="rounded-xl bg-brand-soft px-3 py-2 text-[14px] text-brand-deep">{s.erro}</p>;
  if (s.msg) return <p role="status" className="rounded-xl bg-[#e5f6ec] px-3 py-2 text-[14px] text-[#0f6b3a]">{s.msg}</p>;
  return null;
}

/** Número com a unidade ao lado, sempre do mesmo tamanho: [ 5 ] dias */
function Numero({ nome, valor, min, max, unidade, rotulo }: { nome: string; valor: number; min: number; max: number; unidade: string; rotulo: string }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <input type="number" name={nome} min={min} max={max} defaultValue={valor} required aria-label={rotulo}
        className="h-11 w-[72px] rounded-xl border-2 border-line bg-white text-center text-[15px] font-semibold tabular-nums focus:border-navy focus:outline-none" />
      <span className="w-16 text-[14px] text-ink-2">{unidade}</span>
    </span>
  );
}

function Texto({ forte, apoio }: { forte: string; apoio?: string }) {
  return (
    <span className="flex flex-col">
      <span className="text-[15px] font-semibold text-navy-deep">{forte}</span>
      {apoio && <span className="text-[13px] leading-snug text-ink-2">{apoio}</span>}
    </span>
  );
}

export function RegrasLembretesForm({ regras }: { regras: RegrasLembretes }) {
  const [s, acao, pend] = useActionState(salvarRegrasLembretes, {});
  const [ligado, setLigado] = useState(regras.ligado);
  return (
    <form action={acao} className="flex flex-col gap-6">
      {/* liga/desliga */}
      <label className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border-2 px-4 py-3.5 transition-colors ${ligado ? "border-[#1a7f4b] bg-[#e5f6ec]" : "border-line bg-white"}`}>
        <Texto forte={ligado ? "Lembretes ligados" : "Lembretes desligados"}
          apoio={ligado ? "Depois de salvar, os envios saem sozinhos de hora em hora, das 9h às 19h." : "Nada é enviado. Ligue e salve para começar."} />
        <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
          <input type="checkbox" name="ligado" checked={ligado} onChange={(e) => setLigado(e.target.checked)} className="peer sr-only" />
          <span className="absolute inset-0 rounded-full bg-[#c9cdd6] transition-colors peer-checked:bg-[#1a7f4b] peer-focus-visible:ring-2 peer-focus-visible:ring-navy peer-focus-visible:ring-offset-2" />
          <span className="absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
        </span>
      </label>

      <section>
        <h3 className={titulo}>Quem recebe</h3>
        <div className={grupo}>
          <div className={linhaRegra}>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" name="cursos" defaultChecked={regras.cursos} className={`${caixa} mt-0.5`} />
              <Texto forte="Alunos de cursos pagos" apoio="Head Hunter, idiomas e outros cursos, enquanto não concluírem" />
            </label>
            <span className="flex items-center gap-2 pl-8 sm:pl-0"><span className="text-[14px] text-ink-2">parado há</span>
              <Numero nome="dias_cursos" valor={regras.dias_cursos} min={2} max={60} unidade="dias" rotulo="Dias sem estudar o curso" /></span>
          </div>
          <div className={linhaRegra}>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" name="anac" defaultChecked={regras.anac} className={`${caixa} mt-0.5`} />
              <Texto forte="Simulados ANAC grátis" apoio="Quem já fez simulado e não tem curso pago" />
            </label>
            <span className="flex items-center gap-2 pl-8 sm:pl-0"><span className="text-[14px] text-ink-2">parado há</span>
              <Numero nome="dias_anac" valor={regras.dias_anac} min={2} max={60} unidade="dias" rotulo="Dias sem simulado" /></span>
          </div>
        </div>
      </section>

      <section>
        <h3 className={titulo}>Para não incomodar</h3>
        <div className={grupo}>
          <div className={linhaRegra}>
            <Texto forte="Intervalo entre lembretes" apoio="Tempo mínimo até a mesma pessoa receber outro" />
            <Numero nome="intervalo" valor={regras.intervalo} min={1} max={60} unidade="dias" rotulo="Intervalo entre lembretes" />
          </div>
          <div className={linhaRegra}>
            <Texto forte="Máximo de lembretes seguidos" apoio="Se a pessoa não voltar, para de receber até estudar de novo" />
            <Numero nome="maximo" valor={regras.maximo} min={1} max={10} unidade="lembretes" rotulo="Máximo de lembretes seguidos" />
          </div>
          <div className={linhaRegra}>
            <Texto forte="Envios por hora" apoio="Evita mandar muitas mensagens de uma vez" />
            <Numero nome="por_rodada" valor={regras.por_rodada} min={1} max={100} unidade="pessoas" rotulo="Pessoas por hora" />
          </div>
        </div>
      </section>

      <section>
        <h3 className={titulo}>Por onde</h3>
        <div className={grupo}>
          <label className="flex cursor-pointer items-start gap-3 px-4 py-3.5">
            <input type="checkbox" name="whatsapp" defaultChecked={regras.whatsapp} className={`${caixa} mt-0.5`} />
            <Texto forte="WhatsApp ou SMS" apoio="Usa o canal escolhido em WhatsApp e SMS › Avisos" />
          </label>
          <label className="flex cursor-pointer items-start gap-3 px-4 py-3.5">
            <input type="checkbox" name="push" defaultChecked={regras.push} className={`${caixa} mt-0.5`} />
            <Texto forte="Notificação no celular" apoio="Para quem ativou as notificações do app" />
          </label>
          <div className="flex items-center gap-3 px-4 py-3.5 text-[14px] text-ink-2">
            <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center">🔔</span>
            O lembrete sempre aparece também no sininho do site.
          </div>
        </div>
      </section>

      <Aviso s={s} />
      <button disabled={pend} className={`${btnPrimario} self-start disabled:opacity-60`}>{pend ? "Salvando…" : "Salvar regras"}</button>
    </form>
  );
}

export function BotoesLembretes({ ligado, telefone }: { ligado: boolean; telefone: string }) {
  const [s, setS] = useState<Estado>({});
  const [numero, setNumero] = useState(telefone);
  const [pend, iniciar] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <label className="flex max-w-sm flex-col gap-1.5 text-[14px] font-semibold text-navy-deep">
        WhatsApp para receber o teste
        <input type="tel" inputMode="tel" value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="(11) 98765-4321"
          className="h-11 rounded-xl border-2 border-line bg-white px-3 text-[15px] font-normal focus:border-navy focus:outline-none" />
        <span className="text-[13px] font-normal text-ink-2">Já vem com o WhatsApp da sua conta. Pode trocar por outro número.</span>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pend} onClick={() => iniciar(async () => setS(await testarLembrete(numero)))} className={`${btnSecundario} disabled:opacity-60`}>Mandar um teste para mim</button>
        <button type="button" disabled={pend || !ligado} onClick={() => { if (confirm("Enviar agora para quem está na lista? Pode levar alguns minutos.")) iniciar(async () => setS(await enviarLembretesAgora())); }}
          className={`${btnSecundario} disabled:opacity-50`}>{pend ? "Enviando…" : "Enviar uma rodada agora"}</button>
      </div>
      <Aviso s={s} />
    </div>
  );
}
