"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { btnPrimario, btnSecundario } from "@/components/admin-ui";
import { gerarLoteExplicacoes, marcarRevisada, reescreverExplicacaoSemLetras, reescreverLoteLetras, regerarExplicacao, salvarExplicacao } from "@/app/explicacoes-actions";

/** Botão que gera, em lotes e na ordem dos blocos, todas as explicações que faltam. */
export function GerarExplicacoes({ faltam: faltamInicial }: { faltam: number }) {
  const router = useRouter();
  const [rodando, setRodando] = useState(false);
  const [faltam, setFaltam] = useState(faltamInicial);
  const [feitas, setFeitas] = useState(0);
  const [tokens, setTokens] = useState(0);
  const [bloco, setBloco] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const parar = useRef(false);

  async function comecar() {
    parar.current = false;
    setRodando(true); setAviso(null);
    let falhasSeguidas = 0;
    try {
      while (!parar.current) {
        const r = await gerarLoteExplicacoes();
        if (r.erro) { setAviso(r.erro); break; }
        setFeitas((n) => n + r.feitas); setTokens((n) => n + r.tokens); setFaltam(r.faltam); setBloco(r.bloco);
        if (r.erros.length) setAviso(r.erros.join(" "));
        falhasSeguidas = r.feitas === 0 ? falhasSeguidas + 1 : 0;
        if (r.faltam === 0 || !r.bloco) { setAviso(null); break; }
        if (falhasSeguidas >= 3) { setAviso(`Parei depois de 3 tentativas sem sucesso. ${r.erros.join(" ")}`); break; }
      }
    } catch {
      setAviso("A conexão caiu. Clique em continuar para seguir de onde parou.");
    }
    setRodando(false);
    router.refresh();
  }

  if (faltam === 0 && !rodando) return <p className="rounded-xl bg-[#e5f6ec] px-4 py-3 font-semibold text-[#0f6b3a]">✓ Todas as questões ativas da ANAC já têm explicação. Agora é só revisar.</p>;

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-soft p-4">
      <p className="text-[15px]">
        Faltam <strong>{faltam}</strong> explicações. A IA escreve na ordem dos blocos (1 → 4), algumas por vez, e salva cada uma assim que fica pronta.
        As explicações que vocês escreveram não são alteradas.
      </p>
      {(rodando || feitas > 0) && (
        <p role="status" className="text-[14px] text-ink-2">
          {rodando ? "⏳ Gerando" : "Parado"}{bloco ? ` · bloco atual: ${bloco}` : ""} · {feitas} geradas nesta sessão · {Math.round(tokens / 1000)} mil tokens usados
          {feitas > 0 && faltam > 0 ? ` (≈ ${Math.round((tokens / feitas) * faltam / 1000)} mil tokens para terminar)` : ""}
        </p>
      )}
      {aviso && <p role="alert" className="rounded-xl bg-[#fff8e6] px-4 py-2.5 text-[14px] text-[#7a5a00]">{aviso}</p>}
      <div className="flex flex-wrap gap-2">
        {rodando
          ? <button type="button" onClick={() => { parar.current = true; }} className={btnSecundario}>⏸ Pausar (termina o lote atual)</button>
          : <button type="button" onClick={comecar} className={btnPrimario}>{feitas > 0 ? "▶ Continuar gerando" : "✨ Gerar explicações que faltam"}</button>}
      </div>
      <p className="text-[13px] text-muted">Pode fechar a página a qualquer momento: o que já foi gerado fica salvo e, ao clicar de novo, continua de onde parou.</p>
    </div>
  );
}

/** Reescreve com a IA, em lotes, as explicações que citam alternativa por letra ou posição. */
export function ReescreverLetras({ citam }: { citam: number }) {
  const router = useRouter();
  const [rodando, setRodando] = useState(false);
  const [restam, setRestam] = useState(citam);
  const [feitas, setFeitas] = useState(0);
  const [tokens, setTokens] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [terminou, setTerminou] = useState(false);
  const parar = useRef(false);
  const pular = useRef<string[]>([]);

  async function comecar() {
    parar.current = false;
    setRodando(true); setAviso(null); setTerminou(false);
    let falhasSeguidas = 0;
    try {
      while (!parar.current) {
        const r = await reescreverLoteLetras(pular.current);
        if (r.erro) { setAviso(r.erro); break; }
        pular.current = r.pular;
        setFeitas((n) => n + r.feitas); setTokens((n) => n + r.tokens); setRestam(r.restam);
        if (r.erros.length) setAviso(r.erros.join(" "));
        falhasSeguidas = r.feitas === 0 && r.erros.length ? falhasSeguidas + 1 : 0;
        if (!r.bloco || r.restam === 0) { setTerminou(true); break; }
        if (falhasSeguidas >= 3) { setAviso(`Parei depois de 3 tentativas sem sucesso. ${r.erros.join(" ")}`); break; }
      }
    } catch {
      setAviso("A conexão caiu. Clique em continuar para seguir de onde parou.");
    }
    setRodando(false);
    router.refresh();
  }

  if (citam === 0 && !rodando && feitas === 0) return <p className="rounded-xl bg-[#e5f6ec] px-4 py-3 font-semibold text-[#0f6b3a]">✓ Nenhuma explicação cita alternativa por letra. Elas funcionam bem com as alternativas embaralhadas.</p>;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#f0c36d] bg-[#fffaf0] p-4">
      <p className="text-[15px]">
        <strong>{citam}</strong> {citam === 1 ? "explicação cita" : "explicações citam"} alternativa por letra ou posição (“a alternativa B”, “a primeira opção”).
        Como as alternativas aparecem embaralhadas, a IA pode reescrever falando do conteúdo da resposta, mudando o mínimo possível.
        Cada uma volta para <strong>A revisar</strong> com um aviso, para vocês conferirem.
      </p>
      {(rodando || feitas > 0) && (
        <p role="status" className="text-[14px] text-ink-2">
          {rodando ? "⏳ Reescrevendo" : terminou ? "✓ Terminou" : "Parado"} · {feitas} reescritas · {Math.round(tokens / 1000)} mil tokens{!terminou && restam ? ` · faltam ${restam}` : ""}
        </p>
      )}
      {terminou && <p className="text-[14px] text-ink-2">Algumas podem continuar na lista “Cita letra” quando a letra não é de alternativa (ex.: “classe C”) ou quando a questão não embaralha. Essas podem ficar como estão.</p>}
      {aviso && <p role="alert" className="rounded-xl bg-[#fff1d6] px-4 py-2.5 text-[14px] text-[#7a5a00]">{aviso}</p>}
      <div className="flex flex-wrap gap-2">
        {rodando
          ? <button type="button" onClick={() => { parar.current = true; }} className={btnSecundario}>⏸ Pausar (termina o lote atual)</button>
          : !terminou && <button type="button" onClick={comecar} className={btnPrimario}>{feitas > 0 ? "▶ Continuar reescrevendo" : "✨ Reescrever sem citar letras"}</button>}
        <a href="?status=letra" className={btnSecundario}>Ver a lista</a>
      </div>
    </div>
  );
}

type QRevisao = {
  id: string; categoria: string | null; enunciado: string; contexto: string | null;
  alternativas: { letra: string; texto: string }[]; correta: string | null;
  explicacao: string | null; explicacao_revisada: boolean; explicacao_ia: boolean; explicacao_alerta: string | null;
};

/** Uma questão na lista de revisão: enunciado, gabarito e a explicação editável. */
export function RevisaoExplicacao({ numero, q, citaLetra = false }: { numero: number; q: QRevisao; citaLetra?: boolean }) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [estado, salvar, salvando] = useActionState(async (anterior: { ok?: boolean; erro?: string }, form: FormData) => {
    const r = await salvarExplicacao(anterior, form);
    if (r.ok) { setEditando(false); router.refresh(); }
    return r;
  }, {});
  const [pend, start] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [correta, setCorreta] = useState(q.correta ?? "");
  const tem = !!q.explicacao?.trim();
  const campo = "w-full [field-sizing:content] rounded-xl border-2 border-line bg-white px-3 py-2 text-[15px] leading-relaxed focus:border-navy focus:outline-none";

  return (
    <li className={`flex flex-col gap-3 rounded-2xl border p-4 md:p-5 ${q.explicacao_alerta ? "border-[#f0c36d] bg-[#fffaf0]" : "border-line bg-white"}`}>
      <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
        <span className="rounded-full bg-soft px-2.5 py-1 text-navy">#{numero}</span>
        {tem && (q.explicacao_revisada
          ? <span className="rounded-full bg-[#e5f6ec] px-2.5 py-1 text-[#0f6b3a]">✓ Revisada</span>
          : <span className="rounded-full bg-[#fff1d6] px-2.5 py-1 text-[#7a5a00]">A revisar</span>)}
        {tem && q.explicacao_ia && <span className="rounded-full bg-[#eef1ff] px-2.5 py-1 text-navy">Escrita pela IA</span>}
        {!tem && <span className="rounded-full bg-brand-soft px-2.5 py-1 text-brand-strong">Sem explicação</span>}
        {citaLetra && <span className="rounded-full bg-[#fff1d6] px-2.5 py-1 text-[#7a5a00]">Cita letra</span>}
      </div>
      {q.contexto && <p className="rounded-xl bg-soft px-4 py-3 text-[14px] whitespace-pre-line text-ink-2">{q.contexto}</p>}
      <form action={salvar} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={q.id} />
        {editando ? (
          <>
            <label className="flex flex-col gap-1 text-[13px] font-semibold">Enunciado
              <textarea name="enunciado" rows={4} defaultValue={q.enunciado} className={campo} />
            </label>
            <fieldset className="flex flex-col gap-2">
              <legend className="pb-1 text-[13px] font-semibold">Alternativas (marque a correta)</legend>
              {q.alternativas.map((a) => (
                <div key={a.letra} className={`flex items-start gap-2 rounded-xl p-2 ${correta === a.letra ? "bg-[#e5f6ec]" : "bg-soft"}`}>
                  <label className="relative flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 px-1 text-[14px] font-bold text-navy">
                    <input type="radio" name="correta" value={a.letra} checked={correta === a.letra} onChange={() => setCorreta(a.letra)} className="h-4 w-4 accent-[#0f6b3a]" />
                    {a.letra})
                  </label>
                  <textarea name={`alt_${a.letra}`} rows={2} defaultValue={a.texto} aria-label={`Texto da alternativa ${a.letra}`} className={`${campo} py-1.5`} />
                </div>
              ))}
            </fieldset>
          </>
        ) : (
          <>
            <p className="text-[15px] font-semibold whitespace-pre-line">{q.enunciado}</p>
            <ul className="flex flex-col gap-1.5 text-[14px]">
              {q.alternativas.map((a) => (
                <li key={a.letra} className={`rounded-lg px-3 py-2 ${a.letra === q.correta ? "bg-[#e5f6ec] font-semibold text-[#0f4d2c]" : "bg-soft text-ink-2"}`}>
                  {a.letra}) {a.texto}{a.letra === q.correta ? "  ✓ gabarito" : ""}
                </li>
              ))}
            </ul>
          </>
        )}
        {q.explicacao_alerta && <p className="rounded-xl bg-[#fff1d6] px-4 py-2.5 text-[14px] font-semibold text-[#7a5a00]">⚠ {q.explicacao_alerta}</p>}
        <label htmlFor={`exp-${q.id}`} className="text-[13px] font-semibold">Explicação que o aluno vê</label>
        <textarea id={`exp-${q.id}`} name="explicacao" rows={5} defaultValue={q.explicacao ?? ""} key={q.explicacao ?? ""} className={campo} />
        <div className="flex flex-wrap items-center gap-2">
          <button className={btnPrimario} disabled={salvando}>{salvando ? "Salvando…" : "Salvar e marcar revisada"}</button>
          {!editando && <button type="button" onClick={() => setEditando(true)} className={btnSecundario}>✏️ Editar questão</button>}
          {editando && <button type="button" onClick={() => { setEditando(false); setCorreta(q.correta ?? ""); }} className={btnSecundario}>Cancelar edição</button>}
          {tem && (
            <button type="button" disabled={pend} className={btnSecundario}
              onClick={() => start(async () => { await marcarRevisada(q.id, !q.explicacao_revisada); router.refresh(); })}>
              {q.explicacao_revisada ? "Desmarcar revisada" : "✓ Está certa, marcar revisada"}
            </button>
          )}
          <button type="button" disabled={pend} className={btnSecundario}
            onClick={() => start(async () => { setErro(null); const r = await regerarExplicacao(q.id); if (r.erro) setErro(r.erro); router.refresh(); })}>
            {pend ? "Aguarde…" : tem ? "↻ Gerar de novo" : "✨ Gerar"}
          </button>
          {citaLetra && (
            <button type="button" disabled={pend} className={btnSecundario}
              onClick={() => start(async () => { setErro(null); const r = await reescreverExplicacaoSemLetras(q.id); if (r.erro) setErro(r.erro); router.refresh(); })}>
              {pend ? "Aguarde…" : "🔤 Tirar letras"}
            </button>
          )}
          {estado.ok && <span role="status" className="text-[14px] font-semibold text-[#0f6b3a]">Salvo ✓</span>}
          {(estado.erro || erro) && <span role="alert" className="text-[14px] text-brand-deep">{estado.erro || erro}</span>}
        </div>
      </form>
    </li>
  );
}
