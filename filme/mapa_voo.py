# Tira do jogo o que o aviãozinho e o carrinho precisam na praça em 2D (mapa-brinquedos.js): img/mapa-piso.png (de 25 em 25 cm: altura do chão
# e por onde se passa), img/mapa-altos.png (de 40 em 40 cm: telhados e terreno) e data/mapa-voo.json (vagas, copas, troncos e postes).
# Uso: o servidor na porta 8124 e: python filme/mapa_voo.py. Mudou a praça no 3D: rodar de novo, junto com filme/mapa.py
import json
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).parent.parent
with sync_playwright() as p:
    nav = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
    pg = nav.new_page(viewport={'width': 640, 'height': 400}); pg.route(lambda u: not u.startswith('http://localhost'), lambda r: r.abort())
    pg.on('pageerror', lambda e: print('ERRO na página:', e)); pg.goto('http://localhost:8124/?filme&2d=0'); pg.wait_for_function('window.__filme', timeout=60000)
    r = pg.evaluate("""async () => { const f = __filme, { cabe, coisas, terreno, naPraca, fechado } = f.voo.dados, n2 = v => +v.toFixed(2), v = f.vida, c = f.CORETO; for (let i = 0; i < 60; i++) f.passo(1 / 30);
        const { CENTRO, EIXO } = await import('./praca.js'), o = f.largo.obstaculos, moveis = [...f.voo.obstaculos, v.carrinho, v.cachorro].filter(Boolean); // o que no 2D fica noutro lugar ou anda não conta
        for (let i = o.length; i--;) if (moveis.some(m => Math.hypot(m.x - o[i].x, m.z - o[i].z) < .01)) o.splice(i, 1);
        const xs = f.AREA.map(a => a[0]), zs = f.AREA.map(a => a[1]), caixa = (m, cel) => { const x0 = Math.min(...xs) - m, z0 = Math.min(...zs) - m; return { x0, z0, cel, nx: Math.ceil((Math.max(...xs) + m - x0) / cel) + 1, nz: Math.ceil((Math.max(...zs) + m - z0) / cel) + 1 }; };
        const P = caixa(0, .25), T = caixa(12, .4), piso = [], altos = [], nomes = []; f.voo.casas.montar();
        for (let k = 0; k < P.nz; k++) for (let i = 0; i < P.nx; i++) { const x = P.x0 + i * P.cel, z = P.z0 + k * P.cel, h = f.piso(x, z), ok = Number.isFinite(h), q = ok ? Math.round(h * 100) + 5000 : 0; piso.push(q >> 8, q & 255, (ok ? 128 : 0) + (cabe(x, z) ? 64 : 0) + (f.livre(x, z) ? 32 : 0) + (naPraca(x, z) ? 16 : 0) + (fechado(x, z) ? 8 : 0)); }
        for (let k = 0; k < T.nz; k++) for (let i = 0; i < T.nx; i++) { const x = T.x0 + i * T.cel, z = T.z0 + k * T.cel, h = f.voo.casas.altura(x, z), t = terreno(x, z), nome = Number.isFinite(h) ? f.voo.casas.nome(x, z) : ''; let n = 0; if (nome) { n = nomes.indexOf(nome) + 1; if (!n) n = nomes.push(nome); } altos.push(n ? Math.max(1, Math.min(255, Math.round((h + 4) * 7))) : 0, Number.isFinite(t) ? Math.max(1, Math.min(255, Math.round((t + 12) * 8))) : 0, n * 40); }
        const l = coisas(), xz = q => q && { x: n2(q.x), z: n2(q.z) };
        return { P, T, piso, altos, json: { y0: n2(f.piso(c.x + 9, c.y)), piso: P, altos: T, nomes, vagas: { aviao: xz(v.aviao), carro: xz(v.carro) }, centro: xz(CENTRO), coreto: { x: n2(c.x), z: n2(c.y), raio: n2(c.raio), piso: n2(f.piso(c.x, c.y)), eixo: EIXO }, coisas: {
            tufos: l.tufos.map(t => ({ x: n2(t.x), y: n2(t.y), z: n2(t.z), r: n2(t.r) })), arvores: l.arvores.map(a => ({ x: n2(a.x), y: n2(a.y), z: n2(a.z), alto: n2(a.alto), grossura: n2(a.grossura) })), jerivas: l.jerivas.map(j => ({ x: n2(j.x), y: n2(j.y), z: n2(j.z), H: n2(j.H) })), postes: l.postes.map(q => q.slice(0, 3).map(n2)), altos: l.altos.map(q => q.slice(0, 3).map(n2)), telao: [] } } };
    }""")
    nav.close()
for nome, g, q in (('mapa-piso', r['P'], r['piso']), ('mapa-altos', r['T'], r['altos'])): Image.frombytes('RGB', (g['nx'], g['nz']), bytes(q)).save(RAIZ / 'img' / f'{nome}.png', optimize=True)
(RAIZ / 'data' / 'mapa-voo.json').write_text(json.dumps(r['json'], separators=(',', ':'), ensure_ascii=False), encoding='utf-8')
j = r['json']; print(j['vagas'], j['coreto'], j['y0'], j['nomes'], {k: len(v) for k, v in j['coisas'].items()})
