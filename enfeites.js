// As luzes de Natal da praça: os cordões do alto do centro da Matriz até os postes vermelhos na beira da praça (foto do usuário, 25/12/2026), beiral e colunas do coreto, cordões do coreto até os lampiões, as copas e os troncos das árvores e o contorno da Matriz.
// Cada lâmpada é um ponto de luz (noite.js): por(x, y, z, cor, tam, fase). Devolve os fios, em pares de pontos.
import { LANTERNA } from './luminarias.js';
export function enfeitar(por, CORES, BRANCO, { coreto: { x, z, y, R, giro }, postes, arvores, tufos, matriz, mastros }) {
  let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const fios = [], colorida = k => CORES[k % CORES.length];
  // de a até b, com a barriga caindo `cai` metros; uma lâmpada a cada `passo`
  const cordao = (a, b, cai, passo, cor, tam = .42) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(d / passo)), em = t => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t - (i === 1 ? cai * 4 * t * (1 - t) : 0));
    for (let k = 0; k < n; k++) { const p = em((k + .5) / n), f0 = em(k / n), f1 = em((k + 1) / n); fios.push(...f0, ...f1); por(p[0], p[1] - .05 - Math.max(0, tam - .5) * .3, p[2], cor(k), tam, r() * 6.28); }
  };
  // do alto do centro da Matriz, embaixo da cruz, aos mastros [x, y do chão, z, altura], abertos em leque: laranja e branco frio, e amarelo quente na ponta de baixo
  const alto = matriz(17.3, 0), ALARANJADO = '#ff5a24', FRIO = '#e4eeff', AMARELO = '#ffc55e';
  mastros.forEach(([mx, my, mz, mh], i) => {
    const topo = [mx, my + mh, mz], d = Math.hypot(topo[0] - alto[0], topo[1] - alto[1], topo[2] - alto[2]), n = Math.round(d / .95);
    cordao(alto, topo, d * .022, .95, k => (k > n * .8 ? AMARELO : (k + i) % 2 ? ALARANJADO : FRIO), .95);
    if (i) { const [ax, ay, az, ah] = mastros[i - 1]; cordao([ax, ay + ah - .15, az], [mx, my + mh - .15, mz], .45, .9, () => AMARELO, .3); } // o fio de um mastro ao outro
    // o enfeite de néon no alto do mastro: uma vela na guirlanda, vermelha, verde ou branca, virada para a igreja
    const cor = ['#ff2d22', '#22e05a', '#ff2d22', '#22e05a', '#22e05a', '#dfe8ff'][i % 6], p = mastros.at(-1), q = mastros[0], c = Math.hypot(p[0] - q[0], p[2] - q[2]), ux = (p[0] - q[0]) / c, uz = (p[2] - q[2]) / c;
    const neon = (l, h) => por(mx + ux * l * 1.5, my + mh - 1 + h * 1.5, mz + uz * l * 1.5, cor, .34, r() * .6);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; neon(Math.cos(a) * .3, Math.sin(a) * .3 - .15); }
    for (let k = 0; k < 7; k++) { neon(-.09, k * .09); neon(.09, k * .09); } neon(0, .66); neon(0, .76); neon(-.05, .7); neon(.05, .7);
  });
  const canto = (k, raio, h) => { const a = -giro + Math.PI / 8 + k * Math.PI / 4; return [x + Math.cos(a) * raio, y + h, z + Math.sin(a) * raio]; };
  for (let k = 0; k < 8; k++) {
    cordao(canto(k, R * 1.15, 4.42), canto(k + 1, R * 1.15, 4.42), .1, .34, colorida); // beiral
    const [cx, , cz] = canto(k, R * .91, 0); // espiral na coluna
    for (let h = 1.6; h < 2.6; h += .09) por(cx + Math.cos(h * 9) * .14, y + h, cz + Math.sin(h * 9) * .14, BRANCO, .3, r() * 6.28);
  }
  // de cada canto do coreto ao lampião mais perto, para o lado de fora
  const usados = new Set();
  for (let k = 0; k < 8; k++) {
    const c = canto(k, R * 1.13, 4.5), rumo = [c[0] - x, c[2] - z]; let melhor = null;
    postes.forEach(([px, , pz], i) => { const d = Math.hypot(px - c[0], pz - c[2]); if (!usados.has(i) && d > 3 && d < 17 && ((px - c[0]) * rumo[0] + (pz - c[2]) * rumo[1]) / d / R > .75 && (!melhor || d < melhor[0])) melhor = [d, i]; });
    if (melhor) { usados.add(melhor[1]); const p = postes[melhor[1]]; cordao(c, [p[0] + Math.cos(p[3]) * LANTERNA.lado, p[1] + LANTERNA.topo - .04, p[2] - Math.sin(p[3]) * LANTERNA.lado], melhor[0] * .07, .6, colorida, .46); }
  }
  // árvores: pisca-pisca nas folhas e espiral no tronco; cada árvore de um jeito (branca quente ou colorida)
  for (const t of tufos) {
    const branca = t.arvore % 3 !== 1;
    for (let i = 0, n = Math.round(5 + t.r * 5); i < n; i++) { const a = r() * 6.283, v = r() * 1.7 - .85, c = Math.sqrt(1 - v * v), q = t.r * 1.03; por(t.x + Math.cos(a) * c * q, t.y + v * t.alto * .84, t.z + Math.sin(a) * c * q, branca ? BRANCO : colorida(i), .4, r() * 6.28); }
  }
  for (const a of arvores) for (let h = .5; h < a.alto; h += .13) por(a.x + Math.cos(h * 7) * (a.grossura * .9 + .03), a.y + h, a.z + Math.sin(h * 7) * (a.grossura * .9 + .03), BRANCO, .32, r() * 6.28);
  // a Matriz: o contorno das torres, do frontão, das volutas e da porta. ponto(y, lado) está no plano da fachada
  const linha = pts => { for (let i = 1; i < pts.length; i++) { const [y0, l0] = pts[i - 1], [y1, l1] = pts[i], n = Math.max(1, Math.round(Math.hypot(y1 - y0, l1 - l0) / .42)); for (let k = 0; k < n; k++) por(...matriz(y0 + (y1 - y0) * k / n, l0 + (l1 - l0) * k / n), BRANCO, .5, r() * 6.28); } };
  for (const l of [1, -1]) {
    linha([[1.2, 9.4 * l], [17.7, 9.4 * l], [17.7, 5.4 * l], [11.7, 5.4 * l], [11.75, 4.2 * l], [12.2, 3.2 * l], [13.4, 2.6 * l], [15, 2.6 * l], [15.1, 2.9 * l], [17.2, 0]]);
    linha([[18.2, 8.4 * l], [19.3, 8 * l], [19.8, 7.45 * l]]); linha([[18.2, 6.5 * l], [19.3, 6.9 * l], [19.8, 7.45 * l]]);
  }
  linha([[10.75, -9.4], [10.75, 9.4]]);
  linha(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [3.3 + Math.sin(a) * 1.45, Math.cos(a) * 1.4]; })); linha([[.4, 1.4], [3.3, 1.4]]); linha([[.4, -1.4], [3.3, -1.4]]);
  por(...matriz(19, 0), '#fff1c4', 2.6, 0); // a estrela no alto da cruz
  return fios;
}
