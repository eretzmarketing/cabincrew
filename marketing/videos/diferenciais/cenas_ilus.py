"""Cenas ilustradas de cada vídeo. Chave: (video, índice da fala). Caixa de 640 x 740."""
import math
from ilus import *  # noqa: F401,F403
from ilus import k, kk, pop, texto, larg, paragrafo, cartao, barras, botao, pilula, bola_check, bola_x, toque, tel_ini, tel_fim, topo_site, laptop, robo, documento, estrela, coracao, cronometro, sino, bandeira_report, balao, avatar, bandeira_eua, bandeira_esp, microfone, fone, lapis, livro, trofeu, calendario, camera_tripe, ring_light, aviao_mini, lupa, cadeado, onda, seta, radio, alternativa, progresso, selo, check, CL, VERDE_CL, VERM_CL, AMAR_CL, NORMAL, BW, BH
from dif_base import cairo, NAVY, NAVY2, VERM, BRANCO, CINZA, CINZA2, VERDE, AMARELO, clamp, ease, ease_out, cor, rrect, fonte
from ilus import texto_c, rosto

C = {}
def cena(v, i):
    def deco(f): C[(v, i)] = f; return f
    return deco


def fundo_circulo(ctx, a=1.0, c=(0.93, 0.94, 0.97)):
    cor(ctx, c, a); ctx.arc(BW / 2, BH / 2, 300, 0, 2 * math.pi); ctx.fill()


def tela_pergunta(ctx, x, y, w, tl, marcar=None, t_marca=99, certa="C", mostrar_certa=99, a=1.0, enun="Qual é o principal objetivo dos procedimentos de segurança a bordo?"):
    texto(ctx, "Questão 4 de 20", x + 22, y + 40, 15, NAVY2, a, NORMAL)
    progresso(ctx, x + 22, y + 54, w - 44, 0.2, VERM, a, 8)
    h = paragrafo(ctx, enun, x + 22, y + 100, w - 44, 19, NAVY, a)
    alts = [("A", "Garantir o conforto"), ("B", "Evitar atrasos"), ("C", "Preservar a segurança"), ("D", "Reduzir o consumo")]
    yy = y + 100 + h + 4
    for i, (l, s) in enumerate(alts):
        est = None
        if tl >= mostrar_certa and l == certa: est = "certa"
        elif tl >= mostrar_certa and l == marcar and marcar != certa: est = "errada"
        elif tl >= t_marca and l == marcar: est = "marcada"
        alternativa(ctx, x + 18, yy + i * 62, w - 36, l, s, est, a)
    return yy + 4 * 62


# ======================================================== currículo com IA
@cena("curriculo-ia", 0)
def _(ctx, tl, d):
    fundo_circulo(ctx)
    documento(ctx, 150, 120, 340, 470, 1)
    yv = 150 + ((tl * 160) % 420)
    g = cairo.LinearGradient(0, yv - 40, 0, yv + 4); g.add_color_stop_rgba(0, 0.78, 0.06, 0.18, 0); g.add_color_stop_rgba(1, 0.78, 0.06, 0.18, 0.35)
    ctx.set_source(g); ctx.rectangle(150, yv - 40, 340, 44); ctx.fill()
    cor(ctx, VERM); ctx.rectangle(140, yv, 360, 4); ctx.fill()
    robo(ctx, 500, 560, 0.9, k(tl, 0.3), tl)


@cena("curriculo-ia", 1)
def _(ctx, tl, d):
    robo(ctx, 320, 330, 1.15, 1, tl)
    texto_c(ctx, "Robô de triagem", 320, 460, 26, NAVY)
    for i in range(5):
        q = ((tl * 0.55 + i * 0.2) % 1.0)
        x = 40 + q * 560; y = 600
        passa = i % 2 == 0
        if q > 0.5 and not passa: y += (q - 0.5) * 160
        a = clamp(q * 6) * clamp((1 - q) * 6)
        documento_mini(ctx, x - 40, y - 52, 80, 104, a)
        if q > 0.5: (bola_check if passa else bola_x)(ctx, x + 34, y - 48, 18, a)
    cor(ctx, CL); rrect(ctx, 20, 664, 600, 8, 4); ctx.fill()


def documento_mini(ctx, x, y, w, h, a=1.0):
    cartao(ctx, x, y, w, h, a, r=10)
    cor(ctx, VERM, a); rrect(ctx, x + 10, y + 12, w * 0.5, 8, 4); ctx.fill()
    barras(ctx, x + 10, y + 30, [w * 0.7, w * 0.6, w * 0.75, w * 0.5], a, h=7, esp=15)


@cena("curriculo-ia", 2)
def _(ctx, tl, d):
    x, y, w, h = 150, 40, 340, 660
    tel_ini(ctx, x, y, w, h)
    topo_site(ctx, x, y, w, "Análise de currículo", "Head Hunter")
    cartao(ctx, x + 18, y + 175, w - 36, 220, 1, borda=VERM_CL)
    texto(ctx, "Envie o seu currículo", x + 40, y + 215, 20)
    paragrafo(ctx, "O site lê o arquivo como o robô de triagem das companhias.", x + 40, y + 245, w - 80, 15, NAVY2, 1, NORMAL)
    q = kk(tl, 0.8, 1.6)
    if tl > 0.8:
        texto(ctx, "Lendo o seu arquivo…" if q < 1 else "Leitura concluída", x + 40, y + 330, 15, VERDE if q >= 1 else NAVY2, 1)
        progresso(ctx, x + 40, y + 345, w - 80, q, VERDE if q >= 1 else VERM, 1, 12)
    barras(ctx, x + 22, y + 430, [w * 0.7, w * 0.8, w * 0.55], 1)
    tel_fim(ctx, x, y, w)
    # arquivo voando para dentro do celular
    q2 = kk(tl, 0.0, 0.9)
    if q2 < 1:
        documento_mini(ctx, 520 - q2 * 200, 520 - q2 * 260, 100, 130, 1 - q2 * 0.6)
    robo(ctx, 540, 640, 0.6, k(tl, 1.0), tl)


@cena("curriculo-ia", 3)
def _(ctx, tl, d):
    documento(ctx, 40, 40, 380, 560, 1)
    marcas = [(150 + 26, 0.6, "ilegível"), (260 + 26, 1.4, "falta palavra-chave"), (370 + 26, 2.2, "corrigir")]
    for i, (yy, t0, s) in enumerate(marcas):
        q = k(tl, t0)
        if q <= 0: continue
        cor(ctx, VERM, 0.18 * q); rrect(ctx, 58, yy - 6 + 40, 290, 30, 8); ctx.fill()
        cor(ctx, VERM, q); ctx.set_line_width(3); rrect(ctx, 58, yy - 6 + 40, 290, 30, 8); ctx.stroke()
    chips = [("Atendimento ao cliente", 0.9), ("Segurança", 1.6), ("Trabalho em equipe", 2.3), ("Inglês", 3.0)]
    texto(ctx, "Palavras-chave", 360, 640, 20, NAVY, k(tl, 0.6))
    for i, (s, t0) in enumerate(chips):
        q = k(tl, t0)
        if q <= 0: continue
        ctx.save(); cx = 480 if i % 2 else 300; cy = 650 + 50 * (i // 2) + 30
        cx = [180, 470, 160, 430][i]; cy = [668, 668, 718, 718][i]
        pop(ctx, cx, cy, 0.6 + 0.4 * q); pilula(ctx, "+ " + s, cx, cy, VERM_CL, VERM, 18, q); ctx.restore()
    lupa(ctx, 500, 260, 1.3, VERM, k(tl, 0.3))


@cena("curriculo-ia", 4)
def _(ctx, tl, d):
    q1 = k(tl, 0.2); q2 = k(tl, 1.6)
    cartao(ctx, 40, 60, 560, 220, q1)
    pilula(ctx, "Antes", 110, 100, CL, NAVY2, 18, q1)
    paragrafo(ctx, "Trabalhei em loja atendendo clientes.", 70, 160, 500, 24, NAVY2, q1, NORMAL)
    seta(ctx, 320, 300, 320, 380, VERM, q2)
    cartao(ctx, 40, 400, 560, 280, q2, borda=VERDE)
    pilula(ctx, "Depois", 115, 440, VERDE, BRANCO, 18, q2)
    paragrafo(ctx, "Atendimento ao cliente com foco em cordialidade, resolução de problemas e trabalho em equipe.", 70, 500, 500, 24, NAVY, q2)
    estrela(ctx, 560, 420, 26, AMARELO, k(tl, 2.2), rot=tl * 0.5)


@cena("curriculo-ia", 5)
def _(ctx, tl, d):
    x, y, w, h = 150, 40, 340, 660
    tel_ini(ctx, x, y, w, h)
    topo_site(ctx, x, y, w, "Resultado", "Análise de currículo")
    itens = [("Arquivo legível", 0.4), ("Palavras-chave", 1.1), ("Experiências", 1.8), ("Formação e cursos", 2.5)]
    for i, (s, t0) in enumerate(itens):
        yy = y + 180 + i * 92
        cartao(ctx, x + 18, yy, w - 36, 76, 1)
        texto(ctx, s, x + 40, yy + 46, 18)
        ok = tl > t0 + 0.6
        if ok: bola_check(ctx, x + w - 52, yy + 38, 18, k(tl, t0 + 0.6), VERDE, clamp((tl - t0 - 0.6) / 0.4))
        else: cor(ctx, AMARELO); ctx.arc(x + w - 52, yy + 38, 18, 0, 2 * math.pi); ctx.fill(); texto_c(ctx, "!", x + w - 52, yy + 46, 22, BRANCO)
    botao(ctx, x + 30, y + 570, w - 60, 54, "Enviar de novo", VERM, BRANCO, 1, 19)
    tel_fim(ctx, x, y, w)
    toque(ctx, 320, 637, tl - 0.15)


@cena("curriculo-ia", 6)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cartao(ctx, 60, 40, 520, 120, q, NAVY)
    texto_c(ctx, "HEAD HUNTER", 320, 115, 40, BRANCO, q)
    itens = [("Análise de currículo com IA", True), ("Treino de vídeo com IA", False), ("Entrevistas", False), ("Simulados e testes", False)]
    for i, (s, dest) in enumerate(itens):
        qi = k(tl, 0.5 + i * 0.35); yy = 200 + i * 120
        cartao(ctx, 60 + (1 - qi) * 40, yy, 520, 96, qi, VERM_CL if dest else BRANCO, borda=VERM if dest else None)
        if dest: robo(ctx, 120, yy + 52, 0.32, qi, tl)
        else: bola_check(ctx, 120, yy + 48, 22, qi, NAVY)
        texto(ctx, s, 160, yy + 56, 23, NAVY, qi)


# ======================================================== reportar
@cena("reportar", 0)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    tela_pergunta(ctx, x, y + 20, w, tl)
    tel_fim(ctx, x, y, w)
    q = k(tl, 0.4)
    ctx.save(); pop(ctx, 520, 560, 0.5 + 0.5 * q); cor(ctx, BRANCO, q); ctx.arc(520, 560, 70, 0, 2 * math.pi); ctx.fill()
    bandeira_report(ctx, 508, 562, 1.5, VERM, q); ctx.restore()


@cena("reportar", 1)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    fim = tela_pergunta(ctx, x, y + 20, w, tl, "C", 0, "C", 0)
    cor(ctx, CL); rrect(ctx, x + 18, fim + 16, w - 36, 54, 27); ctx.fill()
    bandeira_report(ctx, x + 60, fim + 44, 0.55, VERM)
    texto(ctx, "Reportar erro", x + 90, fim + 50, 18, VERM)
    q = k(tl, 1.6, 0.45)
    if q > 0:
        cor(ctx, NAVY, 0.45 * q); ctx.paint()
        cor(ctx, BRANCO); rrect(ctx, x, y + h - 380 * q, w, 420, 30); ctx.fill()
        bandeira_report(ctx, x + 36, y + h - 380 * q + 50, 0.6, VERM); texto(ctx, "Reportar questão", x + 66, y + h - 380 * q + 58, 21)
        barras(ctx, x + 26, y + h - 380 * q + 96, [w * 0.8, w * 0.6], 1)
    tel_fim(ctx, x, y, w)
    toque(ctx, x + 130, fim + 43, tl - 1.3)


@cena("reportar", 2)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    bandeira_report(ctx, x + 36, y + 70, 0.6, VERM); texto(ctx, "Reportar questão", x + 66, y + 78, 21)
    texto(ctx, "O que está errado?", x + 22, y + 140, 19)
    ops = ["A resposta certa está errada", "Erro no enunciado", "Erro nas alternativas", "Outro problema"]
    sel = 0 if tl > 1.2 else -1
    for i, s in enumerate(ops):
        radio(ctx, x + 18, y + 165 + i * 64, s, i == sel, k(tl, 0.2 + i * 0.15), 15, w - 36)
    tel_fim(ctx, x, y, w)
    toque(ctx, x + 44, y + 190, tl - 1.2)


@cena("reportar", 3)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    bandeira_report(ctx, x + 36, y + 70, 0.6, VERM); texto(ctx, "Reportar questão", x + 66, y + 78, 21)
    radio(ctx, x + 18, y + 110, "A resposta certa está errada", True, 1, 15, w - 36)
    texto(ctx, "Conte para a equipe (opcional)", x + 22, y + 210, 16)
    cor(ctx, BRANCO); rrect(ctx, x + 18, y + 225, w - 36, 160, 14); ctx.fill()
    cor(ctx, VERM); ctx.set_line_width(2.5); rrect(ctx, x + 18, y + 225, w - 36, 160, 14); ctx.stroke()
    msg = "Acho que a resposta mudou com a norma nova."
    n = int(clamp((tl - 0.3) / 2.2) * len(msg))
    hh = paragrafo(ctx, msg[:n] + ("|" if (tl % 0.8) < 0.4 else ""), x + 34, y + 262, w - 70, 17, NAVY, 1, NORMAL)
    botao(ctx, x + 30, y + 420, w - 60, 54, "Enviar reporte", VERM, BRANCO, 1, 19)
    tel_fim(ctx, x, y, w)
    toque(ctx, 320, y + 447, tl - 2.8)


@cena("reportar", 4)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cartao(ctx, 60, 40, 520, 160, q)
    avatar(ctx, 140, 120, 52, (0.98, 0.9, 0.92), q, coque=True)
    texto(ctx, "Equipe Cabin Crew", 210, 110, 26, NAVY, q); pilula(ctx, "EQUIPE", 262, 144, VERM, BRANCO, 14, q, 12)
    passos = [("Reporte recebido", 0.5), ("Questão conferida", 1.3), ("Sistema atualizado", 2.1)]
    for i, (s, t0) in enumerate(passos):
        qi = k(tl, t0); yy = 250 + i * 140
        cartao(ctx, 60, yy, 520, 110, qi)
        bola_check(ctx, 130, yy + 55, 30, qi, VERDE, clamp((tl - t0 - 0.2) / 0.4))
        texto(ctx, s, 185, yy + 65, 26, NAVY, qi)
    lupa(ctx, 540, 120, 0.9, VERM, k(tl, 0.8))


@cena("reportar", 5)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h, 1, NAVY2)
    texto_c(ctx, "10:24", x + w / 2, y + 170, 64, BRANCO, 1, NORMAL)
    q = k(tl, 0.6)
    yy = y + 240 + (1 - q) * -60
    cor(ctx, BRANCO, 0.95 * q); rrect(ctx, x + 14, yy, w - 28, 130, 22); ctx.fill()
    cor(ctx, VERM, q); rrect(ctx, x + 30, yy + 20, 36, 36, 10); ctx.fill(); aviao_mini(ctx, x + 48, yy + 38, 0.4, 0, BRANCO, q)
    texto(ctx, "Cabin Crew", x + 78, yy + 44, 16, NAVY, q)
    texto(ctx, "Seu reporte foi respondido", x + 30, yy + 82, 16, NAVY, q)
    texto(ctx, "Toque para ver a resposta da equipe.", x + 30, yy + 108, 14, NAVY2, q, NORMAL)
    tel_fim(ctx, x, y, w)
    sino(ctx, 540, 140, 1.1, k(tl, 0.3), math.sin(tl * 12) * 0.35 * max(0, 1 - tl / 2.5))


@cena("reportar", 6)
def _(ctx, tl, d):
    q = k(tl, 0.1, 0.6)
    ctx.save(); pop(ctx, 320, 330, 0.5 + 0.5 * q)
    selo(ctx, 320, 330, 230, q, tl * 0.15)
    bola_check(ctx, 320, 230, 40, q, BRANCO)
    check(ctx, 320, 230, 38, VERM, 7, clamp(tl / 0.6))
    texto_c(ctx, "Banco de questões", 320, 330, 34, BRANCO, q)
    texto_c(ctx, "sempre revisado", 320, 380, 40, BRANCO, q)
    ctx.restore()
    for i in range(3):
        qi = k(tl, 1.0 + i * 0.3)
        avatar(ctx, 220 + i * 100, 650, 40, [VERM_CL, CL, AMAR_CL][i], qi, coque=i == 1, camisa=[NAVY, VERM, NAVY2][i])


# ======================================================== comentários
@cena("comentarios", 0)
def _(ctx, tl, d):
    fundo_circulo(ctx)
    bal = [(70, 120, 300, 110, "esq", BRANCO, 0.2), (270, 290, 300, 110, "dir", VERM, 0.7), (90, 460, 300, 110, "esq", BRANCO, 1.2)]
    for i, (x, y, w, h, c, f, t0) in enumerate(bal):
        q = k(tl, t0)
        ctx.save(); pop(ctx, x + w / 2, y + h / 2, 0.6 + 0.4 * q); balao(ctx, x, y, w, h, f, q, c)
        for j in range(3): cor(ctx, BRANCO if f == VERM else NAVY2, q); ctx.arc(x + w / 2 - 36 + j * 36, y + h / 2, 10 + 3 * math.sin(tl * 6 - j), 0, 2 * math.pi); ctx.fill()
        ctx.restore()


def comentario(ctx, x, y, w, nome, txt, a=1.0, equipe=False, curtidas=0, curtiu=False, cor_av=CL, coque=False):
    hh = 176
    cartao(ctx, x, y, w, hh, a, VERM_CL if equipe else BRANCO)
    if equipe:
        cor(ctx, VERM, a); ctx.arc(x + 42, y + 44, 26, 0, 2 * math.pi); ctx.fill(); aviao_mini(ctx, x + 42, y + 44, 0.5, 0, BRANCO, a)
    else: avatar(ctx, x + 42, y + 44, 26, cor_av, a, coque=coque)
    texto(ctx, nome, x + 82, y + 52, 21, NAVY, a)
    if equipe: pilula(ctx, "EQUIPE", x + 82 + larg(ctx, nome, 21) + 46, y + 45, VERM, BRANCO, 13, a, 10)
    paragrafo(ctx, txt, x + 82, y + 86, w - 106, 19, NAVY, a, NORMAL, 1.25)
    coracao(ctx, x + 92, y + 152, 11, VERM, a, curtiu); texto(ctx, f"Curtir · {curtidas}", x + 112, y + 158, 16, NAVY2, a, NORMAL)
    texto(ctx, "Responder", x + 222, y + 158, 16, NAVY2, a)


@cena("comentarios", 1)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    rol = kk(tl, 1.0, 1.4) * 300
    ctx.save(); ctx.translate(0, -rol)
    fim = tela_pergunta(ctx, x, y + 20, w, 9, "C", 0, "C", 0)
    texto(ctx, "Comentários", x + 22, fim + 50, 20)
    cor(ctx, CL); rrect(ctx, x + 18, fim + 70, w - 36, 70, 14); ctx.fill()
    texto(ctx, "Escreva um comentário…", x + 34, fim + 110, 15, NAVY2, 1, NORMAL)
    comentario(ctx, x + 10, fim + 160, w - 20, "Diego C.", "Errei na primeira vez, agora não esqueço mais!", k(tl, 1.8), curtidas=3, cor_av=AMAR_CL)
    ctx.restore()
    tel_fim(ctx, x, y, w)


@cena("comentarios", 2)
def _(ctx, tl, d):
    ms = [("Gabi M.", "Essa caiu na minha prova! Atenção na palavra-chave do enunciado.", 0.2, VERM_CL, True),
          ("Diego C.", "Valeu, Gabi! Agora entendi a diferença.", 1.4, AMAR_CL, False),
          ("Lu A.", "Eu também confundia. Marquei como favorita.", 2.6, CL, True)]
    for i, (n, s, t0, ca, cq) in enumerate(ms):
        q = k(tl, t0); xx = 0 if i != 1 else 120
        ctx.save(); ctx.translate(0, (1 - q) * 30); comentario(ctx, xx, 30 + i * 230, 520, n, s, q, curtidas=2 + i, cor_av=ca, coque=cq); ctx.restore()


@cena("comentarios", 3)
def _(ctx, tl, d):
    comentario(ctx, 20, 60, 600, "Gabi M.", "Fiquei em dúvida entre duas alternativas. Alguém explica?", k(tl, 0.1), curtidas=4, cor_av=VERM_CL, coque=True)
    q = k(tl, 0.9)
    cor(ctx, CL, q); ctx.rectangle(62, 236, 5, 110 * q); ctx.fill()
    ctx.save(); ctx.translate((1 - q) * 40, 0)
    comentario(ctx, 80, 300, 540, "Equipe Cabin Crew", "Dica da equipe: leia o enunciado até o fim antes de marcar. A palavra-chave está no final.", q, True, curtidas=12)
    ctx.restore()
    estrela(ctx, 560, 560, 30, AMARELO, k(tl, 1.8), rot=tl)


@cena("comentarios", 4)
def _(ctx, tl, d):
    curtiu = tl > 1.0
    n = 3 + (1 if curtiu else 0)
    comentario(ctx, 20, 100, 600, "Diego C.", "Errei na primeira vez, agora não esqueço mais!", 1, curtidas=n, curtiu=curtiu, cor_av=AMAR_CL)
    toque(ctx, 112, 252, tl - 1.0)
    if curtiu:
        for j in range(5):
            q = clamp((tl - 1.0 - j * 0.12) / 1.2)
            if 0 < q < 1: coracao(ctx, 112 + math.sin(j * 2.1) * 40 * q, 252 - 200 * q, 14 + 6 * q, VERM, 1 - q)
    q2 = k(tl, 2.0)
    ctx.save(); ctx.translate((1 - q2) * 40, 0)
    comentario(ctx, 80, 340, 540, "Você", "Eu também! Obrigado pela dica.", q2, curtidas=0, cor_av=VERM_CL)
    ctx.restore()
    toque(ctx, 270, 252, tl - 1.8)


@cena("comentarios", 5)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cor(ctx, BRANCO, q); ctx.arc(320, 270, 170, 0, 2 * math.pi); ctx.fill()
    cor(ctx, CL, q); ctx.set_line_width(6); ctx.set_dash([14, 10]); ctx.arc(320, 270, 170, 0, 2 * math.pi); ctx.stroke(); ctx.set_dash([])
    qf = k(tl, 1.0, 0.6)
    if qf > 0: avatar(ctx, 320, 270, 150 * (0.8 + 0.2 * qf), VERM_CL, qf, coque=True)
    if qf < 1:
        cor(ctx, NAVY, q * (1 - qf)); rrect(ctx, 270, 240, 100, 70, 14); ctx.fill(); cor(ctx, BRANCO, q * (1 - qf)); ctx.arc(320, 275, 20, 0, 2 * math.pi); ctx.fill()
    qc = k(tl, 1.8)
    cadeado(ctx, 320, 560, 1.2, kk(tl, 2.0, 0.5), VERDE if tl > 2.2 else NAVY, qc)
    texto_c(ctx, "Liberado!", 320, 680, 34, VERDE, k(tl, 2.4))


# ======================================================== favoritas
@cena("favoritas", 0)
def _(ctx, tl, d):
    fundo_circulo(ctx)
    for i in range(3):
        q = k(tl, 0.2 + i * 0.3); yy = 120 + i * 150
        cartao(ctx, 80 + i * 30, yy, 400, 120, q)
        barras(ctx, 110 + i * 30, yy + 34, [300, 220], q, h=14, esp=30)
        estrela(ctx, 440 + i * 30, yy + 60, 26, AMARELO, q, cheia=tl > 1.0 + i * 0.4)
    q = k(tl, 0.8)
    ctx.save(); pop(ctx, 470, 600, 0.5 + 0.5 * q); estrela(ctx, 470, 600, 100, AMARELO, q, rot=math.sin(tl * 2) * 0.1); ctx.restore()


@cena("favoritas", 1)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    topo_site(ctx, x, y, w, "Gabarito", "Simulado ANAC", 130)
    for i in range(6):
        yy = y + 150 + i * 84; certa = i not in (1, 4)
        cartao(ctx, x + 16, yy, w - 32, 70, 1)
        (bola_check if certa else bola_x)(ctx, x + 50, yy + 35, 16, 1)
        texto(ctx, f"Questão {i + 1}", x + 78, yy + 42, 17)
        fav = (i == 1 and tl > 0.9) or (i == 4 and tl > 2.0) or (i == 3 and tl > 3.0)
        estrela(ctx, x + w - 56, yy + 35, 18, AMARELO, 1, cheia=fav)
    tel_fim(ctx, x, y, w)
    for i, t0 in ((1, 0.9), (4, 2.0), (3, 3.0)): toque(ctx, x + w - 56, y + 150 + i * 84 + 35, tl - t0)


@cena("favoritas", 2)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    topo_site(ctx, x, y, w, "Minhas favoritas", "Simulados ANAC", 130)
    blocos = [("Segurança e Emergência", 14), ("Legislação Aeronáutica", 9), ("Primeiros Socorros", 6), ("Conhecimentos Técnicos", 11)]
    for i, (s, n) in enumerate(blocos):
        q = k(tl, 0.3 + i * 0.3); yy = y + 155 + i * 120
        cartao(ctx, x + 16, yy, w - 32, 100, q)
        estrela(ctx, x + 46, yy + 36, 15, AMARELO, q)
        texto(ctx, s, x + 70, yy + 42, 16, NAVY, q)
        texto(ctx, f"{n} favoritas", x + 36, yy + 78, 15, NAVY2, q, NORMAL)
    tel_fim(ctx, x, y, w)


@cena("favoritas", 3)
def _(ctx, tl, d):
    n = min(20, 14 + int(clamp((tl - 0.5) / 1.8) * 6))
    cartao(ctx, 50, 90, 540, 250, 1, AMAR_CL, borda=AMARELO)
    texto(ctx, "Segurança e Emergência", 86, 160, 28)
    texto(ctx, f"{n} / 20", 440, 160, 30, NAVY)
    progresso(ctx, 86, 200, 470, n / 20, AMARELO, 1, 18)
    ok = n >= 20
    botao(ctx, 86, 250, 300, 60, "Fazer simulado  →" if ok else "Bloqueado", VERM if ok else CINZA, BRANCO, 1, 21)
    q = k(tl, 2.4, 0.5)
    cadeado(ctx, 320, 520, 1.6, q, VERDE if ok else NAVY, 1)
    if q > 0:
        texto_c(ctx, "Simulado liberado!", 320, 680, 36, VERDE, q)
        for j in range(10):
            ang = j * math.pi / 5 + tl; r = 120 + 60 * q
            estrela(ctx, 320 + r * math.cos(ang), 520 + r * math.sin(ang) * 0.7, 14, AMARELO, q * (1 - clamp((tl - 3.6) / 0.8)))


@cena("favoritas", 4)
def _(ctx, tl, d):
    cronometro(ctx, 190, 300, 140, 1 - clamp(tl / 8) * 0.5, k(tl, 0.1))
    texto_c(ctx, "30 min", 190, 314, 40, NAVY, k(tl, 0.1))
    for i in range(5):
        q = k(tl, 0.6 + i * 0.15)
        ctx.save(); ctx.translate(470, 300); ctx.rotate((i - 2) * 0.12 * q); ctx.translate(-80, -110 + i * 4)
        cartao(ctx, 0, 0, 160, 220, q, r=16); estrela(ctx, 130, 30, 14, AMARELO, q); barras(ctx, 18, 60, [110, 90, 120, 70], q, h=10, esp=24)
        ctx.restore()
    texto_c(ctx, "20 questões sorteadas", 470, 470, 26, NAVY, k(tl, 1.2))
    q = k(tl, 1.8)
    cartao(ctx, 80, 560, 480, 100, q, VERM_CL)
    texto_c(ctx, "Igual à prova", 320, 624, 34, VERM, q)


@cena("favoritas", 5)
def _(ctx, tl, d):
    for i in range(26):
        s = (i * 37) % 100 / 100.0
        q = ((tl * 0.35 + s) % 1.0)
        x = 40 + ((i * 53) % 560); y = -40 + q * 820
        estrela(ctx, x, y, 14 + (i % 4) * 7, AMARELO, 0.85, rot=tl + i)
    q = k(tl, 0.3)
    cor(ctx, BRANCO, q); ctx.arc(320, 370, 160, 0, 2 * math.pi); ctx.fill()
    texto_c(ctx, "Favorite", 320, 350, 38, NAVY, q)
    texto_c(ctx, "quantas quiser", 320, 410, 36, VERM, q)


# ======================================================== gabarito
@cena("gabarito", 0)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    fim = tela_pergunta(ctx, x, y + 20, w, tl, "C", 0.5, "C", 1.0)
    q = k(tl, 1.2)
    cartao(ctx, x + 18, fim + 14, w - 36, 110, q, VERDE_CL)
    bola_check(ctx, x + 50, fim + 50, 16, q); texto(ctx, "Correta!", x + 76, fim + 57, 20, VERDE, q)
    barras(ctx, x + 40, fim + 80, [w * 0.6, w * 0.45], q, (0.75, 0.9, 0.8), 10, 20)
    tel_fim(ctx, x, y, w)


@cena("gabarito", 1)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cartao(ctx, 50, 60, 540, 560, q)
    texto(ctx, "Antes de começar", 90, 130, 30, NAVY, q)
    on = [tl > 1.0, False]
    for i, (s, sub) in enumerate([("Gabarito imediato", "Mostra a resposta logo após cada questão"), ("Próxima automática", "Avança sozinho para a próxima questão")]):
        yy = 180 + i * 170
        cor(ctx, VERM_CL if on[i] else (0.97, 0.97, 0.98), q); rrect(ctx, 80, yy, 480, 140, 20); ctx.fill()
        texto(ctx, s, 110, yy + 52, 24, NAVY, q)
        paragrafo(ctx, sub, 110, yy + 88, 300, 16, NAVY2, q, NORMAL)
        cor(ctx, VERM if on[i] else CINZA, q); rrect(ctx, 460, yy + 52, 72, 40, 20); ctx.fill()
        cor(ctx, BRANCO, q); ctx.arc(482 + (28 if on[i] else 0), yy + 72, 15, 0, 2 * math.pi); ctx.fill()
    botao(ctx, 80, 540, 480, 60, "Iniciar simulado", VERM, BRANCO, q, 22)
    toque(ctx, 496, 252, tl - 1.0)


@cena("gabarito", 2)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    fim = tela_pergunta(ctx, x, y + 20, w, tl, "C", 0.9, "C", 1.5)
    q = k(tl, 1.6)
    cartao(ctx, x + 18, fim + 14, w - 36, 150, q, VERDE_CL)
    bola_check(ctx, x + 50, fim + 50, 16, q); texto(ctx, "Correta!", x + 76, fim + 57, 20, VERDE, q)
    paragrafo(ctx, "A segurança de todos a bordo vem em primeiro lugar.", x + 40, fim + 92, w - 80, 15, NAVY, q, NORMAL)
    tel_fim(ctx, x, y, w)
    toque(ctx, x + 120, y + 20 + 100 + 52 + 2 * 62 + 30, tl - 0.9)


@cena("gabarito", 3)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    fase2 = tl > 2.0
    tel_ini(ctx, x, y, w, h)
    if not fase2:
        tela_pergunta(ctx, x, y + 20, w, tl, "B", 0.5, "C", 99)
        q = (tl * 1.3) % 1.0
        texto_c(ctx, "Próxima questão →", x + w / 2, y + 600, 18, NAVY2, 0.5 + 0.5 * math.sin(tl * 6))
    else:
        q = k(tl, 2.0)
        topo_site(ctx, x, y, w, "Resultado", "Só no final, como na prova", 140)
        cor(ctx, CL); ctx.set_line_width(22); ctx.arc(x + w / 2, y + 320, 100, 0, 2 * math.pi); ctx.stroke()
        cor(ctx, VERDE); ctx.arc(x + w / 2, y + 320, 100, -math.pi / 2, -math.pi / 2 + 2 * math.pi * 0.8 * q); ctx.stroke()
        texto_c(ctx, f"{int(80 * q)}%", x + w / 2, y + 336, 44, NAVY)
        texto_c(ctx, "Aprovado(a)", x + w / 2, y + 470, 24, VERDE, k(tl, 2.8))
    tel_fim(ctx, x, y, w)


@cena("gabarito", 4)
def _(ctx, tl, d):
    cronometro(ctx, 190, 290, 150, 1 - clamp(tl / 6) * 0.4, k(tl, 0.1))
    s = max(0, 30 * 60 - int(tl * 7))
    texto_c(ctx, f"{s // 60:02d}:{s % 60:02d}", 190, 304, 38, NAVY, k(tl, 0.1))
    q = k(tl, 1.2)
    cor(ctx, BRANCO, q); ctx.arc(470, 290, 130, 0, 2 * math.pi); ctx.fill()
    cor(ctx, CL, q); ctx.set_line_width(20); ctx.arc(470, 290, 108, 0, 2 * math.pi); ctx.stroke()
    cor(ctx, VERDE, q); ctx.arc(470, 290, 108, -math.pi / 2, -math.pi / 2 + 2 * math.pi * 0.7 * kk(tl, 1.4, 1.2)); ctx.stroke()
    texto_c(ctx, "70%", 470, 306, 52, NAVY, q)
    texto_c(ctx, "Prova com cronômetro", 190, 520, 26, NAVY, k(tl, 0.4))
    texto_c(ctx, "Nota mínima", 470, 520, 26, NAVY, k(tl, 1.6))


@cena("gabarito", 5)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cartao(ctx, 40, 40, 560, 640, q)
    texto(ctx, "Desempenho por bloco", 76, 110, 30, NAVY, q)
    blocos = [("Segurança e Emergência", 0.85), ("Legislação Aeronáutica", 0.65), ("Primeiros Socorros", 0.9), ("Conhecimentos Técnicos", 0.75)]
    for i, (s, v) in enumerate(blocos):
        yy = 170 + i * 120; qi = kk(tl, 0.5 + i * 0.3, 0.8)
        texto(ctx, s, 76, yy + 30, 21, NAVY, q)
        progresso(ctx, 76, yy + 50, 400, v * qi, VERDE if v >= 0.7 else AMARELO, q, 20)
        texto(ctx, f"{int(v * 100 * qi)}%", 494, yy + 68, 22, VERDE if v >= 0.7 else (0.75, 0.55, 0.0), q)


@cena("gabarito", 6)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    ctx.save(); ctx.translate(320, 300); ctx.rotate(tl * 1.6)
    cor(ctx, VERM, q); ctx.set_line_width(26); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.arc(0, 0, 150, 0.3, 2 * math.pi - 0.4); ctx.stroke()
    ang = 2 * math.pi - 0.4
    ctx.move_to(150 * math.cos(ang) + 40, 150 * math.sin(ang) - 10); ctx.line_to(150 * math.cos(ang) - 30, 150 * math.sin(ang) - 40); ctx.line_to(150 * math.cos(ang) - 10, 150 * math.sin(ang) + 40); ctx.close_path(); ctx.fill()
    ctx.restore()
    texto_c(ctx, "∞", 320, 340, 120, NAVY, q)
    ctx.save(); pop(ctx, 320, 600, 0.6 + 0.4 * k(tl, 1.0)); pilula(ctx, "100% grátis", 320, 600, VERDE, BRANCO, 34, k(tl, 1.0), 30); ctx.restore()


# ======================================================== idiomas
@cena("idiomas", 0)
def _(ctx, tl, d):
    fundo_circulo(ctx)
    q1, q2 = k(tl, 0.2), k(tl, 0.6)
    bandeira_eua(ctx, 90, 140, 200, 130, q1); bandeira_esp(ctx, 350, 140, 200, 130, q2)
    ctx.save(); pop(ctx, 190, 420, 0.6 + 0.4 * k(tl, 1.0)); balao(ctx, 60, 360, 260, 110, BRANCO, k(tl, 1.0)); texto_c(ctx, "Hello!", 190, 430, 40, NAVY, k(tl, 1.0)); ctx.restore()
    ctx.save(); pop(ctx, 450, 560, 0.6 + 0.4 * k(tl, 1.4)); balao(ctx, 320, 500, 260, 110, VERM, k(tl, 1.4), "dir"); texto_c(ctx, "¡Hola!", 450, 570, 40, BRANCO, k(tl, 1.4)); ctx.restore()


def cabine(ctx, a=1.0):
    cor(ctx, (0.93, 0.94, 0.97), a); rrect(ctx, 0, 40, BW, 640, 40); ctx.fill()
    cor(ctx, CINZA2, a); ctx.rectangle(0, 600, BW, 80); ctx.fill()
    for j in range(3): cor(ctx, BRANCO, a); rrect(ctx, 60 + j * 200, 90, 120, 60, 30); ctx.fill()


def tripulante(ctx, cx, base, s, a=1.0, mulher=True):
    ctx.save(); ctx.translate(cx, base); ctx.scale(s, s)
    cor(ctx, NAVY, a); rrect(ctx, -46, -190, 92, 190, 30); ctx.fill()
    cor(ctx, BRANCO, a); ctx.move_to(-14, -190); ctx.line_to(0, -150); ctx.line_to(14, -190); ctx.close_path(); ctx.fill()
    cor(ctx, VERM, a); ctx.move_to(-10, -186); ctx.line_to(0, -160); ctx.line_to(10, -186); ctx.close_path(); ctx.fill()
    cor(ctx, PELE_T, a); ctx.arc(0, -232, 38, 0, 2 * math.pi); ctx.fill()
    cor(ctx, CABELO_T, a); ctx.arc(0, -242, 40, math.pi, 2 * math.pi); ctx.fill()
    if mulher: ctx.arc(0, -282, 18, 0, 2 * math.pi); ctx.fill()
    rosto(ctx, 0, -226, 38, a)
    ctx.restore()


PELE_T = (0.93, 0.76, 0.64); CABELO_T = (0.25, 0.17, 0.13)


@cena("idiomas", 1)
def _(ctx, tl, d):
    cabine(ctx, 1)
    tripulante(ctx, 200, 640, 1.1, 1, False); tripulante(ctx, 440, 640, 1.1, 1, True)
    q1, q2 = k(tl, 0.5), k(tl, 1.6)
    ctx.save(); pop(ctx, 180, 240, 0.6 + 0.4 * q1); balao(ctx, 30, 190, 300, 90, BRANCO, q1); texto_c(ctx, "Welcome aboard!", 180, 245, 28, NAVY, q1); ctx.restore()
    ctx.save(); pop(ctx, 460, 330, 0.6 + 0.4 * q2); balao(ctx, 300, 290, 320, 90, VERM, q2, "dir"); texto_c(ctx, "¡Bienvenidos!", 460, 345, 30, BRANCO, q2); ctx.restore()


@cena("idiomas", 2)
def _(ctx, tl, d):
    for i, (nome, band, t0) in enumerate((("English", bandeira_eua, 0.2), ("Spanish", bandeira_esp, 0.6))):
        q = k(tl, t0); x = 40 + i * 300
        cartao(ctx, x, 50, 260, 300, q, NAVY)
        band(ctx, x + 24, 76, 70, 46, q)
        texto(ctx, "Flight Attendant", x + 24, 170, 21, BRANCO, q)
        texto(ctx, nome, x + 24, 210, 32, (1, 0.55, 0.62), q)
        progresso(ctx, x + 24, 260, 210, [0.16, 0.04][i], VERM, q, 10)
    etapas = ["Briefing", "Embarque", "Serviço", "Desembarque"]
    q = kk(tl, 1.2, 2.0)
    cor(ctx, CL); rrect(ctx, 70, 524, 500, 8, 4); ctx.fill()
    cor(ctx, VERM); rrect(ctx, 70, 524, 500 * q, 8, 4); ctx.fill()
    for j, s in enumerate(etapas):
        x = 70 + j * 500 / 3; on = q >= j / 3 - 0.01
        cor(ctx, VERM if on else CL); ctx.arc(x, 528, 18, 0, 2 * math.pi); ctx.fill()
        texto_c(ctx, s, x, 590, 19, NAVY if on else CINZA)
    aviao_mini(ctx, 70 + 500 * q, 470, 0.9, 0, NAVY, k(tl, 1.2))


@cena("idiomas", 3)
def _(ctx, tl, d):
    itens = [("Ouça", fone, 0.2), ("Fale", microfone, 0.8), ("Escreva", lapis, 1.4), ("Teste", None, 2.0)]
    for i, (s, f, t0) in enumerate(itens):
        q = k(tl, t0); cx = 170 + (i % 2) * 300; cy = 190 + (i // 2) * 290
        ctx.save(); pop(ctx, cx, cy, 0.6 + 0.4 * q)
        cartao(ctx, cx - 125, cy - 125, 250, 240, q)
        if f: f(ctx, cx, cy - 20, 1.4, VERM if i % 3 == 0 else NAVY, q)
        else: bola_check(ctx, cx, cy - 20, 44, q, VERDE)
        texto_c(ctx, s, cx, cy + 84, 30, NAVY, q)
        ctx.restore()
    if tl > 0.2: onda(ctx, 70, 700, 200, 40, tl, VERM, 0.7)


@cena("idiomas", 4)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    bandeira_esp(ctx, 250, 40, 140, 92, q)
    texto_c(ctx, "Falsos amigos", 320, 190, 40, NAVY, q)
    q2 = k(tl, 0.8)
    cartao(ctx, 50, 240, 540, 170, q2)
    texto_c(ctx, "embarazada", 320, 315, 46, VERM, q2)
    texto_c(ctx, "não é “embaraçada”", 320, 370, 26, NAVY2, q2, NORMAL)
    q3 = k(tl, 2.0)
    cartao(ctx, 50, 450, 540, 170, q3, VERDE_CL, borda=VERDE)
    texto_c(ctx, "= grávida", 320, 550, 50, VERDE, q3)


@cena("idiomas", 5)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h)
    topo_site(ctx, x, y, w, "Entrevista em inglês", "Head Hunter", 140)
    q = k(tl, 0.4)
    cartao(ctx, x + 18, y + 170, w - 36, 170, q, VERM_CL)
    texto(ctx, "Interviewer", x + 40, y + 205, 15, VERM, q)
    paragrafo(ctx, "Why do you want to be a flight attendant?", x + 40, y + 240, w - 80, 21, NAVY, q)
    pul = 1 + 0.08 * math.sin(tl * 6)
    ctx.save(); pop(ctx, x + w / 2, y + 470, pul * k(tl, 1.0)); cor(ctx, VERM); ctx.arc(x + w / 2, y + 470, 56, 0, 2 * math.pi); ctx.fill()
    microfone(ctx, x + w / 2, y + 466, 0.95, BRANCO); ctx.restore()
    if tl > 1.4: onda(ctx, x + 50, y + 580, w - 100, 50, tl, NAVY, 0.8)
    tel_fim(ctx, x, y, w)


@cena("idiomas", 6)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cartao(ctx, 40, 40, 560, 150, q)
    cor(ctx, VERM, q); ctx.arc(110, 115, 36, 0, 2 * math.pi); ctx.fill()
    cor(ctx, BRANCO, q); ctx.move_to(100, 97); ctx.line_to(126, 115); ctx.line_to(100, 133); ctx.close_path(); ctx.fill()
    onda(ctx, 170, 115, 380, 60, tl, NAVY, q, 30)
    q2 = k(tl, 1.0)
    cartao(ctx, 40, 230, 560, 170, q2)
    texto(ctx, "I love helping people.", 76, 295, 28, NAVY, q2)
    seta(ctx, 76, 330, 120, 330, VERM, q2, 4)
    texto(ctx, "Eu adoro ajudar pessoas.", 136, 340, 24, NAVY2, q2, NORMAL)
    q3 = k(tl, 2.0)
    cartao(ctx, 40, 440, 560, 220, q3, VERDE_CL, borda=VERDE)
    pilula(ctx, "Resposta-modelo revisada", 230, 485, VERDE, BRANCO, 18, q3)
    barras(ctx, 76, 530, [480, 420, 450, 300], q3, (0.75, 0.9, 0.8), 12, 26)


# ======================================================== jornada
ETAPAS = ["Check-in", "Documentos e triagem", "Dinâmica de grupo", "Testes online", "Prova técnica (ANAC)", "Entrevistas", "Reta final e admissão"]


def rota(ctx, tl, q_pts, mostrar_nomes=0.0):
    for i, s in enumerate(ETAPAS):
        y = 60 + i * 96; on = q_pts * 7 > i
        if i < 6:
            cor(ctx, VERM if q_pts * 7 > i + 1 else CL); ctx.set_line_width(6); ctx.set_dash([10, 8]); ctx.move_to(120, y + 30); ctx.line_to(120, y + 96 - 30); ctx.stroke(); ctx.set_dash([])
        cor(ctx, VERM if on else BRANCO); ctx.arc(120, y, 30, 0, 2 * math.pi); ctx.fill()
        cor(ctx, VERM if on else CINZA); ctx.set_line_width(3); ctx.arc(120, y, 30, 0, 2 * math.pi); ctx.stroke()
        texto_c(ctx, str(i + 1), 120, y + 9, 24, BRANCO if on else NAVY2)
        if mostrar_nomes > 0:
            qn = clamp(mostrar_nomes * 7 - i)
            texto(ctx, s, 175, y + 10, 26, NAVY, qn)


@cena("jornada", 0)
def _(ctx, tl, d):
    fundo_circulo(ctx)
    pts = [(90, 620), (220, 470), (160, 330), (330, 260), (470, 360), (420, 200), (560, 100)]
    ctx.set_line_width(5); ctx.set_dash([12, 10]); cor(ctx, CINZA)
    ctx.move_to(*pts[0]);
    for p in pts[1:]: ctx.line_to(*p)
    ctx.stroke(); ctx.set_dash([])
    q = kk(tl, 0.2, 2.6) * 6
    for i, (x, y) in enumerate(pts):
        on = q >= i
        cor(ctx, VERM if on else BRANCO); ctx.arc(x, y, 22, 0, 2 * math.pi); ctx.fill()
        cor(ctx, VERM); ctx.set_line_width(3); ctx.arc(x, y, 22, 0, 2 * math.pi); ctx.stroke()
    i = min(5, int(q)); f = q - i
    x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f; y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f
    ang = math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0])
    aviao_mini(ctx, x, y - 36, 1.1, ang, NAVY)
    trofeu(ctx, 560, 40 + 30, 0.6, AMARELO, k(tl, 2.6))


@cena("jornada", 1)
def _(ctx, tl, d):
    rota(ctx, tl, kk(tl, 0.3, 3.0), 0)
    q = k(tl, 0.5)
    cartao(ctx, 210, 260, 400, 200, q, NAVY)
    texto(ctx, "Ordem real", 240, 330, 34, BRANCO, q)
    texto(ctx, "da seleção da", 240, 372, 26, BRANCO, q, NORMAL)
    texto(ctx, "sua companhia", 240, 410, 26, (1, 0.55, 0.62), q)


@cena("jornada", 2)
def _(ctx, tl, d):
    rota(ctx, tl, 1.0, kk(tl, 0.2, 2.4))


@cena("jornada", 3)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cartao(ctx, 40, 40, 560, 140, q, NAVY)
    calendario(ctx, 110, 112, 0.85, q)
    texto(ctx, "Missão do dia", 170, 110, 34, BRANCO, q)
    texto(ctx, "cerca de 30 minutos", 170, 148, 22, (0.8, 0.83, 0.9), q, NORMAL)
    tarefas = [("Treino rápido", "10 questões com correção"), ("Aula do módulo", "Requisitos e documentos"), ("Inglês", "Treino rápido de inglês")]
    for i, (s, sub) in enumerate(tarefas):
        qi = k(tl, 0.6 + i * 0.3); yy = 220 + i * 160; t_ok = 1.8 + i * 0.9
        feito = tl > t_ok
        cartao(ctx, 40, yy, 560, 136, qi, VERDE_CL if feito else BRANCO, borda=VERDE if feito else None)
        texto(ctx, s, 80, yy + 58, 26, NAVY, qi); texto(ctx, sub, 80, yy + 96, 19, NAVY2, qi, NORMAL)
        if feito: bola_check(ctx, 540, yy + 68, 30, k(tl, t_ok), VERDE, clamp((tl - t_ok) / 0.4))
        else: cor(ctx, CL, qi); ctx.set_line_width(4); ctx.arc(540, yy + 68, 30, 0, 2 * math.pi); ctx.stroke()


@cena("jornada", 4)
def _(ctx, tl, d):
    itens = [("Aulas", livro, 0.2, 1.3), ("Treinos com correção", None, 0.6, 2.0), ("Inglês", "eua", 1.0, 2.7)]
    for i, (s, f, t0, t1) in enumerate(itens):
        q = k(tl, t0); yy = 50 + i * 220
        cartao(ctx, 40, yy, 560, 190, q)
        cx = 130; cy = yy + 95
        if f == "eua": bandeira_eua(ctx, cx - 50, cy - 33, 100, 66, q)
        elif f: f(ctx, cx, cy, 1.3, NAVY, q)
        else: bola_check(ctx, cx, cy, 44, q, VERDE)
        texto(ctx, s, 210, yy + 88, 28, NAVY, q)
        progresso(ctx, 210, yy + 118, 340, kk(tl, t0 + 0.3, t1 - t0), VERM, q, 14)


@cena("jornada", 5)
def _(ctx, tl, d):
    p = 0.18 + 0.13 * kk(tl, 0.8, 2.0)
    x, y, w, h = laptop(ctx, 250, 290, 420)
    topo_site(ctx, x, y, w, "Sua jornada", "Head Hunter", 120)
    texto(ctx, f"{int(p * 100)}%", x + 24, y + 180, 34, NAVY)
    progresso(ctx, x + 24, y + 200, w - 48, p, VERM, 1, 14)
    barras(ctx, x + 24, y + 240, [w * 0.6, w * 0.4], 1)
    ctx.restore()
    tx, ty, tw, th = 470, 340, 150, 320
    tel_ini(ctx, tx, ty, tw, th)
    cor(ctx, NAVY); ctx.rectangle(tx, ty, tw, 90); ctx.fill()
    texto(ctx, f"{int(p * 100)}%", tx + 20, ty + 150, 30, NAVY)
    progresso(ctx, tx + 18, ty + 170, tw - 36, p, VERM, 1, 10)
    botao(ctx, tx + 14, ty + 230, tw - 28, 40, "Continuar", VERM, BRANCO, 1, 15)
    tel_fim(ctx, tx, ty, tw)
    for j in range(3):
        q = ((tl * 0.8 + j * 0.33) % 1.0)
        cor(ctx, VERM, 0.8 * (1 - q)); ctx.arc(420 + q * 40, 260 + q * 60, 6, 0, 2 * math.pi); ctx.fill()


@cena("jornada", 6)
def _(ctx, tl, d):
    trofeu(ctx, 320, 120, 1.2, AMARELO, k(tl, 0.1))
    pod = [(320, 1, 300), (160, 2, 230), (480, 3, 190)]
    for cx, n, hh in pod:
        q = k(tl, 0.3 + n * 0.2)
        cor(ctx, [VERM, NAVY, NAVY2][n - 1], q); rrect(ctx, cx - 75, 680 - hh * q, 150, hh * q, 14); ctx.fill()
        texto_c(ctx, f"{n}º", cx, 680 - hh * q + 60, 44, BRANCO, q)
    sobe = kk(tl, 1.2, 1.4)
    cy = lerp(560, 300, sobe) if False else 600 - 245 * sobe
    avatar(ctx, 320, cy - 60, 54, VERM_CL, k(tl, 0.9), coque=True)
    pilula(ctx, "Você", 320, cy + 14, VERM, BRANCO, 20, k(tl, 0.9))


def lerp(a, b, q): return a + (b - a) * q


# ======================================================== vídeo com IA
@cena("video-ia", 0)
def _(ctx, tl, d):
    ring_light(ctx, 320, 250, 170, k(tl, 0.1))
    camera_tripe(ctx, 320, 250, 1.1, k(tl, 0.2), True, tl)
    ctx.save(); pop(ctx, 520, 120, 0.6 + 0.4 * k(tl, 0.6)); pilula(ctx, "● REC", 520, 120, VERM, BRANCO, 22, k(tl, 0.6)); ctx.restore()


@cena("video-ia", 1)
def _(ctx, tl, d):
    for i, (s, t0) in enumerate((("Vídeo de apresentação", 0.2), ("“Fale sobre você”", 1.6))):
        q = k(tl, t0); yy = 70 + i * 330
        cartao(ctx, 50, yy, 540, 280, q, NAVY if i == 0 else BRANCO)
        if i == 0:
            cor(ctx, BRANCO, q); ctx.move_to(290, yy + 90); ctx.line_to(360, yy + 130); ctx.line_to(290, yy + 170); ctx.close_path(); ctx.fill()
            texto_c(ctx, s, 320, yy + 235, 32, BRANCO, q)
        else:
            avatar(ctx, 150, yy + 140, 70, VERM_CL, q, coque=True)
            balao(ctx, 250, yy + 70, 310, 120, VERM_CL, q)
            texto_c(ctx, s, 405, yy + 142, 28, VERM, q)


@cena("video-ia", 2)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cartao(ctx, 50, 40, 540, 640, q)
    texto(ctx, "Meu roteiro", 90, 110, 34, NAVY, q)
    topicos = ["Quem sou eu", "Minha experiência com atendimento", "Por que quero ser comissária", "Por que esta companhia"]
    for i, s in enumerate(topicos):
        qi = k(tl, 0.7 + i * 0.6); yy = 170 + i * 120
        cor(ctx, VERM_CL, qi); rrect(ctx, 86, yy, 468, 92, 18); ctx.fill()
        cor(ctx, VERM, qi); ctx.arc(126, yy + 46, 20, 0, 2 * math.pi); ctx.fill(); texto_c(ctx, str(i + 1), 126, yy + 54, 20, BRANCO, qi)
        texto(ctx, s, 162, yy + 55, 21, NAVY, qi)


@cena("video-ia", 3)
def _(ctx, tl, d):
    x, y, w, h = 150, 30, 340, 680
    tel_ini(ctx, x, y, w, h, 1, (0.42, 0.45, 0.55))
    g = cairo.LinearGradient(0, y, 0, y + h); g.add_color_stop_rgb(0, 0.55, 0.5, 0.48); g.add_color_stop_rgb(1, 0.3, 0.3, 0.36)
    ctx.set_source(g); ctx.paint()
    avatar(ctx, x + w / 2, y + 380, 170, (0.55, 0.5, 0.48), 1, coque=True, camisa=BRANCO)
    if (tl % 1.0) < 0.6: cor(ctx, VERM); ctx.arc(x + 36, y + 56, 9, 0, 2 * math.pi); ctx.fill()
    texto(ctx, f"0:{int(tl * 4) % 60:02d}", x + 54, y + 63, 18, BRANCO)
    topicos = ["Quem sou eu", "Minha experiência", "Por que quero ser comissária"]
    i = min(2, int(tl / 1.8))
    cor(ctx, NAVY, 0.85); rrect(ctx, x + 16, y + h - 170, w - 32, 90, 18); ctx.fill()
    texto(ctx, f"Tópico {i + 1}", x + 34, y + h - 136, 14, (1, 0.55, 0.62))
    texto(ctx, topicos[i], x + 34, y + h - 104, 19, BRANCO)
    tel_fim(ctx, x, y, w)


@cena("video-ia", 4)
def _(ctx, tl, d):
    cronometro(ctx, 320, 230, 150, 0.5 + 0.25 * kk(tl, 1.2, 0.8), k(tl, 0.1))
    texto_c(ctx, "1:30" if tl > 1.6 else "1:00", 320, 246, 48, NAVY, k(tl, 0.1))
    for i, (s, t0) in enumerate((("1 minuto", 0.4), ("1 min e 30", 0.8))):
        q = k(tl, t0); sel = (i == 1 and tl > 1.6) or (i == 0 and tl <= 1.6)
        cx = 190 + i * 260
        cor(ctx, VERM_CL if sel else BRANCO, q); rrect(ctx, cx - 115, 470, 230, 86, 43); ctx.fill()
        cor(ctx, VERM if sel else CL, q); ctx.set_line_width(4); rrect(ctx, cx - 115, 470, 230, 86, 43); ctx.stroke()
        texto_c(ctx, s, cx, 524, 30, VERM if sel else NAVY, q)
    toque(ctx, 450, 513, tl - 1.6)


@cena("video-ia", 5)
def _(ctx, tl, d):
    robo(ctx, 150, 190, 1.0, k(tl, 0.1), tl)
    q = k(tl, 0.3)
    cartao(ctx, 270, 60, 330, 250, q, NAVY)
    texto(ctx, "Avaliação", 300, 125, 30, BRANCO, q)
    texto(ctx, "do seu vídeo", 300, 165, 24, (0.8, 0.83, 0.9), q, NORMAL)
    itens = [("Tempo", True, 0.8), ("Clareza da fala", True, 1.4), ("Postura e olhar", False, 2.0), ("Conteúdo", True, 2.6)]
    for i, (s, ok, t0) in enumerate(itens):
        qi = k(tl, t0); yy = 350 + i * 92
        cartao(ctx, 40, yy, 560, 76, qi)
        texto(ctx, s, 80, yy + 47, 24, NAVY, qi)
        if ok: bola_check(ctx, 550, yy + 38, 22, qi)
        else:
            cor(ctx, AMARELO, qi); ctx.arc(550, yy + 38, 22, 0, 2 * math.pi); ctx.fill(); texto_c(ctx, "!", 550, yy + 48, 28, BRANCO, qi)
            texto(ctx, "melhorar", 360, yy + 47, 20, (0.75, 0.55, 0.0), qi)


@cena("video-ia", 6)
def _(ctx, tl, d):
    for j in range(12):
        ang = j * math.pi / 6 + tl * 0.4; q = k(tl, 0.3)
        cor(ctx, AMARELO, 0.3 * q); ctx.move_to(320, 300); ctx.arc(320, 300, 330, ang, ang + 0.2); ctx.close_path(); ctx.fill()
    q = k(tl, 0.1, 0.6)
    ctx.save(); pop(ctx, 320, 300, 0.5 + 0.5 * q); trofeu(ctx, 320, 300, 3.0, AMARELO, q); ctx.restore()
    for i in range(5):
        a = i * 2 * math.pi / 5 + tl * 0.8
        estrela(ctx, 320 + 230 * math.cos(a), 300 + 130 * math.sin(a), 22, AMARELO, k(tl, 0.6 + i * 0.1), rot=tl)
    ctx.save(); pop(ctx, 320, 600, 0.6 + 0.4 * k(tl, 1.0)); pilula(ctx, "Pronto(a) para a seleção", 320, 600, VERM, BRANCO, 30, k(tl, 1.0), 28); ctx.restore()


C[("favoritas", 6)] = C[("comentarios", 5)]


# ======================================================== convite Horsky: Gerenciamento de Crise
ROSA = (1.0, 0.17, 0.44); NAVY_H = (0.10, 0.17, 0.23)
_logo_h = None


def logo_horsky(ctx, cx, cy, w, a=1.0):
    global _logo_h
    if _logo_h is None:
        import os
        _logo_h = cairo.ImageSurface.create_from_png(os.path.join(os.path.dirname(os.path.abspath(__file__)), "posters", "horsky-logo.png"))
    s = w / _logo_h.get_width(); h = _logo_h.get_height() * s
    ctx.save(); ctx.translate(cx - w / 2, cy - h / 2); ctx.scale(s, s); ctx.set_source_surface(_logo_h, 0, 0)
    ctx.get_source().set_filter(cairo.FILTER_BEST); ctx.paint_with_alpha(a); ctx.restore()


def escudo(ctx, cx, cy, s, c=NAVY_H, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); cor(ctx, c, a)
    ctx.move_to(0, -70); ctx.curve_to(30, -52, 50, -50, 62, -50); ctx.curve_to(62, 20, 40, 55, 0, 78); ctx.curve_to(-40, 55, -62, 20, -62, -50); ctx.curve_to(-50, -50, -30, -52, 0, -70); ctx.close_path(); ctx.fill()
    ctx.restore()


V_H = "convite-horsky-crise"


@cena(V_H, 0)
def _(ctx, tl, d):
    fundo_circulo(ctx)
    q = k(tl, 0.2)
    # envelope
    x, y, w, h = 120, 230, 400, 270
    tampa = kk(tl, 0.8, 0.7)
    q2 = k(tl, 1.2)
    # carta subindo
    cy = y + 60 - 150 * q2
    cartao(ctx, x + 30, cy, w - 60, 230, q, r=14)
    texto_c(ctx, "CONVITE", x + w / 2, cy + 70, 34, ROSA, q2)
    barras(ctx, x + 80, cy + 100, [240, 200], q2, h=12, esp=26)
    cor(ctx, NAVY_H, q); rrect(ctx, x, y + 60, w, h - 60, 18); ctx.fill()
    cor(ctx, (0.16, 0.25, 0.33), q); ctx.move_to(x, y + 60); ctx.line_to(x + w / 2, y + 170); ctx.line_to(x + w, y + 60); ctx.line_to(x + w, y + h); ctx.line_to(x, y + h); ctx.close_path(); ctx.fill()
    ctx.save(); ctx.translate(0, y + 60); ctx.scale(1, 1 - 2 * tampa); ctx.translate(0, -(y + 60))
    cor(ctx, ROSA if tampa < 0.5 else (0.85, 0.1, 0.35), q); ctx.move_to(x, y + 60); ctx.line_to(x + w / 2, y + 180); ctx.line_to(x + w, y + 60); ctx.close_path(); ctx.fill()
    ctx.restore()
    for i in range(6):
        ang = i * math.pi / 3 + tl; estrela(ctx, 320 + 260 * math.cos(ang), 370 + 200 * math.sin(ang), 14, AMARELO, k(tl, 1.4))


@cena(V_H, 1)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    cartao(ctx, 30, 60, 580, 260, q)
    logo_horsky(ctx, 320, 190, 500, q)
    q2 = k(tl, 1.2)
    ctx.save(); ctx.translate(0, (1 - q2) * 40)
    cartao(ctx, 30, 380, 580, 270, q2, NAVY_H)
    escudo(ctx, 130, 515, 0.95, ROSA, q2)
    check(ctx, 130, 512, 40, BRANCO, 7, clamp((tl - 1.5) / 0.5))
    texto(ctx, "Curso de", 230, 466, 24, (0.8, 0.83, 0.9), q2, NORMAL)
    texto(ctx, "Gerenciamento", 230, 510, 38, BRANCO, q2)
    texto(ctx, "de Crise", 230, 554, 38, BRANCO, q2)
    texto(ctx, "para Aviação", 230, 598, 38, ROSA, q2)
    ctx.restore()


@cena(V_H, 2)
def _(ctx, tl, d):
    q = k(tl, 0.1, 0.6)
    ctx.save(); pop(ctx, 200, 280, 0.6 + 0.4 * q)
    cor(ctx, NAVY, 0.12 * q); rrect(ctx, 50, 110, 300, 340, 30); ctx.fill()
    cor(ctx, BRANCO, q); rrect(ctx, 50, 100, 300, 340, 30); ctx.fill()
    cor(ctx, ROSA, q); rrect(ctx, 50, 100, 300, 90, 30); ctx.fill(); ctx.rectangle(50, 160, 300, 30); ctx.fill()
    cor(ctx, NAVY_H, q); rrect(ctx, 110, 80, 18, 46, 9); ctx.fill(); rrect(ctx, 272, 80, 18, 46, 9); ctx.fill()
    texto_c(ctx, "JANEIRO", 200, 162, 34, BRANCO, q)
    texto_c(ctx, "31", 200, 360, 150, NAVY_H, q)
    ctx.restore()
    q2 = k(tl, 1.3)
    # pino de mapa
    cy = 300 - (1 - q2) * 120
    cor(ctx, NAVY, 0.12 * q2); ctx.save(); ctx.translate(480, 440); ctx.scale(60, 14); ctx.arc(0, 0, 1, 0, 2 * math.pi); ctx.restore(); ctx.fill()
    cor(ctx, ROSA, q2); ctx.arc(480, cy, 70, math.pi * 0.85, math.pi * 2.15); ctx.line_to(480, cy + 140); ctx.close_path(); ctx.fill()
    cor(ctx, BRANCO, q2); ctx.arc(480, cy, 30, 0, 2 * math.pi); ctx.fill()
    texto_c(ctx, "São Paulo", 480, 530, 40, NAVY_H, q2)
    q3 = k(tl, 2.0)
    cartao(ctx, 50, 590, 540, 100, q3, NAVY_H)
    texto_c(ctx, "Presencial · Com certificado", 320, 654, 30, BRANCO, q3)


@cena(V_H, 3)
def _(ctx, tl, d):
    itens = [("Presencial", 0.2), ("Com certificado", 1.0), ("25 anos de experiência", 1.8)]
    for i, (s, t0) in enumerate(itens):
        q = k(tl, t0); yy = 60 + i * 215
        ctx.save(); ctx.translate((1 - q) * 50, 0)
        cartao(ctx, 40, yy, 560, 180, q)
        cx, cy = 130, yy + 90
        cor(ctx, ROSA if i != 1 else NAVY_H, q); ctx.arc(cx, cy, 56, 0, 2 * math.pi); ctx.fill()
        if i == 0:
            for j, dx in enumerate((-18, 18)):
                cor(ctx, BRANCO, q); ctx.arc(cx + dx, cy - 14, 12, 0, 2 * math.pi); ctx.fill(); ctx.arc(cx + dx, cy + 26, 20, math.pi, 2 * math.pi); ctx.fill()
        elif i == 1:
            cor(ctx, BRANCO, q); rrect(ctx, cx - 30, cy - 24, 60, 42, 6); ctx.fill()
            cor(ctx, ROSA, q); ctx.arc(cx + 14, cy + 16, 12, 0, 2 * math.pi); ctx.fill()
            barras(ctx, cx - 22, cy - 14, [36, 28], q, CL, 6, 12)
        else:
            texto_c(ctx, "25", cx, cy + 16, 44, BRANCO, q)
        texto(ctx, s, 210, yy + 104, 30, NAVY_H, q)
        ctx.restore()


@cena(V_H, 4)
def _(ctx, tl, d):
    q = k(tl, 0.1)
    escudo(ctx, 320, 150, 1.3, NAVY_H, q)
    check(ctx, 320, 146, 54, ROSA, 9, clamp((tl - 0.4) / 0.6))
    passos = [("Manter a calma", 0.6), ("Decidir rápido", 1.5), ("Agir com método", 2.4)]
    for i, (s, t0) in enumerate(passos):
        qi = k(tl, t0); yy = 300 + i * 140
        cartao(ctx, 60, yy, 520, 112, qi)
        cor(ctx, ROSA, qi); ctx.arc(130, yy + 56, 32, 0, 2 * math.pi); ctx.fill()
        texto_c(ctx, str(i + 1), 130, yy + 68, 32, BRANCO, qi)
        texto(ctx, s, 190, yy + 68, 32, NAVY_H, qi)


@cena(V_H, 5)
def _(ctx, tl, d):
    q = k(tl, 0.1, 0.6)
    ang = -0.18 + math.sin(tl * 2) * 0.03
    ctx.save(); ctx.translate(320, 320); ctx.rotate(ang); ctx.scale(0.6 + 0.4 * q, 0.6 + 0.4 * q)
    cor(ctx, NAVY, 0.15 * q); ctx.move_to(-230, -110 + 10); ctx.line_to(170, -110 + 10); ctx.line_to(260, 10); ctx.line_to(170, 130); ctx.line_to(-230, 130); ctx.close_path(); ctx.fill()
    cor(ctx, ROSA, q); ctx.move_to(-230, -120); ctx.line_to(170, -120); ctx.line_to(260, 0); ctx.line_to(170, 120); ctx.line_to(-230, 120); ctx.close_path(); ctx.fill()
    cor(ctx, BRANCO, q); ctx.arc(175, 0, 20, 0, 2 * math.pi); ctx.fill()
    texto_c(ctx, "MEGA", -40, -14, 64, BRANCO, q)
    texto_c(ctx, "DESCONTO", -40, 58, 56, BRANCO, q)
    ctx.restore()
    for i in range(10):
        a = i * 2 * math.pi / 10 + tl * 0.6
        estrela(ctx, 320 + 290 * math.cos(a), 320 + 220 * math.sin(a), 14, AMARELO, k(tl, 0.6))
    q2 = k(tl, 1.4)
    cartao(ctx, 60, 590, 520, 110, q2, NAVY)
    cor(ctx, VERM, q2); ctx.arc(130, 645, 30, 0, 2 * math.pi); ctx.fill(); aviao_mini(ctx, 130, 645, 0.55, 0, BRANCO, q2)
    texto(ctx, "Para usuários", 180, 637, 26, BRANCO, q2, NORMAL)
    texto(ctx, "do Cabin Crew", 180, 672, 28, BRANCO, q2)


@cena(V_H, 6)
def _(ctx, tl, d):
    q = k(tl, 0.1, 0.6)
    x, y, w, h = 50, 140, 540, 250
    ctx.save(); pop(ctx, 320, 265, 0.7 + 0.3 * q)
    cor(ctx, NAVY, 0.14 * q); rrect(ctx, x, y + 10, w, h, 26); ctx.fill()
    cor(ctx, NAVY_H, q); rrect(ctx, x, y, w, h, 26); ctx.fill()
    for cyy in (y + h / 2,):
        cor(ctx, base_fundo(), q); ctx.arc(x, cyy, 30, 0, 2 * math.pi); ctx.fill(); ctx.arc(x + w, cyy, 30, 0, 2 * math.pi); ctx.fill()
    cor(ctx, BRANCO, 0.4 * q); ctx.set_line_width(3); ctx.set_dash([10, 8]); ctx.move_to(x + 150, y + 20); ctx.line_to(x + 150, y + h - 20); ctx.stroke(); ctx.set_dash([])
    texto_c(ctx, "CUPOM", x + 88, y + h / 2 + 10, 24, ROSA, q)
    n = int(clamp((tl - 0.6) / 1.2) * len("CABINCREW"))
    texto_c(ctx, "CABINCREW"[:n] + ("|" if n < 9 and (tl % 0.6) < 0.3 else ""), x + 340, y + h / 2 + 17, 46, BRANCO, q)
    ctx.restore()
    q2 = k(tl, 2.0)
    cartao(ctx, 60, 470, 520, 200, q2)
    texto(ctx, "Inscrição", 100, 530, 26, NAVY_H, q2)
    cor(ctx, CL, q2); rrect(ctx, 100, 560, 300, 56, 14); ctx.fill()
    texto(ctx, "CABINCREW", 120, 598, 24, NAVY_H, q2)
    botao(ctx, 420, 560, 130, 56, "Aplicar", ROSA, BRANCO, q2, 20)
    if tl > 2.8: bola_check(ctx, 540, 500, 22, k(tl, 2.8))
    toque(ctx, 485, 588, tl - 2.6)


def base_fundo():
    return (0.955, 0.96, 0.972)


def icone_sala(ctx, cx, cy, s, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s)
    for dx in (-34, 34):
        cor(ctx, NAVY_H, a); rrect(ctx, dx - 30, -40, 60, 42, 6); ctx.fill()
        cor(ctx, ROSA, a); rrect(ctx, dx - 22, -32, 44, 8, 4); ctx.fill()
    cor(ctx, NAVY_H, a); rrect(ctx, -60, 12, 120, 14, 7); ctx.fill(); rrect(ctx, -6, 26, 12, 22, 4); ctx.fill()
    ctx.restore()


def icone_grupo(ctx, cx, cy, s, a=1.0):
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s)
    for dx, c in ((-34, NAVY2), (34, NAVY2), (0, NAVY_H)):
        cor(ctx, c, a); ctx.arc(dx, -16 if dx else -22, 14, 0, 2 * math.pi); ctx.fill()
        ctx.arc(dx, 30 if dx else 24, 26, math.pi, 2 * math.pi); ctx.fill()
    ctx.restore()


@cena(V_H, 3)
def _(ctx, tl, d):
    itens = [("Plano de Resposta", "à Emergência (PRE)", "doc", 0.3), ("Sala de Crise", "ativação e gestão", "sala", 1.6), ("Comitê de Crise", "papéis e responsabilidades", "grupo", 3.0)]
    for i, (s1, s2, ic, t0) in enumerate(itens):
        q = k(tl, t0); yy = 40 + i * 225
        ctx.save(); ctx.translate((1 - q) * 50, 0)
        cartao(ctx, 30, yy, 580, 195, q)
        cor(ctx, (1.0, 0.9, 0.94), q); ctx.arc(125, yy + 97, 64, 0, 2 * math.pi); ctx.fill()
        if ic == "doc":
            cor(ctx, BRANCO, q); rrect(ctx, 95, yy + 55, 60, 80, 8); ctx.fill(); cor(ctx, NAVY_H, q); ctx.set_line_width(3); rrect(ctx, 95, yy + 55, 60, 80, 8); ctx.stroke()
            barras(ctx, 105, yy + 70, [40, 32, 40, 24], q, ROSA, 6, 14)
        elif ic == "sala": icone_sala(ctx, 125, yy + 100, 0.85, q)
        else: icone_grupo(ctx, 125, yy + 100, 1.0, q)
        texto(ctx, s1, 215, yy + 90, 32, NAVY_H, q)
        texto(ctx, s2, 215, yy + 132, 23, NAVY2, q, NORMAL)
        ctx.restore()


@cena(V_H, 4)
def _(ctx, tl, d):
    itens = [("Comunicação", "em situações críticas", 0.2), ("CENIPA", "e autoridades", 1.3), ("Imprensa", "e imagem", 2.4), ("Liderança", "sob pressão", 3.6)]
    for i, (s1, s2, t0) in enumerate(itens):
        q = k(tl, t0); cx = 170 + (i % 2) * 300; cy = 190 + (i // 2) * 320
        ctx.save(); pop(ctx, cx, cy, 0.6 + 0.4 * q)
        cartao(ctx, cx - 140, cy - 150, 280, 290, q)
        ic_y = cy - 50
        if i == 0:
            balao(ctx, cx - 60, ic_y - 40, 120, 70, ROSA, q)
            for j in range(3): cor(ctx, BRANCO, q); ctx.arc(cx - 24 + j * 24, ic_y - 5, 7, 0, 2 * math.pi); ctx.fill()
        elif i == 1: aviao_mini(ctx, cx - 10, ic_y, 1.3, -0.3, NAVY_H, q); lupa(ctx, cx + 30, ic_y + 10, 0.55, ROSA, q)
        elif i == 2: microfone(ctx, cx, ic_y, 1.3, ROSA, q)
        else: estrela(ctx, cx, ic_y, 50, ROSA, q, rot=math.sin(tl * 2) * 0.1)
        texto_c(ctx, s1, cx, cy + 62, 30, NAVY_H, q)
        texto_c(ctx, s2, cx, cy + 100, 20, NAVY2, q, NORMAL)
        ctx.restore()


@cena(V_H, 5)
def _(ctx, tl, d):
    documento(ctx, 60, 60, 330, 470, k(tl, 0.1))
    q = k(tl, 0.7, 0.5)
    ctx.save(); pop(ctx, 330, 420, 0.5 + 0.5 * q)
    cor(ctx, ROSA, q); ctx.arc(330, 420, 72, 0, 2 * math.pi); ctx.fill()
    escudo(ctx, 330, 420, 0.7, BRANCO, q); check(ctx, 330, 418, 30, ROSA, 6, clamp((tl - 1.0) / 0.5))
    ctx.restore()
    for i, h in enumerate((90, 160, 240, 330)):
        qi = kk(tl, 1.2 + i * 0.25, 0.5)
        cor(ctx, [NAVY2, NAVY2, NAVY_H, ROSA][i]); rrect(ctx, 430 + i * 50, 600 - h * qi, 38, h * qi, 8); ctx.fill()
    seta(ctx, 420, 560, 600, 240, ROSA, k(tl, 2.4), 7)
    texto_c(ctx, "Cresça na aviação", 320, 680, 34, NAVY_H, k(tl, 2.0))


@cena(V_H, 6)
def _(ctx, tl, d):
    q = k(tl, 0.1, 0.6)
    ctx.save(); ctx.translate(320, 160); ctx.rotate(-0.12 + math.sin(tl * 2) * 0.03); ctx.scale(0.4 + 0.3 * q, 0.4 + 0.3 * q)
    cor(ctx, ROSA, q); ctx.move_to(-230, -120); ctx.line_to(170, -120); ctx.line_to(260, 0); ctx.line_to(170, 120); ctx.line_to(-230, 120); ctx.close_path(); ctx.fill()
    cor(ctx, BRANCO, q); ctx.arc(175, 0, 20, 0, 2 * math.pi); ctx.fill()
    texto_c(ctx, "MEGA", -40, -14, 64, BRANCO, q); texto_c(ctx, "DESCONTO", -40, 58, 56, BRANCO, q)
    ctx.restore()
    for i in range(8):
        a = i * 2 * math.pi / 8 + tl * 0.6
        estrela(ctx, 320 + 250 * math.cos(a), 160 + 120 * math.sin(a), 12, AMARELO, k(tl, 0.5))
    t1 = 1.6
    q2 = k(tl, t1, 0.5)
    x, y, w, h = 50, 340, 540, 200
    ctx.save(); pop(ctx, 320, y + h / 2, 0.7 + 0.3 * q2)
    cor(ctx, NAVY, 0.14 * q2); rrect(ctx, x, y + 10, w, h, 26); ctx.fill()
    cor(ctx, NAVY_H, q2); rrect(ctx, x, y, w, h, 26); ctx.fill()
    cor(ctx, base_fundo(), q2); ctx.arc(x, y + h / 2, 28, 0, 2 * math.pi); ctx.fill(); ctx.arc(x + w, y + h / 2, 28, 0, 2 * math.pi); ctx.fill()
    cor(ctx, BRANCO, 0.4 * q2); ctx.set_line_width(3); ctx.set_dash([10, 8]); ctx.move_to(x + 150, y + 20); ctx.line_to(x + 150, y + h - 20); ctx.stroke(); ctx.set_dash([])
    texto_c(ctx, "CUPOM", x + 88, y + h / 2 + 10, 24, ROSA, q2)
    n = int(clamp((tl - t1 - 0.3) / 1.2) * 9)
    texto_c(ctx, "CABINCREW"[:n] + ("|" if n < 9 and (tl % 0.6) < 0.3 else ""), x + 340, y + h / 2 + 17, 46, BRANCO, q2)
    ctx.restore()
    q3 = k(tl, t1 + 1.0)
    cartao(ctx, 60, 590, 520, 100, q3, NAVY)
    cor(ctx, VERM, q3); ctx.arc(130, 640, 30, 0, 2 * math.pi); ctx.fill(); aviao_mini(ctx, 130, 640, 0.55, 0, BRANCO, q3)
    texto(ctx, "Para usuários", 180, 632, 26, BRANCO, q3, NORMAL)
    texto(ctx, "do Cabin Crew", 180, 667, 28, BRANCO, q3)
