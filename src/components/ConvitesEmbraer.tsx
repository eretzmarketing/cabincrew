"use client";

import { useState, useTransition } from "react";
import { cancelarConviteEmbraer, reenviarConviteEmbraer } from "@/app/embraer-actions";
import CopiarLink from "@/components/CopiarLink";

export type ConviteEmbraer = { token: string; nome: string | null; telefone: string | null; email: string | null; envio: string | null; envio_erro: string | null; enviado_em: string | null; criado_em: string };
const VIA: Record<string, string> = { whatsapp: "pelo WhatsApp", sms: "por SMS", email: "por e-mail" };
const mini = "inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-navy hover:border-navy disabled:opacity-50";
const quando = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

/** Pessoas convidadas que ainda não criaram a conta. */
export default function ConvitesEmbraer({ convites, site }: { convites: ConviteEmbraer[]; site: string }) {
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [ocupado, iniciar] = useTransition();
  return (
    <section aria-labelledby="convites" className="flex flex-col gap-3">
      <h2 id="convites" className="font-display text-2xl font-extrabold">Aguardando cadastro ({convites.length})</h2>
      <p className="text-[15px] text-ink-2">Pessoas que você convidou e ainda não criaram a conta. Quando criarem, passam para a lista de alunos.</p>
      {convites.length > 0 && (
        <ul className="overflow-hidden rounded-[20px] border border-line bg-white">
          {convites.map((c) => (
            <li key={c.token} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line px-4 py-4 last:border-b-0">
              <span className="flex min-w-[200px] flex-1 flex-col">
                <strong>{c.nome || "Sem nome"}</strong>
                <span className="text-[13px] break-all text-ink-2">{[c.telefone, c.email].filter(Boolean).join(", ")}</span>
                <span role="status" className={`text-[13px] ${c.envio === "erro" && !msg[c.token] ? "text-brand-deep" : "text-ink-2"}`}>
                  {msg[c.token] ?? (c.enviado_em && VIA[c.envio ?? ""] ? `Avisado ${VIA[c.envio!]} em ${quando(c.enviado_em)}` : c.envio === "erro" ? `O aviso não saiu: ${c.envio_erro}` : `Criado em ${quando(c.criado_em)}, sem aviso`)}
                </span>
              </span>
              <span className="flex flex-wrap items-center gap-1.5">
                <button type="button" disabled={ocupado} className={mini} onClick={() => iniciar(async () => {
                  const r = await reenviarConviteEmbraer(c.token, "auto").catch(() => ({ erro: "a conexão caiu", envio: "erro" as const }));
                  setMsg((m) => ({ ...m, [c.token]: r.envio && VIA[r.envio] ? `Avisado de novo ${VIA[r.envio]}` : `O aviso não saiu: ${r.erro}` }));
                })}>Reenviar</button>
                <CopiarLink link={`${site}/embraer/convite/${c.token}`} />
                <button type="button" disabled={ocupado} className={`${mini} text-brand-deep`} onClick={() => { if (window.confirm(`Cancelar o convite de ${c.nome || c.telefone || c.email}? O link deixa de funcionar.`)) iniciar(() => cancelarConviteEmbraer(c.token)); }}>Cancelar</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
