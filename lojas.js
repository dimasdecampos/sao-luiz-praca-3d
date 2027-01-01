// O que se vê pela porta aberta de cada loja, pintado na fachada (casario.js). O ramo vem do letreiro; a arrumação é ilustrativa.
// Medidas em metros: x, y = canto de cima do vão; w, h = tamanho; n: qual porta da casa, para duas vizinhas não saírem iguais.
const ret = (g, x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
const bola = (g, x, y, rx, ry, cor) => { g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const poli = (g, cor, ...p) => { g.fillStyle = cor; g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.fill(); };
const sorteio = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const um = (l, r) => l[Math.floor(r() * l.length)];

// a sala em perspectiva: parede do fundo, lados, teto e piso. Devolve o quadro do fundo
function sala(g, x, y, w, h, parede, piso) {
  const m = w * .13, a = y + h * .07, b = y + h * .8, e = x + m, d = x + w - m;
  ret(g, x, y, w, h, '#1c1512'); ret(g, e, a, d - e, b - a, parede);
  poli(g, 'rgba(0,0,0,.35)', [e, a], [d, a], [d, a + .35], [e, a + .35]); // a sombra da verga no alto
  poli(g, parede, [x, y], [e, a], [e, b], [x, y + h]); poli(g, parede, [x + w, y], [d, a], [d, b], [x + w, y + h]);
  poli(g, 'rgba(0,0,0,.42)', [x, y], [e, a], [e, b], [x, y + h]); poli(g, 'rgba(0,0,0,.3)', [x + w, y], [d, a], [d, b], [x + w, y + h]);
  poli(g, piso, [x, y + h], [e, b], [d, b], [x + w, y + h]);
  return { e, d, a, b, L: d - e, H: b - a, cx: x + w / 2 };
}
const tabua = (g, q, y, cor = '#7a5c3d') => { ret(g, q.e + .03, y, q.L - .06, .045, cor); ret(g, q.e + .03, y + .045, q.L - .06, .05, 'rgba(0,0,0,.35)'); };
const balcao = (g, x, y, w, h, alto, frente, tampo) => { ret(g, x, y + h - alto, w, alto, frente); ret(g, x, y + h - alto, w, .07, tampo); ret(g, x, y + h - alto + .07, w, .05, 'rgba(0,0,0,.3)'); };
const pendente = (g, q, cor = '#2b2b2b') => { ret(g, q.cx - .01, q.a, .02, .32, '#111'); poli(g, cor, [q.cx - .15, q.a + .44], [q.cx - .05, q.a + .3], [q.cx + .05, q.a + .3], [q.cx + .15, q.a + .44]); bola(g, q.cx, q.a + .46, .07, .05, '#ffe7a8'); };

const RAMOS = {
  doces(g, x, y, w, h, r) { // bolos na vitrine, pães e potes atrás
    const q = sala(g, x, y, w, h, '#8a6a55', '#6b5140'); pendente(g, q, '#b85c78');
    for (let k = 0; k < 2; k++) { const t = q.a + q.H * (.42 + k * .2); tabua(g, q, t); for (let a = q.e + .1; a < q.d - .08; a += .17) if (k) bola(g, a, t - .05, .075, .055, um(['#c98a45', '#b87434', '#daa563'], r)); else { ret(g, a - .05, t - .15, .1, .15, um(['#e9d7c0', '#d98fa5', '#a9c8b0', '#e8c062'], r)); ret(g, a - .055, t - .17, .11, .03, '#7a3f2c'); } }
    const v = y + h - 1.05; ret(g, x, v, w, 1.05, '#d9c3ad'); ret(g, x + .05, v + .07, w - .1, .5, '#4a3a34'); ret(g, x, v, w, .06, '#f2e6d6');
    for (let a = x + .24, i = 0; a < x + w - .12; a += .3, i++) { const c = ['#f3e3cf', '#7b4a30', '#e9a0b4', '#f0cf6a'][(i + Math.floor(r() * 4)) % 4]; ret(g, a - .11, v + .34, .22, .17, c); ret(g, a - .11, v + .34, .22, .05, 'rgba(255,255,255,.55)'); bola(g, a, v + .32, .03, .03, '#c0262f'); }
    poli(g, 'rgba(255,255,255,.16)', [x + .1, v + .57], [x + .3, v + .07], [x + .45, v + .07], [x + .25, v + .57]);
  },
  farmacia(g, x, y, w, h, r) { // clara, com fileiras de caixinhas e a cruz verde
    const q = sala(g, x, y, w, h, '#c3ced0', '#9aa5a8'); ret(g, q.e, q.a + .06, q.L, .07, '#f4fbff');
    bola(g, q.cx, q.a + .36, .17, .17, '#f5f8f8'); ret(g, q.cx - .035, q.a + .25, .07, .22, '#1f9d57'); ret(g, q.cx - .11, q.a + .325, .22, .07, '#1f9d57');
    for (let k = 0; k < 4; k++) { const t = q.a + q.H * (.36 + k * .135); ret(g, q.e + .02, t, q.L - .04, .03, '#f6f8f8'); const cor = um(['#3c78c8', '#e0574f', '#3aa57a', '#f0b43c'], r); for (let a = q.e + .05; a < q.d - .08; a += .095) ret(g, a, t - .05 - r() * .08, .075, .13, r() < .55 ? '#fbfcfc' : r() < .6 ? cor : '#a9d0e6'); ret(g, q.e + .02, t + .03, q.L - .04, .03, 'rgba(0,0,0,.2)'); }
    balcao(g, x, y, w, h, .95, '#e9eef0', '#ffffff'); ret(g, x, y + h - .6, w, .12, '#2d4f9c');
  },
  roupa(g, x, y, w, h, r) { // chapéus na prateleira, camisas na arara, botas no chão
    const q = sala(g, x, y, w, h, '#7d6248', '#5d4632'), t = q.a + q.H * .3; tabua(g, q, t, '#4e3722');
    for (let a = q.e + .16; a < q.d - .1; a += .3) { const c = um(['#d9b983', '#8a5a34', '#3b2a20', '#efe3c8'], r); bola(g, a, t - .03, .14, .03, c); bola(g, a, t - .09, .075, .07, c); ret(g, a - .075, t - .075, .15, .02, '#2a1a12'); }
    const v = q.a + q.H * .42; ret(g, q.e + .03, v, q.L - .06, .03, '#c9c9c9'); for (let a = q.e + .12; a < q.d - .1; a += .13) { const c = um(['#b23a30', '#2f5fae', '#efe9dc', '#3f7a4d', '#d9a33c', '#6b4a86', '#31343c'], r), l = .55 + r() * .12; poli(g, c, [a, v + .03], [a + .09, v + .13], [a + .08, v + l], [a - .08, v + l], [a - .09, v + .13]); ret(g, a - .08, v + .13, .025, l - .13, 'rgba(0,0,0,.28)'); }
    for (let a = x + .28; a < x + w - .12; a += .36) { const c = um(['#6b3f22', '#8f5a2e', '#2b211c'], r), p = y + h - .14; ret(g, a - .05, p - .34, .11, .34, c); ret(g, a - .05, p - .1, .2, .1, c); ret(g, a - .05, p, .2, .03, '#1a120d'); }
  },
  bar(g, x, y, w, h, r) { // garrafas no alto, balcão de madeira e banquetas
    const q = sala(g, x, y, w, h, '#5b4030', '#4a3426'); for (let k = 0; k < 3; k++) { const t = q.a + q.H * (.3 + k * .17); tabua(g, q, t, '#8a623c'); for (let a = q.e + .08; a < q.d - .06; a += .105) { const c = um(['#2f6b3c', '#8a4a1c', '#c98a2e', '#d9dfe0', '#5a2030'], r); ret(g, a - .03, t - .16, .06, .16, c); ret(g, a - .012, t - .23, .024, .08, c); ret(g, a - .03, t - .1, .06, .04, '#efe6cf'); } }
    pendente(g, q, '#c0392b'); balcao(g, x, y, w, h, 1.05, '#7a4b2a', '#b98650'); for (let a = x + .1; a < x + w; a += .2) ret(g, a, y + h - .9, .02, .9, 'rgba(0,0,0,.25)');
    for (const k of [.38, .74]) { const a = x + w * k; bola(g, a, y + h - .66, .13, .045, '#c0392b'); for (const l of [-.1, .08]) ret(g, a + l, y + h - .64, .025, .62, '#20150f'); }
  },
  bazar(g, x, y, w, h, r) { // de tudo: bacias e bolas penduradas, prateleiras cheias
    const q = sala(g, x, y, w, h, '#846a4c', '#5a4634'), C = ['#d8392f', '#2f78c4', '#f0b832', '#3f9a58', '#e07a2e', '#d45a92', '#efe8d8'];
    for (let a = q.e + .13; a < q.d - .08; a += .24) { const l = .1 + r() * .16, c = um(C, r); ret(g, a - .006, q.a, .012, l, '#ddd'); if (r() < .5) { bola(g, a, q.a + l + .1, .1, .1, c); bola(g, a - .03, q.a + l + .07, .03, .03, 'rgba(255,255,255,.45)'); } else { bola(g, a, q.a + l + .09, .11, .085, c); bola(g, a, q.a + l + .09, .075, .055, 'rgba(0,0,0,.25)'); } }
    for (let k = 0; k < 3; k++) { const t = q.a + q.H * (.46 + k * .17); tabua(g, q, t); for (let a = q.e + .05; a < q.d - .1;) { const l = .07 + r() * .12, al = .08 + r() * .15; ret(g, a, t - al, l, al, um(C, r)); ret(g, a + l * .7, t - al, l * .3, al, 'rgba(0,0,0,.18)'); a += l + .02; } }
    ret(g, x + w * .2, y + h - .5, w * .3, .44, '#b98a52'); ret(g, x + w * .2, y + h - .5, w * .3, .06, '#d8ab70'); bola(g, x + w * .7, y + h - .24, .17, .2, um(C, r)); bola(g, x + w * .7, y + h - .4, .17, .05, 'rgba(0,0,0,.3)');
  },
  restaurante(g, x, y, w, h, r) { // quadros na parede e a mesa posta
    const q = sala(g, x, y, w, h, '#a5714f', '#6a4430'); pendente(g, q, '#3b2a20');
    for (const k of [.24, .76]) { const a = q.e + q.L * k, t = q.a + q.H * .34; ret(g, a - .13, t, .26, .32, '#3a2618'); ret(g, a - .1, t + .03, .2, .26, um(['#7fa7b8', '#9ab06a', '#d9b778'], r)); ret(g, a - .1, t + .18, .2, .11, um(['#5c7a44', '#8a5a3a', '#3f6a78'], r)); }
    ret(g, q.e, q.a + q.H * .68, q.L, q.H * .32, '#6b3d28'); const m = y + h - .84; for (const l of [-1, 1]) { const a = q.cx + l * w * .33; ret(g, a - .035, m - .3, .07, 1.05, '#3b2416'); ret(g, a - .1, m - .3, .2, .07, '#3b2416'); ret(g, a - .1, m + .34, .2, .05, '#3b2416'); }
    ret(g, q.cx - .035, m, .07, .72, '#2e1c12'); const t = w * .26; poli(g, '#f2ece0', [q.cx - t, m], [q.cx + t, m], [q.cx + t + .03, m + .3], [q.cx - t - .03, m + .3]); for (let a = 0; a < 7; a++) for (let b = 0; b < 3; b++) if ((a + b) % 2) ret(g, q.cx - t + a * t * 2 / 7, m + b * .1, t * 2 / 7, .1, '#b8332c');
    bola(g, q.cx - .1, m - .01, .08, .02, '#fff'); ret(g, q.cx + .07, m - .17, .05, .17, '#2f6b3c');
  },
  casa(g, x, y, w, h, r) { // sem letreiro: um corredor, com a janela do quintal no fundo
    const q = sala(g, x, y, w, h, um(['#8d8069', '#86796e', '#7c8378'], r), '#6e4a35'), j = q.L * .2; for (let k = 1; k < 5; k++) ret(g, x + .05, q.b + (y + h - q.b) * k * k / 25, w - .1, .015, 'rgba(0,0,0,.28)');
    ret(g, q.cx - j - .05, q.a + q.H * .3, j * 2 + .1, q.H * .36, '#efe6d2'); ret(g, q.cx - j, q.a + q.H * .33, j * 2, q.H * .3, '#b9d3c6'); ret(g, q.cx - j, q.a + q.H * .5, j * 2, q.H * .13, '#7fa25c'); ret(g, q.cx - .015, q.a + q.H * .33, .03, q.H * .3, '#efe6d2');
    const p = x + w * .74, b = y + h - .2; for (let k = 0; k < 9; k++) { const a = -2.7 + k * .29; bola(g, p + Math.cos(a) * .15, b - .36 + Math.sin(a) * .2, .07, .05, k % 2 ? '#4f7d3a' : '#6b9a4a'); } poli(g, '#a5573a', [p - .12, b - .3], [p + .12, b - .3], [p + .08, b], [p - .08, b]);
  },
};
export function dentroDaLoja(g, x, y, w, h, ramo, n) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); (RAMOS[ramo] || RAMOS.casa)(g, x, y, w, h, sorteio(7919 * (n + 3) + 13)); 
  ret(g, x, y, w, h, 'rgba(18,10,6,.2)'); g.restore(); // dentro é mais escuro que a rua
}
