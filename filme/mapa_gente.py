# Monta img/mapa-gente.png, os desenhos das brincadeiras da praça em 2D (festa.js): oito quadrados de 56 pontos, com o pé no meio da base.
# Maria Angu e João Paulino (frente, lado para a esquerda, costas) são pintados aqui, ponto a ponto, nas proporções do modelo do 3D; a pipoqueira e o Saci saem de folha.png.
# python filme/mapa_gente.py <pasta com folha.png>
import sys
from PIL import Image, ImageEnhance
P = sys.argv[1]; LADO = 56; sai = Image.new('RGBA', (LADO * 8, LADO)); ESCURO = (44, 24, 44, 255)

def recorta(im):  # tira o magenta e corta rente
    im = im.convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = px[x, y]
            if r > 150 and b > 150 and g < 110 and abs(r - b) < 80: px[x, y] = (0, 0, 0, 0)
    return im.crop(im.getchannel('A').point(lambda a: 255 if a > 128 else 0).getbbox())

def menor(im, alto, cores, forca=1.0):  # reduz sem misturar com o fundo, poucas cores e contorno escuro
    larg = max(1, round(im.width * alto / im.height)); p = im.convert('RGBa').resize((larg, alto), Image.BOX).convert('RGBA'); a = p.getchannel('A').point(lambda v: 255 if v > 120 else 0)
    c = ImageEnhance.Contrast(ImageEnhance.Color(p.convert('RGB')).enhance(1 + .35 * forca)).enhance(1 + .2 * forca).quantize(cores, dither=Image.Dither.NONE).convert('RGBA'); c.putalpha(a)
    q = Image.new('RGBA', (larg + 2, alto + 2)); q.paste(c, (1, 1), c); o = q.copy(); d = q.load(); e = o.load()
    for y in range(q.height):
        for x in range(q.width):
            if not d[x, y][3] and any(0 <= x + i < q.width and 0 <= y + j < q.height and d[x + i, y + j][3] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): e[x, y] = ESCURO
    return o

def por(n, im): sai.paste(im, (n * LADO + (LADO - im.width) // 2, LADO - im.height), im)

def contorna(q):
    o = q.copy(); d = q.load(); e = o.load()
    for y in range(q.height):
        for x in range(q.width):
            if not d[x, y][3] and any(0 <= x + i < q.width and 0 <= y + j < q.height and d[x + i, y + j][3] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): e[x, y] = ESCURO
    return o

def hexa(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def mais(c, f): return tuple(round(v * (1 + f) + (-f * m if f < 0 else 0)) if f < 0 else round(v + (255 - v) * f) for v, m in zip(c[:3], (20, 0, 40))) + (255,)

def boneco(maria, vista):  # vista: 0 de frente, 1 de lado (para a esquerda), 2 de costas
    im = Image.new('RGBA', (LADO, LADO)); d = im.load(); pele = hexa('#f0c8a4' if maria else '#eec09a')
    def r(cor, x, y, w=1, h=1):
        c = hexa(cor) if isinstance(cor, str) else cor
        for j in range(h):
            for i in range(w): d[x + i, y + j] = c
    # pernas de quem carrega
    r('#2b3558', 23, 50, 4, 3); r('#2b3558', 29, 50, 4, 3); r('#221a28', 22, 53, 5, 2); r('#221a28', 29, 53, 5, 2)
    # o barril de chita, claro à esquerda e escuro à direita
    pano = hexa('#2f5fd0' if maria else '#d8352a'); X0, X1 = (18, 38) if vista != 1 else (19, 37)
    for y in range(23, 51):
        folga = 2 if y == 23 else 1 if y in (24, 50) else 0
        for x in range(X0 + folga, X1 - folga): d[x, y] = mais(pano, .22 if x < X0 + 3 else -.3 if x > X1 - 5 else -.12 if x > X1 - 9 else 0)
    flores = [(21, 28), (28, 26), (34, 30), (24, 34), (31, 37), (20, 41), (27, 44), (35, 43), (22, 48), (32, 49)] if vista != 1 else [(23, 27), (31, 29), (22, 34), (29, 36), (34, 41), (24, 43), (30, 47)]
    for i, (x, y) in enumerate(flores):
        if vista == 0 and 24 <= x <= 32 and 30 <= y <= 38: continue
        cor = (['#ff9a3c', '#ff7fb0', '#fff3dc'] if maria else ['#ffd23c', '#ffb347'])[i % (3 if maria else 2)]
        for a, b in (((1, 0), (-1, 0), (0, 1), (0, -1)) if maria else ((1, 0), (0, 1))):
            if X0 < x + a < X1 - 1 and y + b < 50: r(cor, x + a, y + b)
        r('#ffd23c' if maria else '#fff0b0', x, y)
        if maria and x + 2 < X1 - 1 and y + 2 < 50: r('#7fb0ff', x + 2, y + 2)
    if maria:  # a gola de babado
        for x in range(X0, X1): r(['#fff6e6', '#e8483c', '#8a5bd0'][x % 3], x, 22 + (x % 2), 1, 2)
        if vista == 0: r('#59d0c0', 24, 31, 8, 7); r('#2a2438', 25, 32, 6, 5); r('#8a6a5a', 27, 33, 2, 3)  # a janelinha de quem carrega
        r('#5fd6c4', X0 + 1, 49, X1 - X0 - 2, 1)
    elif vista == 0:
        r('#2747a8', 26, 23, 4, 14); r('#5f86e8', 26, 23, 1, 14); r('#ffd23c', 28, 26); r('#ffd23c', 27, 30); r('#ffd23c', 28, 34); r('#2747a8', 20, 29, 4, 3); r('#2a2438', 25, 38, 6, 5); r('#8a6a5a', 27, 39, 2, 3); r('#1d3580', 24, 23, 3, 2); r('#1d3580', 29, 23, 3, 2)
    else: r('#b02720', 27 if vista == 2 else 24, 25, 1, 25)
    # a cabeça de papel machê
    if not maria: r(mais(pele, -.2), 26, 20, 4, 4)
    for y in range(9, 21):
        f = 2 if y in (9, 20) else 1 if y in (10, 19) else 0
        for x in range(21 + f, 35 - f): d[x, y] = mais(pele, .2 if x < 24 else -.16 if x > 31 else 0)
    if maria:
        a, b, c = '#ffae2e', '#ffd35c', '#dd7a1c'
        if vista == 2:
            for x in range(18, 38): r([a, b, a, c][x % 4], x, 5 + (abs(x - 28) > 6) + (abs(x - 28) > 8) * 2, 1, 17 - (x % 3))
        else:
            for x in range(19, 37): r([a, b, a, c][x % 4], x, 5 + (abs(x - 28) > 6) + (abs(x - 28) > 8), 1, 6 if vista == 0 else 5)
            if vista == 0:
                for x in (18, 19, 20, 21, 34, 35, 36, 37): r([a, b, a, c][x % 4], x, 9, 1, 14 - (x % 3) - (x in (21, 34)) * 3)
                for x in (23, 29): r('#8a4be0', x, 13, 2, 2); r('#8a4be0', x + 2, 13, 2, 2); r('#8a4be0', x, 14, 4, 1); r('#8a4be0', x + 1, 15, 2, 1); r('#c9a4ff', x, 13)  # os óculos de coração
                r('#5a2ea0', 27, 14, 2, 1); r('#e8928a', 22, 17); r('#e8928a', 33, 17); r('#c8242e', 26, 18, 4, 1); r('#e84a50', 27, 19, 2, 1)
            else:
                for x in range(25, 38): r([a, b, a, c][x % 4], x, 8, 1, 14 - (x % 3) - (x == 25) * 4)
                r(pele, 20, 15, 1, 2); r('#8a4be0', 21, 13, 3, 2); r('#c9a4ff', 21, 13); r('#5a2ea0', 24, 13); r('#c8242e', 21, 18, 2, 1); r('#e8928a', 23, 17)
        for x in (23, 26, 29, 32): r('#5a2ea0', x, 4 if vista != 1 else 5, 1, 1)  # a coroinha
    else:
        branco, sombra = '#f7f2ea', '#cfc6d2'
        if vista == 0:
            r(branco, 21, 16, 2, 4); r(branco, 33, 16, 2, 4); r(branco, 22, 18, 12, 3); r(sombra, 24, 21, 8, 1); r(sombra, 31, 19, 3, 2); r(branco, 25, 17, 6, 1); r('#c0504a', 27, 18, 2, 1); r('#f09a86', 27, 15, 2, 2)
            for x in (23, 29): r('#ffd23c', x, 12, 4, 4); r('#bfe6ff', x + 1, 13, 2, 2); r('#2a1a2c', x + 1, 13, 1, 2)
            r('#ffd23c', 27, 13, 2, 1); r(branco, 23, 11, 3, 1); r(branco, 30, 11, 3, 1)
        elif vista == 1:
            r(pele, 19, 15, 2, 2); r('#f09a86', 19, 16); r('#ffd23c', 21, 12, 4, 4); r('#bfe6ff', 22, 13, 2, 2); r('#2a1a2c', 22, 13, 1, 2); r('#ffd23c', 25, 13, 5, 1); r(branco, 20, 18, 7, 3); r(branco, 22, 17, 4, 1); r(sombra, 22, 21, 5, 1); r(branco, 27, 16, 2, 4); r(mais(pele, -.25), 30, 14, 2, 3)
        else: r(branco, 21, 17, 14, 2); r(sombra, 23, 19, 10, 1)
        azul = hexa('#2f55c0'); r(azul, 22, 1, 12, 8); r(mais(azul, .25), 22, 1, 3, 8); r(mais(azul, -.3), 31, 1, 3, 8); r(mais(azul, .4), 23, 1, 9, 1); r('#ffd23c', 22, 7, 12, 1); r(azul, 18, 9, 20, 1); r('#ffd23c', 18, 10, 20, 1)
        for x, y in ((25, 3), (29, 5), (32, 3)): r('#ff9a3c', x, y)
    return contorna(im)

for n in range(6): sai.paste(boneco(n < 3, n % 3), (n * LADO, 0))
f = Image.open(f'{P}/folha.png').convert('RGB'); k = f.width / 1376; corta = lambda *c: f.crop([round(v * k) for v in c])
por(6, menor(recorta(corta(1050, 15, 1345, 385)), 47, 64, 0))
s = corta(1105, 425, 1280, 750); p = s.load()  # o Saci de uma perna só: apaga a perna dobrada
for y in range(s.height):
    for x in range(s.width):
        X, Y = x / k + 1105, y / k + 425
        if Y > 662 and X < 1170 + max(0, Y - 700) * .55: p[x, y] = (255, 0, 255)
por(7, menor(recorta(s), 28, 24, .5))
sai.save('img/mapa-gente.png', optimize=True); sai.resize((sai.width * 3, sai.height * 3), Image.NEAREST).save(f'{P}/gente-ver.png')

# as fotos da janela Lugares do 2D: recortes do próprio desenho, com os personagens
import os
dia = Image.open('img/mapa-dia.webp').convert('RGBA'); os.makedirs('img/mapa-lugares', exist_ok=True)
for nome, x, y, quem in [('praca', 335, 760, []), ('coreto', 373, 625, []), ('matriz', 373, 195, []), ('saci', 285, 700, [(7, 285, 720)]), ('bonecoes', 300, 560, [(0, 278, 590), (3, 322, 590)])]:
    c = dia.copy()
    for n, a, b in quem: q = sai.crop((n * LADO, 0, (n + 1) * LADO, LADO)); c.paste(q, (a - LADO // 2, b - LADO), q)
    c.crop((x - 80, y - 50, x + 80, y + 50)).resize((320, 200), Image.NEAREST).convert('RGB').save(f'img/mapa-lugares/{nome}.webp', quality=82)
# aviao.webp, carro.webp e pipoqueira.webp são fotos da tela do jogo: os dois primeiros são pintados pelo próprio mapa-brinquedos.js e, na pipoqueira, a árvore da frente fica transparente
