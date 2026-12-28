"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adicionarPessoaEmbraer, buscarParaEmbraer, type Achado, type Canal, type ResultadoPessoa } from "@/app/embraer-actions";
import CopiarLink from "@/components/CopiarLink";

type Pessoa = { nome: string; telefone: string; email: string };
const VAZIA: Pessoa = { nome: "", telefone: "", email: "" };
const input = "min-h-12 w-full rounded-xl border border-[#c9cedb] bg-white px-3.5 text-[15px]";
const sec = "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border-2 border-navy bg-white px-5 text-[14px] font-semibold text-navy hover:bg-navy hover:text-white disabled:opacity-50";
const ENVIO: Record<string, string> = { whatsapp: "avisado pelo WhatsApp", sms: "avisado por SMS", email: "avisado por e-mail", nenhum: "sem aviso" };
const MAX = 200;

/** Lê uma linha colada: acha o e-mail e o telefone; o que sobra é o nome. */
function lerLinha(l: string): Pessoa | null {
  const email = l.match(/[^\s,;<>|]+@[^\s,;<>|]+\.[^\s,;<>|]+/)?.[0] ?? "";
  const resto = l.replace(email, " ");
  const telefone = resto.match(/\+?\d[\d\s().-]{8,}\d/)?.[0].trim() ?? "";
  const nome = resto.replace(telefone, " ").replace(/[,;<>|\t]+/g, " ").replace(/\s+/g, " ").trim();
  return email || telefone ? { nome, telefone, email } : null;
}

/** Adiciona alunos do site ou convida quem não tem cadastro, uma pessoa por vez. */
export default function AdicionarEmbraer({ canais }: { canais: { whatsapp: boolean; sms: boolean; email: boolean } }) {
  const router = useRouter();
  const [pessoas, setPessoas] = useState<Pessoa[]>([VAZIA]);
  const [achados, setAchados] = useState<Achado[] | null>(null);
  const [escolhidos, setEscolhidos] = useState<Achado[]>([]);
  const [busca, setBusca] = useState("");
  const [colar, setColar] = useState("");
  const [canal, setCanal] = useState<Canal>("auto");
  const [fazendo, setFazendo] = useState<{ n: number; total: number } | null>(null);
  const [res, setRes] = useState<ResultadoPessoa[]>([]);
  const [erro, setErro] = useState("");

  const novas = pessoas.filter((p) => p.nome.trim() || p.telefone.trim() || p.email.trim());
  const total = escolhidos.length + novas.length;
  const muda = (i: number, k: keyof Pessoa, v: string) => setPessoas((l) => l.map((p, x) => (x === i ? { ...p, [k]: v } : p)));

  async function procurar(e: React.FormEvent) {
    e.preventDefault();
    if (busca.trim().length < 3) return setErro("Digite pelo menos 3 letras ou números.");
    setErro("");
    setAchados(await buscarParaEmbraer(busca).catch(() => []));
  }
  function usarLista() {
    const lidas = colar.split("\n").map(lerLinha).filter((p): p is Pessoa => !!p);
    if (!lidas.length) return setErro("Não achei telefone nem e-mail na lista. Coloque uma pessoa por linha.");
    setErro(lidas.length + novas.length > MAX ? `Coloquei só as primeiras. O máximo é ${MAX} pessoas por vez.` : "");
    setPessoas([...novas, ...lidas].slice(0, MAX));
    setColar("");
  }
  async function enviar() {
    if (!total) return setErro("Escolha um aluno ou preencha o telefone ou o e-mail de alguém.");
    setErro("");
    setRes([]);
    const fila = [...escolhidos.map((a) => ({ id: a.id, nome: a.nome ?? "", telefone: a.whatsapp ?? "", email: a.email ?? "" })), ...novas];
    const feitos: ResultadoPessoa[] = [];
    const faltou: Pessoa[] = [];
    for (const [i, p] of fila.entries()) {
      setFazendo({ n: i + 1, total: fila.length });
      const r = await adicionarPessoaEmbraer({ ...p, canal }).catch(() => ({ nome: p.nome || p.telefone || p.email, erro: "A conexão caiu." }) as ResultadoPessoa);
      feitos.push(r);
      if (!r.tipo && !("id" in p)) faltou.push(p); // não entrou: fica no formulário para corrigir
      setRes([...feitos]);
      if (i + 1 < fila.length && canal !== "nenhum") await new Promise((ok) => setTimeout(ok, 1500));
    }
    setFazendo(null);
    setEscolhidos([]);
    setAchados(null);
    setPessoas(faltou.length ? faltou : [VAZIA]);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <h3 className="font-display text-[17px] font-extrabold">Quem já tem cadastro no site</h3>
        <form onSubmit={procurar} className="flex flex-wrap gap-2">
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, e-mail ou telefone" aria-label="Procurar aluno do site" className={`${input} flex-[1_1_240px]`} />
          <button className={sec}>Procurar</button>
        </form>
        {achados && (achados.length ? (
          <ul className="max-h-[300px] divide-y divide-line overflow-y-auto rounded-2xl border border-line">
            {achados.map((a) => {
              const on = escolhidos.some((x) => x.id === a.id);
              return (
                <li key={a.id}><label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-soft">
                  <input type="checkbox" checked={on} onChange={() => setEscolhidos((l) => (on ? l.filter((x) => x.id !== a.id) : [...l, a]))} className="h-5 w-5 accent-brand-strong" />
                  <span className="flex min-w-0 flex-col"><strong className="text-[15px]">{a.nome}</strong><span className="text-[13px] break-all text-ink-2">{[a.email, a.whatsapp].filter(Boolean).join(", ")}{a.no_curso ? " (já está no curso)" : ""}</span></span>
                </label></li>
              );
            })}
          </ul>
        ) : <p className="text-[15px] text-ink-2">Ninguém encontrado. Se a pessoa não tem cadastro, preencha abaixo.</p>)}
        {escolhidos.length > 0 && <p className="text-[15px] font-semibold">Escolhidos: {escolhidos.map((a) => a.nome || a.email).join(", ")}</p>}
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="font-display text-[17px] font-extrabold">Quem ainda não tem cadastro</h3>
        <p className="text-[15px] text-ink-2">Informe o telefone ou o e-mail. A pessoa recebe um link para criar a conta e entrar no curso. Se ela já tiver cadastro, é adicionada direto.</p>
        <ul className="flex flex-col gap-3">
          {pessoas.map((p, i) => (
            <li key={i} className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
              <input value={p.nome} onChange={(e) => muda(i, "nome", e.target.value)} placeholder="Nome" aria-label={`Nome da pessoa ${i + 1}`} maxLength={80} className={input} />
              <input value={p.telefone} onChange={(e) => muda(i, "telefone", e.target.value)} placeholder="Telefone com DDD" aria-label={`Telefone da pessoa ${i + 1}`} type="tel" className={input} />
              <input value={p.email} onChange={(e) => muda(i, "email", e.target.value)} placeholder="E-mail" aria-label={`E-mail da pessoa ${i + 1}`} type="email" className={input} />
              <button type="button" onClick={() => setPessoas((l) => (l.length > 1 ? l.filter((_, x) => x !== i) : [VAZIA]))} className="min-h-11 cursor-pointer rounded-full px-3 text-[14px] font-semibold text-ink-2 hover:bg-soft">Tirar</button>
            </li>
          ))}
        </ul>
        <div><button type="button" onClick={() => setPessoas((l) => [...l, VAZIA].slice(0, MAX))} className={sec}>+ Outra pessoa</button></div>
        <details className="rounded-2xl border border-line px-4 py-2">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Colar uma lista</summary>
          <div className="flex flex-col gap-3 pt-1 pb-3">
            <textarea value={colar} onChange={(e) => setColar(e.target.value)} rows={5} aria-label="Lista de pessoas" placeholder={"Uma pessoa por linha. Exemplo:\nMaria Souza, 11 98888-7777, maria@email.com"} className="w-full rounded-xl border border-[#c9cedb] p-3.5 text-[15px] leading-relaxed" />
            <div><button type="button" onClick={usarLista} disabled={!colar.trim()} className={sec}>Usar esta lista</button></div>
          </div>
        </details>
      </div>

      <label className="flex max-w-[560px] flex-col gap-2 text-sm font-semibold">Como avisar
        <select value={canal} onChange={(e) => setCanal(e.target.value as Canal)} className={`${input} font-normal`}>
          <option value="auto">Automático: WhatsApp; se não der, SMS; depois e-mail</option>
          <option value="whatsapp">Só WhatsApp{canais.whatsapp ? "" : " (não conectado)"}</option>
          <option value="sms">Só SMS{canais.sms ? "" : " (desligado)"}</option>
          <option value="email">Só e-mail{canais.email ? "" : " (não configurado)"}</option>
          <option value="nenhum">Não avisar (eu mesmo mando o link)</option>
        </select>
      </label>
      {!canais.whatsapp && !canais.sms && !canais.email && canal !== "nenhum" && <p className="text-[15px] font-semibold text-[#8a4b00]">Nenhum canal está configurado. As pessoas entram na lista, mas o aviso não sai. Você pode copiar o link.</p>}

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={enviar} disabled={!!fazendo} className="min-h-12 cursor-pointer rounded-full bg-brand-strong px-7 font-display font-bold text-white hover:bg-brand-deep disabled:opacity-60">
          {fazendo ? `Adicionando ${fazendo.n} de ${fazendo.total}…` : total > 1 ? `Adicionar ${total} pessoas` : "Adicionar ao curso"}
        </button>
        {fazendo && fazendo.total > 1 && <span className="text-[14px] text-ink-2">Não feche esta página até terminar.</span>}
        {erro && <span role="alert" className="text-brand-deep">{erro}</span>}
      </div>

      {res.length > 0 && (
        <ul aria-live="polite" className="divide-y divide-line rounded-2xl border border-line">
          {res.map((r, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-[15px]">
              <span><strong>{r.nome}</strong>: {!r.tipo ? <span className="text-brand-deep">{r.erro}</span> : (
                <>{r.tipo === "aluno" ? "adicionado ao curso" : "convite criado"}, {r.envio === "erro" ? <span className="text-brand-deep">mas o aviso não saiu ({r.erro})</span> : ENVIO[r.envio ?? "nenhum"]}.</>
              )}</span>
              {r.link && (r.envio === "erro" || r.envio === "nenhum") && <CopiarLink link={r.link} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
