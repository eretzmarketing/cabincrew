"use client";

import { useState } from "react";

export default function CopiarLink({ link }: { link: string }) {
  const [ok, setOk] = useState<boolean | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => navigator.clipboard.writeText(link).then(() => setOk(true), () => setOk(false))} className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-navy hover:border-navy">{ok ? "Copiado" : "Copiar link"}</button>
      {ok === false && <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Link" className="min-h-10 rounded-lg border border-line px-2 text-[13px]" />}
    </span>
  );
}
