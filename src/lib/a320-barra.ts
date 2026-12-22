import type { ModuloA320 } from "@/lib/a320";

const seguro = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Trecho colocado nas páginas das aulas quando o site as entrega: barra "Voltar ao curso",
 * botão do próximo módulo e o registro do progresso (aula ouvida, quiz e simulado).
 * As páginas em si não conhecem o site; tudo é lido da tela.
 */
export function barraA320(html: string, modulo: number | null, visiveis: ModuloA320[]) {
  const seguinte = modulo === null ? undefined : visiveis.find((m) => m.n > modulo);
  const prox = modulo === null ? null : seguinte ? { href: `/a320/aula/${seguinte.n}/abrir`, texto: `Próximo: ${seguro(seguinte.titulo)}` } : { href: "/a320/aula/simulado/abrir", texto: "Fazer o simulado final" };
  const barra = `<style>
.ccb{background:#1a2030;color:#fff;font:600 15px/1.2 Archivo,system-ui,sans-serif}.ccb div{max-width:1180px;margin:auto;padding:6px max(0px,env(safe-area-inset-left));display:flex;justify-content:space-between;gap:8px}
.ccb{padding:0 max(5vw,16px)}.ccb a,.ccf a{color:inherit;min-height:44px;display:inline-flex;align-items:center;text-decoration:none}.ccb a:hover{text-decoration:underline}
.ccf{padding:28px max(5vw,16px) 12px;font:600 16px/1.2 Archivo,system-ui,sans-serif}.ccf div{max-width:1180px;margin:auto}.ccf a{background:#d10030;color:#fff;border-radius:8px;padding:10px 18px}
.cca{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#12733f;color:#fff;border-radius:8px;padding:12px 18px;font:600 15px/1.2 Archivo,system-ui,sans-serif;z-index:9;width:max-content;max-width:92vw}
</style><nav class="ccb" aria-label="Curso"><div><a href="/a320">← Voltar ao curso</a></div></nav>`;
  const script = `<script>(()=>{
const M=${modulo ?? 0},ja=new Set();
const avisa=t=>{const d=document.createElement('div');d.className='cca';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2600)};
const grava=(item,acertos,total,texto)=>{const k=item+':'+(acertos??'');if(ja.has(k))return;ja.add(k);
fetch('/a320/progresso',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item,acertos,total}),keepalive:true}).then(r=>{if(r.ok)avisa(texto);else ja.delete(k)}).catch(()=>ja.delete(k))};
if(M){const au=document.getElementById('au');
const aula=()=>[...document.querySelectorAll('#aulas button')].findIndex(b=>b.getAttribute('aria-pressed')==='true')+1;
if(au)au.addEventListener('timeupdate',()=>{const n=aula();if(n>0&&n<6&&au.duration>5&&au.currentTime/au.duration>.92)grava('aula-'+M+'-'+n,null,null,'Aula '+n+' concluída')});
const pedida=+new URLSearchParams(location.search).get('aula');if(pedida>1&&pedida<6)document.querySelectorAll('#aulas button')[pedida-1]?.click();
const res=document.getElementById('res');
if(res)new MutationObserver(()=>{const s=res.querySelector('strong');const m=s&&s.textContent.match(/^(\\d+)\\/10$/);if(m)grava('quiz-'+M,+m[1],10,'Quiz salvo: '+m[1]+' de 10')}).observe(res,{childList:true,subtree:true});
}else{const q=document.getElementById('q');
if(q)new MutationObserver(()=>{const s=q.querySelector('.nota');const m=s&&s.textContent.match(/^(\\d+)\\/40$/);if(m){grava('simulado',+m[1],40,'Resultado salvo')}else if(!s)ja.clear()}).observe(q,{childList:true});}
})()</script>`;
  const depois = prox ? `<nav class="ccf" aria-label="Continuar"><div><a href="${prox.href}">${prox.texto} →</a></div></nav>` : "";
  let r = html.replace(/<body([^>]*)>/, (_m, a) => `<body${a}>${barra}`);
  if (depois) r = r.replace(/<footer/, () => `${depois}<footer`);
  const fim = r.lastIndexOf("</body>");
  return fim < 0 ? r + script : r.slice(0, fim) + script + r.slice(fim);
}
