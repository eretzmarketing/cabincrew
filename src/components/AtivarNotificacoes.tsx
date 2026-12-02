"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { removerInscricao, salvarInscricao } from "@/app/push-actions";

type Estado = "carregando" | "sem-suporte" | "instalar-iphone" | "bloqueado" | "desligado" | "ligado";

function chaveBinaria(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const bruto = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0));
}

/** Liga/desliga as notificações no celular deste aparelho. `chave` = chave pública do servidor (sem ela, nada aparece). */
export default function AtivarNotificacoes({ chave, compacto = false }: { chave: string | null; compacto?: boolean }) {
  const [estado, setEstado] = useState<Estado>("carregando");
  const [erro, setErro] = useState("");
  const [pend, setPend] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const iphone = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
      let e: Estado;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) e = iphone && !standalone ? "instalar-iphone" : "sem-suporte";
      else if (Notification.permission === "denied") e = "bloqueado";
      else {
        const reg = await navigator.serviceWorker.getRegistration();
        e = (await reg?.pushManager.getSubscription()) && Notification.permission === "granted" ? "ligado" : "desligado";
      }
      if (vivo) setEstado(e);
    })().catch(() => vivo && setEstado("sem-suporte"));
    return () => { vivo = false; };
  }, []);

  async function ativar() {
    if (!chave) return;
    setPend(true); setErro("");
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") { setEstado(permissao === "denied" ? "bloqueado" : "desligado"); return; }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBinaria(chave) }));
      const r = await salvarInscricao(JSON.parse(JSON.stringify(sub)), navigator.userAgent);
      if (r.erro) setErro(r.erro); else setEstado("ligado");
    } catch {
      setErro("Não foi possível ativar neste aparelho. Tente de novo.");
    } finally {
      setPend(false);
    }
  }

  async function desativar() {
    setPend(true);
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) { await removerInscricao(sub.endpoint); await sub.unsubscribe().catch(() => {}); }
    setEstado("desligado"); setPend(false);
  }

  if (!chave || estado === "carregando" || estado === "sem-suporte") return null;
  // em Minha conta, só o convite que se resolve com um toque (o resto fica em Notificações)
  if (compacto && estado !== "desligado") return null;

  return (
    <section aria-labelledby="push-titulo" className="flex flex-col gap-3 rounded-[22px] border border-line bg-white p-4 sm:flex-row sm:items-center md:p-5">
      <span aria-hidden="true" className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-[26px]">🔔</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 id="push-titulo" className="font-display text-[17px] font-extrabold">
          {estado === "ligado" ? "Notificações ativadas neste aparelho" : "Receba avisos no celular"}
        </h2>
        <p className="text-[14px] text-ink-2">
          {estado === "ligado" && "Você vai receber aqui as novidades da sua conta, como a resposta de uma questão que você reportou."}
          {estado === "desligado" && "Saiba na hora quando a equipe responder você, quando sair um simulado novo e outras novidades."}
          {estado === "instalar-iphone" && "No iPhone, as notificações funcionam com o app instalado na tela de início. Instale e depois ative aqui."}
          {estado === "bloqueado" && "As notificações da Cabin Crew estão bloqueadas neste aparelho. Libere em Ajustes do celular (ou nas configurações do site, no navegador) e volte aqui."}
        </p>
        {erro && <p role="alert" className="text-[14px] font-semibold text-brand-deep">{erro}</p>}
      </div>
      <div className="shrink-0">
        {estado === "desligado" && <button type="button" onClick={ativar} disabled={pend} className="min-h-11 rounded-full bg-brand-strong px-5 font-display font-bold text-white hover:bg-brand-deep disabled:opacity-60">{pend ? "Ativando…" : "Ativar notificações"}</button>}
        {estado === "ligado" && <button type="button" onClick={desativar} disabled={pend} className="min-h-11 rounded-full border-2 border-line px-5 font-semibold text-navy hover:border-navy">Desativar</button>}
        {estado === "instalar-iphone" && <Link href="/app" className="inline-flex min-h-11 items-center rounded-full bg-brand-strong px-5 font-display font-bold text-white hover:bg-brand-deep">Instalar o app</Link>}
      </div>
    </section>
  );
}
