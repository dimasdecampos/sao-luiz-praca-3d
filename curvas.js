// As esquinas arredondadas e os trechos que faziam dente: a calçada cede e a guia passa numa curva só. Vale para as três contas de chão (praca.js, ladeira.js, barao.js),
// para a pintura do leito e para filme/guias.py, que tira daqui o desenho das guias: mudou um número aqui, rodar o gerador.
// Uma dobra no meio da rua vira curva larga. p: [x, z, altura?]; a altura null continua null (é a que já estava no chão)
export function arredondar(p, raio = 5) {
  const s = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1], c = p[i], b = p[i + 1], ux = c[0] - a[0], uz = c[1] - a[1], vx = b[0] - c[0], vz = b[1] - c[1], lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz), giro = Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz));
    if (giro < .04 || giro > .9) { s.push(c); continue; }
    const r = Math.min(raio, lu * .45, lv * .45), A = r / lu, B = r / lv, no = (q, k) => q.map((v, j) => (j < 2 || (v !== null && c[j] !== null) ? c[j] + (v - c[j]) * k : null)), de = no(a, A), ate = no(b, B);
    for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t; s.push(c.map((v, j) => (de[j] === null || ate[j] === null ? null : de[j] * u * u + v * 2 * u * t + ate[j] * t * t))); }
  }
  return [...s, p[p.length - 1]];
}

// [onde a curva começa, o bico que sai, onde acaba, (quanto a ponta entra na rua: mais nas curvas compridas)]
const ESQUINAS = [
  // o cruzamento do posto policial com a R. do Carvalho: uma curva só, larga (Street View)
  [61.8, .37, 66.72, 2.64, 69.9, -1.6], [72.8, 6.4, 70.75, 9.35, 72.7, 12.2], [59.2, 6.88, 61.35, 7.75, 62.9, 9.95],
  // em volta da praça
  [41.23, -1.31, 38.86, -2.39, 37.82, -.01], [25.73, 28.19, 24.74, 30.6, 27.08, 31.73], [24.64, 37.24, 22.3, 36.11, 21.16, 38.44], [-34.88, 22.72, -37.22, 21.59, -38.42, 23.9],
  [-8.96, -35.3, -10.09, -32.96, -7.73, -31.86], [-10.49, -55.03, -8.02, -54.21, -6.87, -56.55], [-12.03, -45.43, -10.98, -47.81, -13.45, -48.62],
  // atrás e ao lado da Matriz
  [83.51, 58.86, 85.82, 60.06, 86.92, 57.7], [82.17, 67.86, 83.27, 65.51, 80.96, 64.31], [101.45, 46.86, 99.14, 45.67, 98.22, 48.1], [97.78, 26.35, 100.2, 27.3, 101.36, 24.97],
  // a R. do Carvalho e o Rosário
  [92.61, -18.58, 90.36, -19.88, 88.91, -17.73], [95.16, -27.03, 93.71, -24.88, 95.96, -23.58], [117.75, -13.57, 120.13, -12.51, 121.29, -14.84], [125.99, -12.63, 124.83, -10.3, 127.14, -9.12], [124.46, -3.74, 122.13, -4.91, 120.97, -2.58], [116.27, -4.82, 117.43, -7.15, 115.06, -8.21],
  [129.65, -78.71, 128.28, -76.5, 130.44, -75.05], [127.2, -70, 125.03, -71.44, 123.59, -69.27], [142.83, -57.87, 143.99, -60.2, 141.71, -61.43], [145, -66.5, 151.7, -63, 154.17, -66.14], [148.22, -57.02, 148.86, -58.37, 150.2, -58.13], [150.2, -58.13, 151.52, -57.9, 151.6, -56.42], [159.8, -62, 157.3, -58.8, 157.6, -55],
  // os quatro cantos
  [-88.61, 99.63, -86.3, 100.82, -85.1, 98.51], [-78.9, 101.75, -80.09, 104.06, -77.78, 105.26], [32.23, 172.28, 33.42, 169.97, 31.11, 168.77], [43.43, 164.99, 42.23, 167.3, 44.54, 168.5], [41.61, 174.21, 39.3, 173.02, 38.1, 175.33], [34.05, 163.09, 36.36, 164.29, 37.55, 161.98],
];
const LADOS = 12;
// volta: a curva e, atrás dela, uma ponta já dentro da rua, para uma encostar na outra sem fresta
export const CURVAS = ESQUINAS.map(([ax, az, cx, cz, bx, bz, ponta = 1]) => {
  const curva = Array.from({ length: LADOS + 1 }, (_, i) => { const k = i / LADOS, u = 1 - k; return [ax * u * u + cx * 2 * u * k + bx * k * k, az * u * u + cz * 2 * u * k + bz * k * k]; }), lado = Math.sign((bx - ax) * (cz - az) - (bz - az) * (cx - ax)), fx = (az - bz) * lado, fz = (bx - ax) * lado, l = Math.hypot(fx, fz); // de través, para o lado do bico
  return { curva, volta: [...curva, [cx + fx / l * ponta, cz + fz / l * ponta]] };
});
// Onde a guia do mapa andava torta em relação às casas (ou passava por baixo delas), a calçada avança: a guia vai paralela à fachada, sempre à mesma distância.
// guia: os pontos, com a esquina (macia) onde houver; dentro: a volta por trás, já na quadra. Fachadas medidas no próprio jogo em 31/12/2026
const macia = (ax, az, cx, cz, bx, bz) => Array.from({ length: LADOS + 1 }, (_, i) => { const k = i / LADOS, u = 1 - k; return [ax * u * u + cx * 2 * u * k + bx * k * k, az * u * u + cz * 2 * u * k + bz * k * k]; });
// A guia da direita de quem vem dos quatro cantos segue numa reta só, da R. Gioia à esquina de cima da ladeira; as casas (LISTRA[0], ladeira.js) recuam com ela, a 1,57 m
const BICO = macia(102.21, 39.5, 101.31, 41.51, 103.32, 42.41), RETA = [[121.9, -4.45], ...BICO];
CURVAS.push({ curva: RETA, volta: [...RETA, [101.5, 44.6], [98.5, 43], [119.4, -5.3]] });
export const CALCADAS = [
  { guia: [[87.96, 55.5], ...macia(97.17, 35.5, 97.84, 34.05, 96.5, 33.46)], dentro: [[94, 32.6], [92.5, 36], [85.5, 52]], cor: (x, z) => (z > 39 ? 2 : 0) }, // os fundos da Matriz: 75 cm
  { guia: [...BICO, [109.5, 45.18], [124, 52.69]], dentro: [[125, 50.8], [108, 42], [104.6, 38.4]] }, // a casa da esquina, do lado da R. Floresta: 75 cm
  { guia: [...macia(25.4, 28.99, 24.41, 31.4, 26.77, 32.5), [84.1, 59.2]], dentro: [[85, 57.5], [44, 36.5], [28, 29]] }, // o lado da Matriz: 3,85 m
  { guia: [[101.6, 46.95], [130, 60.27]], dentro: [[129, 62], [101, 49]] }, // o outro lado da R. Floresta: 75 cm
  { guia: [[103, -20.44], ...macia(117.55, -13.17, 119.88, -12, 121.04, -14.33)], dentro: [[119.5, -15.5], [104, -22.5]] }, // a R. Cel. Domingos de Castro, dos dois lados: 1,2 m
  { guia: [...macia(89.3, -18.31, 90.64, -20.3, 92.79, -19.22), [112, -9.6]], dentro: [[111, -7.8], [91.5, -17]] },
  { guia: [...macia(124.14, -70.1, 125.47, -72.1, 127.46, -70.76), ...macia(135.06, -65.62, 136.72, -64.5, 138.4, -63.46), [141.7, -61.43]], dentro: [[140.5, -60], [127, -68]] }, // a travessa do Rosário: 1,2 m
  { guia: [...macia(82.44, 67.3, 83.54, 64.94, 81.18, 63.85), [44.95, 47.04]], dentro: [[44, 49.5], [80, 66.5]] }, // a R. Cônego Costa Bueno: 1,5 m
  { guia: [[-48.97, 43.93], ...macia(-79.8, 101.28, -81.03, 103.57, -78.72, 104.77)], dentro: [[-76.5, 102], [-46.5, 46]], cor: () => 2 }, // a R. Barão, do lado do calçadão: 3,2 m
].map(c => { const volta = [...c.guia, ...c.dentro], xs = volta.map(q => q[0]), zs = volta.map(q => q[1]); return { ...c, volta, caixa: [Math.min(...xs) - 2.5, Math.max(...xs) + 2.5, Math.min(...zs) - 2.5, Math.max(...zs) + 2.5] }; });
// de cada quadrado de 4 m, só as curvas que passam perto: a conta do chão pergunta milhares de vezes
const CEL = 4, PERTO = 2.5, grade = new Map(), chave = (i, k) => i * 4096 + k;
for (const c of CURVAS) { const xs = c.volta.map(q => q[0]), zs = c.volta.map(q => q[1]); for (let i = Math.floor((Math.min(...xs) - PERTO) / CEL); i <= Math.floor((Math.max(...xs) + PERTO) / CEL); i++) for (let k = Math.floor((Math.min(...zs) - PERTO) / CEL); k <= Math.floor((Math.max(...zs) + PERTO) / CEL); k++) { const n = chave(i, k); if (!grade.has(n)) grade.set(n, []); grade.get(n).push(c.volta); } }
const ate = (p, x, z) => { // metros até a beira do polígono; menor que zero: dentro dele
  let d = Infinity, dentro = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[j], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * k, z - az - dz * k)); if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) dentro = !dentro;
  }
  return dentro ? -d : d;
};
// metros até a esquina arredondada mais perto (menor que zero: nela, que é rua); longe de todas, Infinity
export function ateCurva(x, z) {
  const l = grade.get(chave(Math.floor(x / CEL), Math.floor(z / CEL))); let m = Infinity; if (l) for (const p of l) m = Math.min(m, ate(p, x, z)); return m;
}
// o mesmo até as calçadas que avançam (menor que zero: na calçada)
export function ateCalcada(x, z) { let m = Infinity; for (const { caixa: q, volta } of CALCADAS) if (x > q[0] && x < q[1] && z > q[2] && z < q[3]) m = Math.min(m, ate(volta, x, z)); return m; }
export const corDaCalcada = (x, z) => { const c = CALCADAS.find(c => Math.abs(ate(c.volta, x, z)) < .08); return c ? (c.cor ? c.cor(x, z) : 0) : null; }; // a da guia ali (guias.py)
// d: metros até a rua do mapa; devolve até a rua como ela ficou
export const comCurvas = (d, x, z) => Math.max(Math.min(d, ateCurva(x, z)), -ateCalcada(x, z));
// o leito das esquinas na tela do chão; para(x, z): de metros do mundo para os metros da tela
export function pintarCurvas(g, para = (x, z) => [x, z]) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'butt';
  for (const { curva, volta } of CURVAS) {
    const traco = p => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(...para(x, z)) : g.moveTo(...para(x, z)))); };
    traco(volta); g.closePath(); g.fillStyle = '#8f8b84'; g.fill(); traco(curva); g.lineWidth = .45; g.strokeStyle = '#77736d'; g.stroke();
  }
  g.restore();
}
// e as calçadas que avançam, por cima das faixas de pedestres
export function pintarCalcadas(g, para = (x, z) => [x, z]) {
  for (const { guia, volta } of CALCADAS) {
    const traco = p => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(...para(x, z)) : g.moveTo(...para(x, z)))); };
    traco(guia); g.lineJoin = 'round'; g.lineWidth = .45; g.strokeStyle = '#77736d'; g.stroke(); traco(volta); g.closePath(); g.fillStyle = '#b8b2a6'; g.fill();
  }
}
// as malhas das ruas do centro só são finas junto das guias retas: nas esquinas, estas linhas a mais (metros a partir da guia, para dentro da calçada)
export const LINHAS_DA_ESQUINA = [.3, .6, .9, 1.25, 1.6, 2, 2.6];
