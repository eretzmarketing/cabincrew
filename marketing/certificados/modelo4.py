"""Modelo 4: estilo minimalista (referência Horsky): branco, logo no topo, 'certificado' vazado na lateral, avião em traço."""
import math, json, cairocffi as cairo
from gerar import W, H, NAVY, VERM, OURO, OURO2, CINZA, BRANCO, cor, fonte, texto_c, logo, estrela, aviao
CX = 0.47  # coluna central (% da largura)
CAMPOS4 = [
  dict(id="nome", tipo="nome", texto="{nome}", x=47, y=42, tamanho=5.6, cor="#232a3d", fonte="manuscrita", negrito=False, alinhamento="center", largura=70, visivel=True),
  dict(id="curso", tipo="curso", texto="concluiu o curso {curso}", x=47, y=55, tamanho=1.9, cor="#232a3d", fonte="texto", negrito=False, alinhamento="center", largura=70, visivel=True),
  dict(id="data", tipo="data", texto="Concluído em {data}", x=47, y=63, tamanho=1.5, cor="#232a3d", fonte="texto", negrito=False, alinhamento="center", largura=50, visivel=True),
  dict(id="nota", tipo="nota", texto="Aproveitamento: {nota}%", x=47, y=68, tamanho=1.2, cor="#6b7287", fonte="texto", negrito=False, alinhamento="center", largura=40, visivel=True),
  dict(id="codigo", tipo="codigo", texto="Código {codigo} · verifique em {link}", x=47, y=94, tamanho=0.85, cor="#8a90a0", fonte="texto", negrito=False, alinhamento="center", largura=60, visivel=True),
]
FONTE = {"manuscrita": "Great Vibes", "texto": "Inter", "classica": "Playfair Display"}
EXEMPLO = {"{nome}": "Ana Exemplo", "{curso}": "Head Hunter", "{data}": "22/12/2026", "{nota}": "92", "{codigo}": "AB12CD34", "{link}": "cabincrew.com.br/certificado"}


def aviao_traco(c, cx, cy, s, ang):
    c.save(); c.translate(cx, cy); c.rotate(ang); c.scale(s, s)
    cor(c, NAVY); c.set_line_width(2.2 / s * s); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_width(2.4)
    # fuselagem
    c.move_to(0, -260); c.curve_to(22, -255, 26, -200, 26, -150); c.line_to(26, 190); c.curve_to(24, 230, 12, 270, 0, 290)
    c.curve_to(-12, 270, -24, 230, -26, 190); c.line_to(-26, -150); c.curve_to(-26, -200, -22, -255, 0, -260); c.close_path()
    cor(c, BRANCO); c.fill_preserve(); cor(c, NAVY); c.stroke()
    # cabine
    c.move_to(-14, -215); c.curve_to(-8, -228, 8, -228, 14, -215); c.stroke()
    for sg in (-1, 1):
        # asa
        c.move_to(sg * 26, -40); c.line_to(sg * 250, 40); c.line_to(sg * 262, 62); c.line_to(sg * 240, 62); c.line_to(sg * 26, 30); c.close_path()
        cor(c, BRANCO); c.fill_preserve(); cor(c, NAVY); c.stroke()
        c.move_to(sg * 60, 18); c.line_to(sg * 230, 50); c.stroke()
        for i in range(4):
            x = 80 + i * 40; c.move_to(sg * x, 26 + i * 7.5); c.line_to(sg * (x + 20), 30 + i * 7.5); c.stroke()
        # motor
        c.save(); c.translate(sg * 100, -10); c.rectangle(-14, -40, 28, 62); cor(c, BRANCO); c.fill_preserve(); cor(c, NAVY); c.stroke()
        c.move_to(-14, -30); c.line_to(14, -30); c.stroke(); c.arc(0, -40, 14, math.pi, 2 * math.pi); c.stroke(); c.restore()
        # estabilizador
        c.move_to(sg * 18, 220); c.line_to(sg * 100, 262); c.line_to(sg * 104, 276); c.line_to(sg * 12, 262); c.close_path()
        cor(c, BRANCO); c.fill_preserve(); cor(c, NAVY); c.stroke()
    # janelas
    for i in range(16): c.arc(0, -170 + i * 22, 2.2, 0, 2 * math.pi); c.stroke()
    c.restore()


def selo(c, cx, cy, r):
    n = 28
    for i in range(n * 2):
        a = i * math.pi / n; rr = r if i % 2 == 0 else r * 0.93
        (c.line_to if i else c.move_to)(cx + rr * math.cos(a), cy + rr * math.sin(a))
    c.close_path(); cor(c, OURO); c.fill()
    cor(c, NAVY); c.arc(cx, cy, r * 0.8, 0, 2 * math.pi); c.fill()
    cor(c, OURO2); c.set_line_width(r * 0.025); c.arc(cx, cy, r * 0.7, 0, 2 * math.pi); c.stroke()
    fonte(c, "Inter", r * 0.15, cairo.FONT_WEIGHT_BOLD)
    txt = "CABIN CREW • CERTIFICADO • "; raio = r * 0.55
    larg = [c.text_extents(ch)[4] for ch in txt]; esp = (2 * math.pi * raio - sum(larg)) / len(txt); ang = -math.pi / 2
    for ch, w in zip(txt, larg):
        a2 = ang + (w / 2) / raio
        c.save(); c.translate(cx + raio * math.cos(a2), cy + raio * math.sin(a2)); c.rotate(a2 + math.pi / 2); c.move_to(-w / 2, 0); c.show_text(ch); c.restore()
        ang += (w + esp) / raio
    c.new_path(); aviao(c, cx, cy, r * 0.009, -math.pi / 2, OURO2)


def fundo(c):
    cor(c, BRANCO); c.paint()
    # 'certificado' vazado na lateral direita
    c.save(); c.translate(W - 120, H - 110); c.rotate(-math.pi / 2)
    fonte(c, "Montserrat", 300, cairo.FONT_WEIGHT_NORMAL)
    w = c.text_extents("certificado")[4]; esc = (H - 220) / w
    c.scale(esc, esc); c.move_to(0, 0); c.text_path("certificado"); c.restore()
    cor(c, (0.78, 0.8, 0.85)); c.set_line_width(4); c.stroke()
    logo(c, W * CX, 300, 1250)
    texto_c(c, "Certificamos que", W * CX, H * 0.315, "Inter", 82, NAVY)
    cor(c, VERM); c.rectangle(W * (CX - 0.25), H * 0.485, W * 0.5, 4); c.fill()
    # assinatura
    cor(c, NAVY); c.rectangle(W * CX - 420, H * 0.81, 840, 3); c.fill()
    texto_c(c, "Equipe Cabin Crew", W * CX, H * 0.81 + 85, "Inter", 58, NAVY)
    texto_c(c, "Coordenação pedagógica", W * CX, H * 0.81 + 155, "Inter", 46, CINZA)
    selo(c, W * CX + 640, H * 0.795, 150)
    aviao_traco(c, 560, 1900, 1.55, math.radians(38))


def campos(c, lista):
    for f in lista:
        t = f["texto"]
        for k, v in EXEMPLO.items(): t = t.replace(k, v)
        tam = f["tamanho"] / 100 * W
        rgb = tuple(int(f["cor"][i:i + 2], 16) / 255 for i in (1, 3, 5))
        texto_c(c, t, W * f["x"] / 100, H * f["y"] / 100 + tam * 0.35, FONTE[f["fonte"]], tam, rgb)


if __name__ == "__main__":
    from PIL import Image
    for exemplo in (False, True):
        s = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(s); c.set_antialias(cairo.ANTIALIAS_BEST)
        fundo(c)
        if exemplo: campos(c, CAMPOS4)
        n = "modelo4-" + ("exemplo" if exemplo else "fundo"); s.write_to_png(n + ".png")
        Image.open(n + ".png").convert("RGB").save(n + ".jpg", quality=92)
    Image.open("modelo4-exemplo.jpg").resize((1400, 990)).save("previa-modelo4.jpg", quality=88)
    json.dump(CAMPOS4, open("modelo4-campos.json", "w"), ensure_ascii=False, indent=1)
    print("ok")
