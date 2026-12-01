"use client";

import Image from "next/image";
import { useId, useState } from "react";

/** Botão "Me explique essa questão": abre a explicação num balão, com o avatar do instrutor Cabin Crew. */
export default function ExplicacaoInstrutor({ texto, aberta = false }: { texto: string; aberta?: boolean }) {
  const [aberto, setAberto] = useState(aberta);
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} aria-controls={id}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 self-start rounded-full border-2 border-line bg-white py-1 pr-4 pl-1 text-[15px] font-semibold text-navy hover:border-navy">
        <Image src="/img/avatar-cabincrew.png" alt="" width={34} height={34} className="rounded-full" />
        {aberto ? "Fechar explicação" : "Me explique essa questão"}
      </button>
      {aberto && (
        <div id={id} className="flex items-start gap-3">
          <Image src="/img/avatar-cabincrew.png" alt="Instrutor Cabin Crew" width={40} height={40} className="mt-1 shrink-0 rounded-full" />
          <div className="relative flex flex-col gap-1 rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3 shadow-[0_2px_10px_rgba(35,42,61,.06)]">
            <strong className="font-display text-[13px] text-brand-strong">Instrutor Cabin Crew</strong>
            <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink">{texto}</p>
          </div>
        </div>
      )}
    </div>
  );
}
