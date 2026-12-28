import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Config = {
  forum_ativo: boolean;
  crew_select_aberto: boolean;
  manutencao: boolean;
  anac_para_todos: boolean;
  /** Questões Plus (comentários e favoritas): desligado = grátis para todos */
  plus_cobrar: boolean;
  /** Foto de perfil obrigatória para comentar questões / aparecer no ranking */
  foto_comentar: boolean;
  foto_reportar: boolean;
  /** Questões Plus só para quem tem foto de perfil */
  foto_plus: boolean;
  /** Simulados ANAC: alternativas em ordem diferente a cada simulado */
  embaralhar_alternativas: boolean;
  /** desligado: o aluno só vê as explicações marcadas como revisadas */
  explicacoes_alunos: boolean;
  foto_ranking: boolean;
  /** Curso Familiarização A320: visível para os alunos (desligado = só o admin vê) */
  a320_publicado: boolean;
  /** Familiarização A320 só para quem tem foto de perfil */
  foto_a320: boolean;
  /** Familiarização A320: imagem de capa enviada no painel (vazio = desenho padrão) */
  a320_capa: string;
  /** Familiarização A320: textos e módulos mudados no painel (ver a320.ts) */
  a320_ajustes: Record<string, unknown>;
  /** Familiarização A320: { pago, desde } (SQL 0100; vazio = grátis) */
  a320_preco: Record<string, unknown>;
  /** Curso Familiarização Embraer: as mesmas chaves do A320 (SQL 0102) */
  embraer_publicado: boolean;
  foto_embraer: boolean;
  embraer_capa: string;
  embraer_ajustes: Record<string, unknown>;
  embraer_preco: Record<string, unknown>;
  /** Simulados ANAC: pede a foto a partir deste simulado (0 = nunca) */
  foto_simulado_a_partir: number;
};

const PADRAO: Config = {
  forum_ativo: false, crew_select_aberto: true, manutencao: false, anac_para_todos: false, plus_cobrar: false,
  foto_comentar: true, foto_reportar: true, foto_plus: true, embaralhar_alternativas: true, explicacoes_alunos: true, foto_ranking: true, a320_publicado: false, foto_a320: true, a320_capa: "", a320_ajustes: {}, a320_preco: {}, embraer_publicado: false, foto_embraer: true, embraer_capa: "", embraer_ajustes: {}, embraer_preco: {}, foto_simulado_a_partir: 0,
};

/** Chaves liga/desliga do site, lidas uma vez por requisição (funciona também para visitantes). */
export const getConfig = cache(async (): Promise<Config> => {
  const supabase = await createClient();
  const cfg = { ...PADRAO };
  const aplicar = (chave: string, valor: unknown) => {
    if (!(chave in cfg)) return;
    if (typeof PADRAO[chave as keyof Config] === "string") {
      (cfg as Record<string, unknown>)[chave] = typeof valor === "string" ? valor : "";
      return;
    }
    if (typeof PADRAO[chave as keyof Config] === "object") {
      (cfg as Record<string, unknown>)[chave] = valor && typeof valor === "object" && !Array.isArray(valor) ? valor : {};
      return;
    }
    (cfg as Record<string, unknown>)[chave] = typeof PADRAO[chave as keyof Config] === "number"
      ? Math.max(0, Math.round(Number(valor)) || 0)
      : valor === true || valor === "true";
  };

  const { data, error } = await supabase.rpc("config_publica");
  if (!error && data && typeof data === "object") {
    for (const [chave, valor] of Object.entries(data as Record<string, unknown>)) aplicar(chave, valor);
    return cfg;
  }

  // Reserva: leitura direta da tabela (antes da função existir)
  const tabela = await supabase.from("configuracoes").select("chave, valor");
  if (tabela.error) console.error("[config] não foi possível ler as configurações:", error?.message, tabela.error.message);
  for (const row of tabela.data ?? []) aplicar(row.chave, row.valor);
  return cfg;
});
