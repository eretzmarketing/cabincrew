"""Modelo dos posts de Instagram "Você acertaria?" do Simulado ANAC (Cabin Crew).

Uso:  python3 marketing/posts-anac/gerar.py questoes-lote3.json [números...]
Lê o JSON (lista de {n, slug, bloco, enunciado, alternativas:[{letra, texto}]}) e grava
marketing/posts-anac/saida/<slug>.jpg (1080x1350, JPEG). Precisa do google-chrome e das fontes Inter.
Passo a passo completo (escolher questões, publicar imagens, agendar no Zernio): README.md nesta pasta."""
import html, json, os, subprocess, sys
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
BLOCOS = {"Segurança e Emergência": 1, "Legislação Aeronáutica": 2, "Primeiros Socorros": 3, "Conhecimentos Técnicos": 4}

MODELO = """<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;overflow:hidden}
body{font-family:'Inter',sans-serif;color:#fff;position:relative;
 background:radial-gradient(ellipse 900px 700px at 1120px -60px, rgba(150,25,60,.75), rgba(150,25,60,0) 70%),
            linear-gradient(180deg,#222a3d 0%,#1d2335 55%,#181e2e 100%)}
.pill{position:absolute;left:60px;top:60px;height:58px;padding:0 22px;border-radius:29px;background:#e30b3c;
 font-weight:800;font-size:30px;line-height:58px;letter-spacing:.2px}
h1{position:absolute;left:60px;top:142px;font-weight:800;font-size:80px;letter-spacing:-1px;line-height:1.1}
.sub{position:absolute;left:62px;top:236px;font-weight:600;font-size:34px;color:#c9ceda}
.card{position:absolute;left:60px;right:60px;top:380px;background:#fff;border-radius:34px;padding:42px 38px 38px;
 box-shadow:0 18px 50px rgba(0,0,0,.35);border:2px solid #e9ebf1}
.cat{font-weight:500;font-size:21px;color:#5d6478;margin-bottom:30px}
.enun{font-weight:600;font-size:27.5px;line-height:1.82;color:#232a3d;margin-bottom:34px}
.alt{display:flex;align-items:center;gap:26px;border:3px solid #e3e6ee;border-radius:22px;padding:18px 26px;min-height:104px;margin-top:16px}
.alt:first-of-type{margin-top:0}
.let{flex:0 0 54px;height:54px;border-radius:27px;background:#f2f3f7;color:#232a3d;font-weight:700;font-size:23px;
 display:flex;align-items:center;justify-content:center}
.txt{font-size:27.5px;line-height:1.4;color:#232a3d}
.rod{position:absolute;left:60px;top:1255px;font-weight:600;font-size:31px;color:#d6d9e2}
.rod b{color:#fff}
.logo{position:absolute;right:66px;top:1243px;width:295px}
</style></head><body>
<div class="pill">SIMULADO ANAC · BLOCO {bloco}</div>
<h1>Você acertaria?</h1>
<div class="sub">Responda nos comentários: A, B, C ou D?</div>
<div class="card" id="card">
 <div class="cat">{categoria}</div>
 <div class="enun" id="enun">{enunciado}</div>
 {alts}
</div>
<div class="rod">Treine grátis: <b>cabincrew.com.br</b></div>
<img class="logo" src="file://{logo}">
<script>
// se o cartão passar do espaço, diminui um pouco o texto
const c=document.getElementById('card');
let tam=27.5;
while(c.getBoundingClientRect().bottom>1205 && tam>18){tam-=1;
 document.querySelectorAll('.enun,.txt').forEach(e=>e.style.fontSize=tam+'px');
 document.querySelectorAll('.alt').forEach(e=>{e.style.minHeight=(tam*3.6)+'px'});}
document.title=String(Math.round(c.getBoundingClientRect().bottom));
</script>
</body></html>"""


def render(q, destino):
    alts = "".join(
        f'<div class="alt"><div class="let">{a["letra"]}</div><div class="txt">{html.escape(a["texto"])}</div></div>'
        for a in sorted(q["alternativas"], key=lambda a: a["letra"]))
    pagina = (MODELO.replace("{bloco}", str(BLOCOS[q["bloco"]])).replace("{categoria}", html.escape(q["bloco"]))
              .replace("{enunciado}", html.escape(q["enunciado"])).replace("{alts}", alts)
              .replace("{logo}", os.path.join(AQUI, "..", "..", "public", "img", "logo-branco.png")))
    arq = os.path.join(AQUI, "tmp.html")
    open(arq, "w").write(pagina)
    png = destino.replace(".jpg", ".png")
    subprocess.run(["google-chrome", "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=1", "--window-size=1080,1350", "--virtual-time-budget=2000",
                    f"--screenshot={png}", f"file://{arq}"], check=True, capture_output=True)
    Image.open(png).convert("RGB").save(destino, quality=90, optimize=False)
    os.remove(png)


if __name__ == "__main__":
    if len(sys.argv) < 2: raise SystemExit("Informe o arquivo de questões, ex.: questoes-lote3.json")
    qs = json.load(open(os.path.join(AQUI, sys.argv[1])))
    os.makedirs(os.path.join(AQUI, "saida"), exist_ok=True)
    so = sys.argv[2:]
    for i, q in enumerate(qs, 1):
        if so and str(i) not in so: continue
        render(q, os.path.join(AQUI, "saida", f"{q['slug']}.jpg"))
        print("ok", i, q["slug"], flush=True)
