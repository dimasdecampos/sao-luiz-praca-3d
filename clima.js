// O ar da praça em 2D (mapa.js): sombra das nuvens, pétalas dos ipês, passarinhos, borboletas, vaga-lumes, poeira dos passos, notas de música e os sons
const sorte = (a, b) => a + Math.random() * (b - a);
// onde estão os ipês, em pontos do desenho (img/mapa-dia.webp): [x, y, cor]. Mudou o desenho, mudar aqui
const IPES = [[521, 455, '#ffcf3a'], [168, 565, '#ffcf3a'], [573, 555, '#ffcf3a'], [583, 638, '#ffcf3a'], [325, 748, '#fff4f8'], [441, 752, '#fff4f8']];
const FLORES = [[440, 488], [500, 575], [272, 545], [235, 600], [275, 800], [490, 798], [168, 600], [575, 590]];

export function clima(L, A) {
  const petalas = [], poeiras = [], notas = [], bando = { t: 6, aves: [] };
  const nuvem = document.createElement('canvas'); nuvem.width = 260; nuvem.height = 150;
  { const g = nuvem.getContext('2d'); g.fillStyle = '#2a1c50'; for (const [x, y, r] of [[70, 85, 48], [120, 65, 58], [175, 85, 50], [215, 95, 32], [110, 105, 40]]) { g.beginPath(); g.ellipse(x, y, r, r * .62, 0, 0, 7); g.fill(); } }
  const nuvens = [[0, .1], [.45, .55], [.8, .25]].map(([x, y]) => ({ x: x * L, y: y * A }));
  const borboletas = FLORES.slice(0, 5).map(([x, y], i) => ({ x, y, f: i * 1.7, cor: ['#ffffff', '#ffb02e', '#8fd0ff', '#ff8fb0', '#fff07a'][i] })), lumes = Array.from({ length: 34 }, () => ({ x: sorte(130, 625), y: sorte(430, 820), f: sorte(0, 9), v: sorte(.5, 1.2) }));
  return {
    poeira(x, y) { for (let i = 0; i < 2; i++) poeiras.push({ x: x + sorte(-2, 2), y: y + sorte(-1, 1), t: 0, vx: sorte(-6, 6) }); },
    nota(x, y) { if (notas.length < 7) notas.push({ x: x + sorte(-30, 30), y, t: 0, f: sorte(0, 6), cor: ['#ffd23c', '#ff8fb0', '#8ce0a4', '#8fd0ff'][Math.floor(sorte(0, 4))] }); },
    // g: o desenho; cx, cy: o canto dele que aparece; n: o quanto é noite (0 a 1)
    quadro(g, cx, cy, w, h, dt, t, n) {
      // pétalas
      if (Math.random() < dt * 7) { const [x, y, cor] = IPES[Math.floor(Math.random() * IPES.length)]; petalas.push({ x: x + sorte(-22, 22), y: y + sorte(-22, 8), chao: y + sorte(34, 62), cor, f: sorte(0, 6), t: 0 }); }
      for (let i = petalas.length; i--;) { const p = petalas[i]; if (p.y < p.chao) { p.y += dt * 11; p.x += Math.sin(t * 2.4 + p.f) * dt * 13 + dt * 4; } else if ((p.t += dt) > 7) { petalas.splice(i, 1); continue; } g.globalAlpha = Math.min(1, 7 - p.t) * (1 - n * .35); g.fillStyle = p.cor; g.fillRect(Math.round(p.x) - cx, Math.round(p.y) - cy, p.y < p.chao && Math.sin(t * 5 + p.f) > 0 ? 1 : 2, 1); }
      for (let i = poeiras.length; i--;) { const p = poeiras[i]; if ((p.t += dt) > .45) { poeiras.splice(i, 1); continue; } g.globalAlpha = .5 * (1 - p.t / .45); g.fillStyle = '#efe2cf'; const r = 1 + Math.floor(p.t * 5); g.fillRect(Math.round(p.x + p.vx * p.t) - cx, Math.round(p.y - p.t * 6) - cy, r, r); }
      for (let i = notas.length; i--;) { const p = notas[i]; if ((p.t += dt) > 3) { notas.splice(i, 1); continue; } const x = Math.round(p.x + Math.sin(t * 2 + p.f) * 4) - cx, y = Math.round(p.y - p.t * 13) - cy; g.globalAlpha = Math.min(1, 3 - p.t); for (const [k, c] of [[1, '#2c182c'], [0, p.cor]]) { g.fillStyle = c; g.fillRect(x + k, y + k, 2, 2); g.fillRect(x + 1 + k, y - 5 + k, 1, 6); g.fillRect(x + 2 + k, y - 5 + k, 2, 1); } }
      if (n < .6) {
        g.globalAlpha = .11 * (1 - n / .6); for (const c of nuvens) { c.x += dt * 9; c.y += dt * 1.5; if (c.x > L + 20) { c.x = -280; c.y = sorte(0, A * .8); } if (c.y > A) c.y = -140; g.drawImage(nuvem, Math.round(c.x) - cx, Math.round(c.y) - cy); }
        g.globalAlpha = 1 - n / .6; for (const b of borboletas) { const x = Math.round(b.x + Math.sin(t * .7 + b.f) * 13 + Math.sin(t * 2.3 + b.f) * 4) - cx, y = Math.round(b.y + Math.cos(t * .9 + b.f) * 8) - cy, a = Math.floor(t * 9 + b.f) % 2; g.fillStyle = b.cor; g.fillRect(x - (a ? 2 : 1), y - 1, a ? 2 : 1, 2); g.fillRect(x + 1, y - 1, a ? 2 : 1, 2); g.fillStyle = '#2c182c'; g.fillRect(x, y - 1, 1, 2); }
        if ((bando.t -= dt) < 0 && !bando.aves.length) { const y = sorte(.15, .75) * A; bando.aves = Array.from({ length: 5 }, (_, i) => ({ x: -20 - Math.abs(i - 2) * 9, y: y + (i - 2) * 8, f: i })); }
        for (const a of bando.aves) { a.x += dt * 62; a.y -= dt * 7; const x = Math.round(a.x) - cx, y = Math.round(a.y) - cy, b = Math.floor(t * 7 + a.f) % 3; g.globalAlpha = .2; g.fillStyle = '#2a1c50'; g.fillRect(x + 12, y + 44, 5, 1); g.globalAlpha = 1; g.fillStyle = '#fffaf0'; g.fillRect(x, y, 3, 1); g.fillRect(x - 2, y - (b ? 1 : -1), 2, 1); g.fillRect(x + 3, y - (b ? 1 : -1), 2, 1); }
        if (bando.aves.length && bando.aves.every(a => a.x > L + 30)) { bando.aves = []; bando.t = sorte(9, 22); }
      }
      if (n > .4) { g.globalCompositeOperation = 'lighter'; for (const v of lumes) { const b = Math.max(0, Math.sin(t * v.v + v.f)); if (b < .1) continue; const x = Math.round(v.x + Math.sin(t * .5 + v.f) * 12) - cx, y = Math.round(v.y + Math.cos(t * .4 + v.f * 2) * 9) - cy; g.globalAlpha = b * .25 * n; g.fillStyle = '#c8ff6a'; g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 1, y - 2, 3, 5); g.globalAlpha = b * n; g.fillStyle = '#f4ffb0'; g.fillRect(x, y, 1, 1); } g.globalCompositeOperation = 'source-over'; }
      g.globalAlpha = 1;
    },
  };
}

// ---------- os sons, feitos na hora: passarinhos de dia, grilos à noite, passos e o latido ----------
export function sons() {
  let c = null, mudo = false, bicho = 2; try { mudo = localStorage.getItem('jogo3d-mapa-mudo') === '1'; } catch { /* sem armazenamento */ }
  const nota = (f0, f1, dura, forca, tipo = 'sine', em = 0) => { if (mudo || c?.state !== 'running' || document.hidden) return; const t = c.currentTime + em, o = c.createOscillator(), v = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(forca, t + dura * .2); v.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(v).connect(c.destination); o.start(t); o.stop(t + dura + .02); };
  return {
    get mudo() { return mudo; }, set mudo(sim) { mudo = sim; try { localStorage.setItem('jogo3d-mapa-mudo', sim ? '1' : '0'); } catch { /* idem */ } },
    acordar() { try { c ||= new (window.AudioContext || window.webkitAudioContext)(); if (c.state !== 'running') c.resume().catch(() => {}); } catch { /* sem som neste aparelho */ } },
    passo() { nota(sorte(150, 190), 70, .06, .035, 'triangle'); },
    entrar() { [523, 659, 784, 1047].forEach((f, i) => nota(f, f, .28, .07, 'triangle', i * .09)); },
    tapa() { nota(240, 60, .18, .12, 'square'); nota(700, 180, .5, .05, 'sine', .08); },
    graos() { for (let i = 0; i < 4; i++) nota(sorte(900, 1500), 700, .04, .025, 'triangle', .1 + i * .06); },
    bicada() { nota(sorte(1300, 1700), 900, .05, .03, 'triangle'); },
    conquista() { [659, 784, 988, 1319].forEach((f, i) => nota(f, f, .22, .06, 'square', i * .08)); },
    latir() { nota(420, 180, .11, .06, 'square'); nota(400, 170, .1, .05, 'square', .17); },
    quadro(dt, n) { if ((bicho -= dt) > 0) return; if (n > .5) { bicho = sorte(.7, 1.6); for (let i = 0; i < 3; i++) nota(4300, 4400, .035, .008, 'sine', i * .055); } else { bicho = sorte(1.5, 5); const f = sorte(2100, 3400), q = 2 + Math.floor(sorte(0, 4)); for (let i = 0; i < q; i++) nota(f * sorte(.9, 1.1), f * sorte(1.1, 1.4), .08, .014, 'sine', i * .12); } },
  };
}
