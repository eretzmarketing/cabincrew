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
TEMPOS = [(0.38, 4.08), (4.94, 10.18), (11.04, 15.65), (16.51, 20.6), (21.46, 26.66), (27.52, 32.28), (33.14, 40.47), (41.33, 46.92), (47.78, 52.22), (53.08, 56.53)]  # narração com pausas de 0,7 s (narracao-curta.wav)
O = 0.3  # a narração começa em 0,3 s


def montar(tempos):
    falas = [(a, b, t, d, CENA_DA_FALA[i]) for i, ((a, b), (t, d)) in enumerate(zip(tempos, TEXTOS))]
    cenas, ini = [], 0.0
    for i in range(len(falas)):
        nome = CENA_DA_FALA[i]
        if i + 1 < len(falas) and CENA_DA_FALA[i + 1] == nome: continue
        fim = (falas[i][1] + falas[i + 1][0]) / 2 if i + 1 < len(falas) else min(59.0, falas[i][1] + 2.0)
        cenas.append((nome, ini, fim)); ini = fim
    return falas, cenas


FALAS, CENAS = montar(TEMPOS)

# ---------------------------------------------------------------- tripulantes (Lia e Rafa, imagens com fundo transparente)
_img = {}
def _foto(nome):
    if nome not in _img: _img[nome] = cairo.ImageSurface.create_from_png(os.path.join(AQUI, "..", "tripulantes", nome + ".png"))
    return _img[nome]


def pessoa(ctx, nome, cx, base_y, altura, a=1.0, t=0.0, fase=0.0, pulso=0.0):
    """Desenha um tripulante com respiração leve; pulso (0-1) dá um pulinho de ênfase."""
    if a <= 0.01: return
    im = _foto(nome)
    k = altura / im.get_height() * (1 + 0.035 * pulso)
    dy = math.sin(t * 2.1 + fase) * 3 - 14 * pulso
    w = im.get_width() * k
    ctx.save(); ctx.translate(cx, base_y + 6); ctx.scale(w * 0.55, 10); ctx.arc(0, 0, 1, 0, 2 * math.pi); ctx.restore()
    cor(ctx, NAVY, 0.09 * a); ctx.fill()
    ctx.save(); ctx.translate(cx, base_y + dy); ctx.rotate(math.sin(t * 1.3 + fase) * 0.012)
    ctx.translate(-w / 2, -im.get_height() * k); ctx.scale(k, k)
    ctx.set_source_surface(im, 0, 0); ctx.get_source().set_filter(cairo.FILTER_BEST); ctx.paint_with_alpha(a); ctx.restore()


def bico_extintor(cx, base_y, altura):
    """Ponto da válvula do extintor da Lia (para o jato sair dali)."""
    im = _foto("lia-extintor"); k = altura / im.get_height()
    return cx - im.get_width() * k / 2 + 190 * k, base_y - altura + 272 * k


def t_palavra(i, palavra):
    """Instante (no vídeo) em que a palavra da fala i acende na legenda."""
    ini, fim, txt = FALAS[i][0], FALAS[i][1], FALAS[i][2]
    ps = txt.split(); pesos = [len(x) + 2 for x in ps]; tot = sum(pesos); acc = 0
    for x, w in zip(ps, pesos):
        if x.strip("“”.,:?").lower().startswith(palavra.lower()): return ini + (fim - ini) * 0.92 * acc / tot
        acc += w
    return ini


def pulso(t, momentos):
    v = 0.0
    for m in momentos:
        d = t - m
        if 0 <= d < 0.5: v = max(v, math.sin(d / 0.5 * math.pi))
    return v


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


POS4 = [(190, 330), (530, 330), (190, 460), (530, 460)]
ALT = 430; BASE = 1000; XL, XR = 125, 595   # tripulantes nos cantos, acima da legenda


def dupla(ctx, t, lia="lia-tablet", a_lia=1.0, a_rafa=1.0, p_lia=(), p_rafa=(), xl=XL, xr=XR, alt=ALT):
    pessoa(ctx, lia, xl, BASE, alt, a_lia, t, 0.0, pulso(t, p_lia))
    pessoa(ctx, "rafa", xr, BASE, alt * 1.04, a_rafa, t, 1.7, pulso(t, p_rafa))


def cena(ctx, nome, t, tl):
    F = lambda i: FALAS[i][0]
    if nome == "intro":
        # 1ª fala: os dois em destaque no centro; depois vão para os cantos e a chama entra
        e = ease_out(clamp(tl / 0.7)); m = janela(t, FALAS[0][1] - 0.1, FALAS[0][1] + 0.7)
        y0 = 960 + (1 - e) * 60
        pessoa(ctx, "lia-tablet", lerp(250, XL, m), lerp(y0, BASE, m), lerp(640, ALT, m), e, t, 0.0, pulso(t, [t_palavra(0, "quatro")]))
        pessoa(ctx, "rafa", lerp(470, XR, m), lerp(y0, BASE, m), lerp(665, ALT * 1.04, m), e, t, 1.7, pulso(t, [t_palavra(0, "existe")]))
        if m > 0.3: chama(ctx, W / 2, 900, t, 0.8 * ease_out(clamp((m - 0.3) / 0.7)))
        for i, (tit, sub, c) in enumerate(ELEMENTOS):
            t0 = t_palavra(1, ["Combustível", "comburente", "calor", "reação"][i])
            k = janela(t, t0 - 0.2, t0 + 0.3)
            if k > 0: cartao_elemento(ctx, POS4[i][0], POS4[i][1] + (1 - k) * 20, tit, sub, c, k)
    elif nome == "regra":
        tr = t_palavra(2, "tirar"); tq = t_palavra(2, "quatro")
        risco = janela(t, tr, tr + 0.6)
        for i, (tit, sub, c) in enumerate(ELEMENTOS):
            cartao_elemento(ctx, POS4[i][0], POS4[i][1], tit, sub, c, 1.0, risco if i == 2 else 0)
        dupla(ctx, t, p_lia=[tr], p_rafa=[tq])
        chama(ctx, W / 2, 900, t, 0.8, 1 - janela(t, tr + 0.6, tr + 1.6))
        k = janela(t, tq - 0.2, tq + 0.3)
        if k > 0: etiqueta(ctx, "4 MÉTODOS DE EXTINÇÃO", W / 2, 640, VERM, BRANCO, tam=22, a=k)
    elif nome == "resfriamento":
        titulo_metodo(ctx, "Resfriamento", "tira o CALOR", janela(tl, 0, 0.5))
        troca = janela(tl, 0, 0.5)   # Lia troca o tablet pelo extintor; Rafa dá espaço
        pessoa(ctx, "lia-tablet", XL, BASE, ALT, 1 - troca, t)
        xl = lerp(XL, 150, troca); alt = lerp(ALT, 470, troca)
        pessoa(ctx, "lia-extintor", xl, BASE, alt, troca, t, 0.0, pulso(t, [F(3) + 0.1]))
        pessoa(ctx, "rafa", XR + troca * 260, BASE, ALT * 1.04, 1 - troca, t, 1.7)
        tc = t_palavra(3, "calor")
        jato = janela(t, tc - 0.4, tc)
        chama(ctx, 500, 900, t, 0.85, 1 - janela(t, tc + 0.2, tc + 2.2))
        if jato > 0:
            bx, by = bico_extintor(xl, BASE, alt)
            for i in range(26):
                f = ((t * 1.6 + i / 26) % 1.0)
                x = lerp(bx, 500, f); y = lerp(by, 840, f) - math.sin(f * math.pi) * 110
                cor(ctx, AZUL, 0.85 * jato); ctx.arc(x, y, 8, 0, 2 * math.pi); ctx.fill()
        cartao_elemento(ctx, W / 2, 360, "Calor", "retirado com água", LARANJA, janela(t, tc - 0.2, tc + 0.3), janela(t, tc + 0.6, tc + 1.2))
    elif nome == "abafamento":
        titulo_metodo(ctx, "Abafamento", "tira o OXIGÊNIO", janela(tl, 0, 0.5))
        volta = janela(tl, 0, 0.6)
        pessoa(ctx, "lia-extintor", 150, BASE, 470, 1 - volta * 0.0, t, 0.0, pulso(t, [t_palavra(4, "carbônico")]))
        pessoa(ctx, "rafa", XR + (1 - volta) * 260, BASE, ALT * 1.04, volta, t, 1.7, pulso(t, [t_palavra(4, "espuma")]))
        te = t_palavra(4, "espuma")
        cobre = janela(t, te - 1.0, te + 0.8)
        chama(ctx, 380, 880, t, 0.75, 1 - janela(t, te, te + 1.2))
        for i in range(12):
            x = 380 - 120 + (i % 4) * 80
            y = lerp(520, 760 + (i // 4) * 44, ease_out(clamp(cobre * 1.4 - i * 0.04)))
            cor(ctx, (0.93, 0.95, 0.98)); ctx.arc(x, y, 44, 0, 2 * math.pi); ctx.fill()
            cor(ctx, CINZA, 0.8); ctx.set_line_width(2); ctx.arc(x, y, 44, 0, 2 * math.pi); ctx.stroke()
        to = t_palavra(4, "oxigênio")
        cartao_elemento(ctx, W / 2, 360, "Oxigênio", "sem ar, o fogo apaga", AZUL, janela(t, to - 0.2, to + 0.3), janela(t, to + 0.5, to + 1.1))
        etiqueta(ctx, "ESPUMA · CO2", W / 2, 470, AZUL, BRANCO, tam=22, a=janela(t, te - 0.2, te + 0.3))
    elif nome == "isolamento":
        titulo_metodo(ctx, "Isolamento", "tira o COMBUSTÍVEL", janela(tl, 0, 0.5))
        troca = janela(tl, 0, 0.5)
        ta = t_palavra(5, "afastando")
        pessoa(ctx, "lia-extintor", lerp(150, XL, troca), BASE, lerp(470, ALT, troca), 1 - troca, t)
        dupla(ctx, t, a_lia=troca, p_lia=[t_palavra(5, "combustível")], p_rafa=[ta])
        afasta = janela(t, ta - 0.3, ta + 1.4)
        for i, dx in enumerate((-110, 0, 110)):
            desl = 0 if dx == 0 else (dx / abs(dx)) * afasta * 60
            x = W / 2 + dx * 0.8 + desl; y = 900
            ctx.save(); ctx.push_group()
            cor(ctx, (0.45, 0.28, 0.16)); base.rrect(ctx, x - 60, y - 20, 120, 40, 20); ctx.fill()
            cor(ctx, (0.62, 0.42, 0.25)); ctx.arc(x + 48, y, 16, 0, 2 * math.pi); ctx.fill()
            ctx.pop_group_to_source(); ctx.paint_with_alpha(1 - (afasta * 0.6 if dx else 0)); ctx.restore()
        chama(ctx, W / 2, 885, t, 0.6, 1 - 0.55 * janela(t, ta + 0.6, ta + 1.8))
        tcb = t_palavra(5, "combustível")
        cartao_elemento(ctx, W / 2, 360, "Combustível", "afastado do fogo", (0.45, 0.28, 0.16), janela(t, tcb - 0.2, tcb + 0.3), janela(t, ta + 0.4, ta + 1.0))
    elif nome == "quebra":
        titulo_metodo(ctx, "Quebra da reação", "em cadeia: interrompe a química do fogo", janela(tl, 0, 0.5))
        ti = t_palavra(6, "interrompe"); th = t_palavra(6, "halon")
        dupla(ctx, t, p_lia=[ti], p_rafa=[th])
        corrente(ctx, W / 2, 420, janela(t, ti - 0.3, ti + 0.9))
        chama(ctx, W / 2, 900, t, 0.65, 1 - janela(t, ti + 0.6, ti + 1.8))
        etiqueta(ctx, "HALON · PÓ QUÍMICO", W / 2, 560, VERM, BRANCO, tam=22, a=janela(t, th - 0.2, th + 0.3))
    elif nome == "resumo":
        sai = janela(tl, 0, 0.6); volta = janela(t, FALAS[8][1] - 0.6, FALAS[8][1] + 0.2)
        texto_c(ctx, "Na prova, lembre", W / 2, 220, 42, NAVY)
        momentos = [t_palavra(7, "água"), t_palavra(7, "Espuma"), t_palavra(8, "Isolamento"), t_palavra(8, "halon")]
        linhas = [("Resfriamento", "tira o calor", "água", LARANJA), ("Abafamento", "tira o oxigênio", "espuma · CO2", AZUL),
                  ("Isolamento", "tira o combustível", "afastar o material", (0.45, 0.28, 0.16)),
                  ("Quebra da reação", "interrompe a cadeia", "halon · pó químico", VERM)]
        for i, (m, tira, ag, c) in enumerate(linhas):
            k = janela(t, momentos[i] - 0.2, momentos[i] + 0.3)
            y = 290 + i * 168 + (1 - k) * 24
            cor(ctx, BRANCO, k); base.rrect(ctx, 56, y, W - 112, 140, 26); ctx.fill()
            cor(ctx, c, k); base.rrect(ctx, 56, y, 14, 140, 7); ctx.fill()
            fonte(ctx, 30); cor(ctx, NAVY, k); ctx.move_to(96, y + 52); ctx.show_text(m)
            fonte(ctx, 22, cairo.FONT_WEIGHT_NORMAL); cor(ctx, NAVY2, k); ctx.move_to(96, y + 90); ctx.show_text(tira)
            fonte(ctx, 22); cor(ctx, c, k); ctx.move_to(96, y + 122); ctx.show_text(ag)
        # os dois dão espaço para o resumo (saem pelos lados) e voltam no fechamento
        dupla(ctx, t, a_lia=1 - sai, a_rafa=1 - sai, xl=XL - sai * 200, xr=XR + sai * 200)
    elif nome == "fim":
        e = ease_out(clamp(tl / 0.7))
        e = ease_out(clamp(tl / 0.9))
        pessoa(ctx, "lia-tablet", lerp(XL, 270, e), lerp(BASE, 760, e), lerp(ALT, 520, e), 1, t, 0.0, pulso(t, [t_palavra(9, "simulados")]))
        pessoa(ctx, "rafa", lerp(XR, 450, e), lerp(BASE, 760, e), lerp(ALT * 1.04, 540, e), 1, t, 1.7, pulso(t, [t_palavra(9, "Cabin")]))
        k = janela(tl, 0.8, 1.5)
        texto_c(ctx, "Treine os Simulados ANAC", W / 2, 830, 36, NAVY, k)
        texto_c(ctx, "cabincrew.com.br", W / 2, 880, 36, VERM, k)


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
