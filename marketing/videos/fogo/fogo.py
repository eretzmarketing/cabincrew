"""Cabin Crew: "Os 4 jeitos de apagar o fogo" (9:16, 30 fps).
Reaproveita a moldura, as legendas e os utilitários do vídeo das portas (../video-portas/video.py).

  python3 video.py quadros 3 10 ...   -> PNGs em quadros/
  python3 video.py render             -> cenas/*.mp4 e final.mp4
  python3 video.py voz narracao.mp3   -> final-com-voz.mp4 (narração começa em 0,3 s)
"""
import math, os, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
import importlib.util  # noqa: E402
_spec = importlib.util.spec_from_file_location("base_portas", os.path.join(AQUI, "..", "portas", "video.py"))
base = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(base)
W, H, FPS, NAVY, NAVY2, VERM, BRANCO, CINZA, CINZA2, VERDE, AMARELO, cairo = (base.W, base.H, base.FPS, base.NAVY, base.NAVY2, base.VERM,
    base.BRANCO, base.CINZA, base.CINZA2, base.VERDE, base.AMARELO, base.cairo)
clamp, ease, ease_out, janela, lerp, cor, rrect, fonte, texto_c, etiqueta = (base.clamp, base.ease, base.ease_out, base.janela, base.lerp,
    base.cor, base.rrect, base.fonte, base.texto_c, base.etiqueta)

AZUL = (0.2, 0.52, 0.9)
LARANJA = (0.98, 0.5, 0.12)

# ---------------------------------------------------------------- roteiro (tempos da fala: início, fim)
TEXTOS = [
    ("O fogo só existe quando quatro elementos estão juntos.", {"quatro", "elementos"}),
    ("Combustível, comburente, que é o oxigênio, calor e a reação em cadeia.", {"Combustível,", "comburente,", "oxigênio,", "calor", "reação", "cadeia."}),
    ("Para apagar o fogo, basta tirar um deles. São quatro métodos.", {"tirar", "um", "quatro", "métodos."}),
    ("Resfriamento: tira o calor. É o que faz o extintor de água.", {"Resfriamento:", "calor.", "água."}),
    ("Abafamento: tira o oxigênio. É o que fazem a espuma e o gás carbônico.", {"Abafamento:", "oxigênio.", "espuma", "carbônico."}),
    ("Isolamento: tira o combustível, afastando o material que ainda não queimou.", {"Isolamento:", "combustível,"}),
    ("Quebra da reação em cadeia: o agente extintor interrompe a reação química do fogo, como o halon e o pó químico.", {"Quebra", "interrompe", "halon", "pó", "químico."}),
    ("Na prova, lembre: água resfria. Espuma e gás carbônico abafam.", {"resfria.", "abafam."}),
    ("Isolamento afasta o combustível, e o halon quebra a reação em cadeia.", {"afasta", "quebra"}),
    ("Treine essas questões nos simulados ANAC da Cabin Crew.", {"simulados", "ANAC"}),
]
CENA_DA_FALA = ["intro", "intro", "regra", "resfriamento", "abafamento", "isolamento", "quebra", "resumo", "resumo", "fim"]
# tempos provisórios (trocados pelos da narração real)
TEMPOS = [(0.35, 4.08), (5.57, 10.81), (12.32, 16.93), (18.38, 22.47), (23.91, 29.11), (30.62, 35.38), (36.82, 44.15), (45.63, 51.22), (52.70, 57.14), (58.65, 62.10)]  # narração real (silencedetect) + 0,3 s
O = 0.3  # a narração começa em 0,3 s


def montar(tempos):
    falas = [(a, b, t, d, CENA_DA_FALA[i]) for i, ((a, b), (t, d)) in enumerate(zip(tempos, TEXTOS))]
    cenas, ini = [], 0.0
    for i in range(len(falas)):
        nome = CENA_DA_FALA[i]
        if i + 1 < len(falas) and CENA_DA_FALA[i + 1] == nome: continue
        fim = (falas[i][1] + falas[i + 1][0]) / 2 if i + 1 < len(falas) else falas[i][1] + 2.4
        cenas.append((nome, ini, fim)); ini = fim
    return falas, cenas


FALAS, CENAS = montar(TEMPOS)

# ---------------------------------------------------------------- tripulantes (Lia e Rafa, imagem com fundo transparente)
_trip = None
def tripulantes(ctx, cx, base_y, altura, a=1.0):
    global _trip
    if a <= 0: return
    if _trip is None: _trip = cairo.ImageSurface.create_from_png(os.path.join(AQUI, "..", "tripulantes.png"))
    k = altura / _trip.get_height()
    ctx.save(); ctx.translate(cx - _trip.get_width() * k / 2, base_y - altura); ctx.scale(k, k)
    ctx.set_source_surface(_trip, 0, 0); ctx.get_source().set_filter(cairo.FILTER_BEST); ctx.paint_with_alpha(a); ctx.restore()
    # sombra no chão
    ctx.save(); ctx.translate(cx, base_y + 6); ctx.scale(_trip.get_width() * k * 0.5, 14); ctx.arc(0, 0, 1, 0, 2 * math.pi)
    ctx.restore(); cor(ctx, NAVY, 0.08 * a); ctx.fill()


# ---------------------------------------------------------------- desenhos
def chama(ctx, cx, base_y, t, tam=1.0, forca=1.0):
    """Chama animada; forca 0 = apagada."""
    if forca <= 0.01: return
    ctx.save(); ctx.translate(cx, base_y); ctx.scale(tam * forca, tam * (0.35 + 0.65 * forca))
    for k, (c, esc) in enumerate(((VERM, 1.0), (LARANJA, 0.74), (AMARELO, 0.46))):
        osc = math.sin(t * 9 + k * 1.7) * 10 + math.sin(t * 5.3 + k) * 6
        w, h = 120 * esc, 300 * esc
        cor(ctx, c)
        ctx.move_to(0, 0)
        ctx.curve_to(-w * 1.1, -h * 0.05, -w * 0.9, -h * 0.55, -w * 0.15 + osc * 0.4, -h * 0.75)
        ctx.curve_to(-w * 0.05, -h * 0.55, w * 0.1 + osc, -h * 0.9, osc * 0.8, -h)
        ctx.curve_to(w * 0.7, -h * 0.6, w * 1.15, -h * 0.25, 0, 0)
        ctx.close_path(); ctx.fill()
    ctx.restore()


def toras(ctx, cx, y, afasta=0.0):
    """Toras de lenha (combustível); afasta>0 leva as de fora para longe."""
    for i, dx in enumerate((-110, 0, 110)):
        desl = 0 if dx == 0 else (dx / abs(dx)) * afasta * 170
        x = cx + dx + desl
        cor(ctx, (0.45, 0.28, 0.16)); rrect(ctx, x - 70, y - 22, 140, 44, 22); ctx.fill()
        cor(ctx, (0.62, 0.42, 0.25)); ctx.arc(x + 58, y, 18, 0, 2 * math.pi); ctx.fill()
        cor(ctx, (0.45, 0.28, 0.16)); ctx.set_line_width(3); ctx.arc(x + 58, y, 9, 0, 2 * math.pi); ctx.stroke()


def elo(ctx, x, y, ang, c=NAVY):
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang)
    cor(ctx, c); ctx.set_line_width(12); rrect(ctx, -46, -24, 92, 48, 24); ctx.stroke()
    ctx.restore()


def corrente(ctx, cx, cy, quebra=0.0):
    """Quatro elos encaixados; quebra>0 separa ao meio."""
    for i in range(4):
        lado = -1 if i < 2 else 1
        x = cx - 120 + i * 80 + lado * quebra * 70
        y = cy + (math.sin(i) * 6) + quebra * (30 if i in (1, 2) else 0)
        elo(ctx, x, y, (0 if i % 2 == 0 else math.pi / 2) + lado * quebra * 0.4, VERM if i in (1, 2) and quebra > 0 else NAVY)


def cartao_elemento(ctx, x, y, titulo, sub, c, a=1.0, riscado=0.0):
    cor(ctx, NAVY, 0.06 * a); rrect(ctx, x - 140, y - 48 + 5, 280, 96, 24); ctx.fill()
    cor(ctx, BRANCO, a); rrect(ctx, x - 140, y - 48, 280, 96, 24); ctx.fill()
    cor(ctx, c, a); rrect(ctx, x - 140, y - 48, 14, 96, 7); ctx.fill()
    fonte(ctx, 26); cor(ctx, NAVY, a); ctx.move_to(x - 108, y - 4); ctx.show_text(titulo)
    fonte(ctx, 20, cairo.FONT_WEIGHT_NORMAL); cor(ctx, NAVY2, a); ctx.move_to(x - 108, y + 26); ctx.show_text(sub)
    if riscado > 0:
        cor(ctx, VERM, a); ctx.set_line_width(7); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(x - 120, y); ctx.line_to(x - 120 + 240 * riscado, y); ctx.stroke()


ELEMENTOS = [("Combustível", "o que queima", (0.45, 0.28, 0.16)), ("Comburente", "o oxigênio (O2)", AZUL),
             ("Calor", "a energia que acende", LARANJA), ("Reação em cadeia", "mantém o fogo vivo", VERM)]
POS4 = [(190, 330), (530, 330), (190, 880), (530, 880)]


def titulo_metodo(ctx, nome, tira, a):
    texto_c(ctx, nome.upper(), W / 2, 200, 44, VERM, a)
    texto_c(ctx, tira, W / 2, 246, 28, NAVY2, a, cairo.FONT_WEIGHT_NORMAL)


def cena(ctx, nome, t, tl):
    if nome == "intro":
        # abertura: os tripulantes apresentam o tema e saem; a chama entra
        entra = ease_out(clamp(tl / 0.7)); sai = janela(tl, 3.9, 4.6)
        tripulantes(ctx, W / 2 - sai * 260, 950 + (1 - entra) * 60, 720 * (1 - 0.25 * sai), entra * (1 - sai))
        if tl > 4.3:
            chama(ctx, W / 2, 720, t, ease_out(clamp((tl - 4.3) / 0.6)))
        for i, (tit, sub, c) in enumerate(ELEMENTOS):
            k = janela(tl, 5.6 + i * 1.25, 6.2 + i * 1.25)
            if k > 0: cartao_elemento(ctx, POS4[i][0], POS4[i][1] + (1 - k) * 20, tit, sub, c, k)
    elif nome == "regra":
        risco = janela(tl, 1.8, 2.6)
        chama(ctx, W / 2, 720, t, 1.0, 1 - janela(tl, 2.6, 3.6))
        for i, (tit, sub, c) in enumerate(ELEMENTOS):
            cartao_elemento(ctx, POS4[i][0], POS4[i][1], tit, sub, c, 1.0, risco if i == 2 else 0)
        k = janela(tl, 3.4, 4.0)
        if k > 0: etiqueta(ctx, "4 MÉTODOS DE EXTINÇÃO", W / 2, 560, VERM, BRANCO, tam=26, a=k)
    elif nome == "resfriamento":
        titulo_metodo(ctx, "Resfriamento", "tira o CALOR", janela(tl, 0, 0.5))
        jato = janela(tl, 1.2, 1.6)
        chama(ctx, W / 2 + 60, 820, t, 1.0, 1 - janela(tl, 2.0, 4.0))
        # extintor de água
        ex, ey = 130, 560
        cor(ctx, VERM); rrect(ctx, ex - 45, ey, 90, 230, 30); ctx.fill()
        cor(ctx, NAVY); rrect(ctx, ex - 20, ey - 40, 40, 44, 10); ctx.fill()
        etiqueta(ctx, "ÁGUA", ex, ey + 120, BRANCO, AZUL, tam=20)
        if jato > 0:
            for i in range(26):
                f = ((t * 1.6 + i / 26) % 1.0)
                x = lerp(ex + 30, W / 2 + 60, f); y = lerp(ey - 30, 760, f) - math.sin(f * math.pi) * 120
                cor(ctx, AZUL, 0.85 * jato); ctx.arc(x, y, 9, 0, 2 * math.pi); ctx.fill()
        cartao_elemento(ctx, W / 2, 1000 - 40, "Calor", "retirado com água", LARANJA, janela(tl, 2.4, 2.9), janela(tl, 3.0, 3.6))
    elif nome == "abafamento":
        titulo_metodo(ctx, "Abafamento", "tira o OXIGÊNIO", janela(tl, 0, 0.5))
        cobre = janela(tl, 1.2, 3.0)
        chama(ctx, W / 2, 800, t, 1.0, 1 - janela(tl, 2.4, 3.6))
        # espuma caindo e cobrindo
        for i in range(18):
            x = W / 2 - 170 + (i % 6) * 68
            y = lerp(380, 700 + (i // 6) * 40, ease_out(clamp(cobre * 1.4 - i * 0.03)))
            cor(ctx, (0.93, 0.95, 0.98)); ctx.arc(x, y, 42, 0, 2 * math.pi); ctx.fill()
            cor(ctx, CINZA, 0.8); ctx.set_line_width(2); ctx.arc(x, y, 42, 0, 2 * math.pi); ctx.stroke()
        etiqueta(ctx, "ESPUMA · CO2", W / 2, 330, AZUL, BRANCO, tam=22, a=janela(tl, 1.0, 1.5))
        cartao_elemento(ctx, W / 2, 960, "Oxigênio", "sem ar, o fogo apaga", AZUL, janela(tl, 2.6, 3.1), janela(tl, 3.2, 3.8))
    elif nome == "isolamento":
        titulo_metodo(ctx, "Isolamento", "tira o COMBUSTÍVEL", janela(tl, 0, 0.5))
        afasta = janela(tl, 1.6, 3.4)
        toras(ctx, W / 2, 820, afasta)
        chama(ctx, W / 2, 800, t, 0.8, 1 - 0.55 * janela(tl, 3.0, 4.2))
        k = janela(tl, 3.4, 3.9)
        if k > 0:
            etiqueta(ctx, "afasta o que ainda não queimou", W / 2, 940, NAVY, BRANCO, tam=22, a=k)
    elif nome == "quebra":
        titulo_metodo(ctx, "Quebra da reação", "em cadeia: interrompe a química do fogo", janela(tl, 0, 0.5))
        q = janela(tl, 3.2, 4.4)
        chama(ctx, W / 2, 900, t, 0.75, 1 - janela(tl, 4.2, 5.4))
        corrente(ctx, W / 2, 470, q)
        etiqueta(ctx, "HALON · PÓ QUÍMICO", W / 2, 600, VERM, BRANCO, tam=22, a=janela(tl, 5.8, 6.3))
    elif nome == "resumo":
        texto_c(ctx, "Na prova, lembre", W / 2, 220, 42, NAVY)
        linhas = [("Resfriamento", "tira o calor", "água", LARANJA), ("Abafamento", "tira o oxigênio", "espuma · CO2", AZUL),
                  ("Isolamento", "tira o combustível", "afastar o material", (0.45, 0.28, 0.16)),
                  ("Quebra da reação", "interrompe a cadeia", "halon · pó químico", VERM)]
        for i, (m, tira, ag, c) in enumerate(linhas):
            t0 = (1.4, 3.6, 7.9, 9.9)[i]; k = janela(tl, t0, t0 + 0.5)
            y = 290 + i * 168 + (1 - k) * 24
            cor(ctx, BRANCO, k); rrect(ctx, 56, y, W - 112, 140, 26); ctx.fill()
            cor(ctx, c, k); rrect(ctx, 56, y, 14, 140, 7); ctx.fill()
            fonte(ctx, 30); cor(ctx, NAVY, k); ctx.move_to(96, y + 52); ctx.show_text(m)
            fonte(ctx, 22, cairo.FONT_WEIGHT_NORMAL); cor(ctx, NAVY2, k); ctx.move_to(96, y + 90); ctx.show_text(tira)
            fonte(ctx, 22); cor(ctx, c, k); ctx.move_to(96, y + 122); ctx.show_text(ag)
    elif nome == "fim":
        entra = ease_out(clamp((tl - 0.2) / 0.8))
        tripulantes(ctx, W / 2, 730 + (1 - entra) * 50, 560, entra)
        k = janela(tl, 1.0, 1.8)
        texto_c(ctx, "Treine os Simulados ANAC", W / 2, 810, 36, NAVY, k)
        texto_c(ctx, "cabincrew.com.br", W / 2, 862, 36, VERM, k)


def quadro(t):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf); ctx.set_antialias(cairo.ANTIALIAS_BEST)
    base.FALAS = FALAS; base.DURACAO = CENAS[-1][2]
    base.moldura(ctx, t)
    for nome, a, b in CENAS:
        if a <= t < b or (nome == CENAS[-1][0] and t >= a):
            ctx.push_group(); cena(ctx, nome, t, t - a); ctx.pop_group_to_source()
            ctx.paint_with_alpha(clamp((t - a) / 0.35) if a > 0 else 1.0)
            break
    base.legenda(ctx, t)
    return surf


def render_cena(a, b, destino):
    tmp = destino.replace(".mp4", ".tmp.mp4")
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", tmp], stdin=subprocess.PIPE)
    for i in range(round((b - a) * FPS)):
        s = quadro(a + i / FPS); s.flush(); p.stdin.write(bytes(s.get_data()))
    p.stdin.close()
    if p.wait() != 0: raise SystemExit("ffmpeg falhou")
    os.replace(tmp, destino)


if __name__ == "__main__":
    modo = sys.argv[1]
    if modo == "quadros":
        os.makedirs(f"{AQUI}/quadros", exist_ok=True)
        for s in sys.argv[2:]: quadro(float(s)).write_to_png(f"{AQUI}/quadros/q{s}.png")
    elif modo == "render":
        os.makedirs(f"{AQUI}/cenas", exist_ok=True); lista = []
        for i, (nome, a, b) in enumerate(CENAS):
            d = f"{AQUI}/cenas/{i:02d}_{nome}.mp4"; render_cena(a, b, d); lista.append(d); print("ok", nome, flush=True)
        open(f"{AQUI}/cenas/lista.txt", "w").write("".join(f"file '{x}'\n" for x in lista))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{AQUI}/cenas/lista.txt", "-c", "copy",
                        "-movflags", "+faststart", f"{AQUI}/final.tmp.mp4"], check=True)
        os.replace(f"{AQUI}/final.tmp.mp4", f"{AQUI}/final.mp4"); print("final ok")
