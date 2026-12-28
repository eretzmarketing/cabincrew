import "server-only";
import { createClient } from "@supabase/supabase-js";
import { enviarParaAparelhos, type Aparelho } from "@/lib/push";
import { SITE } from "@/lib/suporte";
import { avisosLigados, enviarAviso, preencher } from "@/lib/whatsapp";

/**
 * Lembretes automáticos para quem parou de estudar (SQL 0103, Admin › Lembretes).
 * O servidor chama /api/lembretes de hora em hora (scripts/lembretes.mjs); o banco decide quem recebe
 * (regras na chave 'lembretes') e registra cada envio em whatsapp_envios (evento lembrete_curso | lembrete_anac).
 */
export type RegrasLembretes = {
  ligado: boolean; cursos: boolean; dias_cursos: number; anac: boolean; dias_anac: number;
  intervalo: number; maximo: number; whatsapp: boolean; push: boolean; por_rodada: number;
};
export const REGRAS_PADRAO: RegrasLembretes = { ligado: false, cursos: true, dias_cursos: 5, anac: true, dias_anac: 7, intervalo: 7, maximo: 3, whatsapp: true, push: true, por_rodada: 25 };

export function lerRegras(v: unknown): RegrasLembretes {
  const o = (v && typeof v === "object" ? v : {}) as Partial<RegrasLembretes>;
  const n = (x: unknown, min: number, max: number, p: number) => { const k = Math.round(Number(x)); return Number.isFinite(k) ? Math.min(max, Math.max(min, k)) : p; };
  return {
    ligado: o.ligado === true, cursos: o.cursos !== false, anac: o.anac !== false, whatsapp: o.whatsapp !== false, push: o.push !== false,
    dias_cursos: n(o.dias_cursos, 2, 60, 5), dias_anac: n(o.dias_anac, 2, 60, 7), intervalo: n(o.intervalo, 1, 60, 7), maximo: n(o.maximo, 1, 10, 3), por_rodada: n(o.por_rodada, 1, 100, 25),
  };
}

const ENDERECO: Record<string, string> = { "head-hunter": "/head-hunter", english: "/english", spanish: "/spanish", "simulados-anac": "/simulados-anac" };
export const linkDoCurso = (curso: string) => `${SITE}${ENDERECO[curso] ?? `/curso/${curso}`}`;

type Fila = { user_id: string; nome: string; telefone: string | null; publico: "curso" | "anac"; curso: string; curso_nome: string; comecou: boolean; dias: number; texto: string | null; aparelhos: Aparelho[] };

/** Frases do lembrete (as mesmas no WhatsApp, no celular e no sininho). */
export function frasesLembrete(l: { nome: string; publico: string; curso: string; curso_nome: string; comecou: boolean; dias: number }) {
  const hh = l.curso === "head-hunter";
  const situacao = l.publico === "anac" ? `Faz ${l.dias} dias que você não faz um Simulado ANAC.`
    : l.comecou ? `Faz ${l.dias} dias que você não estuda o ${l.curso_nome}.` : `Você já tem o ${l.curso_nome}, mas ainda não começou.`;
  const dica = l.publico === "anac" ? "Que tal um simulado hoje? São 20 questões em 30 minutos, grátis."
    : hh ? "A sua Missão do dia leva cerca de 30 minutos." : l.comecou ? "Uma aula rapidinha hoje já mantém o ritmo." : "A primeira aula leva poucos minutos.";
  const situacao_sms = l.publico === "anac" ? `faz ${l.dias} dias sem Simulado ANAC.`
    : l.comecou ? `faz ${l.dias} dias sem estudar o ${l.curso_nome}.` : `voce ainda nao comecou o ${l.curso_nome}.`;
  const titulo = l.publico === "anac" ? "Bora treinar para a ANAC? ✈️" : l.comecou ? `Senti sua falta no ${l.curso_nome}` : `Comece o ${l.curso_nome} hoje`;
  return { situacao, dica, situacao_sms: situacao_sms.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), titulo, texto: `${situacao} ${dica}` };
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Uma rodada de envios. `chave` = chave do site (a mesma dos pagamentos). */
export async function rodarLembretes(chave: string, regras: RegrasLembretes) {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const resumo = { fila: 0, whatsapp: 0, celular: 0, erros: 0, pulados: 0 };
  const { data, error } = await sb.rpc("lembretes_fila", { p_chave: chave });
  if (error) return { ...resumo, aviso: error.message.includes("lembretes_fila") ? "Falta rodar o SQL 0103_lembretes.sql." : "Não foi possível ler a fila." };
  const fila = (data ?? []) as Fila[];
  resumo.fila = fila.length;
  let ultimoWhats = 0;
  for (const l of fila) {
    const f = frasesLembrete(l);
    const link = linkDoCurso(l.curso);
    const id = (await sb.rpc("lembretes_reservar", { p_chave: chave, p_user: l.user_id, p_publico: l.publico, p_curso: l.curso, p_titulo: f.titulo, p_texto: f.texto, p_link: link.replace(SITE, "") || "/" })).data as number | null;
    if (!id) { resumo.pulados++; continue; }

    let status = "sem_whatsapp", textoFinal = f.texto, erro: string | null = null;
    if (regras.whatsapp && l.telefone && l.texto && avisosLigados()) {
      // espaço de 5 a 8 s entre mensagens, como nas campanhas
      const falta = ultimoWhats + 5000 + Math.random() * 3000 - Date.now();
      if (falta > 0) await espera(falta);
      const vars = { nome: l.nome || "tudo bem", situacao: f.situacao, dica: f.dica, situacao_sms: f.situacao_sms, curso: l.curso_nome, dias: l.dias, link, sair: `${SITE}/conta/notificacoes` };
      const r = await enviarAviso(sb, `lembrete_${l.publico}`, l.telefone, preencher(l.texto, vars), vars, { chave });
      ultimoWhats = Date.now();
      status = r.ok ? "enviada" : r.status; textoFinal = r.texto; erro = r.ok ? null : r.erro;
      if (r.ok) resumo.whatsapp++; else resumo.erros++;
    }
    let mortos: number[] = [];
    if (regras.push && l.aparelhos?.length) {
      const p = await enviarParaAparelhos(l.aparelhos, { titulo: f.titulo, texto: f.texto, url: link.replace(SITE, "") || "/" });
      mortos = p.mortas;
      if (p.enviados) { resumo.celular++; if (status === "sem_whatsapp") { status = "enviada"; textoFinal = `[Celular] ${f.texto}`; } }
    }
    await sb.rpc("lembretes_resultado", { p_chave: chave, p_id: id, p_status: status, p_texto: textoFinal, p_erro: erro, p_push_mortos: mortos });
  }
  return resumo;
}

/** Só manda entre 9h e 20h (horário de Brasília). */
export function horarioPermitido(agora = new Date()) {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" }).format(agora));
  return h >= 9 && h < 20;
}
