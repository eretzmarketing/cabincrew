"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { btnPrimario } from "@/components/admin-ui";

const PARTE = 4 * 1024 * 1024;

/** Envia o pacote do curso Embraer em partes pequenas, com barra de progresso e nova tentativa quando a internet falha. */
export default function EnviarPacoteEmbraer({ trocar }: { trocar: boolean }) {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [vez, setVez] = useState(0); // limpa o campo depois de enviar
  const [msg, setMsg] = useState<{ ok?: string; erro?: string }>({});

  async function enviar() {
    if (!arquivo) return setMsg({ erro: "Escolha o arquivo curso-embraer.dat." });
    setMsg({});
    setPct(0);
    const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      for (let ini = 0; ini < arquivo.size; ini += PARTE) {
        const corpo = arquivo.slice(ini, ini + PARTE);
        for (let tentativa = 1; ; tentativa++) {
          const r = await fetch("/admin/embraer/enviar", { method: "POST", body: corpo, headers: { "x-envio": id, "x-inicio": String(ini), "x-total": String(arquivo.size), "Content-Type": "application/octet-stream" } }).catch(() => null);
          if (r?.ok) break;
          const e = r && r.status < 500 ? ((await r.json().catch(() => null)) as { erro?: string } | null)?.erro ?? `O servidor recusou o envio (${r.status}).` : null;
          if (e) throw new Error(e);
          if (tentativa >= 4) throw new Error("A conexão caiu. Confira a internet e envie de novo.");
          await new Promise((ok) => setTimeout(ok, tentativa * 1500));
        }
        setPct(Math.round((Math.min(ini + PARTE, arquivo.size) / arquivo.size) * 100));
      }
      setMsg({ ok: "Curso instalado." });
      setArquivo(null);
      setVez((v) => v + 1);
      router.refresh();
    } catch (e) {
      setMsg({ erro: e instanceof Error ? e.message : "Não foi possível enviar." });
    }
    setPct(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-[15px] font-semibold">Arquivo do curso (curso-embraer.dat)
        <input key={vez} type="file" accept=".dat" disabled={pct !== null} onChange={(e) => { setArquivo(e.target.files?.[0] ?? null); setMsg({}); }}
          className="min-h-11 rounded-xl border-2 border-line bg-white p-2 text-[15px] font-normal file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-full file:border-0 file:bg-soft file:px-4 file:font-semibold file:text-navy" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={enviar} disabled={pct !== null} className={btnPrimario}>{pct !== null ? (pct >= 100 ? "Instalando…" : `Enviando ${pct}%`) : trocar ? "Trocar pelo novo pacote" : "Enviar pacote"}</button>
        {msg.ok && <span role="status" className="font-semibold text-[#0f6b3a]">{msg.ok}</span>}
        {msg.erro && <span role="alert" className="text-brand-deep">{msg.erro}</span>}
      </div>
      {pct !== null && <progress value={pct} max={100} className="h-2 w-full accent-brand-strong" aria-label="Envio do pacote" />}
      {pct !== null && <p className="text-[14px] text-ink-2">Não feche esta página até terminar.</p>}
    </div>
  );
}
