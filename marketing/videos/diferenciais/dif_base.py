import os, importlib.util
AQUI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("base_portas", os.path.join(AQUI, "..", "video-portas", "video.py"))
base = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(base)
cairo = base.cairo
NAVY, NAVY2, VERM, BRANCO, CINZA, CINZA2, VERDE, AMARELO = base.NAVY, base.NAVY2, base.VERM, base.BRANCO, base.CINZA, base.CINZA2, base.VERDE, base.AMARELO
clamp, ease, ease_out, cor, rrect, fonte, texto_c = base.clamp, base.ease, base.ease_out, base.cor, base.rrect, base.fonte, base.texto_c
