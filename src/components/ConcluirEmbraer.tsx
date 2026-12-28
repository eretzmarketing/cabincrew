"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Marca uma aula criada no admin como concluída e volta para o curso. */
export default function ConcluirEmbraer({ item, feita }: { item: string; feita: boolean }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"" | "salvando" | "erro">("");
  if (feita) return <p role="status" className="self-start rounded-full bg-[#e5f6ec] px-5 py-3 font-semibold text-[#0f6b3a]">✓ Aula concluída</p>;
  async function concluir() {
    setEstado("salvando");
    const r = await fetch("/embraer/progresso", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ item }) }).catch(() => null);
    if (!r?.ok) return setEstado("erro");
    router.push("/embraer");
    router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={concluir} disabled={estado === "salvando"} className="min-h-12 cursor-pointer rounded-full bg-brand-strong px-7 font-display font-bold text-white hover:bg-brand-deep disabled:opacity-60">{estado === "salvando" ? "Salvando…" : "Concluir aula"}</button>
      {estado === "erro" && <span role="alert" className="text-brand-deep">Não foi possível salvar. Tente de novo.</span>}
    </div>
  );
}
