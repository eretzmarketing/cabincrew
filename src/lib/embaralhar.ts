/**
 * Embaralha a ordem das alternativas de uma questão, sempre do mesmo jeito para a mesma "semente"
 * (tentativa + questão): igual durante o simulado e no resultado, diferente a cada simulado novo.
 * A resposta do aluno continua salva pela letra ORIGINAL; só a letra mostrada (rotulo) muda.
 *
 * Não embaralha quando alguma alternativa cita outras ("A e B estão corretas").
 * Alternativas como "todas as anteriores" / "nenhuma das alternativas" ficam no lugar de origem (em geral, a última).
 */
export type AltBase = { letra: string; texto: string | null; imagem_url?: string | null };
export type AltExibida<T extends AltBase> = T & { rotulo: string };

const CITA_LETRA = /\b[A-E]\s*(?:,|e|ou)\s*[A-E]\b|\b(?:alternativas?|letras?|op[çc][õoãa]o(?:es)?|itens?)\s+["“(]?[A-Ea-e]\b/;
const FIXA = /\b(todas|nenhuma|ambas)\b.*\b(anteriores|alternativas|acima|op[çc][õo]es|corretas?|incorretas?|est[ãa]o)\b|\btodas\s+as\s+afirma|\bn\.?\s*d\.?\s*a\b/i;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function sorteador(semente: number) {
  let x = semente || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1_000_000) / 1_000_000; };
}

export function ordemAlternativas<T extends AltBase>(semente: string, alts: T[], ligado = true): AltExibida<T>[] {
  const original = alts.map((a) => ({ ...a, rotulo: a.letra }));
  if (!ligado || alts.length < 3 || alts.some((a) => CITA_LETRA.test(a.texto ?? ""))) return original;
  const fixos = alts.map((a) => FIXA.test(a.texto ?? ""));
  const moveis = alts.map((_, i) => i).filter((i) => !fixos[i]);
  const embaralhados = [...moveis];
  const rnd = sorteador(hash(semente));
  for (let i = embaralhados.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [embaralhados[i], embaralhados[j]] = [embaralhados[j], embaralhados[i]];
  }
  const posicoes = alts.map((_, i) => i);
  moveis.forEach((pos, k) => { posicoes[pos] = embaralhados[k]; });
  const letras = alts.map((a) => a.letra);
  return posicoes.map((orig, pos) => ({ ...alts[orig], rotulo: letras[pos] }));
}

/** letra original → letra mostrada */
export function mapaRotulos(alts: { letra: string; rotulo: string }[]) {
  return Object.fromEntries(alts.map((a) => [a.letra, a.rotulo])) as Record<string, string>;
}

/** Troca, num texto (explicação, resposta da equipe), "alternativa X"/"letra X" pela letra que o aluno está vendo. */
export function trocarLetras(texto: string, mapa: Record<string, string> | null | undefined) {
  if (!mapa || !texto) return texto;
  // a letra precisa ser MAIÚSCULA (evita trocar "alternativa a seguir")
  return texto.replace(/\b([Aa]lternativas?|[Ll]etras?|[Oo]p[çc][ãa]o|[Rr]esposta|[Gg]abarito)(\s*(?:correta)?\s*:?\s*(?:é\s+)?(?:a\s+)?["“(]?)([A-E])\b/g,
    (m, palavra: string, meio: string, l: string) => `${palavra}${meio}${mapa[l] ?? l}`);
}

/** true quando a questão nunca é embaralhada (alguma alternativa cita outras por letra). */
export function questaoFixa(alts: AltBase[]) {
  return alts.length < 3 || alts.some((a) => CITA_LETRA.test(a.texto ?? ""));
}

/**
 * Explicação que cita alternativa por letra ou posição ("alternativa B", "(C)", "a primeira opção").
 * Com as alternativas embaralhadas, essas referências podem confundir o aluno.
 * EXPLICACAO_CITA_LETRA_PG é a mesma regra no formato de regex do Postgres (filtro "match" da lista).
 */
const L = "[A-E]";
export const EXPLICACAO_CITA_LETRA = new RegExp([
  `(?:[Aa]lternativas?|[Ll]etras?|[Oo]p[çc](?:ão|ões|ao|oes)|[Ii]tens?|[Gg]abarito|[Rr]esposta)[^.;]{0,20}(?<![\\p{L}\\d])${L}(?![\\p{L}\\d])`,
  `\\(${L}\\)`,
  `(?<![\\p{L}\\d])${L}\\)`,
  `(?<![\\p{L}\\d])[BCD](?![\\p{L}\\d])`,
  `(?<![\\p{L}\\d])${L} (?:e|ou) ${L}(?![\\p{L}\\d])`,
  `(?:[Pp]rimeira|[Ss]egunda|[Tt]erceira|[Qq]uarta|[Qq]uinta|[ÚúUu]ltima|[Pp]enúltima) (?:alternativa|opção|opcao|resposta)`,
].join("|"), "u");

export const EXPLICACAO_CITA_LETRA_PG = [
  `([Aa]lternativas?|[Ll]etras?|[Oo]p[çc](ão|ões|ao|oes)|[Ii]tens?|[Gg]abarito|[Rr]esposta)[^.;]{0,20}\\m${L}\\M`,
  `\\(${L}\\)`,
  `\\m${L}\\)`,
  `\\m[BCD]\\M`,
  `\\m${L} (e|ou) ${L}\\M`,
  `([Pp]rimeira|[Ss]egunda|[Tt]erceira|[Qq]uarta|[Qq]uinta|[ÚúUu]ltima|[Pp]enúltima) (alternativa|opção|opcao|resposta)`,
].join("|");

export const citaLetra = (texto: string | null | undefined) => !!texto && EXPLICACAO_CITA_LETRA.test(texto);
