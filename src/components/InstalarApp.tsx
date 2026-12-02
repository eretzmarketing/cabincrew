"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

type Situacao = "instalado" | "android" | "android-manual" | "ios" | "outro";

function situacaoAtual(): Situacao {
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  if (standalone) return "instalado";
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return "ios";
  if (window.ccInstalar) return "android";
  return /Android/i.test(navigator.userAgent) ? "android-manual" : "outro";
}
const assinar = (cb: () => void) => { window.addEventListener("cc-instalar", cb); return () => window.removeEventListener("cc-instalar", cb); };

/** Convite para instalar o app Cabin Crew. "cartao" = card no painel do aluno; "pagina" = página /app com o passo a passo. */
export default function InstalarApp({ modo }: { modo: "cartao" | "pagina" }) {
  const situacao = useSyncExternalStore(assinar, situacaoAtual, () => "instalado" as Situacao);
  // "Agora não" esconde o cartão por 30 dias (lido só no navegador; no servidor o cartão nem aparece)
  const [fechado, setFechado] = useState(() => {
    if (typeof window === "undefined" || modo !== "cartao") return false;
    try { return Number(localStorage.getItem("cc-app-fechado") ?? 0) > Date.now(); } catch { return false; }
  });

  async function instalar() {
    const p = window.ccInstalar;
    if (!p) return;
    await p.prompt();
    await p.userChoice.catch(() => null);
    window.ccInstalar = null;
    window.dispatchEvent(new Event("cc-instalar"));
  }
  function dispensar() {
    try { localStorage.setItem("cc-app-fechado", String(Date.now() + 30 * 864e5)); } catch {}
    setFechado(true);
  }

  if (modo === "cartao") {
    if (fechado || situacao === "instalado" || situacao === "outro") return null;
    return (
      <section aria-labelledby="app-titulo" className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[22px] border border-line bg-white p-4 md:p-5">
        <Image src="/icons/icon-192.png" alt="" width={52} height={52} className="shrink-0 rounded-2xl" />
        <div className="flex min-w-[180px] flex-1 flex-col gap-0.5">
          <h2 id="app-titulo" className="font-display text-[17px] font-extrabold">Instale o app Cabin Crew</h2>
          <p className="text-[14px] text-ink-2">Ícone na tela inicial e estudo em tela cheia, sem abrir o navegador.</p>
        </div>
        <div className="flex w-full items-center justify-end gap-3 sm:w-auto sm:flex-col sm:items-end sm:gap-1">
          {situacao === "android"
            ? <button type="button" onClick={instalar} className="min-h-11 rounded-full bg-brand-strong px-5 font-display font-bold text-white hover:bg-brand-deep">Instalar</button>
            : <Link href="/app" className="inline-flex min-h-11 items-center rounded-full bg-brand-strong px-5 font-display font-bold text-white hover:bg-brand-deep">Como instalar</Link>}
          <button type="button" onClick={dispensar} className="min-h-8 px-1 text-[13px] text-muted hover:text-navy">Agora não</button>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {situacao === "instalado" && <p role="status" className="rounded-2xl bg-[#e5f6ec] px-5 py-4 font-semibold text-[#0f6b3a]">✓ Você já está usando o app Cabin Crew.</p>}
      {situacao === "android" && (
        <button type="button" onClick={instalar} className="min-h-14 self-start rounded-full bg-brand-strong px-8 font-display text-[17px] font-bold text-white hover:bg-brand-deep">📲 Instalar o app agora</button>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="ios" className={`flex flex-col gap-3 rounded-[22px] border-2 bg-white p-5 ${situacao === "ios" ? "border-brand" : "border-line"}`}>
          <h2 id="ios" className="font-display text-lg font-extrabold">iPhone (Safari)</h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-relaxed">
            <li>Abra <strong>cabincrew.com.br</strong> no <strong>Safari</strong>.</li>
            <li>Toque no botão <strong>Compartilhar</strong> (o quadrado com a seta para cima ⬆️), embaixo da tela.</li>
            <li>Role e toque em <strong>Adicionar à Tela de Início</strong>.</li>
            <li>Toque em <strong>Adicionar</strong>. Pronto: o ícone da Cabin Crew aparece junto dos seus apps.</li>
          </ol>
        </section>
        <section aria-labelledby="android" className={`flex flex-col gap-3 rounded-[22px] border-2 bg-white p-5 ${situacao.startsWith("android") ? "border-brand" : "border-line"}`}>
          <h2 id="android" className="font-display text-lg font-extrabold">Android (Chrome)</h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-relaxed">
            <li>Abra <strong>cabincrew.com.br</strong> no <strong>Chrome</strong>.</li>
            <li>Toque no botão <strong>Instalar o app agora</strong> acima ou nos <strong>três pontinhos ⋮</strong> no canto de cima.</li>
            <li>Toque em <strong>Instalar app</strong> (ou <strong>Adicionar à tela inicial</strong>).</li>
            <li>Confirme em <strong>Instalar</strong>. O app aparece na sua tela inicial.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}
