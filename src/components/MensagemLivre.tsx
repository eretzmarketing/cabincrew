"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { enviarMensagemLivre } from "@/app/campanhas-actions";
import { btnPrimario } from "@/components/admin-ui";
import { infoSMS } from "@/lib/campanhas";

type Aluno = { id: string; nome: string; email: string; whatsapp: string };
const LIMITE = { whatsapp: 3000, sms: 480 };
const campo = "min-h-12 w-full rounded-xl border-2 border-line bg-white px-3 text-[15px] focus:border-navy focus:outline-none";

/** Formulário da mensagem avulsa: destinatário (aluno ou número), canal, texto livre com contador de caracteres. */
export default function MensagemLivre({ alunos, inicial, whatsapp, sms }: { alunos: Aluno[]; inicial: string | null; whatsapp: boolean; sms: boolean }) {
  const [modo, setModo] = useState<"aluno" | "numero">("aluno");
  const [canal, setCanal] = useState<"whatsapp" | "sms">(whatsapp || !sms ? "whatsapp" : "sms");
  const [busca, setBusca] = useState("");
  const [aluno, setAluno] = useState<Aluno | null>(() => alunos.find((a) => a.id === inicial) ?? null);
  const [numero, setNumero] = useState("");
  const [texto, setTexto] = useState("");
  const [estado, enviar, pend] = useActionState(async (anterior: { ok?: string; erro?: string }, form: FormData) => {
    const r = await enviarMensagemLivre(anterior, form);
    if (r.ok) setTexto("");
    return r;
  }, {});

  const achados = useMemo(() => {
    const q = busca.trim().toLowerCase(), d = q.replace(/\D/g, "");
    if (q.length < 2) return [];
    return alunos.filter((a) => a.nome.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || (d.length >= 4 && a.whatsapp.replace(/\D/g, "").includes(d))).slice(0, 8);
  }, [busca, alunos]);

  const telefone = modo === "aluno" ? aluno?.whatsapp ?? "" : numero;
  const nome = modo === "aluno" ? aluno?.nome ?? "" : "";
  const final = texto.replace(/\{nome\}/g, nome.split(" ")[0] || "").replace(/(Olá|Oi), !/g, "$1!");
  const n = [...final].length;
  const sm = infoSMS(final);
  const limite = LIMITE[canal];
  const passou = n > limite;

  return (
    <form action={enviar} className="flex flex-col gap-6 rounded-[22px] border border-line bg-white p-5 md:p-7">
      <input type="hidden" name="canal" value={canal} />
      <input type="hidden" name="telefone" value={telefone} />
      <input type="hidden" name="user_id" value={modo === "aluno" ? aluno?.id ?? "" : ""} />
      <input type="hidden" name="nome" value={nome} />

      {/* 1. Para quem */}
      <fieldset className="flex flex-col gap-3">
        <legend className="pb-2 font-display text-lg font-extrabold">1. Para quem</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Destinatário">
          {([["aluno", "👤 Escolher aluno"], ["numero", "📞 Digitar número"]] as const).map(([k, r]) => (
            <button key={k} type="button" role="radio" aria-checked={modo === k} onClick={() => setModo(k)}
              className={`min-h-11 rounded-full border-2 px-5 font-semibold ${modo === k ? "border-navy bg-navy text-white" : "border-line text-navy hover:border-navy"}`}>{r}</button>
          ))}
        </div>
        {modo === "aluno" ? (
          aluno ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft px-4 py-3">
              <span className="flex flex-col">
                <strong>{aluno.nome}</strong>
                <span className="text-[13px] text-muted">{[aluno.whatsapp || "sem celular cadastrado", aluno.email].filter(Boolean).join(" · ")}</span>
              </span>
              <button type="button" onClick={() => { setAluno(null); setBusca(""); }} className="min-h-10 rounded-full border-2 border-line px-4 text-[14px] font-semibold text-navy hover:border-navy">Trocar</button>
            </div>
          ) : (
            <div className="relative flex flex-col gap-1">
              <label htmlFor="busca-aluno" className="text-[13px] font-semibold">Buscar aluno</label>
              <input id="busca-aluno" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, e-mail ou WhatsApp" autoComplete="off" className={campo} />
              {achados.length > 0 && (
                <ul className="flex flex-col overflow-hidden rounded-2xl border border-line" aria-label="Alunos encontrados">
                  {achados.map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => setAluno(a)} className="flex w-full flex-col px-4 py-2.5 text-left hover:bg-soft">
                        <strong className="text-[15px]">{a.nome}</strong>
                        <span className="text-[13px] text-muted">{[a.whatsapp || "sem celular", a.email].join(" · ")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {busca.trim().length >= 2 && !achados.length && <p className="text-[14px] text-muted">Ninguém encontrado. Você pode digitar o número direto.</p>}
            </div>
          )
        ) : (
          <label className="flex flex-col gap-1 text-[13px] font-semibold">Número com DDD
            <input value={numero} onChange={(e) => setNumero(e.target.value)} inputMode="tel" placeholder="(11) 98765-4321" className={`${campo} max-w-[320px]`} />
            <span className="font-normal text-muted">Sem o código do país, considera Brasil (+55). Para outro país, comece com + e o código.</span>
          </label>
        )}
      </fieldset>

      {/* 2. Por onde */}
      <fieldset className="flex flex-col gap-2">
        <legend className="pb-2 font-display text-lg font-extrabold">2. Enviar por</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Canal">
          {([["whatsapp", "💬 WhatsApp", whatsapp], ["sms", "📱 SMS", sms]] as const).map(([k, r, ligado]) => (
            <button key={k} type="button" role="radio" aria-checked={canal === k} disabled={!ligado} onClick={() => setCanal(k)}
              className={`min-h-11 rounded-full border-2 px-5 font-semibold disabled:opacity-50 ${canal === k ? "border-navy bg-navy text-white" : "border-line text-navy hover:border-navy"}`}>
              {r}{!ligado ? " (desligado)" : ""}
            </button>
          ))}
        </div>
      </fieldset>

      {/* 3. Mensagem */}
      <div className="flex flex-col gap-2">
        <label htmlFor="texto-livre" className="font-display text-lg font-extrabold">3. Mensagem</label>
        <textarea id="texto-livre" name="texto" value={texto} onChange={(e) => setTexto(e.target.value)} rows={6}
          placeholder={modo === "aluno" ? "Olá, {nome}! …" : "Escreva a mensagem"}
          className={`w-full rounded-xl border-2 px-3 py-2.5 text-[15px] leading-relaxed focus:outline-none ${passou ? "border-brand" : "border-line focus:border-navy"}`} />
        <p aria-live="polite" className={`text-[14px] ${passou ? "font-semibold text-brand-deep" : canal === "sms" && (sm.especial || sm.partes > 1) ? "font-semibold text-[#7a5a00]" : "text-muted"}`}>
          <strong>{n.toLocaleString("pt-BR")}</strong> de {limite.toLocaleString("pt-BR")} caracteres
          {canal === "sms" && n > 0 && <> · <strong>{sm.partes} SMS</strong>{sm.especial ? " · tem emoji ou caractere especial: cada SMS cabe só 70 caracteres" : sm.partes > 1 ? " · acima de 160 caracteres vira mais de um SMS (custa mais)" : ""}</>}
          {passou && " · passou do limite"}
        </p>
        {modo === "aluno" && <p className="text-[13px] text-muted">Dica: escreva {"{nome}"} para colocar o primeiro nome do aluno.</p>}
      </div>

      {/* Prévia */}
      {final.trim() && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold">Prévia</span>
          <p className={`max-w-[420px] rounded-2xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap ${canal === "sms" ? "rounded-bl-sm bg-[#e5e5ea] text-[#111]" : "rounded-tr-sm bg-[#dcf8c6] text-[#111]"}`}>{final}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button className={btnPrimario} disabled={pend || passou || !telefone || !texto.trim()}>
          {pend ? "Enviando…" : canal === "sms" ? "Enviar SMS" : "Enviar WhatsApp"}
        </button>
        {modo === "aluno" && aluno && !aluno.whatsapp && <span className="text-[14px] text-brand-deep">Este aluno não tem celular cadastrado: use “Digitar número”.</span>}
        {estado.ok && <span role="status" className="text-[15px] font-semibold text-[#0f6b3a]">{estado.ok} <Link href="/admin/whatsapp/historico" className="underline">ver no histórico</Link></span>}
        {estado.erro && <span role="alert" className="text-[15px] font-semibold text-brand-deep">{estado.erro}</span>}
      </div>
    </form>
  );
}
