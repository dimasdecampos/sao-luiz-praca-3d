# Recorta os dados da cidade inteira para o pedaço que o jogo usa (a praça e uns 300 m em volta), para abrir mais rápido no celular.
# Uso: python data/recortar.py vista-inteira.json relevo-inteiro.json   (grava data/vista.json e data/relevo.json)
# Os arquivos inteiros estão no histórico do git: git show c0c76ad:data/vista.json > vista-inteira.json (e o mesmo com relevo.json).
import json, math, sys
from pathlib import Path

AQUI = Path(__file__).parent
X0, X1, Z0, Z1 = -350, 360, -340, 360  # o chão montado em cidade.js vai de -260 a 270 e de -250 a 270; o resto é folga
ler = lambda f: json.loads(Path(f).read_text(encoding='utf8'))
gravar = lambda nome, d: (AQUI / nome).write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')), encoding='utf8')


def perto(p):  # p: [[x, z], ...] ou [x, z, x, z, ...]
    xs, zs = zip(*p) if isinstance(p[0], list) else (p[::2], p[1::2])
    return max(xs) > X0 and min(xs) < X1 and max(zs) > Z0 and min(zs) < Z1


v = ler(sys.argv[1])
gravar('vista.json', {k: [o for o in v[k] if perto(o['p'] if isinstance(o, dict) else o)] for k in ('ruas', 'rios', 'aguas', 'verdes', 'casas', 'urbano')})

# relevo: a grade continua a da cidade inteira (x0..z1, nx, ny); data só tem as colunas i0.. (ni) e as linhas j0.. (nj)
r = ler(sys.argv[2])
coluna = lambda x: (x - r['x0']) / (r['x1'] - r['x0']) * (r['nx'] - 1)
linha = lambda z: (z - r['z0']) / (r['z1'] - r['z0']) * (r['ny'] - 1)
i0, i1, j0, j1 = math.floor(coluna(X0)), math.ceil(coluna(X1)), math.floor(linha(Z0)), math.ceil(linha(Z1))
gravar('relevo.json', {**{k: r[k] for k in ('x0', 'x1', 'z0', 'z1', 'nx', 'ny')}, 'i0': i0, 'j0': j0, 'ni': i1 - i0 + 1, 'nj': j1 - j0 + 1,
                       'data': [h for j in range(j0, j1 + 1) for h in r['data'][j * r['nx'] + i0:j * r['nx'] + i1 + 1]]})
