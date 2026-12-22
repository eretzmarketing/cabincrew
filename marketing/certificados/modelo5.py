"""Fundo enviado pelo Daniel + campos sugeridos (posições em % como no site)."""
import json, cairocffi as cairo
from PIL import Image
FUNDO = "/mnt/user-data/uploads/52524427-image.png"
CAMPOS = [
 dict(id="abertura", tipo="livre", texto="Certificamos por meio deste que", x=50, y=31, tamanho=1.9, cor="#232a3d", fonte="texto", negrito=False, alinhamento="center", largura=60, visivel=True),
 dict(id="nome", tipo="nome", texto="{nome}", x=50, y=42, tamanho=5.0, cor="#232a3d", fonte="manuscrita", negrito=False, alinhamento="center", largura=62, visivel=True),
 dict(id="curso", tipo="curso", texto="concluiu o curso {curso},\nrealizado pela plataforma Cabin Crew.", x=50, y=56, tamanho=1.6, cor="#232a3d", fonte="texto", negrito=False, alinhamento="center", largura=62, visivel=True),
 dict(id="data", tipo="data", texto="São Paulo, {data}.", x=50, y=67, tamanho=1.75, cor="#232a3d", fonte="texto", negrito=False, alinhamento="center", largura=50, visivel=True),
 dict(id="nota", tipo="nota", texto="Aproveitamento: {nota}%", x=50, y=73, tamanho=1.25, cor="#6b7287", fonte="texto", negrito=False, alinhamento="center", largura=40, visivel=True),
 dict(id="qr", tipo="qr", texto="", x=61, y=89, tamanho=6.5, cor="#232a3d", fonte="texto", negrito=False, alinhamento="center", largura=8, visivel=True),
 dict(id="codigo", tipo="codigo", texto="Código {codigo} · verifique em {link}", x=50, y=97, tamanho=0.85, cor="#8a90a0", fonte="texto", negrito=False, alinhamento="center", largura=60, visivel=True),
]
FONTE = {"manuscrita": "Great Vibes", "texto": "Inter", "classica": "Playfair Display"}
EX = {"{nome}": "Ana Beatriz Carvalho Lima", "{curso}": "Head Hunter · Preparatório para Seleção de Comissário(a) de Voo", "{data}": "22 de dezembro de 2026", "{nota}": "92", "{codigo}": "AB12CD34", "{link}": "cabincrew.com.br/autenticar"}
im = Image.open(FUNDO).convert("RGB"); im.save("/tmp/f.png")
bg = cairo.ImageSurface.create_from_png("/tmp/f.png"); W, H = bg.get_width(), bg.get_height()
s = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(s); c.set_source_surface(bg); c.paint()
import qrcode_py
for f in CAMPOS:
    if f["tipo"] == "qr":
        qrcode_py.desenhar(c, W * f["x"] / 100, H * f["y"] / 100, W * f["tamanho"] / 100, "https://cabincrew.com.br/autenticar?codigo=AB12CD34"); continue
    t = f["texto"]
    for k, v in EX.items(): t = t.replace(k, v)
    tam = f["tamanho"] / 100 * W; rgb = tuple(int(f["cor"][i:i + 2], 16) / 255 for i in (1, 3, 5))
    linhas = t.split("\n"); lh = tam * 1.25; y0 = H * f["y"] / 100 - lh * (len(linhas) - 1) / 2
    c.select_font_face(FONTE[f["fonte"]]); c.set_font_size(tam); c.set_source_rgb(*rgb)
    for i, l in enumerate(linhas):
        w = c.text_extents(l)[4]; c.move_to(W * f["x"] / 100 - w / 2, y0 + i * lh + tam * 0.35); c.show_text(l)
s.write_to_png("/tmp/m5.png"); Image.open("/tmp/m5.png").convert("RGB").save("previa-modelo5.jpg", quality=90)
json.dump(CAMPOS, open("modelo5-campos.json", "w"), ensure_ascii=False, indent=1)
