"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { entrarComTokens } from "@/app/actions";

/** Lê os tokens do #fragmento do link do e-mail, abre a sessão no servidor e segue para a tela de nova senha. */
export default function RecuperarSessao() {
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const busca = new URLSearchParams(window.location.search);
    const next = busca.get("next") ?? "/conta/nova-senha";
    const destino = next.startsWith("/") && !next.startsWith("//") ? next : "/conta/nova-senha";
    const access = hash.get("access_token");
    const refresh = hash.get("refresh_token");
    const codigo = hash.get("error_code") ?? busca.get("error_code");
    history.replaceState(null, "", window.location.pathname + window.location.search); // tira os tokens da barra de endereço
    (async () => {
      const r = access && refresh ? await entrarComTokens(access, refresh) : { ok: false };
      if (r.ok) window.location.replace(destino);
      else setErro(codigo === "otp_expired" || (access && refresh) ? "Esse link expirou ou já foi usado." : "Não conseguimos abrir esse link.");
    })();
  }, []);

  if (!erro) return <p className="text-[17px] text-ink-2">Abrindo sua conta…</p>;
  return (
    <>
      <h1 className="font-display text-[26px] font-extrabold">Link inválido</h1>
      <p role="alert" className="rounded-xl bg-brand-soft px-4 py-3 text-[15px] text-brand-deep">{erro} Peça um novo link abaixo. Ele vale por pouco tempo e só pode ser usado uma vez.</p>
      <Link href="/entrar?modo=esqueci" className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand-strong px-6 font-bold text-white">Pedir novo link</Link>
    </>
  );
}
