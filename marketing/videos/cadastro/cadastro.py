"""Cabin Crew: "Cadastro rápido e Simulados ANAC grátis" (9:16, 30 fps, até 59 s).
Reaproveita moldura/legendas/utilitários do vídeo das portas (../video-portas/video.py) e os tripulantes do vídeo do fogo.

  python3 cadastro.py quadros 3 10 ...   -> PNGs em quadros/
  python3 cadastro.py render             -> cenas/*.mp4 e final.mp4
"""
import math, os, subprocess, sys, random
AQUI = os.path.dirname(os.path.abspath(__file__))
import importlib.util  # noqa: E402
_spec = importlib.util.spec_from_file_location("base_portas", os.path.join(AQUI, "..", "video-portas", "video.py"))
base = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(base)
W, H, FPS, NAVY, NAVY2, VERM, BRANCO, CINZA, CINZA2, VERDE, AMARELO, cairo = (base.W, base.H, base.FPS, base.NAVY, base.NAVY2, base.VERM,
    base.BRANCO, base.CINZA, base.CINZA2, base.VERDE, base.AMARELO, base.cairo)
clamp, ease, ease_out, janela, lerp, cor, rrect, fonte, texto_c, etiqueta = (base.clamp, base.ease, base.ease_out, base.janela, base.lerp,
    base.cor, base.rrect, base.fonte, base.texto_c, base.etiqueta)
NORMAL = cairo.FONT_WEIGHT_NORMAL
VERDE_CL = (0.9, 0.965, 0.925); VERDE_ESC = (0.06, 0.42, 0.23)

# ---------------------------------------------------------------- roteiro
TEXTOS = [
    ("Quer treinar para a prova da ANAC sem gastar nada?", {"ANAC", "nada?"}),
    ("No Cabin Crew, os simulados ANAC são 100% gratuitos e ilimitados.", {"100%", "gratuitos", "ilimitados."}),
    ("Criar sua conta leva menos de um minuto. Olha só.", {"menos", "minuto."}),
    ("Entre em cabincrew.com.br e toque em Criar conta.", {"cabincrew.com.br", "Criar", "conta."}),
    ("Preencha seu nome, seu e-mail e seu WhatsApp.", {"nome,", "e-mail", "WhatsApp."}),
    ("Escolha a sua escola de aviação e crie uma senha.", {"escola", "senha."}),
    ("Aceite os termos e toque em Criar minha conta.", {"Aceite", "Criar", "minha", "conta."}),
    ("Pronto! Sua conta está criada, e os simulados já estão liberados.", {"Pronto!", "liberados."}),
    ("Estude bloco por bloco ou faça a prova completa, com cronômetro e correção na hora, quantas vezes quiser.", {"bloco", "prova", "completa,", "quantas", "vezes", "quiser."}),
    ("Crie sua conta grátis agora em cabincrew.com.br.", {"grátis", "cabincrew.com.br."}),
]
CENA_DA_FALA = ["intro", "gratis", "relogio", "site", "form", "form", "form", "pronto", "simulados", "fim"]
O = 0.3  # a narração começa em 0,3 s


def provisorios():
    t, out = O, []
    for txt, _ in TEXTOS:
        d = len(txt) / 15.5 + 0.35
        out.append((round(t, 2), round(t + d, 2))); t += d + 0.7
    return out


TEMPOS = [(0.3, 3.27), (4.13, 9.31), (10.17, 13.45), (14.31, 18.8), (19.66, 22.63), (23.49, 26.54), (27.4, 30.66), (31.52, 35.84), (36.7, 43.33), (44.19, 48.32)]  # narração real com pausas de 0,7 s (narracao-curta.wav)


def montar(tempos):
    falas = [(a, b, t, d, CENA_DA_FALA[i]) for i, ((a, b), (t, d)) in enumerate(zip(tempos, TEXTOS))]
    cenas, ini = [], 0.0
    for i in range(len(falas)):
        nome = CENA_DA_FALA[i]
        if i + 1 < len(falas) and CENA_DA_FALA[i + 1] == nome: continue
        fim = (falas[i][1] + falas[i + 1][0]) / 2 if i + 1 < len(falas) else min(59.0, falas[i][1] + 2.2)
        cenas.append((nome, ini, fim)); ini = fim
    return falas, cenas


FALAS, CENAS = montar(TEMPOS)


def t_palavra(i, palavra):
    ini, fim, txt = FALAS[i][0], FALAS[i][1], FALAS[i][2]
    ps = txt.split(); pesos = [len(x) + 2 for x in ps]; tot = sum(pesos); acc = 0
    for x, w in zip(ps, pesos):
        if x.strip("“”.,:?!").lower().startswith(palavra.lower()): return ini + (fim - ini) * 0.92 * acc / tot
        acc += w
    return ini


# ---------------------------------------------------------------- imagens
_img = {}
def img(nome):
    if nome not in _img:
        p = os.path.join(AQUI, nome + ".png")
        if not os.path.exists(p): p = os.path.join(AQUI, "telas", nome + ".png")
        _img[nome] = cairo.ImageSurface.create_from_png(p)
    return _img[nome]


def desenha_img(ctx, nome, x, y, largura, a=1.0):
    im = img(nome); k = largura / im.get_width()
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k)
    ctx.set_source_surface(im, 0, 0); ctx.get_source().set_filter(cairo.FILTER_BEST); ctx.paint_with_alpha(a); ctx.restore()
    return im.get_height() * k


def pessoa(ctx, nome, cx, base_y, altura, a=1.0, t=0.0, fase=0.0):
    if a <= 0.01: return
    im = img(nome); k = altura / im.get_height()
    dy = math.sin(t * 2.1 + fase) * 3; w = im.get_width() * k
    ctx.save(); ctx.translate(cx, base_y + 6); ctx.scale(w * 0.55, 10); ctx.arc(0, 0, 1, 0, 2 * math.pi); ctx.restore()
    cor(ctx, NAVY, 0.09 * a); ctx.fill()
    ctx.save(); ctx.translate(cx, base_y + dy); ctx.rotate(math.sin(t * 1.3 + fase) * 0.012)
    ctx.translate(-w / 2, -im.get_height() * k); ctx.scale(k, k)
    ctx.set_source_surface(im, 0, 0); ctx.get_source().set_filter(cairo.FILTER_BEST); ctx.paint_with_alpha(a); ctx.restore()


# ---------------------------------------------------------------- celular
PW, PH = 372, 806          # tela do celular (proporção 375x812)
PX, PY = (W - PW) / 2, 178  # canto da tela


def celular_ini(ctx, a=1.0, dx=0.0, dy=0.0, esc=1.0):
    """Moldura do celular; devolve com o recorte da tela ativo (chamar celular_fim depois)."""
    ctx.save()
    cx, cy = PX + PW / 2, PY + PH / 2
    ctx.translate(cx + dx, cy + dy); ctx.scale(esc, esc); ctx.translate(-cx, -cy)
    cor(ctx, NAVY, 0.16 * a); rrect(ctx, PX - 16, PY - 2, PW + 32, PH + 34, 56); ctx.fill()
    cor(ctx, NAVY, a); rrect(ctx, PX - 14, PY - 14, PW + 28, PH + 28, 54); ctx.fill()
    ctx.save(); rrect(ctx, PX, PY, PW, PH, 42); ctx.clip()
    cor(ctx, BRANCO, a); ctx.paint()


def celular_fim(ctx, a=1.0):
    ctx.restore()
    cor(ctx, NAVY, a); rrect(ctx, PX + PW / 2 - 52, PY + 8, 104, 26, 13); ctx.fill()  # ilha
    fonte(ctx, 15); cor(ctx, NAVY, a); ctx.move_to(PX + 34, PY + 27); ctx.show_text("9:41")
    ctx.set_line_width(1.6); rrect(ctx, PX + PW - 62, PY + 15, 26, 13, 4); ctx.stroke(); rrect(ctx, PX + PW - 59, PY + 18, 18, 7, 2); ctx.fill()
    ctx.restore()


TOPO = 40  # barra de status do celular acima do print


def tela(ctx, nome, a=1.0, rolagem=0.0):
    desenha_img(ctx, nome, PX, PY + TOPO - rolagem, PW, a)


def toque(ctx, x, y, tl):
    """Círculo de toque: tl em segundos desde o toque (−0,4 a 0,8)."""
    if tl < -0.45 or tl > 0.9: return
    if tl < 0:
        k = ease_out(clamp((tl + 0.45) / 0.45)); cor(ctx, NAVY, 0.28 * k); ctx.arc(x, y, 26, 0, 2 * math.pi); ctx.fill()
        cor(ctx, BRANCO, 0.8 * k); ctx.set_line_width(3); ctx.arc(x, y, 26, 0, 2 * math.pi); ctx.stroke(); return
    k = clamp(tl / 0.6)
    cor(ctx, VERM, 0.45 * (1 - k)); ctx.arc(x, y, 26 + 40 * k, 0, 2 * math.pi); ctx.fill()
    cor(ctx, NAVY, 0.3 * (1 - k)); ctx.arc(x, y, 22, 0, 2 * math.pi); ctx.fill()


def pilula(ctx, s, cx, cy, fundo, frente, tam=26, a=1.0, pad=22, alt=None):
    fonte(ctx, tam); w = ctx.text_extents(s)[4]; h = alt or tam * 2.0
    cor(ctx, NAVY, 0.12 * a); rrect(ctx, cx - w / 2 - pad, cy - h / 2 + 5, w + pad * 2, h, h / 2); ctx.fill()
    cor(ctx, fundo, a); rrect(ctx, cx - w / 2 - pad, cy - h / 2, w + pad * 2, h, h / 2); ctx.fill()
    cor(ctx, frente, a); ctx.move_to(cx - w / 2, cy + tam * 0.36); ctx.show_text(s)


def check(ctx, x, y, s, c=BRANCO, lw=4):
    ctx.set_line_width(lw); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    cor(ctx, c); ctx.move_to(x - s * 0.45, y); ctx.line_to(x - s * 0.1, y + s * 0.35); ctx.line_to(x + s * 0.5, y - s * 0.35); ctx.stroke()


def quebra(ctx, s, larg, tam, peso=cairo.FONT_WEIGHT_BOLD):
    fonte(ctx, tam, peso); linhas, atual = [], ""
    for p in s.split():
        tst = (atual + " " + p).strip()
        if ctx.text_extents(tst)[4] > larg and atual: linhas.append(atual); atual = p
        else: atual = tst
    return linhas + [atual]


def infinito(ctx, cx, cy, r, c, lw=10, prog=1.0):
    ctx.set_line_width(lw); ctx.set_line_cap(cairo.LINE_CAP_ROUND); cor(ctx, c)
    n = int(120 * prog)
    for i in range(n + 1):
        u = i / 120 * 2 * math.pi
        d = 1 + math.sin(u) ** 2
        x = cx + r * math.cos(u) / d; y = cy + r * math.sin(u) * math.cos(u) / d
        ctx.line_to(x, y) if i else ctx.move_to(x, y)
    ctx.stroke()


def relogio(ctx, cx, cy, r, frac, a=1.0):
    cor(ctx, NAVY, 0.1 * a); ctx.arc(cx, cy + 8, r, 0, 2 * math.pi); ctx.fill()
    cor(ctx, BRANCO, a); ctx.arc(cx, cy, r, 0, 2 * math.pi); ctx.fill()
    cor(ctx, VERM, a); ctx.move_to(cx, cy); ctx.arc(cx, cy, r - 14, -math.pi / 2, -math.pi / 2 + 2 * math.pi * frac); ctx.close_path(); ctx.fill()
    cor(ctx, BRANCO, a); ctx.arc(cx, cy, r - 40, 0, 2 * math.pi); ctx.fill()
    cor(ctx, NAVY, a); rrect(ctx, cx - 18, cy - r - 30, 36, 22, 6); ctx.fill()
    ctx.set_line_width(8); ctx.move_to(cx, cy - r - 8); ctx.line_to(cx, cy - r + 2); ctx.stroke()


# ---------------------------------------------------------------- telas desenhadas (o que aparece depois de entrar)
def tela_boas_vindas(ctx, t, tl):
    cor(ctx, NAVY); ctx.rectangle(PX, PY, PW, 300); ctx.fill()
    g = cairo.RadialGradient(PX + PW * 0.9, PY, 10, PX + PW * 0.9, PY, 260); g.add_color_stop_rgba(0, 0.94, 0, 0.21, 0.35); g.add_color_stop_rgba(1, 0.94, 0, 0.21, 0)
    ctx.set_source(g); ctx.rectangle(PX, PY, PW, 300); ctx.fill()
    # aviãozinho
    ctx.save(); ctx.translate(PX + PW / 2, PY + 92); ctx.rotate(-0.5); cor(ctx, BRANCO)
    ctx.move_to(-26, 0); ctx.line_to(26, 0); ctx.set_line_width(9); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.stroke()
    ctx.move_to(-2, 0); ctx.line_to(-14, -22); ctx.line_to(-4, -22); ctx.line_to(12, 0); ctx.close_path(); ctx.fill()
    ctx.move_to(-2, 0); ctx.line_to(-14, 22); ctx.line_to(-4, 22); ctx.line_to(12, 0); ctx.close_path(); ctx.fill()
    ctx.restore()
    for i, ln in enumerate(quebra(ctx, "Boas-vindas à Cabin Crew, Ana!", PW - 50, 27)):
        texto_c(ctx, ln, PX + PW / 2, PY + 160 + i * 34, 27, BRANCO)
    for i, ln in enumerate(quebra(ctx, "Sua conta está pronta. Já pode treinar agora mesmo, de graça.", PW - 60, 16, NORMAL)):
        texto_c(ctx, ln, PX + PW / 2, PY + 232 + i * 22, 16, (0.84, 0.86, 0.9), 1, NORMAL)
    cor(ctx, base.FUNDO); ctx.rectangle(PX, PY + 300, PW, PH - 300); ctx.fill()
    # cartão
    k = ease_out(clamp((tl - 0.2) / 0.5)); y0 = PY + 270 + (1 - k) * 40
    cx0, cw = PX + 16, PW - 32
    cor(ctx, NAVY, 0.12 * k); rrect(ctx, cx0, y0 + 8, cw, 450, 22); ctx.fill()
    cor(ctx, BRANCO, k); rrect(ctx, cx0, y0, cw, 450, 22); ctx.fill()
    cor(ctx, (0.98, 0.84, 0.86), k); ctx.set_line_width(2); rrect(ctx, cx0, y0, cw, 450, 22); ctx.stroke()
    fonte(ctx, 14); s = "Liberado na sua conta · Grátis"; w = ctx.text_extents(s)[4]
    cor(ctx, VERDE_CL, k); rrect(ctx, cx0 + 18, y0 + 20, w + 26, 30, 15); ctx.fill()
    cor(ctx, VERDE_ESC, k); ctx.move_to(cx0 + 31, y0 + 40); ctx.show_text(s)
    fonte(ctx, 25); cor(ctx, NAVY, k); ctx.move_to(cx0 + 18, y0 + 88); ctx.show_text("Simulados da banca")
    ctx.move_to(cx0 + 18, y0 + 118); ctx.show_text("ANAC")
    itens = ["Os 4 blocos da prova", "Prova completa com cronômetro", "Gabarito na hora ou no final", "Desempenho por bloco"]
    for i, s in enumerate(itens):
        ki = ease_out(clamp((tl - 0.6 - i * 0.18) / 0.35)) * k; yy = y0 + 160 + i * 46
        cor(ctx, VERDE_CL, ki); ctx.arc(cx0 + 32, yy, 13, 0, 2 * math.pi); ctx.fill()
        ctx.save(); ctx.push_group(); check(ctx, cx0 + 32, yy, 13, VERDE_ESC, 3); ctx.pop_group_to_source(); ctx.paint_with_alpha(ki); ctx.restore()
        fonte(ctx, 16, NORMAL); cor(ctx, NAVY, ki); ctx.move_to(cx0 + 56, yy + 6); ctx.show_text(s)
    kb = ease_out(clamp((tl - 1.4) / 0.4)) * k
    cor(ctx, VERM, kb); rrect(ctx, cx0 + 18, y0 + 360, cw - 36, 58, 29); ctx.fill()
    texto_c(ctx, "Fazer meu primeiro simulado  →", PX + PW / 2, y0 + 396, 17, BRANCO, kb)


def tela_simulados(ctx, t, tl):
    """Página real dos Simulados ANAC (print da conta de exemplo) com rolagem até os dois modos."""
    cor(ctx, base.FUNDO); ctx.rectangle(PX, PY, PW, PH); ctx.fill()
    rol = ease(clamp((tl - 2.2) / 1.6)) * 470
    h = desenha_img(ctx, "cel-anac", PX, PY + 28 - rol, PW)
    y = PY + 28 + h - rol + 24
    texto_c(ctx, "Escolha o modo de estudo", PX + PW / 2, y + 10, 21, NAVY)
    y += 34
    for nome in ("bloco", "prova"):
        hh = desenha_img(ctx, nome, PX + 14, y, PW - 28); y += hh + 16


# ---------------------------------------------------------------- moldura
def moldura(ctx, t):
    cor(ctx, base.FUNDO); ctx.paint()
    base.logo(ctx, 40, 44, 230)
    etiqueta(ctx, "SIMULADOS ANAC · GRÁTIS", W - 40 - 160, 74, VERM, BRANCO, tam=17, pad=14)
    dur = CENAS[-1][2]
    cor(ctx, CINZA2); rrect(ctx, 40, H - 52, W - 80, 6, 3); ctx.fill()
    cor(ctx, VERM); rrect(ctx, 40, H - 52, (W - 80) * clamp(t / dur), 6, 3); ctx.fill()


def cronometro(ctx, t):
    """Chip com o tempo do cadastro, do toque em Criar conta até a conta criada."""
    t0 = t_palavra(3, "Criar"); t1 = t_palavra(6, "Criar") + 0.6
    if t < t0 - 0.3 or t > FALAS[7][1] + 0.5: return
    a = clamp((t - t0 + 0.3) / 0.3) * clamp((FALAS[7][1] + 0.5 - t) / 0.3)
    s = int(min(t, t1) - t0); txt = f"0:{s:02d}"
    fim = t >= t1
    fonte(ctx, 24); w = ctx.text_extents("0:00")[4]
    x, y = PX + PW + 22, 250
    cor(ctx, NAVY, 0.12 * a); rrect(ctx, x, y + 4, w + 66, 46, 23); ctx.fill()
    cor(ctx, VERDE if fim else NAVY, a); rrect(ctx, x, y, w + 66, 46, 23); ctx.fill()
    cor(ctx, BRANCO, a); ctx.set_line_width(3); ctx.arc(x + 25, y + 24, 10, 0, 2 * math.pi); ctx.stroke()
    ctx.move_to(x + 25, y + 24); ctx.line_to(x + 25, y + 17); ctx.stroke(); ctx.move_to(x + 25, y + 24); ctx.line_to(x + 30, y + 24); ctx.stroke()
    ctx.move_to(x + 44, y + 32); ctx.show_text(txt)


# ---------------------------------------------------------------- cenas
CONFETE = [(random.Random(i).uniform(-1, 1), random.Random(i + 99).uniform(0.4, 1.0), random.Random(i + 7).choice([VERM, AMARELO, VERDE, (0.2, 0.52, 0.9)]),
            random.Random(i + 3).uniform(0, 6.28)) for i in range(46)]


def cena(ctx, nome, t, tl):
    if nome == "intro":
        k = ease_out(clamp(tl / 0.6))
        texto_c(ctx, "Prova da ANAC", W / 2, 360 + (1 - k) * 20, 40, NAVY2, k, NORMAL)
        texto_c(ctx, "Quer treinar", W / 2, 460, 64, NAVY, ease_out(clamp((tl - 0.3) / 0.5)))
        texto_c(ctx, "sem gastar", W / 2, 540, 64, NAVY, ease_out(clamp((tl - 0.6) / 0.5)))
        kk = ease_out(clamp((t - t_palavra(0, "nada") + 0.1) / 0.4))
        ctx.save(); ctx.translate(W / 2, 640); ctx.scale(0.6 + 0.4 * kk, 0.6 + 0.4 * kk)
        texto_c(ctx, "nada?", 0, 0, 92, VERM, kk); ctx.restore()
        # cédula riscada
        ka = ease_out(clamp((tl - 0.9) / 0.5))
        ctx.save(); ctx.translate(W / 2, 830); ctx.rotate(-0.08)
        cor(ctx, VERDE_CL, ka); rrect(ctx, -120, -60, 240, 120, 16); ctx.fill()
        cor(ctx, VERDE, ka); ctx.set_line_width(4); rrect(ctx, -120, -60, 240, 120, 16); ctx.stroke()
        texto_c(ctx, "R$", 0, 18, 54, VERDE, ka)
        kr = ease(clamp((t - t_palavra(0, "nada") - 0.1) / 0.35))
        if kr > 0:
            cor(ctx, VERM, ka); ctx.set_line_width(12); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.move_to(-140, -80); ctx.line_to(-140 + 280 * kr, -80 + 160 * kr); ctx.stroke()
        ctx.restore()
    elif nome == "gratis":
        k1 = ease_out(clamp((t - t_palavra(1, "100") + 0.15) / 0.45))
        ctx.save(); ctx.translate(W / 2, 420); ctx.scale(0.5 + 0.5 * k1, 0.5 + 0.5 * k1)
        cor(ctx, VERM, 0.15 * k1); ctx.arc(0, 8, 190, 0, 2 * math.pi); ctx.fill()
        cor(ctx, VERM, k1); ctx.arc(0, 0, 190, 0, 2 * math.pi); ctx.fill()
        cor(ctx, BRANCO, 0.5 * k1); ctx.set_line_width(3); ctx.set_dash([10, 8]); ctx.arc(0, 0, 168, 0, 2 * math.pi); ctx.stroke(); ctx.set_dash([])
        texto_c(ctx, "100%", 0, 10, 110, BRANCO, k1)
        texto_c(ctx, "GRÁTIS", 0, 80, 54, BRANCO, k1)
        ctx.restore()
        k2 = clamp((t - t_palavra(1, "ilimitados") + 0.1) / 0.7)
        if k2 > 0:
            infinito(ctx, W / 2, 770, 120, NAVY, 14, ease(k2))
            texto_c(ctx, "ILIMITADO", W / 2, 900, 48, NAVY, ease_out(clamp(k2 * 1.4)))
        kk = ease_out(clamp((tl - 0.2) / 0.5))
        texto_c(ctx, "Simulados ANAC", W / 2, 180, 34, NAVY2, kk, NORMAL)
    elif nome == "relogio":
        k = ease_out(clamp(tl / 0.5))
        frac = ease(clamp((tl - 0.5) / 2.2)) * 0.92
        relogio(ctx, W / 2, 520, 190 * (0.7 + 0.3 * k), frac, k)
        texto_c(ctx, "< 1 min", W / 2, 540, 54, NAVY, k)
        kt = ease_out(clamp((tl - 0.4) / 0.5))
        texto_c(ctx, "para criar sua conta", W / 2, 810, 40, NAVY, kt)
        texto_c(ctx, "Olha só:", W / 2, 880, 40, VERM, ease_out(clamp((t - t_palavra(2, "Olha") + 0.1) / 0.4)))
    elif nome == "site":
        e = ease_out(clamp(tl / 0.6))
        celular_ini(ctx, 1, 0, (1 - e) * 120)
        tela(ctx, "home")
        # toque em "Criar conta" (print 750 px: botão em 501,64)
        k = PW / 750
        toque(ctx, PX + 501 * k, PY + TOPO + 64 * k, t - t_palavra(3, "Criar"))
        celular_fim(ctx)
        # barra de endereço
        ka = ease_out(clamp((tl - 0.3) / 0.5))
        pilula(ctx, "cabincrew.com.br", W / 2, 140, BRANCO, NAVY, 26, ka, 26, 52)
    elif nome == "form":
        celular_ini(ctx)
        tn, te, tz = t_palavra(4, "nome"), t_palavra(4, "e-mail"), t_palavra(4, "WhatsApp")
        ts, tsn, ta, tc = t_palavra(5, "escola"), t_palavra(5, "senha"), t_palavra(6, "Aceite"), t_palavra(6, "Criar")
        seq = [("vazio", -1), ("nome", tn), ("email", te), ("zap", tz), ("escola", ts)]
        atual, prox = seq[0], None
        for i, s in enumerate(seq):
            if t >= s[1]: atual = s
        tela(ctx, atual[0])
        idx = seq.index(atual)
        if idx + 1 < len(seq) and t > seq[idx + 1][1] - 0.25:
            prox = seq[idx + 1]; tela(ctx, prox[0], clamp((t - prox[1] + 0.25) / 0.25))
        k = PW / 375
        if t >= tsn - 0.1:  # senha (pontinhos) e aceite desenhados por cima do último print
            cor(ctx, BRANCO); rrect(ctx, PX + 26 * k, PY + TOPO + 573 * k, 323 * k, 43 * k, 10); ctx.fill()
            cor(ctx, VERM); ctx.set_line_width(2.5); rrect(ctx, PX + 24 * k, PY + TOPO + 571 * k, 327 * k, 47 * k, 12); ctx.stroke()
            n = int(clamp((t - tsn + 0.1) / 0.9) * 11)
            for i in range(n):
                cor(ctx, NAVY); ctx.arc(PX + (42 + i * 13) * k, PY + TOPO + 595 * k, 4.2 * k, 0, 2 * math.pi); ctx.fill()
        if t >= ta + 0.15:
            cor(ctx, VERM); rrect(ctx, PX + 24 * k, PY + TOPO + 637 * k, 20 * k, 20 * k, 5); ctx.fill()
            check(ctx, PX + 34 * k, PY + TOPO + 647 * k, 11 * k, BRANCO, 2.6)
        toque(ctx, PX + 34 * k, PY + TOPO + 647 * k, t - ta - 0.15)
        toque(ctx, PX + 188 * k, PY + TOPO + 722 * k, t - tc - 0.25)
        celular_fim(ctx)
        # passos
        passos = [("1", "Seus dados", tn), ("2", "Escola e senha", ts), ("3", "Criar conta", ta)]
        for i, (n, s, tt) in enumerate(passos):
            ki = ease_out(clamp((t - tt + 0.2) / 0.35))
            feito = (i == 0 and t > ts) or (i == 1 and t > ta) or (i == 2 and t > tc + 0.4)
            x = 60 + i * 225; y = 140
            if ki <= 0: continue
            cor(ctx, VERDE if feito else VERM, ki); ctx.arc(x, y, 20, 0, 2 * math.pi); ctx.fill()
            if feito: check(ctx, x, y, 16, BRANCO, 3.5)
            else: texto_c(ctx, n, x, y + 8, 22, BRANCO, ki)
            fonte(ctx, 19); cor(ctx, NAVY, ki); ctx.move_to(x + 30, y + 7); ctx.show_text(s)
    elif nome == "pronto":
        celular_ini(ctx)
        tela_boas_vindas(ctx, t, tl)
        celular_fim(ctx)
        # confete
        for dx, vel, c, fase in CONFETE:
            q = tl * vel
            if q > 2.6: continue
            x = W / 2 + dx * 360 + math.sin(tl * 3 + fase) * 20
            y = 160 + q * 420 - 120
            ctx.save(); ctx.translate(x, y); ctx.rotate(fase + tl * 4); cor(ctx, c, clamp(2.6 - q))
            ctx.rectangle(-7, -4, 14, 8); ctx.fill(); ctx.restore()
        kp = ease_out(clamp((tl - 0.1) / 0.45))
        ctx.save(); ctx.translate(W / 2, 140); ctx.scale(0.7 + 0.3 * kp, 0.7 + 0.3 * kp)
        pilula(ctx, "Pronto! Conta criada", 0, 0, VERDE, BRANCO, 28, kp, 28, 58); ctx.restore()
    elif nome == "simulados":
        e = ease_out(clamp(tl / 0.5))
        celular_ini(ctx)
        tela_simulados(ctx, t, tl)
        celular_fim(ctx)
        k1 = ease_out(clamp((tl - 0.4) / 0.45)); k2 = ease_out(clamp((t - t_palavra(8, "quantas") + 0.1) / 0.45))
        for kk, s, cx, cy, rot, fundo in ((k1, "100% grátis", 170, 140, -0.05, VERDE), (k2, "Tentativas ilimitadas", 470, 1010, 0.04, VERM)):
            if kk <= 0: continue
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(0.6 + 0.4 * kk, 0.6 + 0.4 * kk)
            pilula(ctx, s, 0, 0, fundo, BRANCO, 26, kk, 24, 56); ctx.restore()
        _ = e
    elif nome == "fim":
        e = ease_out(clamp(tl / 0.9))
        pessoa(ctx, "lia-tablet", 255, 700 + (1 - e) * 50, 500, e, t, 0.0)
        pessoa(ctx, "rafa", 465, 700 + (1 - e) * 50, 520, e, t, 1.7)
        k = janela(tl, 0.6, 1.3)
        texto_c(ctx, "Crie sua conta grátis", W / 2, 790, 42, NAVY, k)
        ctx.save(); ctx.translate(W / 2, 860); s = 1 + 0.03 * math.sin(tl * 4) * k; ctx.scale(s, s)
        pilula(ctx, "cabincrew.com.br", 0, 0, VERM, BRANCO, 34, k, 32, 72); ctx.restore()
        texto_c(ctx, "Simulados ANAC  ·  100% grátis  ·  ilimitados", W / 2, 950, 22, NAVY2, janela(tl, 1.0, 1.6), NORMAL)


def quadro(t):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf); ctx.set_antialias(cairo.ANTIALIAS_BEST)
    base.FALAS = FALAS; base.DURACAO = CENAS[-1][2]
    moldura(ctx, t)
    for nome, a, b in CENAS:
        if a <= t < b or (nome == CENAS[-1][0] and t >= a):
            ctx.push_group(); cena(ctx, nome, t, t - a); ctx.pop_group_to_source()
            ctx.paint_with_alpha(clamp((t - a) / 0.35) if a > 0 else 1.0)
            break
    cronometro(ctx, t)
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
    if modo == "tempos":
        for f in FALAS: print(f[0], f[1], f[4])
        print(CENAS)
    elif modo == "quadros":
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
