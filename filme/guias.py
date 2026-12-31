# Tira do próprio jogo a beira de todas as ruas e grava guias-dados.js: uma rede só de guias, sem emendas, que guias.js apenas desenha.
# Rodar de novo quando mudar o traçado de uma rua ou a altura do chão (praca.js, ladeira-relevo.js, barao.js). As cores ficam em corDe, aqui embaixo.
# Uso: python servidor.py (em outro terminal) e depois: python filme/guias.py [porta]
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
RAIZ = Path(__file__).parent.parent; PORTA = sys.argv[1] if len(sys.argv) > 1 else '8123'
JS = r"""async () => {
  const V = window.__v, L = await import('./ladeira.js'), RL = await import('./ladeira-relevo.js'), B = await import('./barao.js'), M = await import('./praca.js'), CV = await import('./curvas.js'), { largo, ruaB, noRosario, PLANO } = V;
  const lim = (v, a, b) => Math.min(b, Math.max(a, v)), mistura = (a, b, k) => a + (b - a) * k;
  const cL = (x, z) => RL.cobre(x, z), cB = (x, z) => ruaB.cobre(x, z), cP = (x, z) => largo.sumir(x, z);
  // a beira da rua: a de cada folha de chão, passando de uma para a outra aos poucos, como as próprias folhas
  const d = (x, z) => { const b = cB(x, z), l = b < 1 ? cL(x, z) : 0; let v = b < 1 && l < 1 ? lim(largo.ateRua(x, z), -2, 2) : 0; if (l) v = mistura(v, lim(L.ateGuia(x, z), -2, 2), cP(x, z) > 0 ? l : 1); /* onde a folha acaba no mato, a guia segue reta até o fim */ if (b && !l && cP(x, z) <= 0) return lim(ruaB.ateGuia(...B.daBarao(x, z)), -2, 2); if (b) v = mistura(v, lim(ruaB.ateGuia(...B.daBarao(x, z)), -2, 2), b); return v; };
  const dono = (x, z) => (cB(x, z) > .5 ? 2 : cL(x, z) > .5 ? 1 : 0), vale = (x, z) => { const [p, q] = RL.doLargo(x, z); return Math.max(cP(x, z), cL(x, z), cB(x, z)) > .5 && !(p > -17.5 - 1.1 * (1 - ((q - 1.5) / 5.5) ** 2) && p < -14.4 && q > -4 && q < 6.7); }; // no pé da escadaria do Rosário não há guia, só o degrau
  // o contorno, em quadradinhos de 10 cm, só perto dele
  const G = 1, N = 10, X0 = -130, X1 = 215, Z0 = -140, Z1 = 195, liga = new Map(), por = (a, p, b) => liga.set(a, [p, b]);
  const nx = (X1 - X0) / G, nz = (Z1 - Z0) / G, grosso = new Float32Array((nx + 1) * (nz + 1)); for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) grosso[k * (nx + 1) + i] = Math.abs(d(X0 + i * G, Z0 + k * G));
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const n = k * (nx + 1) + i; if (Math.min(grosso[n], grosso[n + 1], grosso[n + nx + 1], grosso[n + nx + 2]) > 1.1) continue;
    const f = []; for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) f.push(d(X0 + i * G + a / N * G, Z0 + k * G + b / N * G) || 1e-6);
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      const v = [f[b * 11 + a], f[b * 11 + a + 1], f[(b + 1) * 11 + a + 1], f[(b + 1) * 11 + a]], I = i * N + a, K = k * N + b, C = [[I, K], [I + 1, K], [I + 1, K + 1], [I, K + 1]], entra = [], sai = [];
      for (let e = 0; e < 4; e++) { const p = v[e], q = v[(e + 1) % 4]; if (p > 0 === q > 0) continue; const t = p / (p - q), [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4], o = { id: Math.min(ax, bx) + ',' + Math.min(az, bz) + (az === bz ? 'h' : 'v'), p: [X0 + (ax + (bx - ax) * t) * G / N, Z0 + (az + (bz - az) * t) * G / N] }; (p > 0 ? sai : entra).push(o); }
      sai.forEach((o, j) => por(o.id, o.p, entra[j].id));
    }
  }
  const chegam = new Set([...liga.values()].map(v => v[1])), usados = new Set(), linhas = [];
  for (const so of [true, false]) for (const id of liga.keys()) { if (usados.has(id) || (so && chegam.has(id))) continue; const l = []; let a = id; while (liga.has(a) && !usados.has(a)) { usados.add(a); l.push(liga.get(a)[0]); a = liga.get(a)[1]; } linhas.push({ p: l, volta: a === id }); }
  // as cores (Street View): 0 branca, 1 de pedra, 2 amarela
  const aoTrecho = (P, x, z) => Math.min(...P.map(([ax, az], i) => { const [bx, bz] = P[(i + 1) % P.length], dx = bx - ax, dz = bz - az, k = lim(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * k, z - az - dz * k); }));
  const corDe = (x, z, g) => {
    const esquina = CV.ateCurva(x, z) < .06;
    const [s, t] = B.daBarao(x, z), w = t - B.eixoG(s), D = B.CRUZA, perto = (v, a, m) => Math.abs(Math.abs(v - a) - m) < .35;
    if (g < 2 && x > 60.5 && x < 73.5 && z > -6 && z < 3.5) return 2; // a curva ao lado da Farma Conde
    if (esquina) return -1; // na esquina arredondada, a cor vem da guia de cada lado
    const avanca = g === 1 ? null : CV.corDaCalcada(x, z); if (avanca !== null) return avanca;
    if (g === 0) return (s > -3 && s < 3 && t > 56 && t < 63.6) || aoTrecho(M.PRACINHA, x, z) < 1.2 ? 2 : 0;
    if (g === 1) return 1;
    if (t > 100 && perto(t, B.eixoG(s), B.MEIA_G)) return s > 80 ? 2 : w > 0 ? (s > 72 || s < -35 ? 2 : 0) : s > 60 || (s < 14 && s > -36) ? 2 : 0; // R. Gioia
    if (perto(s, D, B.MEIA_C)) return s < D ? (t < 28 || (t > 60 && t < 71.2) || t > B.GIOIA ? 2 : 1) : t > 28 && t < 58 ? 0 : 2; // R. Domingues de Castro
    if (Math.abs(t) < 5) return t > 0 ? 2 : 1; // R. Barão
    return 0;
  };
  // a altura do chão que se vê: a da malha mais alta ali (a folha de cada rua), e não a da conta, que nas emendas e nas ladeiras difere uns centímetros
  const caixas = new Map(), ch = (i, k) => i * 4096 + k; V.cena.updateMatrixWorld(true); V.cena.traverse(o => { const m = [o.material].flat()[0]; if (!o.isMesh || !m.polygonOffset || m.polygonOffsetFactor !== -4 || !(o.renderOrder >= 1 && o.renderOrder < 1.3)) return; const g = o.geometry, P = g.attributes.position, C = g.attributes.color, I = g.index;
    for (let i = 0; i < (I || P).count; i += 3) { const t = [0, 1, 2].map(k => { const n = I ? I.getX(i + k) : i + k; return [P.getX(n), P.getY(n), P.getZ(n), C ? C.getW(n) : 1]; }), xs = t.map(q => q[0]), zs = t.map(q => q[2]); if (!t.some(q => q[3] > .3)) continue; for (let a = Math.floor(Math.min(...xs)); a <= Math.max(...xs); a++) for (let b = Math.floor(Math.min(...zs)); b <= Math.max(...zs); b++) { const k = ch(a + 1000, b + 1000); if (!caixas.has(k)) caixas.set(k, []); caixas.get(k).push(t); } } });
  const alto = (x, z) => { let h = -Infinity; for (const [a, b, c] of caixas.get(ch(Math.floor(x) + 1000, Math.floor(z) + 1000)) || []) { const D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(D) < 1e-9) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D, w = 1 - u - v; if (Math.min(u, v, w) < -1e-4 || a[3] * u + b[3] * v + c[3] * w < .3) continue; h = Math.max(h, a[1] * u + b[1] * v + c[1] * w); } return h > -Infinity ? h : V.piso(x, z); };
  const enxugar = (p, tol) => { if (p.length < 3) return p; const [a, b] = [p[0], p[p.length - 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); let m = 0, j = 0; for (let i = 1; i < p.length - 1; i++) { const e = l > .01 ? Math.abs((p[i][0] - a[0]) * dz - (p[i][1] - a[1]) * dx) / l : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (e > m) { m = e; j = i; } } return m <= tol ? [a, b] : [...enxugar(p.slice(0, j + 1), tol).slice(0, -1), ...enxugar(p.slice(j), tol)]; };
  const saida = [], comprido = p => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
  for (const { p, volta } of linhas) {
    const bom = p.map(q => vale(...q)), partes = []; let volta_ = volta && bom.every(Boolean);
    if (volta_) partes.push([...p, p[0]]); else { let q = p, b = bom; if (volta) { const i = bom.indexOf(false); q = [...p.slice(i), ...p.slice(0, i)]; b = [...bom.slice(i), ...bom.slice(0, i)]; } let l = []; q.forEach((v, i) => { if (b[i]) l.push(v); else { if (l.length > 1) partes.push(l); l = []; } }); if (l.length > 1) partes.push(l); }
    for (let l of partes) {
      if (comprido(l) < 1.5) continue;
      l = volta_ ? [...enxugar(l.slice(0, l.length >> 1), .035).slice(0, -1), ...enxugar(l.slice((l.length >> 1) - 1), .035)] : enxugar(l, .035); // na volta fechada, as pontas são o mesmo lugar
      // a quina que os quadradinhos cortaram volta a ser quina
      for (let i = 1; i + 2 < l.length; i++) { const [a, b, c, e] = l.slice(i - 1, i + 3); if (Math.hypot(c[0] - b[0], c[1] - b[1]) > .22) continue; const ux = b[0] - a[0], uz = b[1] - a[1], vx = e[0] - c[0], vz = e[1] - c[1], det = ux * vz - uz * vx; if (Math.abs(det) < .1 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) continue; const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / det, x = a[0] + ux * t, z = a[1] + uz * t; if (Math.hypot(x - b[0], z - b[1]) < .35) l.splice(i, 2, [x, z]); }
      const f = []; l.forEach((b, i) => { if (!i) return; const a = l[i - 1], c = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(c / .5)), nx = -(b[1] - a[1]) / c, nz = (b[0] - a[0]) / c; for (let k = 0; k < n; k++) f.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, nx, nz]); if (i === l.length - 1) f.push([...b, nx, nz]); });
      const lado = f.reduce((s, q) => s + Math.sign(d(q[0] + q[2] * .4, q[1] + q[3] * .4)), 0) < 0 ? 1 : -1; // para que lado fica a rua
      let q = f.map(([x, z, nx, nz]) => { const em = k => alto(x + nx * k * lado, z + nz * k * lado) - PLANO; return { x, z, rua: em(.3), cal: Math.max(em(-.3), em(-.1), em(0) - .02, em(.1) - .02), g: dono(x, z), c: corDe(x, z, dono(x, z)) }; });
      saida.push({ volta: volta_, lado, q });
    }
  }
  return saida;
}"""

def arrumar(l):
    q = l['q']; n = len(q)
    if l['lado'] < 0: q.reverse()  # a rua sempre à esquerda de quem segue a linha (z para baixo)
    seg = [k['c'] for k in q]
    i = 0
    while i < n:  # metade da esquina com a cor de quem chega, metade com a de quem sai
        if seg[i] >= 0: i += 1; continue
        j = i
        while j < n and seg[j] < 0: j += 1
        a = seg[i - 1] if i else (seg[j] if j < n else 0); b = seg[j] if j < n else a
        for k in range(i, j): seg[k] = a if k < (i + j) // 2 else b
        i = j
    for c in ('rua', 'cal'):  # um degrau isolado na leitura da altura não vira dente na guia
        v = [k[c] for k in q]
        for i in range(1, n - 1):
            m = sorted(v[i - 1:i + 2])[1]
            if abs(v[i] - m) > .05: q[i][c] = m
    pontos = [[round(k['x'] * 100), round(k['z'] * 100), round(k['rua'] * 100), round(k['cal'] * 100), seg[i] + 3 * k['g']] for i, k in enumerate(q)]
    fica = [0]
    for i in range(1, n - 1):  # tira os pontos que estão na reta entre os vizinhos
        a, b = pontos[fica[-1]], pontos[i + 1]
        ok = pontos[i][4] == a[4]
        for m in pontos[fica[-1] + 1:i + 1]:
            l2 = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) or 1; t = ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / l2
            if any(abs(a[k] + (b[k] - a[k]) * t - m[k]) > .9 for k in range(4)): ok = False
        if not ok: fica.append(i)
    fica.append(n - 1); return [1 if l['volta'] else 0, *[v for i in fica for v in pontos[i]]]

def gravar(p):
    r = [arrumar(l) for l in p.evaluate(JS)]
    corpo = ',\n'.join('  ' + json.dumps(l, separators=(',', ':')) for l in r)
    (RAIZ / 'guias-dados.js').write_text('// Gerado por filme/guias.py: não editar aqui. Cada linha é uma guia inteira: [fecha a volta?, e depois, de 5 em 5: x, z, altura da rua, altura da calçada (cm, a partir da praça),\n// cor (0 branca, 1 pedra, 2 amarela) + 3 x de quem é (0 praça, 1 Rosário, 2 centro)]. A rua fica à esquerda de quem segue a linha\nexport const GUIAS = [\n' + corpo + ',\n];\n', encoding='utf-8', newline='\n')
    print(len(r), 'guias', sum((len(l) - 1) // 5 for l in r), 'pontos')

if __name__ == '__main__':
    with sync_playwright() as pw:
        n = pw.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost']); p = n.new_page(); p.set_default_timeout(90000)
        s = (RAIZ / 'cidade.js').read_text(encoding='utf-8'); a = '  const corrida = argolas(cena, casca'; assert s.count(a) == 1
        s = s.replace(a, '  window.__v = { cena, THREE, piso, ruaB, noRosario, largo, PLANO, get prontas() { return BARAO.foi && LADEIRA.foi; } };\n' + a)
        p.route('**/cidade.js*', lambda r: r.fulfill(body=s, content_type='text/javascript'))
        p.goto(f'http://localhost:{PORTA}/'); p.wait_for_function('window.__v && __v.prontas'); gravar(p); n.close()
