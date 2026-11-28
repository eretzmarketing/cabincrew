"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { enviarLinkSenhaAluno, removerAvatarAluno, trocarEmailAluno } from "@/app/actions";

type Estado = { ok?: boolean; msg?: string; erro?: string } | undefined;
const campo = "min-h-12 w-full rounded-xl border border-[#c9cedb] bg-white px-3.5 text-[15px] text-navy";

function Aviso({ s }: { s: Estado }) {
  if (s?.erro) return <p role="alert" className="rounded-xl bg-brand-soft px-4 py-3 text-[15px] text-brand-deep">{s.erro}</p>;
  if (s?.msg) return <p role="status" className="rounded-xl bg-[#e5f6ec] px-4 py-3 text-[15px] text-[#0f6b3a]">{s.msg}</p>;
  return null;
}

/** Troca o e-mail de login do aluno (pede confirmação). */
export function TrocarEmailForm({ alunoId, atual }: { alunoId: string; atual: string | null }) {
  const [s, acao, pend] = useActionState(trocarEmailAluno, undefined);
  const [novo, setNovo] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const mudou = novo.trim().toLowerCase() !== (atual ?? "").toLowerCase() && novo.includes("@");
  return (
    <form action={acao} onSubmit={() => setConfirmar(false)} className="flex flex-col gap-3">
      <input type="hidden" name="aluno_id" value={alunoId} />
      <p className="text-[15px] text-ink-2">E-mail atual: <strong className="text-navy">{atual ?? "—"}</strong></p>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">Novo e-mail de acesso
        <input name="email" type="email" required value={novo} onChange={(e) => { setNovo(e.target.value); setConfirmar(false); }} autoComplete="off" className={campo} />
      </label>
      <p className="text-[13px] text-muted">O aluno passa a entrar com o novo e-mail na hora. A senha continua a mesma. Compras e avisos por e-mail também vão para o novo endereço.</p>
      <Aviso s={s} />
      {!confirmar ? (
        <button type="button" disabled={!mudou} onClick={() => setConfirmar(true)} className="min-h-12 cursor-pointer self-start rounded-full bg-navy px-6 font-semibold text-white hover:bg-navy-deep disabled:cursor-not-allowed disabled:opacity-50">Trocar e-mail</button>
      ) : (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#fff8e6] p-3">
          <span className="text-[14px] text-[#6b4e00]">Trocar para <strong>{novo.trim().toLowerCase()}</strong>?</span>
          <button disabled={pend} className="min-h-11 cursor-pointer rounded-full bg-brand-strong px-5 font-bold text-white disabled:opacity-60">{pend ? "Trocando…" : "Sim, trocar"}</button>
          <button type="button" onClick={() => setConfirmar(false)} className="min-h-11 cursor-pointer px-3 font-semibold text-ink-2">Cancelar</button>
        </div>
      )}
    </form>
  );
}

/** Envia ao aluno o link para criar uma nova senha. */
export function LinkSenha({ email }: { email: string | null }) {
  const [s, setS] = useState<Estado>(undefined);
  const [pend, iniciar] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] text-ink-2">Por segurança, ninguém vê nem digita a senha do aluno. Mande um link para ele criar uma nova{email ? <> em <strong className="text-navy">{email}</strong></> : ""}.</p>
      <Aviso s={s} />
      <button type="button" disabled={!email || pend} onClick={() => iniciar(async () => setS(await enviarLinkSenhaAluno(email ?? "")))}
        className="min-h-12 cursor-pointer self-start rounded-full border-2 border-line px-6 font-semibold text-navy hover:border-navy disabled:opacity-50">
        {pend ? "Enviando…" : "Enviar link de nova senha"}
      </button>
    </div>
  );
}

/** Remove a foto do aluno. */
export function RemoverFoto({ alunoId }: { alunoId: string }) {
  const router = useRouter();
  const [s, setS] = useState<Estado>(undefined);
  const [pend, iniciar] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <Aviso s={s} />
      <button type="button" disabled={pend} onClick={() => iniciar(async () => { const r = await removerAvatarAluno(alunoId); setS(r); if (r?.ok) router.refresh(); })}
        className="min-h-10 cursor-pointer self-start text-[14px] font-semibold text-brand-deep underline underline-offset-4 disabled:opacity-50">
        {pend ? "Removendo…" : "Remover a foto"}
      </button>
    </div>
  );
}
