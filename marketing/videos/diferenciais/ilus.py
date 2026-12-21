"""Ilustrações desenhadas (cairo) dos vídeos de diferenciais, no estilo do vídeo das portas.
Cada cena desenha numa caixa de 640 x 740 (origem no canto de cima, à esquerda). Função: cena(ctx, tl, d)."""
import math
from dif_base import (cairo, NAVY, NAVY2, VERM, BRANCO, CINZA, CINZA2, VERDE, AMARELO, clamp, ease, ease_out, cor, rrect, fonte)
from dif_base import texto_c as _texto_c


def texto_c(ctx, *a, **kw):
    _texto_c(ctx, *a, **kw); ctx.new_path()

NORMAL = cairo.FONT_WEIGHT_NORMAL
CL = (0.91, 0.92, 0.95)          # cinza claro (linhas de texto)
VERDE_CL = (0.89, 0.96, 0.92)
VERM_CL = (0.99, 0.9, 0.92)
AMAR_CL = (1.0, 0.96, 0.84)
AZUL = (0.2, 0.45, 0.85)
PELE = (0.93, 0.76, 0.64)
CABELO = (0.25, 0.17, 0.13)
BW, BH = 640, 740


def k(tl, a, dur=0.4): return ease_out(clamp((tl - a) / dur))
def kk(tl, a, dur=0.4): return ease(clamp((tl - a) / dur))


def pop(ctx, cx, cy, s):
    s = max(s, 0.001); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy)


def texto(ctx, s, x, y, tam, c=NAVY, a=1.0, peso=cairo.FONT_WEIGHT_BOLD):
    fonte(ctx, tam, peso); cor(ctx, c, a); ctx.move_to(x, y); ctx.show_text(s); ctx.new_path()
    return ctx.text_extents(s)[4]


def larg(ctx, s, tam, peso=cairo.FONT_WEIGHT_BOLD):
    fonte(ctx, tam, peso); return ctx.text_extents(s)[4]


def quebra(ctx, s, lw, tam, peso=cairo.FONT_WEIGHT_BOLD):
    fonte(ctx, tam, peso); linhas, atual = [], ""
    for p in s.split():
        t = (atual + " " + p).strip()
        if ctx.text_extents(t)[4] > lw and atual: linhas.append(atual); atual = p
        else: atual = t
    return linhas + [atual]


def paragrafo(ctx, s, x, y, lw, tam, c=NAVY, a=1.0, peso=cairo.FONT_WEIGHT_BOLD, lh=1.3):
    ls = quebra(ctx, s, lw, tam, peso)
    for i, l in enumerate(ls): texto(ctx, l, x, y + i * tam * lh, tam, c, a, peso)
    return len(ls) * tam * lh


def cartao(ctx, x, y, w, h, a=1.0, fundo=BRANCO, r=22, borda=None):
    cor(ctx, NAVY, 0.10 * a); rrect(ctx, x, y + 7, w, h, r); ctx.fill()
    cor(ctx, fundo, a); rrect(ctx, x, y, w, h, r); ctx.fill()
    if borda: cor(ctx, borda, a); ctx.set_line_width(3); rrect(ctx, x, y, w, h, r); ctx.stroke()


def barras(ctx, x, y, larguras, a=1.0, c=CL, h=12, esp=24):
    for i, w in enumerate(larguras):
        cor(ctx, c, a); rrect(ctx, x, y + i * esp, w, h, h / 2); ctx.fill()


def botao(ctx, x, y, w, h, s, fundo=VERM, frente=BRANCO, a=1.0, tam=20):
    cor(ctx, fundo, a); rrect(ctx, x, y, w, h, h / 2); ctx.fill()
    texto_c(ctx, s, x + w / 2, y + h / 2 + tam * 0.36, tam, frente, a)


def pilula(ctx, s, cx, cy, fundo, frente, tam=22, a=1.0, pad=18, h=None):
    w = larg(ctx, s, tam); h = h or tam * 1.9
    cor(ctx, fundo, a); rrect(ctx, cx - w / 2 - pad, cy - h / 2, w + pad * 2, h, h / 2); ctx.fill()
    cor(ctx, frente, a); ctx.move_to(cx - w / 2, cy + tam * 0.36); ctx.show_text(s); ctx.new_path()
    return w + pad * 2


def check(ctx, x, y, s, c=BRANCO, lw=4, prog=1.0):
    ctx.set_line_width(lw); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND); cor(ctx, c)
    p1, p2, p3 = (x - s * 0.45, y), (x - s * 0.1, y + s * 0.35), (x + s * 0.5, y - s * 0.35)
    ctx.move_to(*p1)
    if prog < 0.4: q = prog / 0.4; ctx.line_to(p1[0] + (p2[0] - p1[0]) * q, p1[1] + (p2[1] - p1[1]) * q)
    else:
        q = (prog - 0.4) / 0.6; ctx.line_to(*p2); ctx.line_to(p2[0] + (p3[0] - p2[0]) * q, p2[1] + (p3[1] - p2[1]) * q)
    ctx.stroke()


def bola_check(ctx, x, y, r, a=1.0, c=VERDE, prog=1.0):
    if a <= 0: return
    ctx.save(); pop(ctx, x, y, 0.6 + 0.4 * a); cor(ctx, c, a); ctx.arc(x, y, r, 0, 2 * math.pi); ctx.fill()
    if prog > 0: check(ctx, x, y, r * 0.95, BRANCO, max(2, r * 0.2), prog)
    ctx.restore()


def bola_x(ctx, x, y, r, a=1.0, c=VERM):
    if a <= 0: return
    ctx.save(); pop(ctx, x, y, 0.6 + 0.4 * a); cor(ctx, c, a); ctx.arc(x, y, r, 0, 2 * math.pi); ctx.fill()
    cor(ctx, BRANCO, a); ctx.set_line_width(max(2, r * 0.2)); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    d = r * 0.4; ctx.move_to(x - d, y - d); ctx.line_to(x + d, y + d); ctx.move_to(x + d, y - d); ctx.line_to(x - d, y + d); ctx.stroke()
    ctx.restore()


def toque(ctx, x, y, tl):
    if tl < -0.45 or tl > 0.9: return
    if tl < 0:
        q = ease_out(clamp((tl + 0.45) / 0.45)); cor(ctx, NAVY, 0.3 * q); ctx.arc(x, y, 26, 0, 2 * math.pi); ctx.fill()
        cor(ctx, BRANCO, 0.85 * q); ctx.set_line_width(3); ctx.arc(x, y, 26, 0, 2 * math.pi); ctx.stroke(); return
    q = clamp(tl / 0.6)
    cor(ctx, VERM, 0.45 * (1 - q)); ctx.arc(x, y, 26 + 40 * q, 0, 2 * math.pi); ctx.fill()
    cor(ctx, NAVY, 0.3 * (1 - q)); ctx.arc(x, y, 22, 0, 2 * math.pi); ctx.fill()


# ---------------------------------------------------------------- celular, laptop
def tel_ini(ctx, x, y, w, h, a=1.0, fundo=BRANCO):
    cor(ctx, NAVY, 0.14 * a); rrect(ctx, x - 12, y + 6, w + 24, h + 24, 44); ctx.fill()
    cor(ctx, NAVY, a); rrect(ctx, x - 12, y - 12, w + 24, h + 24, 44); ctx.fill()
    ctx.save(); rrect(ctx, x, y, w, h, 34); ctx.clip(); cor(ctx, fundo, a); ctx.paint()


def tel_fim(ctx, x, y, w, a=1.0):
    ctx.restore(); cor(ctx, NAVY, a); rrect(ctx, x + w / 2 - 44, y + 8, 88, 22, 11); ctx.fill()


def topo_site(ctx, x, y, w, titulo, sub=None, h=150):
    cor(ctx, NAVY); ctx.rectangle(x, y, w, h); ctx.fill()
    cor(ctx, VERM); ctx.arc(x + 30, y + 52, 9, 0, 2 * math.pi); ctx.fill()
    texto(ctx, "CABIN", x + 44, y + 59, 17, BRANCO); texto(ctx, "CREW", x + 44 + larg(ctx, "CABIN", 17), y + 59, 17, BRANCO, 1, NORMAL)
    texto(ctx, titulo, x + 22, y + 102, 24, BRANCO)
    if sub: texto(ctx, sub, x + 22, y + 130, 15, (0.8, 0.83, 0.9), 1, NORMAL)


def laptop(ctx, cx, cy, w, a=1.0):
    """Desenha o notebook e devolve (x, y, w, h) da tela, com o recorte ativo (chamar ctx.restore())."""
    h = w * 0.62
    x, y = cx - w / 2, cy - h / 2
    cor(ctx, NAVY, a); rrect(ctx, x - 14, y - 14, w + 28, h + 28, 18); ctx.fill()
    cor(ctx, CINZA2, a); ctx.move_to(x - 60, y + h + 14); ctx.line_to(x + w + 60, y + h + 14); ctx.line_to(x + w + 40, y + h + 40); ctx.line_to(x - 40, y + h + 40); ctx.close_path(); ctx.fill()
    cor(ctx, CINZA, a); rrect(ctx, cx - 50, y + h + 14, 100, 8, 4); ctx.fill()
    ctx.save(); rrect(ctx, x, y, w, h, 6); ctx.clip(); cor(ctx, BRANCO, a); ctx.paint()
    return x, y, w, h


# ---------------------------------------------------------------- ícones
def robo(ctx, cx, cy, s, a=1.0, t=0.0, olho=VERM):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s)
    cor(ctx, NAVY, a); ctx.set_line_width(6); ctx.move_to(0, -78); ctx.line_to(0, -55); ctx.stroke()
    cor(ctx, VERM, a); ctx.arc(0, -84, 10, 0, 2 * math.pi); ctx.fill()
    cor(ctx, NAVY, a); rrect(ctx, -70, -55, 140, 110, 34); ctx.fill()
    cor(ctx, NAVY, a); rrect(ctx, -86, -18, 18, 40, 8); ctx.fill(); rrect(ctx, 68, -18, 18, 40, 8); ctx.fill()
    cor(ctx, BRANCO, a); rrect(ctx, -52, -34, 104, 60, 22); ctx.fill()
    pis = 0.15 if (t % 3.0) > 2.85 else 1.0
    cor(ctx, olho, a)
    for ox in (-22, 22):
        ctx.save(); ctx.translate(ox, -6); ctx.scale(1, pis); ctx.arc(0, 0, 10, 0, 2 * math.pi); ctx.restore(); ctx.fill()
    cor(ctx, BRANCO, a * 0.9); rrect(ctx, -22, 34, 44, 8, 4); ctx.fill()
    ctx.restore()


def documento(ctx, x, y, w, h, a=1.0, titulo="CURRÍCULO", foto=True):
    cartao(ctx, x, y, w, h, a, r=14)
    texto(ctx, titulo, x + 24, y + 44, 22, NAVY, a)
    if foto:
        cor(ctx, CL, a); rrect(ctx, x + w - 92, y + 20, 68, 80, 10); ctx.fill()
        cor(ctx, CINZA, a); ctx.arc(x + w - 58, y + 50, 16, 0, 2 * math.pi); ctx.fill()
        ctx.arc(x + w - 58, y + 96, 28, math.pi, 2 * math.pi); ctx.fill()
    blocos = [(y + 80, [w * 0.45, w * 0.3]), (y + 150, [w * 0.7, w * 0.6, w * 0.65]), (y + 260, [w * 0.72, w * 0.5, w * 0.68]), (y + 370, [w * 0.55, w * 0.4])]
    for by, ls in blocos:
        if by + 40 > y + h: break
        cor(ctx, VERM, a); rrect(ctx, x + 24, by, 90, 12, 6); ctx.fill()
        barras(ctx, x + 24, by + 26, ls, a)


def estrela(ctx, cx, cy, r, c=AMARELO, a=1.0, cheia=True, rot=0.0):
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot)
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5; rr = r if i % 2 == 0 else r * 0.45
        (ctx.line_to if i else ctx.move_to)(rr * math.cos(ang), rr * math.sin(ang))
    ctx.close_path(); ctx.restore()
    if cheia: cor(ctx, c, a); ctx.fill()
    else: cor(ctx, CINZA, a); ctx.set_line_width(3); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke()


def coracao(ctx, cx, cy, r, c=VERM, a=1.0, cheio=True):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(r / 16, r / 16)
    ctx.move_to(0, 14); ctx.curve_to(-20, 0, -16, -16, 0, -6); ctx.curve_to(16, -16, 20, 0, 0, 14); ctx.close_path(); ctx.restore()
    if cheio: cor(ctx, c, a); ctx.fill()
    else: cor(ctx, CINZA, a); ctx.set_line_width(2.5); ctx.stroke()


def cronometro(ctx, cx, cy, r, frac, a=1.0, c=VERM):
    cor(ctx, NAVY, 0.1 * a); ctx.arc(cx, cy + 7, r, 0, 2 * math.pi); ctx.fill()
    cor(ctx, BRANCO, a); ctx.arc(cx, cy, r, 0, 2 * math.pi); ctx.fill()
    cor(ctx, c, a); ctx.move_to(cx, cy); ctx.arc(cx, cy, r * 0.86, -math.pi / 2, -math.pi / 2 + 2 * math.pi * frac); ctx.close_path(); ctx.fill()
    cor(ctx, BRANCO, a); ctx.arc(cx, cy, r * 0.64, 0, 2 * math.pi); ctx.fill()
    cor(ctx, NAVY, a); rrect(ctx, cx - r * 0.12, cy - r - r * 0.24, r * 0.24, r * 0.16, 4); ctx.fill()
    ctx.set_line_width(r * 0.06); ctx.move_to(cx, cy - r - 0.1 * r); ctx.line_to(cx, cy - r + 0.04 * r); ctx.stroke()


def sino(ctx, cx, cy, s, a=1.0, ang=0.0, c=AMARELO):
    ctx.save(); ctx.translate(cx, cy - 40 * s); ctx.rotate(ang); ctx.translate(0, 40 * s); ctx.scale(s, s)
    cor(ctx, c, a); ctx.move_to(-38, 20); ctx.curve_to(-38, -50, 38, -50, 38, 20); ctx.line_to(48, 32); ctx.line_to(-48, 32); ctx.close_path(); ctx.fill()
    ctx.arc(0, 42, 11, 0, 2 * math.pi); ctx.fill(); ctx.arc(0, -44, 7, 0, 2 * math.pi); ctx.fill()
    ctx.restore()


def bandeira_report(ctx, x, y, s, c=VERM, a=1.0):
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    cor(ctx, NAVY, a); rrect(ctx, -3, -30, 6, 62, 3); ctx.fill()
    cor(ctx, c, a); ctx.move_to(3, -28); ctx.curve_to(18, -34, 26, -20, 40, -24); ctx.line_to(40, 2); ctx.curve_to(26, 6, 18, -8, 3, -2); ctx.close_path(); ctx.fill()
    ctx.restore()


def balao(ctx, x, y, w, h, c=BRANCO, a=1.0, cauda="esq", borda=None):
    cor(ctx, NAVY, 0.1 * a); rrect(ctx, x, y + 6, w, h, 22); ctx.fill()
    cor(ctx, c, a); rrect(ctx, x, y, w, h, 22); ctx.fill()
    if cauda == "esq": ctx.move_to(x + 26, y + h - 2); ctx.line_to(x + 12, y + h + 22); ctx.line_to(x + 52, y + h - 2)
    else: ctx.move_to(x + w - 26, y + h - 2); ctx.line_to(x + w - 12, y + h + 22); ctx.line_to(x + w - 52, y + h - 2)
    ctx.close_path(); ctx.fill()
    if borda: cor(ctx, borda, a); ctx.set_line_width(3); rrect(ctx, x, y, w, h, 22); ctx.stroke()


def avatar(ctx, cx, cy, r, fundo=CL, a=1.0, cabelo=CABELO, coque=False, camisa=NAVY):
    ctx.save(); ctx.arc(cx, cy, r, 0, 2 * math.pi); ctx.clip()
    cor(ctx, fundo, a); ctx.paint()
    cor(ctx, camisa, a); ctx.arc(cx, cy + r * 1.05, r * 0.78, math.pi, 2 * math.pi); ctx.fill()
    cor(ctx, PELE, a); ctx.arc(cx, cy - r * 0.12, r * 0.38, 0, 2 * math.pi); ctx.fill()
    cor(ctx, cabelo, a); ctx.arc(cx, cy - r * 0.2, r * 0.4, math.pi, 2 * math.pi); ctx.fill()
    if coque: ctx.arc(cx, cy - r * 0.62, r * 0.18, 0, 2 * math.pi); ctx.fill()
    rosto(ctx, cx, cy - r * 0.08, r * 0.38, a)
    ctx.restore()


def rosto(ctx, cx, cy, r, a=1.0):
    cor(ctx, (0.2, 0.15, 0.15), a)
    for dx in (-0.36, 0.36): ctx.arc(cx + dx * r, cy - 0.05 * r, 0.1 * r, 0, 2 * math.pi); ctx.fill()
    ctx.set_line_width(max(1.2, 0.1 * r)); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.arc(cx, cy + 0.18 * r, 0.32 * r, 0.2 * math.pi, 0.8 * math.pi); ctx.stroke()


def bandeira_eua(ctx, x, y, w, h, a=1.0):
    ctx.save(); rrect(ctx, x, y, w, h, 8); ctx.clip()
    for i in range(7):
        cor(ctx, VERM if i % 2 == 0 else BRANCO, a); ctx.rectangle(x, y + i * h / 7, w, h / 7 + 1); ctx.fill()
    cor(ctx, (0.15, 0.25, 0.55), a); ctx.rectangle(x, y, w * 0.44, h * 4 / 7); ctx.fill()
    cor(ctx, BRANCO, a)
    for i in range(3):
        for j in range(4): ctx.arc(x + w * 0.06 + j * w * 0.1, y + h * 0.1 + i * h * 0.16, 2.2 * w / 120, 0, 2 * math.pi); ctx.fill()
    ctx.restore()


def bandeira_esp(ctx, x, y, w, h, a=1.0):
    ctx.save(); rrect(ctx, x, y, w, h, 8); ctx.clip()
    cor(ctx, (0.78, 0.07, 0.12), a); ctx.paint()
    cor(ctx, (1.0, 0.77, 0.0), a); ctx.rectangle(x, y + h / 4, w, h / 2); ctx.fill()
    ctx.restore()


def microfone(ctx, cx, cy, s, c=NAVY, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); cor(ctx, c, a)
    rrect(ctx, -14, -38, 28, 50, 14); ctx.fill()
    ctx.set_line_width(5); ctx.arc(0, -2, 24, 0, math.pi); ctx.stroke()
    ctx.move_to(0, 22); ctx.line_to(0, 36); ctx.stroke(); ctx.move_to(-14, 36); ctx.line_to(14, 36); ctx.stroke()
    ctx.restore()


def fone(ctx, cx, cy, s, c=NAVY, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); cor(ctx, c, a)
    ctx.set_line_width(7); ctx.arc(0, 4, 30, math.pi, 2 * math.pi); ctx.stroke()
    rrect(ctx, -38, 0, 16, 30, 7); ctx.fill(); rrect(ctx, 22, 0, 16, 30, 7); ctx.fill()
    ctx.restore()


def lapis(ctx, cx, cy, s, c=NAVY, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.75); ctx.scale(s, s); cor(ctx, c, a)
    rrect(ctx, -10, -36, 20, 54, 4); ctx.fill(); ctx.move_to(-10, 20); ctx.line_to(10, 20); ctx.line_to(0, 38); ctx.close_path(); ctx.fill()
    ctx.restore()


def livro(ctx, cx, cy, s, c=NAVY, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); cor(ctx, c, a)
    ctx.move_to(0, -22); ctx.curve_to(-14, -30, -30, -30, -40, -26); ctx.line_to(-40, 26); ctx.curve_to(-30, 22, -14, 22, 0, 30); ctx.close_path(); ctx.fill()
    ctx.move_to(0, -22); ctx.curve_to(14, -30, 30, -30, 40, -26); ctx.line_to(40, 26); ctx.curve_to(30, 22, 14, 22, 0, 30); ctx.close_path(); ctx.fill()
    ctx.restore()


def trofeu(ctx, cx, cy, s, c=AMARELO, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); cor(ctx, c, a)
    ctx.move_to(-34, -40); ctx.line_to(34, -40); ctx.curve_to(34, 0, 18, 14, 0, 16); ctx.curve_to(-18, 14, -34, 0, -34, -40); ctx.fill()
    ctx.set_line_width(7); ctx.arc(-34, -22, 14, math.pi * 0.5, math.pi * 1.5); ctx.stroke(); ctx.arc(34, -22, 14, -math.pi * 0.5, math.pi * 0.5); ctx.stroke()
    rrect(ctx, -6, 14, 12, 18, 2); ctx.fill(); rrect(ctx, -24, 30, 48, 12, 4); ctx.fill()
    ctx.restore()


def calendario(ctx, cx, cy, s, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s)
    cor(ctx, BRANCO, a); rrect(ctx, -40, -34, 80, 72, 12); ctx.fill()
    cor(ctx, VERM, a); rrect(ctx, -40, -34, 80, 22, 10); ctx.fill(); ctx.rectangle(-40, -20, 80, 8); ctx.fill()
    cor(ctx, NAVY, a); rrect(ctx, -24, -44, 8, 20, 4); ctx.fill(); rrect(ctx, 16, -44, 8, 20, 4); ctx.fill()
    ctx.restore()


def camera_tripe(ctx, cx, cy, s, a=1.0, rec=True, t=0.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s)
    cor(ctx, NAVY, a); ctx.set_line_width(8); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for dx in (-70, 0, 70): ctx.move_to(0, 60); ctx.line_to(dx, 220); ctx.stroke()
    rrect(ctx, -10, 40, 20, 30, 4); ctx.fill()
    rrect(ctx, -70, -70, 140, 120, 22); ctx.fill()
    cor(ctx, (0.35, 0.4, 0.55), a); ctx.arc(0, -10, 38, 0, 2 * math.pi); ctx.fill()
    cor(ctx, NAVY2, a); ctx.arc(0, -10, 24, 0, 2 * math.pi); ctx.fill()
    cor(ctx, BRANCO, 0.5 * a); ctx.arc(-9, -19, 7, 0, 2 * math.pi); ctx.fill()
    if rec and (t % 1.0) < 0.6: cor(ctx, VERM, a); ctx.arc(46, -48, 9, 0, 2 * math.pi); ctx.fill()
    ctx.restore()


def ring_light(ctx, cx, cy, r, a=1.0):
    g = cairo.RadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.5)
    g.add_color_stop_rgba(0, 1, 0.97, 0.88, 0.0); g.add_color_stop_rgba(0.4, 1, 0.97, 0.88, 0.35 * a); g.add_color_stop_rgba(1, 1, 0.97, 0.88, 0)
    ctx.set_source(g); ctx.arc(cx, cy, r * 1.5, 0, 2 * math.pi); ctx.fill()
    cor(ctx, (1, 0.98, 0.9), a); ctx.set_line_width(r * 0.16); ctx.arc(cx, cy, r, 0, 2 * math.pi); ctx.stroke()


def aviao_mini(ctx, cx, cy, s, ang=0.0, c=NAVY, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.scale(s, s); cor(ctx, c, a)
    rrect(ctx, -30, -6, 60, 12, 6); ctx.fill()
    ctx.move_to(-4, -4); ctx.line_to(-16, -30); ctx.line_to(-6, -30); ctx.line_to(12, -4); ctx.close_path(); ctx.fill()
    ctx.move_to(-4, 4); ctx.line_to(-16, 30); ctx.line_to(-6, 30); ctx.line_to(12, 4); ctx.close_path(); ctx.fill()
    ctx.move_to(-26, -4); ctx.line_to(-34, -16); ctx.line_to(-28, -16); ctx.line_to(-18, -4); ctx.close_path(); ctx.fill()
    ctx.move_to(-26, 4); ctx.line_to(-34, 16); ctx.line_to(-28, 16); ctx.line_to(-18, 4); ctx.close_path(); ctx.fill()
    ctx.restore()


def lupa(ctx, cx, cy, s, c=NAVY, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); cor(ctx, c, a)
    ctx.set_line_width(9); ctx.arc(0, 0, 30, 0, 2 * math.pi); ctx.stroke()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_width(13); ctx.move_to(22, 22); ctx.line_to(48, 48); ctx.stroke()
    ctx.restore()


def cadeado(ctx, cx, cy, s, aberto=0.0, c=NAVY, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); cor(ctx, c, a)
    ctx.set_line_width(9); ctx.save(); ctx.translate(0, -18 * aberto); ctx.arc(0, -14, 22, math.pi, 2 * math.pi); ctx.line_to(22, 0); ctx.restore(); ctx.move_to(-22, -14); ctx.line_to(-22, 0); ctx.stroke()
    rrect(ctx, -34, -4, 68, 52, 10); ctx.fill()
    cor(ctx, BRANCO, a); ctx.arc(0, 18, 7, 0, 2 * math.pi); ctx.fill()
    ctx.restore()


def onda(ctx, x, y, w, h, t, c=VERM, a=1.0, n=24):
    for i in range(n):
        hh = h * (0.25 + 0.75 * abs(math.sin(t * 5 + i * 0.7) * math.sin(i * 1.3 + 0.4)))
        cor(ctx, c, a); rrect(ctx, x + i * w / n, y - hh / 2, w / n * 0.55, hh, w / n * 0.27); ctx.fill()


def seta(ctx, x1, y1, x2, y2, c=VERM, a=1.0, lw=6):
    cor(ctx, c, a); ctx.set_line_width(lw); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.move_to(x1, y1); ctx.line_to(x2, y2); ctx.stroke()
    ang = math.atan2(y2 - y1, x2 - x1)
    ctx.move_to(x2, y2); ctx.line_to(x2 - 18 * math.cos(ang - 0.5), y2 - 18 * math.sin(ang - 0.5)); ctx.line_to(x2 - 18 * math.cos(ang + 0.5), y2 - 18 * math.sin(ang + 0.5)); ctx.close_path(); ctx.fill()


def radio(ctx, x, y, s, marcado, a=1.0, tam=19, w=360):
    cor(ctx, VERM_CL if marcado else BRANCO, a); rrect(ctx, x, y, w, 50, 14); ctx.fill()
    cor(ctx, VERM if marcado else CL, a); ctx.set_line_width(2.5); rrect(ctx, x, y, w, 50, 14); ctx.stroke()
    cor(ctx, VERM if marcado else CINZA, a); ctx.set_line_width(3); ctx.arc(x + 26, y + 25, 10, 0, 2 * math.pi); ctx.stroke()
    if marcado: ctx.arc(x + 26, y + 25, 5, 0, 2 * math.pi); ctx.fill()
    texto(ctx, s, x + 48, y + 32, tam, NAVY, a, NORMAL if not marcado else cairo.FONT_WEIGHT_BOLD)


def alternativa(ctx, x, y, w, letra, s, estado=None, a=1.0):
    """estado: None, 'certa', 'errada', 'marcada'."""
    fundo, borda, cl = BRANCO, CL, CL
    if estado == "certa": fundo, borda, cl = VERDE_CL, VERDE, VERDE
    elif estado == "errada": fundo, borda, cl = VERM_CL, VERM, VERM
    elif estado == "marcada": fundo, borda, cl = (0.93, 0.94, 0.98), NAVY, NAVY
    cor(ctx, fundo, a); rrect(ctx, x, y, w, 52, 14); ctx.fill()
    cor(ctx, borda, a); ctx.set_line_width(2.5); rrect(ctx, x, y, w, 52, 14); ctx.stroke()
    cor(ctx, cl, a); ctx.arc(x + 28, y + 26, 15, 0, 2 * math.pi); ctx.fill()
    texto_c(ctx, letra, x + 28, y + 33, 17, BRANCO if estado else NAVY2, a)
    texto(ctx, s, x + 54, y + 33, 17, NAVY, a, NORMAL)


def progresso(ctx, x, y, w, frac, c=VERM, a=1.0, h=14):
    cor(ctx, CL, a); rrect(ctx, x, y, w, h, h / 2); ctx.fill()
    if frac > 0: cor(ctx, c, a); rrect(ctx, x, y, max(h, w * frac), h, h / 2); ctx.fill()


def selo(ctx, cx, cy, r, a=1.0, rot=0.0):
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot)
    n = 18
    for i in range(n * 2):
        ang = i * math.pi / n; rr = r if i % 2 == 0 else r * 0.9
        (ctx.line_to if i else ctx.move_to)(rr * math.cos(ang), rr * math.sin(ang))
    ctx.close_path(); cor(ctx, VERM, a); ctx.fill(); ctx.restore()
    cor(ctx, BRANCO, 0.6 * a); ctx.set_line_width(3); ctx.set_dash([8, 6]); ctx.arc(cx, cy, r * 0.78, 0, 2 * math.pi); ctx.stroke(); ctx.set_dash([])
