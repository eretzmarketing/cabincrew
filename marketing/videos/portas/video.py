"""Piloto Cabin Crew: "Tripulação, portas em automático e cross-check" (9:16, 30 fps).

Uso:
  python3 video.py quadros 3 10 17 ...   -> PNGs de conferência em quadros/
  python3 video.py render                -> cenas/*.mp4 e final.mp4
"""
import math, os, subprocess, sys
import cairocffi as cairo

W, H, FPS = 720, 1280, 30
AQUI = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(AQUI, "..", "..", "..", "public", "img", "logo.png")

# cores Cabin Crew
FUNDO = (0.955, 0.96, 0.972)
NAVY = (0.137, 0.165, 0.239)
NAVY2 = (0.29, 0.33, 0.43)
VERM = (0.784, 0.063, 0.18)
VERM_CL = (0.98, 0.88, 0.9)
CINZA = (0.79, 0.81, 0.86)
CINZA2 = (0.88, 0.89, 0.92)
BRANCO = (1, 1, 1)
VERDE = (0.13, 0.6, 0.38)
AMARELO = (0.98, 0.78, 0.2)
FONTE = "Inter Display"

# ---------------------------------------------------------------- roteiro
# (início, fim, texto, palavras-destaque, cena)
FALAS = [
    (0.40, 3.62, "“Tripulação, portas em automático e cross-check.”", {"automático", "cross-check.”"}, "intro"),
    (5.15, 6.59, "O que isso significa?", {"significa?"}, "intro"),
    (8.07, 12.11, "Toda porta de saída tem uma escorregadeira guardada na parte de baixo.", {"escorregadeira"}, "porta"),
    (13.58, 18.33, "Colocar a porta em automático é prender a barra da escorregadeira no piso do avião.", {"automático", "barra", "piso"}, "armar"),
    (19.82, 25.89, "Se a porta for aberta numa emergência, a escorregadeira sai e infla sozinha, em poucos segundos.", {"emergência,", "infla", "sozinha,"}, "emergencia"),
    (27.36, 32.67, "Isso é feito antes da decolagem, com as portas fechadas, sob o comando do chefe de cabine.", {"antes", "decolagem,", "chefe", "cabine."}, "quando"),
    (34.19, 37.80, "No cross-check, cada comissário confere a porta do colega.", {"cross-check,", "confere"}, "cross"),
    (39.29, 42.74, "Depois do pouso: “Tripulação, portas em manual.”", {"manual.”"}, "desarmar"),
    (44.32, 48.75, "A barra é solta do piso, e a porta abre sem inflar a escorregadeira.", {"solta", "sem", "inflar"}, "desarmar"),
    (50.27, 56.10, "Em automático: escorregadeira pronta. Em manual: a porta abre sem inflar.", {"automático:", "pronta.", "manual:"}, "resumo"),
]
CENAS = [("intro", 0.0, 7.33), ("porta", 7.33, 12.85), ("armar", 12.85, 19.08), ("emergencia", 19.08, 26.6),
         ("quando", 26.6, 33.4), ("cross", 33.4, 38.5), ("desarmar", 38.5, 49.5), ("resumo", 49.5, 58.5)]
DURACAO = CENAS[-1][2]

# ---------------------------------------------------------------- utilitários
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(x):
    x = clamp(x); return x * x * (3 - 2 * x)
def ease_out(x):
    x = clamp(x); return 1 - (1 - x) ** 3
def janela(t, a, b): return ease((t - a) / max(1e-6, b - a))
def lerp(a, b, k): return a + (b - a) * k

def cor(ctx, c, a=1.0): ctx.set_source_rgba(c[0], c[1], c[2], a)

def rrect(ctx, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()

def fonte(ctx, tam, peso=cairo.FONT_WEIGHT_BOLD):
    ctx.select_font_face(FONTE, cairo.FONT_SLANT_NORMAL, peso); ctx.set_font_size(tam)

def texto_c(ctx, s, cx, y, tam, c=NAVY, a=1.0, peso=cairo.FONT_WEIGHT_BOLD):
    fonte(ctx, tam, peso)
    ext = ctx.text_extents(s)
    cor(ctx, c, a); ctx.move_to(cx - ext[4] / 2, y); ctx.show_text(s)
    return ext[4]

def etiqueta(ctx, s, cx, cy, fundo, frente, tam=22, a=1.0, pad=16):
    fonte(ctx, tam)
    w = ctx.text_extents(s)[4] + pad * 2
    h = tam + 18
    cor(ctx, fundo, a); rrect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill()
    cor(ctx, frente, a); ctx.move_to(cx - w / 2 + pad, cy + tam * 0.36); ctx.show_text(s)

_logo = None
def logo(ctx, x, y, largura, a=1.0):
    global _logo
    if _logo is None: _logo = cairo.ImageSurface.create_from_png(LOGO)
    k = largura / _logo.get_width()
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k)
    ctx.set_source_surface(_logo, 0, 0); ctx.paint_with_alpha(a); ctx.restore()

# ---------------------------------------------------------------- legendas palavra por palavra
def linhas_da_fala(ctx, palavras, larg_max, tam):
    fonte(ctx, tam); esp = ctx.text_extents(" ")[4]
    linhas, atual, w = [], [], 0
    for i, p in enumerate(palavras):
        pw = ctx.text_extents(p)[4]
        if atual and w + esp + pw > larg_max:
            linhas.append(atual); atual, w = [], 0
        atual.append(i); w += (esp if len(atual) > 1 else 0) + pw
    if atual: linhas.append(atual)
    return linhas, esp

def legenda(ctx, t):
    for ini, fim, txt, destaque, _ in FALAS:
        if not (ini - 0.15 <= t <= fim + 0.25): continue
        palavras = txt.split()
        pesos = [len(p) + 2 for p in palavras]
        tot = sum(pesos); dur = (fim - ini) * 0.92
        inicios, acc = [], 0
        for p in pesos: inicios.append(ini + dur * acc / tot); acc += p
        tam = 34
        linhas, esp = linhas_da_fala(ctx, palavras, 560, tam)
        alfa_caixa = clamp((t - ini + 0.15) / 0.15) * clamp((fim + 0.25 - t) / 0.2)
        lh = tam * 1.3
        alt = lh * len(linhas) + 30
        larg = 0
        fonte(ctx, tam)
        for ln in linhas:
            larg = max(larg, sum(ctx.text_extents(palavras[i])[4] for i in ln) + esp * (len(ln) - 1))
        cx, base = W / 2, 1090
        y0 = base - alt / 2
        ctx.save()
        cor(ctx, NAVY, 0.10 * alfa_caixa); rrect(ctx, cx - larg / 2 - 22, y0 + 6, larg + 44, alt, 22); ctx.fill()
        cor(ctx, BRANCO, alfa_caixa); rrect(ctx, cx - larg / 2 - 22, y0, larg + 44, alt, 22); ctx.fill()
        for li, ln in enumerate(linhas):
            lw = sum(ctx.text_extents(palavras[i])[4] for i in ln) + esp * (len(ln) - 1)
            x = cx - lw / 2; y = y0 + 15 + lh * li + tam * 0.98
            for i in ln:
                p = palavras[i]
                k = clamp((t - inicios[i]) / 0.18)
                alvo = VERM if p.strip("“”.,:?") in {d.strip("“”.,:?") for d in destaque} else NAVY
                c = alvo if k >= 1 else tuple(lerp(CINZA[j], alvo[j], k) for j in range(3))
                cor(ctx, c, alfa_caixa * (0.35 + 0.65 * k))
                ctx.move_to(x, y + (1 - k) * 6); ctx.show_text(p)
                x += ctx.text_extents(p)[4] + esp
        ctx.restore()
        return

# ---------------------------------------------------------------- moldura fixa
def moldura(ctx, t):
    cor(ctx, FUNDO); ctx.paint()
    logo(ctx, 40, 44, 230)
    etiqueta(ctx, "SIMULADO ANAC · SEGURANÇA", W - 40 - 170, 74, NAVY, BRANCO, tam=17, pad=14)
    # barra de progresso
    cor(ctx, CINZA2); rrect(ctx, 40, H - 52, W - 80, 6, 3); ctx.fill()
    cor(ctx, VERM); rrect(ctx, 40, H - 52, (W - 80) * clamp(t / DURACAO), 6, 3); ctx.fill()

# ---------------------------------------------------------------- desenhos
def porta_frente(ctx, cx, cy, esc=1.0, armada=0.0, destaque_esc=0.0, alavanca=0.0):
    """Porta vista de dentro da cabine."""
    ctx.save(); ctx.translate(cx, cy); ctx.scale(esc, esc)
    w, h = 330, 600
    # batente
    cor(ctx, CINZA2); rrect(ctx, -w / 2 - 26, -h / 2 - 26, w + 52, h + 52, 70); ctx.fill()
    cor(ctx, BRANCO); rrect(ctx, -w / 2, -h / 2, w, h, 56); ctx.fill()
    cor(ctx, CINZA, 0.9); ctx.set_line_width(4); rrect(ctx, -w / 2, -h / 2, w, h, 56); ctx.stroke()
    # janela
    cor(ctx, NAVY); ctx.save(); ctx.translate(-70, -150); ctx.scale(1, 1.25); ctx.arc(0, 0, 38, 0, 2 * math.pi); ctx.restore(); ctx.fill()
    cor(ctx, (0.6, 0.75, 0.95), 0.35); ctx.save(); ctx.translate(-80, -165); ctx.scale(1, 1.25); ctx.arc(0, 0, 14, 0, 2 * math.pi); ctx.restore(); ctx.fill()
    # alavanca de abrir a porta
    ctx.save(); ctx.translate(40, -200); ctx.rotate(-alavanca * 0.9)
    cor(ctx, CINZA); rrect(ctx, -8, 0, 16, 150, 8); ctx.fill()
    cor(ctx, VERM); rrect(ctx, -34, 140, 68, 22, 11); ctx.fill()
    ctx.restore()
    cor(ctx, CINZA); rrect(ctx, 18, -215, 44, 26, 8); ctx.fill()
    # painel de armar
    px, py = 95, -170
    cor(ctx, NAVY); rrect(ctx, px, py, 58, 96, 12); ctx.fill()
    ang = lerp(-0.5, 0.5, armada)
    ctx.save(); ctx.translate(px + 29, py + 64); ctx.rotate(ang)
    cor(ctx, AMARELO); rrect(ctx, -6, -46, 12, 46, 6); ctx.fill(); ctx.restore()
    fonte(ctx, 15)
    cor(ctx, VERM if armada > 0.5 else VERDE)
    s = "AUTO" if armada > 0.5 else "MANUAL"
    ctx.move_to(px + 29 - ctx.text_extents(s)[4] / 2, py + 120); ctx.show_text(s)
    # compartimento da escorregadeira (parte de baixo)
    bx, by, bw, bh = -w / 2 + 30, h / 2 - 190, w - 60, 150
    if destaque_esc > 0:
        cor(ctx, VERM, 0.18 * destaque_esc); rrect(ctx, bx - 14, by - 14, bw + 28, bh + 28, 30); ctx.fill()
    cor(ctx, CINZA2); rrect(ctx, bx, by, bw, bh, 22); ctx.fill()
    cor(ctx, VERM if destaque_esc > 0.5 else CINZA, 0.4 + 0.6 * destaque_esc); ctx.set_line_width(4); rrect(ctx, bx, by, bw, bh, 22); ctx.stroke()
    # barra da escorregadeira (vermelha, na base)
    cor(ctx, VERM); rrect(ctx, -w / 2 + 20, h / 2 - 26 + 18 * armada, w - 40, 14, 7); ctx.fill()
    ctx.restore()

def corte_lateral(ctx, t_barra, cx=W / 2, cy=600, porta_abre=0.0, ponte=0.0):
    """Base da porta em corte: escorregadeira dobrada e barra que vai ao piso (t_barra 0=solta, 1=presa)."""
    ctx.save(); ctx.translate(cx, cy)
    piso_y = 190
    # piso da cabine
    cor(ctx, CINZA2); ctx.rectangle(-360, piso_y, 720, 160); ctx.fill()
    cor(ctx, CINZA); ctx.set_line_width(4); ctx.move_to(-360, piso_y); ctx.line_to(360, piso_y); ctx.stroke()
    # porta (vista de dentro), desliza para a direita ao abrir
    dx = porta_abre * 330
    ctx.save(); ctx.translate(dx, 0)
    cor(ctx, BRANCO); rrect(ctx, -230, -420, 460, piso_y + 420 - 6, 50); ctx.fill()
    cor(ctx, CINZA); ctx.set_line_width(4); rrect(ctx, -230, -420, 460, piso_y + 420 - 6, 50); ctx.stroke()
    # pacote da escorregadeira
    cor(ctx, CINZA2); rrect(ctx, -190, -40, 380, 150, 22); ctx.fill()
    fonte(ctx, 20); cor(ctx, NAVY2); s = "escorregadeira dobrada"
    ctx.move_to(-ctx.text_extents(s)[4] / 2, 42); ctx.show_text(s)
    ctx.restore()
    # suportes no piso (na frente da porta, para aparecerem)
    for sx in (-190, 130):
        cor(ctx, NAVY); rrect(ctx, sx, piso_y - 34, 60, 34, 8); ctx.fill()
        cor(ctx, FUNDO); rrect(ctx, sx + 14, piso_y - 26, 32, 26, 6); ctx.fill()
    # barra: solta = presa na porta (sobe com ela); presa = encaixada no piso
    by = lerp(122, piso_y - 22, t_barra)
    bx = dx * (1 - t_barra)
    cor(ctx, VERM); rrect(ctx, -200 + bx, by - 8, 400, 18, 9); ctx.fill()
    ctx.restore()

def aviao_lateral(ctx, abre, infla):
    """Fuselagem de lado, porta abrindo e escorregadeira inflando até o chão."""
    chao = 960
    cor(ctx, CINZA2); ctx.rectangle(0, chao, W, 30); ctx.fill()
    # fuselagem
    cor(ctx, BRANCO); rrect(ctx, -200, 250, 1100, 420, 200); ctx.fill()
    cor(ctx, CINZA); ctx.set_line_width(4); rrect(ctx, -200, 250, 1100, 420, 200); ctx.stroke()
    cor(ctx, VERM); ctx.rectangle(-200, 560, 1100, 18); ctx.fill()
    for jx in (60, 520, 610):
        cor(ctx, NAVY); rrect(ctx, jx, 380, 46, 58, 20); ctx.fill()
    # vão da porta
    px, py, pw, ph = 250, 330, 170, 300
    cor(ctx, NAVY, 0.9); rrect(ctx, px, py, pw, ph, 30); ctx.fill()
    # porta abrindo para fora/para a frente
    ctx.save(); ctx.translate(px, py)
    largura = pw * (1 - 0.75 * abre)
    cor(ctx, BRANCO); rrect(ctx, -abre * 70, 0, largura, ph, 30); ctx.fill()
    cor(ctx, CINZA); ctx.set_line_width(4); rrect(ctx, -abre * 70, 0, largura, ph, 30); ctx.stroke()
    ctx.restore()
    if infla > 0:
        # escorregadeira: rampa da porta até o chão; cresce a partir da porta, já no formato final
        k = ease_out(infla)
        topo_x, topo_y = px + 70, py + ph - 10
        fim_x, fim_y = topo_x + 300, chao
        ctx.save(); ctx.translate(topo_x, topo_y); ctx.scale(lerp(0.15, 1, k), lerp(0.15, 1, k)); ctx.translate(-topo_x, -topo_y)
        esp = 70 * (1 + 0.05 * math.sin(infla * 16) * (1 - k))
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        cor(ctx, AMARELO); ctx.set_line_width(esp)
        ctx.move_to(topo_x, topo_y); ctx.curve_to(topo_x + 90, topo_y + 30, fim_x - 120, fim_y - 60, fim_x, fim_y - esp / 2); ctx.stroke()
        cor(ctx, (0.92, 0.62, 0.1)); ctx.set_line_width(esp * 0.22)
        ctx.move_to(topo_x, topo_y - esp * 0.3); ctx.curve_to(topo_x + 90, topo_y + 30 - esp * 0.3, fim_x - 120, fim_y - 60 - esp * 0.3, fim_x, fim_y - esp * 0.8); ctx.stroke()
        ctx.restore()

def aviao_topo(ctx, t, cy=600):
    """Avião visto de cima, com as 4 portas e o cross-check."""
    cx = W / 2
    ctx.save()
    # asas e cauda
    cor(ctx, CINZA2)
    ctx.move_to(cx - 40, cy + 10); ctx.line_to(cx - 330, cy + 150); ctx.line_to(cx - 330, cy + 190); ctx.line_to(cx - 40, cy + 120); ctx.close_path(); ctx.fill()
    ctx.move_to(cx + 40, cy + 10); ctx.line_to(cx + 330, cy + 150); ctx.line_to(cx + 330, cy + 190); ctx.line_to(cx + 40, cy + 120); ctx.close_path(); ctx.fill()
    ctx.move_to(cx - 30, cy + 330); ctx.line_to(cx - 150, cy + 400); ctx.line_to(cx - 150, cy + 420); ctx.line_to(cx - 30, cy + 390); ctx.close_path(); ctx.fill()
    ctx.move_to(cx + 30, cy + 330); ctx.line_to(cx + 150, cy + 400); ctx.line_to(cx + 150, cy + 420); ctx.line_to(cx + 30, cy + 390); ctx.close_path(); ctx.fill()
    # fuselagem
    cor(ctx, BRANCO); rrect(ctx, cx - 80, cy - 380, 160, 800, 80); ctx.fill()
    cor(ctx, CINZA); ctx.set_line_width(4); rrect(ctx, cx - 80, cy - 380, 160, 800, 80); ctx.stroke()
    # fileiras de poltronas
    for r in range(11):
        yy = cy - 230 + r * 42
        for sx in (-62, -38, 18, 42):
            cor(ctx, CINZA); rrect(ctx, cx + sx, yy, 20, 26, 5); ctx.fill()
    portas = {"L1": (cx - 80, cy - 290), "R1": (cx + 80, cy - 290), "L2": (cx - 80, cy + 280), "R2": (cx + 80, cy + 280)}
    arm = janela(t, 0.3, 1.6)
    for nome, (x, y) in portas.items():
        cor(ctx, VERM if arm > 0.5 else NAVY); rrect(ctx, x - 12, y - 30, 24, 60, 8); ctx.fill()
        lado = -1 if nome[0] == "L" else 1
        etiqueta(ctx, nome, x + lado * 62, y, NAVY, BRANCO, tam=20)
    # setas do cross-check (cada um confere a porta do outro lado)
    for (a, b), t0 in (((portas["L1"], portas["R1"]), 1.8), ((portas["L2"], portas["R2"]), 3.0)):
        k = janela(t, t0, t0 + 1.0)
        if k <= 0: continue
        cor(ctx, VERM, 0.9); ctx.set_line_width(5); ctx.set_dash([12, 10])
        y1 = a[1] - 14; y2 = a[1] + 14
        ctx.move_to(a[0] + 20, y1); ctx.line_to(lerp(a[0] + 20, b[0] - 20, k), y1); ctx.stroke()
        ctx.move_to(b[0] - 20, y2); ctx.line_to(lerp(b[0] - 20, a[0] + 20, k), y2); ctx.stroke()
        ctx.set_dash([])
        if k >= 1:
            ok = janela(t, t0 + 1.0, t0 + 1.4)
            for x in (a[0] - 120, b[0] + 120):
                cor(ctx, VERDE, ok); ctx.arc(x, a[1] + 60, 22, 0, 2 * math.pi); ctx.fill()
                cor(ctx, BRANCO, ok); ctx.set_line_width(5); ctx.move_to(x - 10, a[1] + 60); ctx.line_to(x - 2, a[1] + 68); ctx.line_to(x + 11, a[1] + 51); ctx.stroke()
    ctx.restore()

def lista_quando(ctx, t):
    itens = [("Antes da decolagem", "avião ainda no solo"), ("Portas fechadas", "embarque concluído"), ("Comando do chefe de cabine", "pelo sistema de som (PA)")]
    for i, (a, b) in enumerate(itens):
        k = janela(t, 0.4 + i * 1.6, 1.0 + i * 1.6)
        y = 330 + i * 190 + (1 - k) * 30
        cor(ctx, NAVY, 0.06 * k); rrect(ctx, 64, y + 6, W - 128, 150, 28); ctx.fill()
        cor(ctx, BRANCO, k); rrect(ctx, 64, y, W - 128, 150, 28); ctx.fill()
        cor(ctx, VERM, k); ctx.arc(140, y + 75, 38, 0, 2 * math.pi); ctx.fill()
        texto_c(ctx, str(i + 1), 140, y + 89, 38, BRANCO, k)
        fonte(ctx, 32); cor(ctx, NAVY, k); ctx.move_to(200, y + 70); ctx.show_text(a)
        fonte(ctx, 24, cairo.FONT_WEIGHT_NORMAL); cor(ctx, NAVY2, k); ctx.move_to(200, y + 108); ctx.show_text(b)

# ---------------------------------------------------------------- cenas
def cena(ctx, nome, t, tl):
    """t = tempo do vídeo; tl = tempo dentro da cena."""
    if nome == "intro":
        porta_frente(ctx, W / 2, 600, esc=0.95, alavanca=0.0)
        k = janela(tl, 0, 0.8)
        cor(ctx, VERM, 0.12 * k); ctx.arc(W - 150, 250, 70, 0, 2 * math.pi); ctx.fill()
        # alto-falante (comando pelo PA)
        ctx.save(); ctx.translate(W - 150, 250); cor(ctx, VERM, k)
        ctx.move_to(-26, -14); ctx.line_to(-8, -14); ctx.line_to(12, -32); ctx.line_to(12, 32); ctx.line_to(-8, 14); ctx.line_to(-26, 14); ctx.close_path(); ctx.fill()
        ctx.set_line_width(5)
        for r in (24, 38):
            ctx.arc(14, 0, r, -0.6, 0.6); ctx.stroke()
        ctx.restore()
    elif nome == "porta":
        z = lerp(0.95, 1.05, janela(tl, 0, 6))
        porta_frente(ctx, W / 2, 600 - 30 * janela(tl, 0, 6), esc=z, destaque_esc=janela(tl, 2.2, 3.0))
        k = janela(tl, 2.8, 3.4)
        if k > 0: etiqueta(ctx, "ESCORREGADEIRA AQUI", W / 2, 940, VERM, BRANCO, tam=22, a=k)
    elif nome == "armar":
        tb = janela(tl, 2.2, 4.6)
        corte_lateral(ctx, tb)
        etiqueta(ctx, "PORTA EM AUTOMÁTICO" if tb > 0.5 else "PORTA EM MANUAL", W / 2, 230, VERM if tb > 0.5 else VERDE, BRANCO, tam=26)
        k = janela(tl, 4.8, 5.4)
        if k > 0: etiqueta(ctx, "barra presa no piso", W / 2, 900, NAVY, BRANCO, tam=22, a=k)
    elif nome == "emergencia":
        abre = janela(tl, 2.0, 3.2); infla = clamp((tl - 3.2) / 2.2)
        aviao_lateral(ctx, abre, infla)
        if infla >= 1: etiqueta(ctx, "infla sozinha", 190, 880, VERM, BRANCO, tam=22, a=janela(tl, 5.4, 5.9))
        texto_c(ctx, "EMERGÊNCIA", W / 2, 210, 30, VERM, janela(tl, 0.3, 0.8))
    elif nome == "quando":
        texto_c(ctx, "Quando colocar em automático?", W / 2, 250, 44, NAVY)
        lista_quando(ctx, tl)
    elif nome == "cross":
        aviao_topo(ctx, tl, cy=590)
        texto_c(ctx, "CROSS-CHECK", W / 2, 180, 30, VERM, janela(tl, 0.2, 0.7))
    elif nome == "desarmar":
        tb = 1 - janela(tl, 6.0, 7.8)
        abre = janela(tl, 8.4, 9.6)
        corte_lateral(ctx, tb, porta_abre=abre)
        etiqueta(ctx, "PORTA EM AUTOMÁTICO" if tb > 0.5 else "PORTA EM MANUAL", W / 2, 230, VERM if tb > 0.5 else VERDE, BRANCO, tam=26)
        k = janela(tl, 9.6, 10.1)
        if k > 0: etiqueta(ctx, "abre sem inflar", W / 2, 880, VERDE, BRANCO, tam=22, a=k)
    elif nome == "resumo":
        for i, (tit, sub, c) in enumerate((("AUTOMÁTICO", "escorregadeira pronta para evacuação", VERM), ("MANUAL", "a porta abre sem inflar", VERDE))):
            k = janela(tl, 0.3 + i * 1.4, 0.9 + i * 1.4)
            y = 300 + i * 260 + (1 - k) * 30
            cor(ctx, BRANCO, k); rrect(ctx, 64, y, W - 128, 210, 32); ctx.fill()
            cor(ctx, c, k); rrect(ctx, 64, y, 16, 210, 8); ctx.fill()
            fonte(ctx, 24); cor(ctx, NAVY2, k); ctx.move_to(112, y + 58); ctx.show_text("PORTA EM")
            fonte(ctx, 52); cor(ctx, c, k); ctx.move_to(112, y + 118); ctx.show_text(tit)
            fonte(ctx, 26, cairo.FONT_WEIGHT_NORMAL); cor(ctx, NAVY, k); ctx.move_to(112, y + 166); ctx.show_text(sub)
        k = janela(tl, 3.8, 4.6)
        texto_c(ctx, "Treine com os simulados ANAC", W / 2, 900, 30, NAVY, k)
        texto_c(ctx, "cabincrew.com.br", W / 2, 946, 30, VERM, k)

def quadro(t):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf)
    ctx.set_antialias(cairo.ANTIALIAS_BEST)
    moldura(ctx, t)
    for nome, a, b in CENAS:
        if a <= t < b or (nome == CENAS[-1][0] and t >= a):
            # transição: entra com fade nos primeiros 0,35 s
            ctx.push_group()
            cena(ctx, nome, t, t - a)
            ctx.pop_group_to_source()
            ctx.paint_with_alpha(clamp((t - a) / 0.35) if a > 0 else 1.0)
            break
    legenda(ctx, t)
    return surf

def render_cena(nome, a, b, destino):
    tmp = destino.replace(".mp4", ".tmp.mp4")
    n = round((b - a) * FPS)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", tmp], stdin=subprocess.PIPE)
    for i in range(n):
        s = quadro(a + i / FPS); s.flush()
        p.stdin.write(bytes(s.get_data()))
    p.stdin.close()
    if p.wait() == 0: os.replace(tmp, destino)
    else: raise SystemExit(f"ffmpeg falhou em {nome}")

if __name__ == "__main__":
    modo = sys.argv[1]
    if modo == "quadros":
        os.makedirs(f"{AQUI}/quadros", exist_ok=True)
        for s in sys.argv[2:]:
            quadro(float(s)).write_to_png(f"{AQUI}/quadros/q{s}.png")
    elif modo == "render":
        os.makedirs(f"{AQUI}/cenas", exist_ok=True)
        lista = []
        for i, (nome, a, b) in enumerate(CENAS):
            dest = f"{AQUI}/cenas/{i:02d}_{nome}.mp4"; render_cena(nome, a, b, dest); lista.append(dest)
            print("ok", nome, flush=True)
        with open(f"{AQUI}/cenas/lista.txt", "w") as f:
            f.write("".join(f"file '{x}'\n" for x in lista))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{AQUI}/cenas/lista.txt", "-c", "copy",
                        "-movflags", "+faststart", f"{AQUI}/final.tmp.mp4"], check=True)
        os.replace(f"{AQUI}/final.tmp.mp4", f"{AQUI}/final.mp4")
        print("final ok")
