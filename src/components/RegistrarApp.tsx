"use client";

import { useEffect } from "react";

declare global {
  interface Window { ccInstalar?: BeforeInstallPromptEvent | null }
  interface BeforeInstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
}

/** Registra o service worker (app instalável) e guarda o convite de instalação do Android para o botão "Instalar app". */
export default function RegistrarApp() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    const guardar = (e: Event) => { e.preventDefault(); window.ccInstalar = e as BeforeInstallPromptEvent; window.dispatchEvent(new Event("cc-instalar")); };
    const instalado = () => { window.ccInstalar = null; window.dispatchEvent(new Event("cc-instalar")); };
    window.addEventListener("beforeinstallprompt", guardar);
    window.addEventListener("appinstalled", instalado);
    return () => { window.removeEventListener("beforeinstallprompt", guardar); window.removeEventListener("appinstalled", instalado); };
  }, []);
  return null;
}
