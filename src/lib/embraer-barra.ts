import type { PerguntaEmbraer, QuizMudado } from "@/lib/embraer-conteudo";
import type { ModuloEmbraer } from "@/lib/embraer";

const seguro = (t: string) => t.replace(/[&<>"'`]/g, (c) => `&#${c.charCodeAt(0)};`);
/** JSON que pode ir dentro de <script>. */
const js = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
const pergunta = (p: PerguntaEmbraer) => ({ q: seguro(p.q), o: p.o.map(seguro), a: p.a, e: seguro(p.e) });

/** Troca no módulo os títulos das aulas e as perguntas do quiz mudados no admin (o resto da página fica como veio). */
export function ajustarModulo(html: string, m: ModuloEmbraer, quiz: QuizMudado) {
  let r = html;
  for (const a of m.aulas) {
    if (a.editada && !a.extra) r = r.replace(new RegExp(`\\{"t":"[^"]*","f":"audio/${m.n}-${a.n}\\.mp3"`), () => `{"t":${js(seguro(a.titulo))},"f":"audio/${m.n}-${a.n}.mp3"`);
  }
  const novas = Object.fromEntries(Object.entries(quiz).map(([k, p]) => [k, pergunta(p)]));
  if (Object.keys(novas).length) r = r.replace("let A=Array(10)", () => `for(const[k,p]of Object.entries(${js(novas)}))if(Q[k])Q[k]=[p.q,p.o,p.a,p.e,Q[k][4]];\nlet A=Array(10)`);
  return r;
}

/** Simulado final: perguntas mudadas, nomes dos módulos e só os módulos visíveis. */
export function ajustarSimulado(html: string, modulos: ModuloEmbraer[], quizzes: Map<number, QuizMudado>) {
  const total = modulos.filter((m) => !m.oculto).length * 4;
  return html
    .replace(/const B=(\[\[.*?\]\]),N=\[[^\]]*\]/, (tudo, b) => {
      try {
        const banco = JSON.parse(b) as [number, string, string[], number, string][];
        const conta = new Map<number, number>();
        const novo = banco.map((x) => {
          const k = conta.get(x[0]) ?? 0;
          conta.set(x[0], k + 1);
          const p = quizzes.get(x[0])?.[String(k)];
          const m = modulos.find((y) => y.n === x[0]);
          const n = m && !m.oculto ? x[0] : 0; // 0 = não entra no sorteio
          if (!p) return [n, ...x.slice(1)];
          const s = pergunta(p);
          return [n, s.q, s.o, s.a, s.e];
        });
        return `const B=${js(novo)},N=${js(modulos.map((m) => seguro(m.titulo)))}`;
      } catch {
        return tudo;
      }
    })
    .replace("Quarenta perguntas sobre tudo o que você viu nos dez módulos.", `${total} perguntas sobre tudo o que você viu no curso.`);
}

/**
 * Trecho colocado nas páginas das aulas quando o site as entrega: barra "Voltar ao curso",
 * botão do próximo módulo e o registro do progresso (aula ouvida, quiz e simulado).
 * As páginas em si não conhecem o site; tudo é lido da tela.
 */
export function barraEmbraer(html: string, modulo: number | null, visiveis: ModuloEmbraer[], trava: { feitas: number[]; livre: boolean; embed?: boolean } = { feitas: [], livre: true }) {
  const seguinte = modulo === null ? undefined : visiveis.find((m) => m.n > modulo);
  const atual = visiveis.find((m) => m.n === modulo);
  const ocultas = atual?.aulas.filter((a) => a.oculta && !a.extra).map((a) => a.n) ?? [];
  const extras = atual?.aulas.filter((a) => a.extra && !a.oculta) ?? [];
  const totalSimulado = visiveis.length * 4;
  const prox = modulo === null ? null : seguinte ? { href: `/embraer/aula/${seguinte.n}/abrir`, texto: `Próximo: ${seguro(seguinte.titulo)}` } : { href: "/embraer/aula/simulado/abrir", texto: "Fazer o simulado final" };
  const barra = `<style>
.ccb{background:#1a2030;color:#fff;font:600 15px/1.2 Archivo,system-ui,sans-serif}.ccb div{max-width:1180px;margin:auto;padding:6px max(0px,env(safe-area-inset-left));display:flex;justify-content:space-between;gap:8px}
.ccb{padding:0 max(5vw,16px)}.ccb a,.ccf a{color:inherit;min-height:44px;display:inline-flex;align-items:center;text-decoration:none}.ccb a:hover{text-decoration:underline}
.ccf{padding:28px max(5vw,16px) 12px;font:600 16px/1.2 Archivo,system-ui,sans-serif}.ccf div{max-width:1180px;margin:auto}.ccf a{background:#d10030;color:#fff;border-radius:8px;padding:10px 18px}
.cce{margin:0 0 6px}.ccf a.ccx{background:none;color:inherit;border:1px solid currentColor;margin:0 8px 12px 0}.ccf .ccx+a:not(.ccx){display:flex;width:max-content;max-width:100%;box-sizing:border-box}
[data-cc-trava]{opacity:.4!important;filter:grayscale(1);cursor:not-allowed!important}.cca.err{background:#a30026}
.cca{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#12733f;color:#fff;border-radius:8px;padding:12px 18px;font:600 15px/1.2 Archivo,system-ui,sans-serif;z-index:9;width:max-content;max-width:92vw}
${ocultas.map((n) => `#aulas button:nth-of-type(${n}){display:none!important}`).join("")}</style><nav class="ccb" aria-label="Curso"><div><a href="/embraer">← Voltar ao curso</a></div></nav>`;
  const script = `<script>(()=>{
const M=${modulo ?? 0},ja=new Set(),EMB=${trava.embed ? "true" : "false"}&&parent!==window;
if(EMB)document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&a.origin===location.origin&&!a.pathname.startsWith('/embraer/aula/')&&a.target!=='_blank'){e.preventDefault();top.location.href=a.href}});
const avisa=(t,e)=>{document.querySelectorAll('.cca.err').forEach(x=>x.remove());const d=document.createElement('div');d.className=e?'cca err':'cca';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2600)};
const grava=(item,acertos,total,texto)=>{const k=item+':'+(acertos??'');if(ja.has(k))return;ja.add(k);
fetch('/embraer/progresso',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item,acertos,total}),keepalive:true}).then(r=>{if(r.ok){avisa(texto);if(EMB)parent.postMessage({cc:'feita',item},location.origin)}else ja.delete(k)}).catch(()=>ja.delete(k))};
if(M){const au=document.getElementById('au');
const aula=()=>[...document.querySelectorAll('#aulas button')].findIndex(b=>b.getAttribute('aria-pressed')==='true')+1;
const F=new Set(${js(trava.feitas)}),LIVRE=${trava.livre ? "true" : "false"};
let maxT=0;
const fimAula=()=>{const n=aula();if(n>0&&n<6&&!F.has(n)){F.add(n);pinta();if(EMB)parent.postMessage({cc:'feita',item:'aula-'+M+'-'+n},location.origin)}if(n>0&&n<6)grava('aula-'+M+'-'+n,null,null,'Aula '+n+' concluída')};
if(au){au.addEventListener('timeupdate',()=>{if(!au.seeking)maxT=Math.max(maxT,au.currentTime);if(au.duration>5&&au.currentTime/au.duration>.92)fimAula()});
au.addEventListener('ended',fimAula);
au.addEventListener('emptied',()=>{maxT=0});au.addEventListener('loadstart',()=>{maxT=0});
au.addEventListener('seeking',()=>{if(au.currentTime>maxT+1.5){au.currentTime=maxT;avisa('Não é possível adiantar o áudio. Para voltar, pode arrastar para trás.',1)}});}
const OC=${js(ocultas)},bs=[...document.querySelectorAll('#aulas button')];
if(OC.includes(1)){const k=[2,3,4,5].find(n=>!OC.includes(n));if(k)bs[k-1]?.click()}
const pedida=+new URLSearchParams(location.search).get('aula');
const VIS=bs.map((_,i)=>i+1).filter(n=>!OC.includes(n));
const liberada=n=>LIVRE||!VIS.includes(n)||n===VIS[0]||F.has(VIS[VIS.indexOf(n)-1]);
const trava=(el,on,t)=>{el.toggleAttribute('data-cc-trava',on);el.setAttribute('aria-disabled',on?'true':'false');if(on)el.title=t;else el.removeAttribute('title')};
function pinta(){if(LIVRE)return;const MSG='Ouça a aula anterior até o fim para liberar';
bs.forEach((b,i)=>{if(!OC.includes(i+1))trava(b,!liberada(i+1),MSG)});
const px=document.querySelector('.ccf a:not(.ccx)');if(px)trava(px,!VIS.every(n=>F.has(n)),'Ouça todas as aulas deste módulo até o fim para seguir');
const n=aula(),ok=F.has(n);
document.querySelectorAll('button,a').forEach(el=>{if(el.closest('.ccb,.ccf,#aulas'))return;if(/pr[óo]xim|seguinte|avan[çc]ar/i.test(el.textContent||''))trava(el,!ok,'Ouça esta aula até o fim para seguir')})}
if(pedida>1&&pedida<6&&!OC.includes(pedida)&&liberada(pedida))bs[pedida-1]?.click();
if(EMB)addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return;const d=e.data||{};if(d.cc==='ir'&&d.n>0&&d.n<6&&!OC.includes(d.n)){if(liberada(d.n)){bs[d.n-1]?.click();scrollTo({top:0,behavior:'smooth'})}else avisa('Ouça a aula anterior até o fim para liberar',1)}if(d.cc==='quiz'){const q=document.getElementById('res');(q?.closest('section')||q)?.scrollIntoView({behavior:'smooth',block:'start'})}});
let ultAula=0;if(EMB)setInterval(()=>{const n=aula();if(n>0&&n!==ultAula){ultAula=n;parent.postMessage({cc:'aula',n},location.origin)}},500);
pinta();if(!LIVRE)setInterval(pinta,800);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cc-trava]');if(el){e.preventDefault();e.stopImmediatePropagation();avisa(el.title||'Ouça o áudio da aula até o fim para seguir',1)}},true);
const res=document.getElementById('res');
if(res)new MutationObserver(()=>{const s=res.querySelector('strong');const m=s&&s.textContent.match(/^(\\d+)\\/10$/);if(m)grava('quiz-'+M,+m[1],10,'Quiz salvo: '+m[1]+' de 10')}).observe(res,{childList:true,subtree:true});
}else{const q=document.getElementById('q');
if(q)new MutationObserver(()=>{const s=q.querySelector('.nota');const m=s&&s.textContent.match(/^(\\d+)\\/${totalSimulado}$/);if(m){grava('simulado',+m[1],${totalSimulado},'Resultado salvo')}else if(!s)ja.clear()}).observe(q,{childList:true});}
})()</script>`;
  const depois = prox ? `<nav class="ccf" aria-label="Continuar"><div>${extras.length ? `<p class="cce">Mais aulas deste módulo</p>${extras.map((a) => `<a class="ccx" href="/embraer/extra/${modulo}.${a.n}">${seguro(a.titulo)}</a>`).join("")}` : ""}<a href="${prox.href}">${prox.texto} →</a></div></nav>` : "";
  // dentro da tela padrão do curso (iframe), a barra e o "Próximo" ficam na própria tela; aqui só o estilo
  const topo = trava.embed ? barra.replace(/<nav class="ccb"[\s\S]*$/, "") : barra;
  let r = html.replace(/<body([^>]*)>/, (_m, a) => `<body${a}>${topo}`);
  if (depois && !trava.embed) r = r.replace(/<footer/, () => `${depois}<footer`);
  const fim = r.lastIndexOf("</body>");
  return fim < 0 ? r + script : r.slice(0, fim) + script + r.slice(fim);
}
