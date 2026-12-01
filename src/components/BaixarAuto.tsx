"use client";

import { useEffect } from "react";

/** Começa o download sozinho (uma vez) quando o aluno volta do cadastro/login para a página de materiais. */
export default function BaixarAuto({ href }: { href: string }) {
  useEffect(() => {
    const chave = `baixou:${href}`;
    try {
      if (sessionStorage.getItem(chave)) return;
      sessionStorage.setItem(chave, "1");
    } catch {}
    window.location.href = href;
  }, [href]);
  return null;
}
