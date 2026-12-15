/**
 * Narração dos vídeos explicativos (ElevenLabs), com o mesmo narrador das aulas do Head Hunter.
 *
 *   su - cabincrew -c "bash ~/htdocs/cabincrew.com.br/deploy/gerar-audios.sh --video portas-automatico"
 *
 * Lê videos/narracoes/<nome>.txt (uma frase por linha), gera cada frase e junta tudo num MP3
 * com 1,2 s de silêncio entre as frases (assim o vídeo é sincronizado frase a frase).
 * Salva em ~/midia/audios/videos/<nome>.mp3 → https://cabincrew.com.br/midia/audios/videos/<nome>.mp3
 * A chave é pedida pelo gerar-audios.sh, sem aparecer na tela, e não fica salva.
 */
import { readFile, mkdir, rename, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const API = process.env.ELEVEN_API_BASE || "https://api.elevenlabs.io";
const CHAVE = process.env.ELEVENLABS_API_KEY || "";
const MODELO = process.env.ELEVEN_MODEL || "eleven_v4";
const ARQ_VOZ = path.join(os.homedir(), ".cabincrew-voz-aulas.json");
const PASTA = path.join(process.env.MIDIA_DIR || path.join(os.homedir(), "midia"), "audios", "videos");
const RAIZ = process.cwd(); // o gerar-audios.sh entra na pasta do site antes

const nome = process.argv[process.argv.indexOf("--video") + 1] ?? "";
if (!/^[a-z0-9-]+$/.test(nome)) { console.error("Informe o vídeo: --video portas-automatico"); process.exit(1); }

async function api(caminho: string, init?: RequestInit) {
  const r = await fetch(API + caminho, { ...init, headers: { "xi-api-key": CHAVE, "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!r.ok) throw new Error(`ElevenLabs respondeu ${r.status}: ${(await r.text().catch(() => "")).slice(0, 300)}`);
  return r;
}

async function voz(): Promise<string> {
  try {
    const s = JSON.parse(await readFile(ARQ_VOZ, "utf8")) as { voz?: string; nome?: string };
    if (s.voz) { console.log(`Narrador: ${s.nome ?? s.voz} (o mesmo das aulas do Head Hunter)`); return s.voz; }
  } catch { /* ainda não escolhido */ }
  const vozes = ((await (await api("/v1/voices")).json()) as { voices: { voice_id: string; name: string }[] }).voices;
  vozes.forEach((v, i) => console.log(`  ${String(i + 1).padStart(2)}. ${v.name}`));
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const r = await new Promise<string>((ok) => rl.question("Número do narrador: ", ok)); rl.close();
  const v = vozes[Number(r) - 1]; if (!v) throw new Error("número inválido");
  await writeFile(ARQ_VOZ, JSON.stringify({ voz: v.voice_id, nome: v.name }, null, 2));
  return v.voice_id;
}

async function main() {
  const texto = await readFile(path.join(RAIZ, "videos", "narracoes", `${nome}.txt`), "utf8");
  const frases = texto.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  const silencio = await readFile(path.join(RAIZ, "videos", "narracoes", "silencio.mp3"));
  const v = await voz();
  const partes: Buffer[] = [];
  for (const [i, f] of frases.entries()) {
    process.stdout.write(`  ${i + 1}/${frases.length} ${f.slice(0, 60)}… `);
    const r = await api(`/v1/text-to-speech/${encodeURIComponent(v)}?output_format=mp3_44100_128`, {
      method: "POST", body: JSON.stringify({ text: f, model_id: MODELO, language_code: "pt" }),
    });
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length < 2000) throw new Error("o áudio veio vazio");
    if (i > 0) partes.push(silencio);
    partes.push(b);
    console.log("ok");
  }
  await mkdir(PASTA, { recursive: true });
  const destino = path.join(PASTA, `${nome}.mp3`);
  await writeFile(destino + ".tmp", Buffer.concat(partes));
  await rename(destino + ".tmp", destino);
  console.log(`\nPronto! Baixe o áudio aqui e mande para o Claude:\n  https://cabincrew.com.br/midia/audios/videos/${nome}.mp3?v=${Date.now()}\n`);
}

main().catch((e) => { console.error("\nErro:", e instanceof Error ? e.message : e); process.exit(1); });
