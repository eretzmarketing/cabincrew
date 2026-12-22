"""3 modelos de fundo de certificado (3508x2480, A4 deitado) + exemplo com os campos nas posições padrão do site."""
import math, cairocffi as cairo
W, H = 3508, 2480
NAVY = (0x23/255, 0x2A/255, 0x3D/255); NAVY2 = (0.17, 0.21, 0.32); VERM = (0xD1/255, 0, 0x30/255)
OURO = (0.79, 0.63, 0.29); OURO2 = (0.93, 0.82, 0.55); CREME = (0.992, 0.984, 0.965); BRANCO = (1, 1, 1); CINZA = (0.42, 0.45, 0.53)
LOGO = "/home/claude/cabincrew/public/img/logo.png"; LOGO_B = "/home/claude/cabincrew/public/img/logo-branco.png"
CAMPOS = [  # (texto, x%, y%, tamanho cqw, cor, fonte, largura%)
    ("Ana Exemplo", 50, 46, 6, (0x1f/255, 0x2a/255, 0x44/255), "Great Vibes", 80),
    ("concluiu o curso Head Hunter", 50, 58, 1.8, (0x3d/255, 0x46/255, 0x60/255), "Playfair Display", 70),
    ("Concluído em 22/12/2026", 30, 78, 1.4, (0x3d/255, 0x46/255, 0x60/255), "Inter", 35),
    ("Aproveitamento: 92%", 70, 78, 1.4, (0x3d/255, 0x46/255, 0x60/255), "Inter", 35),
    ("Código AB12CD34 · verifique em cabincrew.com.br/certificado", 50, 93, 0.9, (0x6b/255, 0x72/255, 0x87/255), "Inter", 80),
]


def cor(c, rgb, a=1.0): c.set_source_rgba(*rgb, a)


def fonte(c, fam, tam, peso=cairo.FONT_WEIGHT_NORMAL, slant=cairo.FONT_SLANT_NORMAL):
    c.select_font_face(fam, slant, peso); c.set_font_size(tam)


def texto_c(c, s, x, y, fam, tam, rgb, peso=cairo.FONT_WEIGHT_NORMAL, esp=0.0, a=1.0):
    fonte(c, fam, tam, peso)
    w = sum(c.text_extents(ch)[4] for ch in s) + esp * (len(s) - 1) if esp else c.text_extents(s)[4]
    cor(c, rgb, a); xx = x - w / 2
    if esp:
        for ch in s: c.move_to(xx, y); c.show_text(ch); xx += c.text_extents(ch)[4] + esp
    else: c.move_to(xx, y); c.show_text(s)
    c.new_path()


def rrect(c, x, y, w, h, r):
    c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); c.close_path()


def logo(c, cx, cy, w, branco=False):
    im = cairo.ImageSurface.create_from_png(LOGO_B if branco else LOGO); s = w / im.get_width()
    c.save(); c.translate(cx - w / 2, cy - im.get_height() * s / 2); c.scale(s, s); c.set_source_surface(im, 0, 0)
    c.get_source().set_filter(cairo.FILTER_BEST); c.paint(); c.restore()


def aviao(c, cx, cy, s, ang, rgb):
    c.save(); c.translate(cx, cy); c.rotate(ang); c.scale(s, s); cor(c, rgb)
    rrect(c, -30, -6, 60, 12, 6); c.fill()
    for sg in (-1, 1):
        c.move_to(-4, 4 * sg); c.line_to(-16, 30 * sg); c.line_to(-6, 30 * sg); c.line_to(12, 4 * sg); c.close_path(); c.fill()
        c.move_to(-26, 4 * sg); c.line_to(-34, 16 * sg); c.line_to(-28, 16 * sg); c.line_to(-18, 4 * sg); c.close_path(); c.fill()
    c.restore()


def selo(c, cx, cy, r, fundo, aro, texto_cor, linha1="CABIN CREW", linha2="CERTIFICADO"):
    n = 24
    for i in range(n * 2):
        a = i * math.pi / n; rr = r if i % 2 == 0 else r * 0.92
        (c.line_to if i else c.move_to)(cx + rr * math.cos(a), cy + rr * math.sin(a))
    c.close_path(); cor(c, aro); c.fill()
    cor(c, fundo); c.arc(cx, cy, r * 0.84, 0, 2 * math.pi); c.fill()
    cor(c, aro); c.set_line_width(r * 0.02); c.arc(cx, cy, r * 0.74, 0, 2 * math.pi); c.stroke()
    # texto em volta do selo
    fonte(c, "Cinzel", r * 0.12, cairo.FONT_WEIGHT_BOLD); cor(c, texto_cor)
    txt = f"{linha1} • {linha2} • "
    raio = r * 0.6; larg = [c.text_extents(ch)[4] for ch in txt]; tot = sum(larg)
    esp = (2 * math.pi * raio - tot) / len(txt); ang = -math.pi / 2
    for ch, w in zip(txt, larg):
        a2 = ang + (w / 2) / raio
        c.save(); c.translate(cx + raio * math.cos(a2), cy + raio * math.sin(a2)); c.rotate(a2 + math.pi / 2)
        c.move_to(-w / 2, 0); c.show_text(ch); c.restore()
        ang += (w + esp) / raio
    c.new_path()
    aviao(c, cx, cy, r * 0.011, -math.pi / 4, texto_cor)
    for dx in (-1, 1):
        c.save(); c.translate(cx + dx * r * 0.3, cy); estrela(c, 0, 0, r * 0.06, texto_cor); c.restore()


def estrela(c, cx, cy, r, rgb):
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5; rr = r if i % 2 == 0 else r * 0.45
        (c.line_to if i else c.move_to)(cx + rr * math.cos(a), cy + rr * math.sin(a))
    c.close_path(); cor(c, rgb); c.fill()


def cantoneira(c, x, y, sx, sy, rgb, t):
    c.save(); c.translate(x, y); c.scale(sx, sy); cor(c, rgb); c.set_line_width(t)
    c.move_to(0, 220); c.line_to(0, 0); c.line_to(220, 0); c.stroke()
    c.move_to(40, 160); c.line_to(40, 40); c.line_to(160, 40); c.stroke()
    c.arc(40, 40, 18, 0, 2 * math.pi); c.fill()
    c.restore()


# ---------------------------------------------------------------- Modelo 1: Clássico
def modelo1(c):
    cor(c, CREME); c.paint()
    # textura de linhas finas (guilhoché simples)
    c.set_line_width(1.2)
    for i in range(0, 60):
        cor(c, OURO, 0.05); c.arc(W / 2, H / 2, 300 + i * 26, 0, 2 * math.pi); c.stroke()
    m = 66; cor(c, NAVY); c.set_line_width(44); c.rectangle(m, m, W - 2 * m, H - 2 * m); c.stroke()
    cor(c, OURO); c.set_line_width(8); c.rectangle(m + 46, m + 46, W - 2 * m - 92, H - 2 * m - 92); c.stroke()
    c.set_line_width(3); c.rectangle(m + 64, m + 64, W - 2 * m - 128, H - 2 * m - 128); c.stroke()
    for x, y, sx, sy in ((m + 120, m + 120, 1, 1), (W - m - 120, m + 120, -1, 1), (m + 120, H - m - 120, 1, -1), (W - m - 120, H - m - 120, -1, -1)):
        cantoneira(c, x, y, sx, sy, VERM, 10)
    logo(c, W / 2, 330, 760)
    texto_c(c, "CERTIFICADO", W / 2, 640, "Cinzel", 230, NAVY, cairo.FONT_WEIGHT_BOLD, esp=30)
    texto_c(c, "DE CONCLUSÃO", W / 2, 760, "Inter", 70, VERM, cairo.FONT_WEIGHT_BOLD, esp=40)
    cor(c, OURO); c.rectangle(W / 2 - 620, 820, 440, 4); c.fill(); c.rectangle(W / 2 + 180, 820, 440, 4); c.fill()
    estrela(c, W / 2, 822, 22, OURO)
    texto_c(c, "Certificamos que", W / 2, 940, "Playfair Display", 70, CINZA)
    cor(c, OURO); c.rectangle(W * 0.2, H * 0.515, W * 0.6, 4); c.fill()
    selo(c, W / 2, H * 0.8, 230, NAVY, OURO, OURO2)
    for x in (0.3, 0.7):
        cor(c, CINZA, 0.6); c.rectangle(W * x - 380, H * 0.78 + 62, 760, 3); c.fill()


# ---------------------------------------------------------------- Modelo 2: Moderno
def modelo2(c):
    cor(c, BRANCO); c.paint()
    cor(c, NAVY); c.rectangle(0, 0, W, 760); c.fill()
    g = cairo.LinearGradient(0, 0, W, 760); g.add_color_stop_rgba(0, 1, 1, 1, 0); g.add_color_stop_rgba(1, 0.82, 0, 0.19, 0.35)
    c.set_source(g); c.rectangle(0, 0, W, 760); c.fill()
    cor(c, VERM); c.move_to(W - 1300, 760); c.line_to(W - 1000, 760); c.line_to(W - 700, 0); c.line_to(W - 1000, 0); c.close_path(); c.fill()
    cor(c, VERM, 0.55); c.move_to(W - 900, 760); c.line_to(W - 780, 760); c.line_to(W - 480, 0); c.line_to(W - 600, 0); c.close_path(); c.fill()
    logo(c, 560, 230, 760, branco=True)
    fonte(c, "Inter Display", 210, cairo.FONT_WEIGHT_BOLD); cor(c, BRANCO); c.move_to(180, 520); c.show_text("Certificado"); c.new_path()
    fonte(c, "Inter", 70, cairo.FONT_WEIGHT_BOLD); cor(c, (1, 0.6, 0.68)); c.move_to(186, 640); c.show_text("DE CONCLUSÃO DE CURSO"); c.new_path()
    # trilha de voo no cabeçalho
    c.set_line_width(8); c.set_dash([30, 24]); cor(c, BRANCO, 0.5)
    c.move_to(1900, 640); c.curve_to(2300, 300, 2700, 500, 3100, 200); c.stroke(); c.set_dash([])
    aviao(c, 3160, 170, 3.2, -0.45, BRANCO)
    texto_c(c, "Certificamos que", W / 2, 930, "Inter", 72, CINZA)
    cor(c, (0.88, 0.9, 0.94)); c.rectangle(W * 0.18, H * 0.515, W * 0.64, 6); c.fill()
    cor(c, VERM); c.rectangle(W / 2 - 120, H * 0.515, 240, 6); c.fill()
    # selo moderno
    cx, cy, r = W / 2, H * 0.8, 210
    cor(c, NAVY); c.arc(cx, cy, r, 0, 2 * math.pi); c.fill()
    cor(c, VERM); c.set_line_width(22); c.arc(cx, cy, r - 30, 0, 2 * math.pi); c.stroke()
    aviao(c, cx, cy - 55, 2.6, -math.pi / 2, BRANCO)
    texto_c(c, "CABIN CREW", cx, cy + 96, "Inter", 30, BRANCO, cairo.FONT_WEIGHT_BOLD, esp=4)
    for x in (0.3, 0.7):
        cor(c, (0.85, 0.87, 0.92)); c.rectangle(W * x - 380, H * 0.78 + 62, 760, 4); c.fill()
    cor(c, NAVY); c.rectangle(0, H - 70, W, 70); c.fill(); cor(c, VERM); c.rectangle(0, H - 70, W * 0.3, 70); c.fill()


# ---------------------------------------------------------------- Modelo 3: Aviação (asas)
def asas(c, cx, cy, s, rgb):
    c.save(); c.translate(cx, cy); c.scale(s, s); cor(c, rgb)
    for sg in (-1, 1):
        for i in range(6):
            y = -40 + i * 22; x0 = 70; x1 = 520 - i * 70
            c.move_to(sg * x0, y); c.line_to(sg * x1, y - 30 + i * 4); c.line_to(sg * (x1 - 40), y + 14); c.line_to(sg * x0, y + 16); c.close_path(); c.fill()
    c.arc(0, 0, 90, 0, 2 * math.pi); c.fill()
    c.restore()


def modelo3(c):
    g = cairo.LinearGradient(0, 0, 0, H); g.add_color_stop_rgb(0, 0.95, 0.965, 0.985); g.add_color_stop_rgb(1, 1, 1, 1)
    c.set_source(g); c.paint()
    # pontos do "mapa"
    for i in range(0, W, 46):
        for j in range(0, int(H * 0.34), 46):
            v = math.sin(i * 0.0021) * math.cos(j * 0.006 + i * 0.001) + math.sin(i * 0.0007 + j * 0.003)
            if v > 0.6: cor(c, NAVY, 0.10); c.arc(i, j, 7, 0, 2 * math.pi); c.fill()
    # rota tracejada com avião
    c.set_line_width(7); c.set_dash([28, 22]); cor(c, VERM, 0.7)
    P = [(150, 900), (900, -150), (2600, -150), (3360, 900)]
    c.move_to(*P[0]); c.curve_to(*P[1], *P[2], *P[3]); c.stroke(); c.set_dash([])
    t = 0.8; bx = sum(cf * p[0] for cf, p in zip(((1-t)**3, 3*(1-t)**2*t, 3*(1-t)*t*t, t**3), P)); by = sum(cf * p[1] for cf, p in zip(((1-t)**3, 3*(1-t)**2*t, 3*(1-t)*t*t, t**3), P))
    dx = 3*(1-t)**2*(P[1][0]-P[0][0]) + 6*(1-t)*t*(P[2][0]-P[1][0]) + 3*t*t*(P[3][0]-P[2][0]); dy = 3*(1-t)**2*(P[1][1]-P[0][1]) + 6*(1-t)*t*(P[2][1]-P[1][1]) + 3*t*t*(P[3][1]-P[2][1])
    cor(c, (0.95, 0.965, 0.985)); c.arc(bx, by, 120, 0, 2 * math.pi); c.fill()
    aviao(c, bx, by, 3.4, math.atan2(dy, dx), VERM)
    for x, y in (P[0], P[3]): cor(c, VERM); c.arc(x, y, 22, 0, 2 * math.pi); c.fill()
    # moldura fina
    cor(c, NAVY); c.set_line_width(10); rrect(c, 70, 70, W - 140, H - 140, 50); c.stroke()
    cor(c, OURO); c.set_line_width(4); rrect(c, 110, 110, W - 220, H - 220, 36); c.stroke()
    logo(c, W / 2, 345, 680)
    texto_c(c, "CERTIFICADO", W / 2, 600, "Playfair Display", 210, NAVY, cairo.FONT_WEIGHT_BOLD, esp=16)
    texto_c(c, "DE CONCLUSÃO", W / 2, 720, "Inter", 64, OURO, cairo.FONT_WEIGHT_BOLD, esp=36)
    texto_c(c, "Certificamos que", W / 2, 930, "Playfair Display", 70, CINZA)
    cor(c, OURO); c.rectangle(W * 0.2, H * 0.515, W * 0.6, 4); c.fill()
    asas(c, W / 2, H * 0.8, 0.72, OURO)
    cor(c, NAVY); c.arc(W / 2, H * 0.8, 80, 0, 2 * math.pi); c.fill()
    aviao(c, W / 2, H * 0.8, 1.9, -math.pi / 2, OURO2)
    texto_c(c, "CABIN CREW", W / 2, H * 0.8 + 190, "Cinzel", 46, NAVY, cairo.FONT_WEIGHT_BOLD, esp=10)
    for x in (0.27, 0.73):
        cor(c, (0.8, 0.82, 0.88)); c.rectangle(W * x - 360, H * 0.78 + 62, 720, 3); c.fill()


def campos(c):
    for s, x, y, t, rgb, fam, larg in CAMPOS:
        tam = t / 100 * W
        texto_c(c, s, W * x / 100, H * y / 100 + tam * 0.35, fam, tam, rgb)


if __name__ == "__main__":
    import os
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    for n, f in ((1, modelo1), (2, modelo2), (3, modelo3)):
        for exemplo in (False, True):
            s = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(s); c.set_antialias(cairo.ANTIALIAS_BEST)
            f(c)
            if exemplo: campos(c)
            nome = f"modelo{n}-{'exemplo' if exemplo else 'fundo'}"
            s.write_to_png(nome + ".png")
            os.system(f"python3 -c \"from PIL import Image; Image.open('{nome}.png').convert('RGB').save('{nome}.jpg', quality=92)\" && rm {nome}.png")
    print("ok")
