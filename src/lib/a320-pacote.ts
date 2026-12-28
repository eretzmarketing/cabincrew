/**
 * Conteúdo do curso Familiarização A320 (páginas, narrações e vídeos).
 * NÃO fica no GitHub (o repositório é público): o admin envia um pacote em /admin/a320 e ele é guardado
 * no servidor, em ~/cursos-interativos (fora do código, para a atualização do site não apagar).
 *
 * Formato do pacote: "CCPACOTE1 <bytes do índice>\n" + índice JSON { versao, arquivos: [{ nome, tamanho, sha256 }] } + arquivos em sequência.
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

export const PASTA_CURSOS = process.env.CURSOS_DIR || path.join(os.homedir(), "cursos-interativos");
export const LIMITE_PACOTE = 400 * 1024 * 1024;
const ATUAL = path.join(PASTA_CURSOS, "a320.json");
const NOME = /^(?:(?:modulo-(?:10|[1-9])|simulado)\/(?:index\.html|audio\/[a-z0-9-]+\.mp3|video\/[a-z0-9-]+\.(?:mp4|jpg)|fonte\.woff2))$/;
const OBRIGATORIOS = [...Array.from({ length: 10 }, (_, i) => `modulo-${i + 1}/index.html`), "simulado/index.html"];

export type PacoteA320 = { pasta: string; versao: string; arquivos: number; tamanho: number; instalado_em: string };

export async function pacoteAtual(): Promise<PacoteA320 | null> {
  try {
    return JSON.parse(await readFile(ATUAL, "utf8")) as PacoteA320;
  } catch {
    return null;
  }
}

/** Caminho no servidor de um arquivo do curso (só nomes previstos), ou null. */
export async function arquivoA320(nome: string) {
  if (!NOME.test(nome)) return null;
  const p = await pacoteAtual();
  if (!p || !/^a320-[a-f0-9]{12}$/.test(p.pasta)) return null;
  const alvo = path.join(PASTA_CURSOS, p.pasta, nome);
  try {
    const s = await stat(alvo);
    return s.isFile() ? { caminho: alvo, tamanho: s.size } : null;
  } catch {
    return null;
  }
}

export const caminhoEnvio = (id: string) => path.join(PASTA_CURSOS, `.envio-${id}`);

/** Confere e instala um pacote recebido. A versão anterior só sai do ar quando a nova está completa. */
export async function instalarPacote(envio: string): Promise<{ ok?: PacoteA320; erro?: string }> {
  const invalido = { erro: "Este arquivo não é o pacote do curso A320. Envie o arquivo curso-a320.dat." };
  const { size } = await stat(envio);
  const f = await open(envio, "r");
  let inicio = 0;
  let indice: { curso?: string; versao: string; arquivos: { nome: string; tamanho: number; sha256: string }[] };
  try {
    const topo = Buffer.alloc(64);
    await f.read(topo, 0, 64, 0);
    const m = topo.toString("latin1").match(/^CCPACOTE1 (\d{1,7})\n/);
    if (!m) return invalido;
    const n = Number(m[1]);
    if (m[0].length + n > size) return invalido;
    const json = Buffer.alloc(n);
    await f.read(json, 0, n, m[0].length);
    indice = JSON.parse(json.toString("utf8"));
    inicio = m[0].length + n;
  } catch {
    return invalido;
  } finally {
    await f.close();
  }
  // o pacote do A320 não traz o nome do curso; os outros trazem
  if (indice.curso && indice.curso !== "a320") return invalido;
  const lista = Array.isArray(indice.arquivos) ? indice.arquivos : [];
  if (lista.length > 300 || lista.some((a) => typeof a?.nome !== "string" || !NOME.test(a.nome) || !Number.isSafeInteger(a.tamanho) || a.tamanho < 1)) return invalido;
  const nomes = new Set(lista.map((a) => a.nome));
  if (nomes.size !== lista.length || OBRIGATORIOS.some((o) => !nomes.has(o))) return { erro: "O pacote está incompleto: faltam módulos." };
  if (inicio + lista.reduce((s, a) => s + a.tamanho, 0) !== size) return { erro: "O pacote chegou incompleto. Envie de novo." };

  const pasta = `a320-${createHash("sha256").update(JSON.stringify(indice)).update(String(Date.now())).digest("hex").slice(0, 12)}`;
  const destino = path.join(PASTA_CURSOS, pasta);
  try {
    for (const a of lista) {
      const alvo = path.join(destino, a.nome);
      await mkdir(path.dirname(alvo), { recursive: true });
      const h = createHash("sha256");
      const confere = new Transform({ transform(c, _e, cb) { h.update(c); cb(null, c); } });
      await pipeline(createReadStream(envio, { start: inicio, end: inicio + a.tamanho - 1 }), confere, createWriteStream(alvo));
      if (h.digest("hex") !== a.sha256) throw new Error("sha");
      inicio += a.tamanho;
    }
  } catch {
    await rm(destino, { recursive: true, force: true });
    return { erro: "O pacote chegou com defeito ou faltou espaço no servidor. Envie de novo." };
  }
  const ok: PacoteA320 = { pasta, versao: String(indice.versao ?? "").slice(0, 40), arquivos: lista.length, tamanho: size, instalado_em: new Date().toISOString() };
  await writeFile(`${ATUAL}.novo`, JSON.stringify(ok));
  await rename(`${ATUAL}.novo`, ATUAL);
  // apaga versões antigas e envios interrompidos
  for (const n of await readdir(PASTA_CURSOS)) {
    if ((/^a320-[a-f0-9]{12}$/.test(n) && n !== pasta) || /^\.envio-[a-f0-9]{16}$/.test(n)) await rm(path.join(PASTA_CURSOS, n), { recursive: true, force: true });
  }
  return { ok };
}
