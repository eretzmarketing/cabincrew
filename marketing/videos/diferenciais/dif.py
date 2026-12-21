"""Cabin Crew: vídeos de diferenciais (9:16, 30 fps, até 59 s), a partir das artes de divulgação.
Cada fala mostra um recorte da arte (com zoom lento) num cartão; abertura com a manchete e final com a Lia e o Rafa.

  python3 dif.py <video> tempos | quadros 1.0 5.0 ... | render
  Tempos reais: arquivo tempos/<video>.txt (lista de (ini, fim) por fala); sem ele, usa estimativa.
"""
import math, os, subprocess, sys, ast
import importlib.util
AQUI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("base_portas", os.path.join(AQUI, "..", "video-portas", "video.py"))
base = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(base)
W, H, FPS, NAVY, NAVY2, VERM, BRANCO, CINZA2, cairo = base.W, base.H, base.FPS, base.NAVY, base.NAVY2, base.VERM, base.BRANCO, base.CINZA2, base.cairo
clamp, ease, ease_out, janela, cor, rrect, fonte, texto_c, etiqueta = base.clamp, base.ease, base.ease_out, base.janela, base.cor, base.rrect, base.fonte, base.texto_c, base.etiqueta
NORMAL = cairo.FONT_WEIGHT_NORMAL
O = 0.3

# Cada fala: (legenda, recorte, pílula). recorte = (arte, (cx, cy, largura) início, (cx, cy, largura) fim) em pixels da arte.
# A fala 0 é a abertura (manchete) e a última é o final (tripulantes).
VIDEOS = {
 "curriculo-ia": dict(tag="HEAD HUNTER", titulo=("Seu currículo passa", "no robô das companhias?"), destaque={"robô", "triagem", "inteligência", "artificial", "palavras-chave", "corrigir", "fortes", "head", "hunter.", "cabincrew.com.br."},
   fim="Análise de currículo com IA", falas=[
   ("Seu currículo passa no robô das companhias aéreas?", ("curriculo-ia", (420, 1060, 760), (420, 1060, 640)), None),
   ("Antes de um recrutador ver o seu currículo, um sistema de triagem decide se ele segue ou não.", ("curriculo-ia", (790, 870, 520), (790, 880, 430)), "Robô de triagem (ATS)"),
   ("No Cabin Crew, a inteligência artificial lê o seu arquivo do mesmo jeito que esse robô.", ("curriculo-ia", (400, 1000, 640), (400, 980, 520)), "A IA lê como o robô"),
   ("Ela mostra o que ficou ilegível, quais palavras-chave estão faltando e o que corrigir.", ("curriculo-ia", (420, 1090, 520), (440, 1110, 420)), "Palavras-chave"),
   ("E ainda indica como deixar suas experiências mais fortes para a vaga de comissário.", ("curriculo-ia", (380, 1090, 460), (380, 1090, 360)), "Experiências mais fortes"),
   ("Você ajusta, envia de novo e confere o resultado antes de mandar para a seleção.", ("curriculo-ia", (800, 980, 440), (800, 1000, 380)), "Confira antes de enviar"),
   ("A análise de currículo com IA faz parte do Head Hunter.", ("curriculo-ia", (546, 1060, 640), (546, 1060, 560)), "Head Hunter"),
   ("Conheça em cabincrew.com.br.", None, None)]),
 "reportar": dict(tag="SIMULADOS ANAC", titulo=("Achou um erro?", "A gente corrige."), destaque={"erro", "corrige.", "toque.", "errado:", "equipe", "aviso.", "revisado,", "grátis", "cabincrew.com.br."},
   fim="Banco de questões sempre revisado", falas=[
   ("Achou um erro em uma questão? A gente corrige.", ("reportar", (560, 900, 1000), (560, 880, 860)), None),
   ("Nos simulados ANAC do Cabin Crew, qualquer questão pode ser reportada com um toque.", ("reportar", (340, 820, 640), (340, 800, 520)), "Reportar questão"),
   ("Você escolhe o que está errado: a resposta, o enunciado ou as alternativas.", ("reportar", (360, 990, 460), (360, 1000, 390)), "O que está errado?"),
   ("Se quiser, escreve um recado para a equipe.", ("reportar", (385, 1100, 400), (385, 1110, 350)), "Recado para a equipe"),
   ("Nossa equipe confere cada reporte e atualiza o sistema.", ("reportar", (880, 580, 480), (880, 590, 420)), "A equipe confere"),
   ("Quando o seu reporte é respondido, você recebe um aviso.", ("reportar", (870, 1000, 560), (870, 1020, 480)), "Você recebe um aviso"),
   ("Assim o banco de questões fica sempre revisado, para todo mundo.", ("reportar", (920, 1080, 380), (920, 1080, 330)), "Sempre revisado"),
   ("Treine grátis em cabincrew.com.br.", None, None)]),
 "comentarios": dict(tag="SIMULADOS ANAC", titulo=("Dúvida em uma questão?", "Pergunte para a turma."), destaque={"dúvida", "turma.", "comentários.", "ajuda", "dicas", "equipe", "curtir", "responder", "foto", "cabincrew.com.br."},
   fim="Comentários nas questões", falas=[
   ("Ficou com dúvida em uma questão? Pergunte para a turma.", ("comentarios", (560, 960, 1000), (560, 960, 880)), None),
   ("No Cabin Crew, cada questão dos simulados ANAC tem a sua área de comentários.", ("comentarios", (660, 1040, 480), (660, 1030, 400)), "Comentários"),
   ("Você tira a dúvida, ajuda outros alunos e troca dicas de quem já fez a prova.", ("comentarios", (560, 980, 740), (560, 990, 640)), "Aprenda com a turma"),
   ("A equipe Cabin Crew também participa, com dicas para você não errar de novo.", ("comentarios", (660, 1170, 380), (660, 1180, 310)), "Dica da equipe"),
   ("Dá para curtir e responder os comentários, como em uma conversa.", ("comentarios", (650, 1010, 360), (650, 1060, 300)), "Curtir e responder"),
   ("É só colocar sua foto de perfil para liberar.", ("comentarios", (330, 930, 600), (330, 930, 520)), "Coloque sua foto de perfil"),
   ("Estude junto com a turma em cabincrew.com.br.", None, None)]),
 "favoritas": dict(tag="SIMULADOS ANAC", titulo=("Marque as questões", "que te derrubam."), destaque={"favorita.", "favorita", "favoritas,", "favoritas", "derruba", "20", "30", "minutos.", "quiser.", "foto", "cabincrew.com.br."},
   fim="Simulado de favoritas", falas=[
   ("Tem questão que sempre te derruba? Marque como favorita.", ("favoritas", (420, 900, 840), (400, 880, 700)), None),
   ("No Cabin Crew, ao terminar uma prova, você favorita no gabarito as questões que quer revisar.", ("favoritas", (330, 820, 640), (330, 800, 520)), "Favorite no gabarito"),
   ("Elas ficam guardadas em Minhas questões favoritas, separadas por bloco.", ("favoritas", (810, 740, 520), (810, 720, 440)), "Minhas questões favoritas"),
   ("Com 20 favoritas em um bloco, você libera um simulado só delas.", ("favoritas2", (810, 1000, 520), (810, 1020, 440)), "20 favoritas = 1 simulado"),
   ("São 20 questões sorteadas das suas favoritas, em 30 minutos. Igual à prova.", ("favoritas2", (810, 900, 460), (810, 920, 400)), "20 questões · 30 min"),
   ("E você pode favoritar quantas quiser.", ("favoritas2", (400, 1060, 640), (420, 1060, 560)), "Quantas quiser"),
   ("É só colocar sua foto de perfil para liberar.", ("favoritas", (330, 760, 560), (330, 740, 460)), "Coloque sua foto de perfil"),
   ("Treine o que mais te derruba em cabincrew.com.br.", None, None)]),
 "gabarito": dict(tag="SIMULADOS ANAC", titulo=("Errou? Você", "descobre na hora."), destaque={"hora.", "escolhe", "imediato,", "certa", "final.", "cronômetro,", "70%.", "bloco.", "quiser,", "graça.", "cabincrew.com.br."},
   fim="Gabarito imediato ou no final", falas=[
   ("Errou? No Cabin Crew, você descobre na hora.", ("gabarito", (520, 880, 1000), (500, 880, 860)), None),
   ("Antes de começar o simulado ANAC, você escolhe como quer treinar.", ("gabarito", (795, 760, 520), (795, 770, 460)), "Você escolhe"),
   ("Com o gabarito imediato, a resposta certa aparece logo depois de cada questão.", ("gabarito", (400, 880, 600), (410, 900, 480)), "Gabarito imediato"),
   ("Prefere treinar como no dia da prova? Desligue o gabarito e veja tudo só no final.", ("gabarito", (795, 760, 500), (795, 770, 430)), "Ou só no final"),
   ("A prova tem cronômetro, e a nota mínima para aprovação é 70%.", ("gabarito", (430, 670, 400), (430, 680, 340)), "Cronômetro · 70%"),
   ("No resultado, você vê o seu desempenho em cada bloco.", ("gabarito", (420, 960, 520), (420, 980, 440)), "Desempenho por bloco"),
   ("E pode refazer quantas vezes quiser, de graça.", ("gabarito", (560, 880, 560), (560, 880, 500)), "Ilimitado e grátis"),
   ("Comece agora em cabincrew.com.br.", None, None)]),
 "idiomas": dict(tag="INGLÊS · ESPANHOL", titulo=("Fale a língua", "da cabine."), destaque={"cabine.", "verdade", "English", "Spanish,", "diálogos,", "fala,", "falsos", "amigos", "entrevista", "inglês,", "áudio,", "tradução", "cabincrew.com.br."},
   fim="Inglês e espanhol para a cabine", falas=[
   ("Fale a língua da cabine.", ("idiomas", (879, 330, 640), (880, 330, 560)), None),
   ("No Cabin Crew, você treina o idioma que o comissário usa de verdade a bordo.", ("idiomas", (900, 330, 600), (920, 330, 520)), "Idioma de bordo"),
   ("No Flight Attendant English e no Flight Attendant Spanish, você vai do briefing ao desembarque.", ("idiomas", (760, 960, 760), (760, 960, 640)), "English · Spanish"),
   ("Ouve diálogos, pratica a fala, escreve e testa o que aprendeu em cada aula.", ("idiomas", (605, 910, 380), (605, 930, 330)), "Ouça · fale · escreva"),
   ("No espanhol, ainda aprende a fugir dos falsos amigos do português.", ("idiomas", (920, 920, 400), (920, 930, 340)), "Falsos amigos"),
   ("E no Head Hunter, você simula a entrevista em inglês, com perguntas reais das seleções.", ("idiomas", (290, 960, 420), (290, 950, 350)), "Entrevista em inglês"),
   ("Tudo com áudio, tradução e respostas-modelo revisadas.", ("idiomas", (300, 1050, 380), (300, 1060, 320)), "Áudio e tradução"),
   ("Conheça os cursos em cabincrew.com.br.", None, None)]),
 "jornada": dict(tag="HEAD HUNTER", titulo=("Seu plano de voo", "rumo à seleção."), destaque={"plano", "voo", "ordem", "real", "sete", "etapas,", "missão:", "trinta", "correção", "inglês.", "progresso", "ranking", "semana.", "cabincrew.com.br."},
   fim="Head Hunter", falas=[
   ("Seu plano de voo rumo à seleção.", ("jornada", (560, 900, 1000), (560, 900, 880)), None),
   ("No Head Hunter do Cabin Crew, a jornada segue a ordem real da seleção da companhia que você escolheu.", ("jornada", (680, 880, 680), (680, 880, 580)), "A ordem real da seleção"),
   ("São sete etapas, da inscrição à admissão.", ("jornada", (990, 1000, 320), (990, 1010, 280)), "7 etapas"),
   ("Todo dia tem uma missão: cerca de trinta minutos de estudo, sem precisar pensar no que fazer.", ("jornada", (660, 1000, 540), (660, 1010, 460)), "Missão do dia"),
   ("Você estuda as aulas, faz treinos com correção na hora e pratica o inglês.", ("jornada", (660, 1020, 480), (660, 1030, 400)), "Treinos com correção"),
   ("O seu progresso fica salvo, e você continua de onde parou, no computador ou no celular.", ("jornada", (800, 960, 720), (820, 980, 620)), "Computador ou celular"),
   ("E ainda sobe no ranking da semana.", ("jornada", (980, 640, 320), (980, 650, 280)), "Ranking da semana"),
   ("Comece a sua jornada em cabincrew.com.br.", None, None)]),
 "video-ia": dict(tag="HEAD HUNTER", titulo=("Grave, revise,", "brilhe."), destaque={"brilhe.", "vídeo", "apresentação,", "tópicos,", "tópicos", "câmera,", "minuto", "meio.", "inteligência", "artificial", "seguro.", "cabincrew.com.br."},
   fim="Treino de vídeo com IA", falas=[
   ("Grave, revise, brilhe.", ("video-ia", (540, 1020, 900), (540, 1000, 760)), None),
   ("Muitas seleções pedem um vídeo de apresentação, e a entrevista sempre começa com o “fale sobre você”.", ("video-ia", (540, 1040, 720), (540, 1000, 600)), "Vídeo de apresentação"),
   ("No Head Hunter do Cabin Crew, você monta o seu roteiro em tópicos, e não em um texto para decorar.", ("video-ia", (850, 640, 440), (850, 660, 380)), "Roteiro em tópicos"),
   ("Na hora de gravar pela câmera, os tópicos aparecem na tela, um de cada vez.", ("video-ia", (240, 1120, 520), (220, 1110, 440)), "Grave pela câmera"),
   ("Você escolhe o tempo pedido pela seleção: um minuto ou um minuto e meio.", ("video-ia", (860, 740, 400), (860, 770, 330)), "1 min ou 1 min e 30"),
   ("Depois, a inteligência artificial avalia o seu vídeo e mostra o que melhorar.", ("video-ia", (560, 950, 560), (560, 940, 480)), "Avaliação com IA"),
   ("Assim você chega na seleção mais seguro.", ("video-ia", (540, 1050, 700), (540, 1050, 620)), "Mais segurança"),
   ("Treine no Head Hunter em cabincrew.com.br.", None, None)]),
 "convite-horsky-crise": dict(tag="HORSKY SECURITY", tag_cor=(1.0, 0.17, 0.44), titulo=("Convite especial", "para você, tripulante!"), fim_logo="sympla-logo", fim2="Cupom CABINCREW",
   destaque={"convite", "especial", "horsky", "security", "gerenciamento", "crise", "aviação.", "31", "janeiro,", "paulo.", "presencial", "certificado.", "plano", "resposta", "emergência,", "sala", "comitê", "comunicação", "cenipa", "imprensa,", "liderança", "diferencial", "currículo", "mega", "desconto:", "cupom", "cabincrew", "limitadas.", "sympla."},
   fim="Gerenciamento de Crise para Aviação", falas=[
   ("Atenção, tripulante do Cabin Crew! Temos um convite especial para você.", "ilus", None),
   ("A Horsky Security apresenta o curso de Gerenciamento de Crise para Aviação.", "ilus", "Horsky Security"),
   ("Será no dia 31 de janeiro, em São Paulo. Presencial e com certificado.", "ilus", "31 de janeiro · São Paulo"),
   ("Você vai entender o Plano de Resposta à Emergência, a Sala de Crise e o papel do Comitê de Crise.", "ilus", "Conteúdo do curso"),
   ("E ainda comunicação em situações críticas, relação com o CENIPA e com a imprensa, e liderança sob pressão.", "ilus", "Conteúdo do curso"),
   ("Um diferencial no currículo de quem quer crescer na aviação.", "ilus", "Diferencial no currículo"),
   ("E quem é usuário do Cabin Crew tem um mega desconto: use o cupom CABINCREW na inscrição.", "ilus", "Exclusivo Cabin Crew"),
   ("As vagas são limitadas. Garanta a sua pela Sympla.", None, None)]),
}

NOME = sys.argv[1]
ILUS = "--prints" not in sys.argv  # padrão: cenas desenhadas (cenas_ilus.py)
if ILUS:
    import cenas_ilus
V = VIDEOS[NOME]


def tempos_estimados():
    t, out = O, []
    for txt, _, _ in V["falas"]:
        d = len(txt) / 15.5 + 0.35; out.append((round(t, 2), round(t + d, 2))); t += d + 0.7
    return out


_arq = os.path.join(AQUI, "tempos", NOME + ".txt")
TEMPOS = ast.literal_eval(open(_arq).read()) if os.path.exists(_arq) else tempos_estimados()
DEST = {d.lower() for d in V["destaque"]}
FALAS = [(a, b, f[0], {p for p in f[0].split() if p.lower() in DEST}, i) for i, ((a, b), f) in enumerate(zip(TEMPOS, V["falas"]))]
DUR = min(59.0, FALAS[-1][1] + 2.4)
LIMITES = [0.0] + [(FALAS[i][1] + FALAS[i + 1][0]) / 2 for i in range(len(FALAS) - 1)] + [DUR]
CENAS = [(i, LIMITES[i], LIMITES[i + 1]) for i in range(len(FALAS))]

_img = {}
def img(nome):
    if nome not in _img:
        p = os.path.join(AQUI, "posters", nome + ".png")
        if not os.path.exists(p): p = os.path.join(AQUI, nome + ".png")
        _img[nome] = cairo.ImageSurface.create_from_png(p)
    return _img[nome]


CX, CY, CW, CH = 40, 236, 640, 740  # cartão


def cartao(ctx, arte, ini, fim, k, a=1.0, y=CY, h=CH):
    im = img(arte); iw, ih = im.get_width(), im.get_height()
    cx, cy, w = (ini[j] + (fim[j] - ini[j]) * k for j in range(3))
    hh = w * h / CW
    if hh > ih: hh = ih; w = hh * CW / h
    if w > iw: w = iw; hh = w * h / CW
    x0 = min(max(cx - w / 2, 0), iw - w); y0 = min(max(cy - hh / 2, 0), ih - hh)
    cor(ctx, NAVY, 0.14 * a); rrect(ctx, CX, y + 10, CW, h, 30); ctx.fill()
    ctx.save(); rrect(ctx, CX, y, CW, h, 30); ctx.clip()
    s = CW / w; ctx.translate(CX, y); ctx.scale(s, s); ctx.translate(-x0, -y0)
    ctx.set_source_surface(im, 0, 0); ctx.get_source().set_filter(cairo.FILTER_GOOD); ctx.paint_with_alpha(a)
    ctx.restore()


def pilula(ctx, s, cx, cy, fundo, frente, tam=28, a=1.0, pad=24, alt=None):
    fonte(ctx, tam); w = ctx.text_extents(s)[4]; h = alt or tam * 2.0
    cor(ctx, NAVY, 0.16 * a); rrect(ctx, cx - w / 2 - pad, cy - h / 2 + 5, w + pad * 2, h, h / 2); ctx.fill()
    cor(ctx, fundo, a); rrect(ctx, cx - w / 2 - pad, cy - h / 2, w + pad * 2, h, h / 2); ctx.fill()
    cor(ctx, frente, a); ctx.move_to(cx - w / 2, cy + tam * 0.36); ctx.show_text(s)


def pessoa(ctx, nome, cx, base_y, altura, a=1.0, t=0.0, fase=0.0):
    if a <= 0.01: return
    im = img(nome); k = altura / im.get_height(); w = im.get_width() * k; dy = math.sin(t * 2.1 + fase) * 3
    ctx.save(); ctx.translate(cx, base_y + 6); ctx.scale(w * 0.55, 10); ctx.arc(0, 0, 1, 0, 2 * math.pi); ctx.restore()
    cor(ctx, NAVY, 0.09 * a); ctx.fill()
    ctx.save(); ctx.translate(cx, base_y + dy); ctx.rotate(math.sin(t * 1.3 + fase) * 0.012)
    ctx.translate(-w / 2, -im.get_height() * k); ctx.scale(k, k)
    ctx.set_source_surface(im, 0, 0); ctx.get_source().set_filter(cairo.FILTER_BEST); ctx.paint_with_alpha(a); ctx.restore()


def manchete(ctx, l1, l2, y, k1, k2, tam=54):
    texto_c(ctx, l1, W / 2, y + (1 - k1) * 18, tam, NAVY, k1)
    fonte(ctx, tam); w = ctx.text_extents(l2)[4]
    if w > W - 110: tam = tam * (W - 110) / w; fonte(ctx, tam); w = ctx.text_extents(l2)[4]
    ctx.save(); ctx.translate(W / 2, y + tam * 1.35); ctx.rotate(-0.025); ctx.scale(0.85 + 0.15 * k2, 0.85 + 0.15 * k2)
    cor(ctx, VERM, 0.2 * k2); rrect(ctx, -w / 2 - 24, -tam * 0.95 + 6, w + 48, tam * 1.45, 18); ctx.fill()
    cor(ctx, VERM, k2); rrect(ctx, -w / 2 - 24, -tam * 0.95, w + 48, tam * 1.45, 18); ctx.fill()
    texto_c(ctx, l2, 0, 0, tam, BRANCO, k2); ctx.restore()


def moldura(ctx, t):
    cor(ctx, base.FUNDO); ctx.paint()
    base.logo(ctx, 40, 44, 230)
    fonte(ctx, 17); w = ctx.text_extents(V["tag"])[4]
    etiqueta(ctx, V["tag"], W - 40 - (w + 28) / 2, 74, V.get("tag_cor", VERM), BRANCO, tam=17, pad=14)
    cor(ctx, CINZA2); rrect(ctx, 40, H - 52, W - 80, 6, 3); ctx.fill()
    cor(ctx, VERM); rrect(ctx, 40, H - 52, (W - 80) * clamp(t / DUR), 6, 3); ctx.fill()


def cena(ctx, i, t, tl, dur):
    txt, rec, pil = V["falas"][i]
    desenho = cenas_ilus.C.get((NOME, i)) if ILUS else None
    if i == 0:
        k1 = ease_out(clamp((tl - 0.05) / 0.5)); k2 = ease_out(clamp((tl - 0.45) / 0.45))
        manchete(ctx, V["titulo"][0], V["titulo"][1], 210, k1, k2)
        kc = ease_out(clamp((tl - 0.3) / 0.6))
        if desenho:
            s = 540 / 740; ctx.save(); ctx.translate((W - 640 * s) / 2, 425 + (1 - kc) * 30); ctx.scale(s, s)
            ctx.push_group(); desenho(ctx, tl, dur); ctx.pop_group_to_source(); ctx.paint_with_alpha(kc); ctx.restore()
            return
        cartao(ctx, rec[0], rec[1], rec[2], ease(clamp(tl / max(dur, 0.1))), kc, y=440 + (1 - kc) * 40, h=540)
        return
    if rec is None:  # final
        e = ease_out(clamp(tl / 0.9))
        pessoa(ctx, "lia-tablet", 255, 700 + (1 - e) * 50, 500, e, t, 0.0)
        pessoa(ctx, "rafa", 465, 700 + (1 - e) * 50, 520, e, t, 1.7)
        k = janela(tl, 0.6, 1.3)
        texto_c(ctx, V["fim"], W / 2, 790, 38 if len(V["fim"]) < 26 else (32 if len(V["fim"]) < 32 else 28), NAVY, k)
        ctx.save(); ctx.translate(W / 2, 865); s = 1 + 0.03 * math.sin(tl * 4) * k; ctx.scale(s, s)
        if V.get("fim_logo"):
            im = img(V["fim_logo"]); lw = 250; sc = lw / im.get_width(); lh = im.get_height() * sc
            cor(ctx, NAVY, 0.12 * k); rrect(ctx, -lw / 2 - 30, -lh / 2 - 18 + 6, lw + 60, lh + 36, 24); ctx.fill()
            cor(ctx, BRANCO, k); rrect(ctx, -lw / 2 - 30, -lh / 2 - 18, lw + 60, lh + 36, 24); ctx.fill()
            ctx.translate(-lw / 2, -lh / 2); ctx.scale(sc, sc); ctx.set_source_surface(im, 0, 0); ctx.paint_with_alpha(k)
        else:
            pilula(ctx, V.get("url", "cabincrew.com.br"), 0, 0, VERM, BRANCO, 34, k, 32, 72)
        ctx.restore()
        if V.get("fim2"):
            ctx.save(); ctx.translate(W / 2, 965); pilula(ctx, V["fim2"], 0, 0, NAVY, BRANCO, 28, janela(tl, 1.0, 1.6), 26, 60); ctx.restore()
        return
    kc = ease_out(clamp(tl / 0.5))
    if desenho:
        s = 0.93; ctx.save(); ctx.translate(CX + (CW - 640 * s) / 2, CY + 34 + (1 - kc) * 30); ctx.scale(s, s)
        desenho(ctx, tl, dur); ctx.restore()
    else:
        cartao(ctx, rec[0], rec[1], rec[2], ease(clamp(tl / max(dur, 0.1))), 1.0, y=CY + (1 - kc) * 30)
    if pil:
        kp = ease_out(clamp((tl - 0.35) / 0.4))
        ctx.save(); ctx.translate(W / 2, CY + 4); ctx.scale(0.7 + 0.3 * kp, 0.7 + 0.3 * kp)
        pilula(ctx, pil, 0, 0, VERM, BRANCO, 28, kp, 26, 60); ctx.restore()


def quadro(t):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf); ctx.set_antialias(cairo.ANTIALIAS_BEST)
    base.FALAS = FALAS; base.DURACAO = DUR
    moldura(ctx, t)
    for i, a, b in CENAS:
        if a <= t < b or (i == len(CENAS) - 1 and t >= a):
            ctx.push_group(); cena(ctx, i, t, t - a, b - a); ctx.pop_group_to_source()
            ctx.paint_with_alpha(clamp((t - a) / 0.3) if a > 0 else 1.0)
            break
    base.legenda(ctx, t)
    return surf


def render_cena(a, b, destino):
    tmp = destino.replace(".mp4", ".tmp.mp4")
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", tmp], stdin=subprocess.PIPE)
    i0, i1 = round(a * FPS), round(b * FPS)
    for i in range(i0, i1):
        s = quadro(i / FPS); s.flush(); p.stdin.write(bytes(s.get_data()))
    p.stdin.close()
    if p.wait() != 0: raise SystemExit("ffmpeg falhou")
    os.replace(tmp, destino)


if __name__ == "__main__":
    modo = sys.argv[2]
    sys.argv = [a for a in sys.argv if a != "--prints"]
    if modo == "tempos":
        for f in FALAS: print(f[0], f[1], f[2][:50])
        print("duração", DUR)
    elif modo == "quadros":
        os.makedirs(f"{AQUI}/quadros", exist_ok=True)
        for s in sys.argv[3:]: quadro(float(s)).write_to_png(f"{AQUI}/quadros/{NOME}-{s}.png")
    elif modo == "render":
        pasta = f"{AQUI}/cenas/{NOME}"; os.makedirs(pasta, exist_ok=True); lista = []
        for i, a, b in CENAS:
            d = f"{pasta}/{i:02d}.mp4"; render_cena(a, b, d); lista.append(d)
        open(f"{pasta}/lista.txt", "w").write("".join(f"file '{x}'\n" for x in lista))
        out = f"{AQUI}/saida/{NOME}.mp4"; os.makedirs(f"{AQUI}/saida", exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{pasta}/lista.txt", "-c", "copy", "-movflags", "+faststart", out + ".tmp.mp4"], check=True)
        os.replace(out + ".tmp.mp4", out); print("ok", out)
