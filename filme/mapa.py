# Tira do próprio jogo o que a versão em 2D (mapa.js) precisa: a praça vista de cima e inclinada, como num jogo antigo (vista.png, que serve
# de molde para o desenho em pixel art), a distância de cada ponto dela até a câmera (img/mapa-fundo.png, para o boneco passar por trás das
# coisas) e, em data/mapa.json, onde dá para pisar, a altura do chão e onde dá para sentar.
# Uso: python servidor.py (em outro terminal) e depois: python filme/mapa.py <pasta para a vista.png>
import base64, io, json, sys
from pathlib import Path
from PIL import Image, ImageFilter
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).parent.parent
SAIDA = Path(sys.argv[1])
RELOGIO = "(() => { const D = Date, t0 = D.parse('2026-12-30T15:30:00-03:00'); D.now = () => t0 + (performance.now() | 0); })()"
INCLINACAO = 48  # graus olhando para baixo
PONTOS = 10  # pontos do desenho por metro

with sync_playwright() as p:
    nav = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
    pg = nav.new_page(viewport={'width': 1280, 'height': 800})
    pg.route(lambda u: not u.startswith('http://localhost'), lambda r: r.abort())
    pg.add_init_script(RELOGIO)
    pg.on('pageerror', lambda e: print('ERRO na página:', e))
    pg.goto('http://localhost:8124/?filme&2d=0')
    pg.wait_for_function('window.__filme', timeout=120000)
    r = pg.evaluate("""async ([graus, PONTOS]) => { const f = __filme, T = f.THREE; f.eu.grupo.scale.setScalar(0); f.eu.marcas(false); for (let i = 0; i < 90; i++) f.passo(1 / 30);
        // a Matriz fica para cima
        const c = f.CORETO, dx = f.PORTA_IGREJA[0] - c.x, dz = f.PORTA_IGREJA[1] - c.y, d = Math.hypot(dx, dz), cima = [dx / d, dz / d], lado = [-cima[1], cima[0]];
        const t = graus * Math.PI / 180, sen = Math.sin(t), cos = Math.cos(t), y0 = f.piso(c.x + 9, c.y);
        // no desenho: u para a direita, v para cima (metros), a partir do coreto
        const us = f.AREA.map(([x, z]) => (x - c.x) * lado[0] + (z - c.y) * lado[1]), ss = f.AREA.map(([x, z]) => (x - c.x) * cima[0] + (z - c.y) * cima[1]);
        const u0 = Math.min(...us) - 9, u1 = Math.max(...us) + 9, v0 = (Math.min(...ss) - 9) * sen, v1 = (Math.max(...ss) + 4) * sen + 17, W = Math.round((u1 - u0) * PONTOS), H = Math.round((v1 - v0) * PONTOS);
        const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
        const frente = new T.Vector3(cima[0] * cos, -sen, cima[1] * cos), alto = new T.Vector3(cima[0] * sen, cos, cima[1] * sen);
        const meio = new T.Vector3(c.x + lado[0] * mu, y0, c.y + lado[1] * mu).addScaledVector(alto, mv);
        const cam = new T.OrthographicCamera((u0 - u1) / 2, (u1 - u0) / 2, (v1 - v0) / 2, (v0 - v1) / 2, 1, 600); cam.position.copy(meio).addScaledVector(frente, -250); cam.up.copy(alto); cam.lookAt(meio); cam.updateMatrixWorld(true);
        const neblina = f.cena.fog; f.cena.fog = null; f.renderer.setPixelRatio(1); f.renderer.setSize(W * 2, H * 2, false); f.renderer.setClearColor('#7f9a58', 1); f.renderer.render(f.cena, cam);
        const imagem = f.renderer.domElement.toDataURL('image/png');
        // a distância: cada material escreve a sua, com o mesmo recorte das folhas e o mesmo balanço
        const mats = new Set(), escondidos = [];
        f.cena.traverseVisible(o => { for (const m of [o.material].flat()) if (m) { if (m.transparent && !m.map && !m.alphaTest) escondidos.push(o); else mats.add(m); } });
        for (const o of escondidos) o.visible = false;
        for (const m of mats) { const antes = m.onBeforeCompile.bind(m), chave = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (s, r) => { antes(s, r); const i = s.fragmentShader.lastIndexOf('}'); s.fragmentShader = s.fragmentShader.slice(0, i) + ' if (gl_FragColor.a < .3) discard; float z_ = gl_FragCoord.z * 255.; gl_FragColor = vec4(floor(z_) / 255., fract(z_), 0., 1.); }'; }; m.customProgramCacheKey = () => chave() + 'fundo'; m.blending = T.NoBlending; m.needsUpdate = true; }
        const alvo = new T.WebGLRenderTarget(W, H); f.renderer.setRenderTarget(alvo); f.renderer.setClearColor('#ffffff', 1); f.renderer.clear(); f.renderer.render(f.cena, cam);
        const px = new Uint8Array(W * H * 4); f.renderer.readRenderTargetPixels(alvo, 0, 0, W, H, px); f.renderer.setRenderTarget(null);
        // em metros a partir do coreto, ao longo do olhar
        const zCoreto = 250 - ((meio.x - c.x) * frente.x * -1 + (meio.y - y0) * frente.y * -1 + (meio.z - c.y) * frente.z * -1), MENOR = -70, MAIOR = 90;
        const cinza = document.createElement('canvas'); cinza.width = W; cinza.height = H; const g = cinza.getContext('2d'), img = g.createImageData(W, H);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4, dist = 1 + (px[i] + px[i + 1] / 255) / 255 * 599, v = Math.max(0, Math.min(255, Math.round((dist - zCoreto - MENOR) / (MAIOR - MENOR) * 255))); img.data.set([v, v, v, 255], (y * W + x) * 4); }
        g.putImageData(img, 0, 0);
        // onde dá para pisar, de meio em meio metro, e a altura do chão
        const CEL = .5, x0 = Math.min(...f.AREA.map(a => a[0])), z0 = Math.min(...f.AREA.map(a => a[1])), nx = Math.ceil((Math.max(...f.AREA.map(a => a[0])) - x0) / CEL) + 1, nz = Math.ceil((Math.max(...f.AREA.map(a => a[1])) - z0) / CEL) + 1;
        let chao = ''; const alturas = [];
        for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const x = x0 + i * CEL, z = z0 + k * CEL, ok = f.livre(x, z), h = ok ? f.piso(x, z) - y0 : 0; chao += ok ? '1' : '0'; alturas.push(Math.round((Number.isFinite(h) ? h : 0) * 10)); }
        const n3 = v => +v.toFixed(3), lugar = a => a && { trilho: a.trilho.map(q => q.map(n3)), y: n3(a.y), giro: n3(a.giro), chao: n3(a.chao) };
        const bancos = f.largo.bancos.flatMap(b => { if (b.lugares) return b.lugares().map(lugar); const l = [], n = Math.max(1, Math.floor(2 * b.uso / .58) + 1); for (let i = 0; i < n; i++) l.push(lugar(b.assento(n > 1 ? -b.uso + i * 2 * b.uso / (n - 1) : 0))); return l; }).filter(Boolean);
        const ponto = p => p && [n3(p.x), n3(p.z)], v = f.vida, vida = { carrinho: ponto(v.carrinho), saci: ponto(v.saci), cachorro: ponto(v.cachorro), pousos: v.pousos.map(ponto) };
        const { cabemEm } = await import('./bonecoes.js'), { CENTRO } = await import('./praca.js'), gigantes = { centro: [CENTRO.x, CENTRO.z], grade: cabemEm(CENTRO, f.piso, f.largo.naPraca) };
        return { imagem, fundo: cinza.toDataURL('image/png'), mapa: {
            vista: { W, H, px: PONTOS, o: [n3(c.x), n3(c.y)], lado: lado.map(n3), cima: cima.map(n3), sen: n3(sen), cos: n3(cos), u0: n3(u0), v1: n3(v1), perto: MENOR, longe: MAIOR },
            chao: { x0, z0, nx, nz, cel: CEL, ok: chao, alturas }, bancos, coreto: [n3(c.x), n3(c.y), n3(c.raio)], porta: f.PORTA_IGREJA.map(n3), vida, gigantes } };
    }""", [INCLINACAO, PONTOS])
    nav.close()
abrir = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
abrir(r['imagem']).convert('RGB').save(SAIDA / 'vista.png')
abrir(r['fundo']).convert('L').filter(ImageFilter.MedianFilter(3)).save(RAIZ / 'img' / 'mapa-fundo.png', optimize=True)
(RAIZ / 'data' / 'mapa.json').write_text(json.dumps(r['mapa'], separators=(',', ':')), encoding='utf-8')
print(r['mapa']['vista'])
