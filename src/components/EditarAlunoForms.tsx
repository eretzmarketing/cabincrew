"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { enviarLinkSenhaAluno, removerAvatarAluno, trocarEmailAluno } from "@/app/actions";
import { enviarSenhaAluno, trocarSenhaAluno } from "@/app/senha-admin-actions";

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
      <p className="text-[15px] text-ink-2">Ou mande um link para o próprio aluno criar a senha{email ? <> em <strong className="text-navy">{email}</strong></> : ""}. O link vale por pouco tempo e só uma vez.</p>
      <Aviso s={s} />
      <button type="button" disabled={!email || pend} onClick={() => iniciar(async () => setS(await enviarLinkSenhaAluno(email ?? "")))}
        className="min-h-12 cursor-pointer self-start rounded-full border-2 border-line px-6 font-semibold text-navy hover:border-navy disabled:opacity-50">
        {pend ? "Enviando…" : "Enviar link de nova senha"}
      </button>
    </div>
  );
}

const LETRAS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
function gerarSenha() {
  const n = new Uint32Array(10);
  crypto.getRandomValues(n);
  return Array.from(n, (x) => LETRAS[x % LETRAS.length]).join("");
}

/** Admin define uma nova senha e, depois de salva, pode mandar ao aluno por WhatsApp ou SMS. */
export function TrocarSenha({ alunoId, whatsapp }: { alunoId: string; whatsapp: string | null }) {
  const [senha, setSenha] = useState("");
  const [salva, setSalva] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [s, setS] = useState<Estado>(undefined);
  const [envio, setEnvio] = useState<Estado>(undefined);
  const [copiou, setCopiou] = useState(false);
  const [pend, iniciar] = useTransition();
  const valida = senha.length >= 8 && senha.length <= 72 && !/\s/.test(senha);
  const mudar = (v: string) => { setSenha(v); setConfirmar(false); setSalva(null); setS(undefined); setEnvio(undefined); setCopiou(false); };
  const salvar = () => iniciar(async () => {
    const r = await trocarSenhaAluno(alunoId, senha);
    setS(r); setConfirmar(false);
    if (r.ok) setSalva(senha);
  });
  const enviar = (canal: "whatsapp" | "sms") => iniciar(async () => setEnvio(await enviarSenhaAluno(alunoId, salva ?? "", canal)));
  const botao = "min-h-12 cursor-pointer rounded-full px-5 font-semibold disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">Nova senha
        <div className="flex flex-wrap gap-2">
          <input value={senha} onChange={(e) => mudar(e.target.value)} autoComplete="new-password" spellCheck={false} placeholder="Mínimo de 8 caracteres"
            className={`${campo} max-w-[340px] flex-1 font-mono tracking-wide`} />
          <button type="button" onClick={() => mudar(gerarSenha())} className={`${botao} border-2 border-line text-navy hover:border-navy`}>Gerar senha</button>
        </div>
      </label>
      <p className="text-[13px] text-muted">A senha antiga para de funcionar na hora. A nova não fica guardada no site: depois de sair desta tela, só o aluno sabe qual é.</p>
      <Aviso s={s} />
      {!salva && (!confirmar ? (
        <button type="button" disabled={!valida || pend} onClick={() => setConfirmar(true)} className={`${botao} self-start bg-navy px-6 text-white hover:bg-navy-deep`}>Salvar nova senha</button>
      ) : (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#fff8e6] p-3">
          <span className="text-[14px] text-[#6b4e00]">Trocar a senha do aluno para <strong className="font-mono">{senha}</strong>?</span>
          <button type="button" disabled={pend} onClick={salvar} className="min-h-11 cursor-pointer rounded-full bg-brand-strong px-5 font-bold text-white disabled:opacity-60">{pend ? "Trocando…" : "Sim, trocar"}</button>
          <button type="button" onClick={() => setConfirmar(false)} className="min-h-11 cursor-pointer px-3 font-semibold text-ink-2">Cancelar</button>
        </div>
      ))}
      {salva && (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-soft p-4">
          <p className="text-[15px] text-ink-2">Mande a nova senha para o aluno{whatsapp ? <> (<strong className="text-navy">{whatsapp}</strong>)</> : ""}:</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pend || !whatsapp} onClick={() => enviar("whatsapp")} className={`${botao} bg-[#1f9d55] text-white hover:bg-[#178246]`}>{pend ? "Enviando…" : "Enviar por WhatsApp"}</button>
            <button type="button" disabled={pend || !whatsapp} onClick={() => enviar("sms")} className={`${botao} bg-navy text-white hover:bg-navy-deep`}>{pend ? "Enviando…" : "Enviar por SMS"}</button>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(salva).then(() => setCopiou(true)).catch(() => {}); }}
              className={`${botao} border-2 border-line text-navy hover:border-navy`}>{copiou ? "Copiada ✓" : "Copiar senha"}</button>
          </div>
          {!whatsapp && <p className="text-[13px] text-muted">O aluno não tem WhatsApp no perfil. Copie a senha e mande por outro meio.</p>}
          <Aviso s={envio} />
        </div>
      )}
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
