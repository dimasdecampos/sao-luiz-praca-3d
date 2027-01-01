# A trajetória dos adversários da corrida (corrida-linha.js): a linha mais lisa por dentro das guias, desviando de rampas, loopings e postes.
# Rua, guia ou rampa nova no percurso: rodar de novo, com o jogo servido. python filme/linha.py [porta]
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
RAIZ = Path(__file__).resolve().parent.parent; PORTA = sys.argv[1] if len(sys.argv) > 1 else '8147'
JS = r"""async () => {
  const v = __v.voo, { percurso } = await import('./corrida.js'), { LOOPINGS } = await import('./looping.js'), B = (await import('./rebaixos.js')).bordas(), P = [...percurso.pontos]; let l = P.map(p => [...p]);
  for (let k = 0; k < 4; k++) l = l.flatMap((p, i) => { const q = l[(i + 1) % l.length]; return [[p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]]; }); // volta fechada, de cantos redondos
  const PASSO = 1.5, pts = []; let sobra = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); let s = sobra; while (s < d) { pts.push([p[0] + (q[0] - p[0]) * s / d, p[1] + (q[1] - p[1]) * s / d]); s += PASSO; } sobra = s - d; });
  const n = pts.length, nor = pts.map((_, i) => { const a = pts[(i - 2 + n) % n], b = pts[(i + 2) % n], h = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / h, -(b[0] - a[0]) / h]; });
  const loop = (x, z) => LOOPINGS.some(q => { const s = Math.sin(q.giro), c = Math.cos(q.giro), dx = x - q.x + c * q.lado, dz = z - q.z - s * q.lado; return Math.abs(dx * s + dz * c) < 3.1 && Math.abs(dx * c - dz * s) < 1.65; });
  const livre = (x, z) => [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(([a, b]) => v.dados.cabe(x + a, z + b) && Number.isFinite(__v.piso(x + a, z + b)) && !v.pistas.em(x + a, z + b) && !loop(x + a, z + b)) && (B.perto(x, z)?.d ?? 9) > .5;
  const L = []; for (let w = -4.5; w <= 4.5; w += .25) L.push(w); const ok = pts.map((p, i) => L.map(w => livre(p[0] + nor[i][0] * w, p[1] + nor[i][1] * w)));
  // o caminho de menor custo: pouca guinada, longe das beiradas
  const folga = ok.map(o => o.map((_, j) => { if (!o[j]) return -1; let f = 0; while (o[j - f - 1] && o[j + f + 1] && f < 6) f++; return f; })), pos = (i, j) => [pts[i][0] + nor[i][0] * L[j], pts[i][1] + nor[i][1] * L[j]];
  let c = L.map((w, j) => folga[0][j] < 0 ? 1e9 : Math.abs(w)), veio = [];
  for (let i = 1; i <= n; i++) { const k = i % n, novo = [], de = []; for (let j = 0; j < L.length; j++) { novo[j] = 1e9; de[j] = j; if (folga[k][j] < 0) continue; const b = pos(k, j); for (let m = Math.max(0, j - 3); m <= Math.min(L.length - 1, j + 3); m++) { if (c[m] >= 1e9) continue; const a = pos(i - 1, m), q = c[m] + Math.hypot(b[0] - a[0], b[1] - a[1]) + (L[j] - L[m]) ** 2 * 6 + Math.max(0, 3 - folga[k][j]) * .35; if (q < novo[j]) { novo[j] = q; de[j] = m; } } } c = novo; veio.push(de); }
  let j = c.indexOf(Math.min(...c)), custo = c[j], idx = []; for (let i = n; i > 0; i--) { j = veio[i - 1][j]; idx[i - 1] = j; }
  let w = idx.map(j => L[j]); const cheio = i => L.map((_, j) => ok[i][j]); for (let r = 0; r < 12; r++) w = w.map((a, i) => { const m = (w[(i - 1 + n) % n] + a * 2 + w[(i + 1) % n]) / 4, p = [pts[i][0] + nor[i][0] * m, pts[i][1] + nor[i][1] * m]; return livre(...p) ? m : a; });
  const sai = w.map((m, i) => { const at = e => livre(pts[i][0] + nor[i][0] * (m + e), pts[i][1] + nor[i][1] * (m + e)); let d = 0, q = 0; while (d < 1.6 && at(d + .1)) d += .1; while (q < 1.6 && at(-q - .1)) q += .1; return [pts[i][0] + nor[i][0] * m, pts[i][1] + nor[i][1] * m, d, q]; }); // folga para cada lado
  return { custo, presos: sai.filter(p => !livre(p[0], p[1])).length, linha: sai };
}"""
with sync_playwright() as pw:
    n = pw.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost']); p = n.new_page(); p.set_default_timeout(60000)
    s = (RAIZ / 'cidade.js').read_text(encoding='utf-8'); a = '  const corrida = argolas(cena, casca'; assert s.count(a) == 1
    s = s.replace(a, '  window.__v = { piso, voo, get prontas() { return BARAO.foi && LADEIRA.foi; } };\n' + a); p.route('**/cidade.js*', lambda r: r.fulfill(body=s, content_type='text/javascript'))
    p.goto(f'http://localhost:{PORTA}/'); p.wait_for_function('window.__v && __v.prontas'); p.wait_for_timeout(1500); r = p.evaluate(JS); n.close()
print('pontos', len(r['linha']), 'custo', round(r['custo'], 1), 'presos', r['presos'], 'folga minima', min(a[2] + a[3] for a in r['linha']))
assert not r['presos'] and r['custo'] < 1e6
linhas = ['  ' + ' '.join(f'{round(v * 100)},' for q in r['linha'][i:i + 8] for v in q) for i in range(0, len(r['linha']), 8)]
(RAIZ / 'corrida-linha.js').write_text('// Gerado por filme/linha.py: por onde correm os adversários da corrida, numa volta fechada. Em centímetros: x, z, e a folga para um lado e para o outro.\nexport const LINHA_DA_VOLTA = [\n' + '\n'.join(linhas) + '\n];\n', encoding='utf-8', newline='\r\n')
