// O miolo dos três quarteirões do centro como ele é visto do alto (pedido do usuário, 31/12/2026): cada telhado lido no voo de Edson Nagase (abr. 2024; quadros em
// referencias/, fora do site), endireitado em cima da planta do jogo. Metros da R. Barão (barao.js): s para baixo, t para leste. Sem detalhe de parede: só se vê do alto.
// Cada um: [s0, s1, t0, t1, telha, altura]; a cumeeira corre no lado comprido. Uma cor no lugar da telha é laje ou cobertura lisa
import * as THREE from 'three';
import { emBarao, U } from './barao.js';

const TELHADOS = [
  // da R. Barão ao calçadão
  [81, 84.6, 18.7, 24.8, 'escura', 3.3], [76.2, 80.8, 19.4, 26.8, 'escura', 3.5], [76, 81.4, 26.8, 32.4, 'velha', 3.3], [74, 81.6, 32.4, 36.8, 'palha', 3.7], [75.4, 83.6, 37, 41.2, '#aab4bb', 3], [68.2, 74, 17.5, 26.4, 'barro', 3.5], [68.6, 73, 30.8, 37.2, 'palha', 3.3],
  [68.4, 75.4, 38.6, 42.6, 'barro', 3.4], [62.3, 68, 19.6, 30.6, 'escura', 3.2], [56, 67.6, 31.6, 39.3, 'laranja', 4.8], [57.2, 61.6, 18.6, 24.8, 'barro', 3.4], [56.6, 61.8, 26.4, 31.4, 'barro', 3.1], [48.2, 56.2, 19.4, 31, 'laranja', 4.1], [47.8, 55.4, 31.2, 40, 'barro', 3.7], [50.4, 55, 40, 45.2, 'barro', 3.2],
  [38.6, 46.8, 23.6, 32.8, 'laranja', 5.6], [32.4, 46.8, 33.4, 39.4, 'laranja', 5.4], [41, 47.6, 19.6, 23.4, 'barro', 3.1], [35.4, 40.6, 18.2, 22.4, 'barro', 3], [38, 47.2, 43, 47.2, '#c3ccd2', 3.3], [36.2, 40, 40, 46.8, '#8d9499', 2.8], [30.4, 35.2, 17.8, 21.4, 'cinza', 2.8], [20.4, 24.2, 17, 21.6, 'velha', 3.2], [18.8, 32.2, 27.4, 30.8, 'palha', 3],
  // da pracinha à R. Mons. Ignácio Gioia
  [74.2, 81.2, 95.6, 107, 'escura', 3.6], [66.6, 74.6, 114, 120.6, 'laranja', 3.4], [74.6, 81, 107.4, 120.4, 'barro', 3.7], [66.8, 74.2, 106.4, 111.4, 'barro', 3.6], [66.8, 74.4, 111.5, 113.9, '#eae4d2', 3.2], [66.2, 77, 102.9, 105.9, '#2f7fd0', 2.8], [66, 73.8, 92.6, 102.6, 'escura', 3.8],
  [71.4, 81, 80.2, 89.6, 'cinza', 3.4], [66.4, 71.2, 82.6, 92, 'velha', 3.2], [58, 65.8, 91.4, 98, '#a9aeb2', 3.5], [57, 64.6, 98.6, 103.6, '#8f9da9', 3.1], [62, 66.2, 103.8, 109, '#3d86d2', 2.8], [57.6, 61.8, 104, 108.6, 'laranja', 3.2], [58, 61.8, 108.9, 118.8, 'barro', 3.3], [62, 66.4, 109.2, 118.8, '#b8bcb8', 3],
  [58, 65.8, 76, 82.4, 'palha', 3.4], [58.2, 65.6, 84.6, 90.8, 'suja', 3.3], [49.8, 57.2, 85.6, 100.4, 'velha', 4.2], [52.6, 57.2, 112.4, 118.6, 'barro', 3.3], [50.4, 57, 106.4, 112, 'suja', 3.1], [47.4, 52, 112.4, 118.6, '#e6e2d8', 3.3], [46.8, 50.2, 105.2, 112, 'barro', 3.1],
  [41.9, 47.4, 95.4, 105, 'barro', 3.8], [35.3, 41.6, 95.9, 111.4, 'escura', 4.3], [41.8, 46.4, 105.2, 118.4, 'velha', 3.2], [38.6, 41.6, 111.6, 118.4, '#4a93cf', 2.8], [33.6, 38.2, 111.6, 120.2, 'laranja', 3.4], [30.6, 34.9, 95.9, 103.6, 'cinza', 3.4], [30.4, 34.9, 103.8, 111.4, 'barro', 3.2], [27.9, 33, 111.6, 117.8, 'palha', 3.2], [27.9, 30.3, 95.9, 111.2, 'mista', 2.9],
  [19.6, 27.6, 95.7, 110.8, 'laranja', 5.2], [21.8, 27.6, 111, 118.6, '#d9cfa6', 3.3], [12.6, 21.4, 111.4, 120.8, '#9b9a95', 3.1], [7.6, 18.6, 81.8, 91.4, 'velha', 4.6],
  // entre a ladeira e a R. do Carvalho, até o Rosário
  [-108.4, -103, 111.2, 116.2, 'velha', 3.1], [-113.6, -108.8, 111.4, 116.2, 'barro', 3.1], [-120.4, -114, 111.6, 118.6, 'barro', 3.2], [-126, -121, 113, 116.2, 'laranja', 3], [-132.4, -126.4, 114.4, 121.4, 'barro', 3.1], [-137.6, -133, 110.4, 116, 'velha', 3], [-142, -138, 112, 119, 'mista', 3],
  [-119.6, -114.6, 119.4, 124.9, 'barro', 4.6], [-132, -126.4, 119.8, 124, 'laranja', 4], [-118.2, -113.6, 103.4, 111, 'velha', 5.1], // atrás das platibandas da ladeira e da R. do Carvalho, sempre a mais de um palmo da fachada: encostados, aparecem pelos vãos
];
const ARVORES = [[13, 107, 2.6], [15.4, 101.5, 3], [10.6, 98, 2.7], [8, 105, 2.4], [17, 95.4, 2.1], [6.6, 94, 1.8], [54, 103.6, 1.7], [31, 41.6, 1.5], [-129.4, 110.6, 2.2], [-140.4, 108.4, 1.9], [-124, 110.6, 1.6]]; // s, t, tamanho
// onde nada mais nasce sozinho (miolo.js): os três quarteirões
const QUADRAS = [[4, 96, 5, 58], [4, 96, 65, 133], [-154, -98, 100, 129]];
// o chão dos quintais: cimento e terra batida, com os muros de divisa; [s0, s1, t0, t1, cor, altura do chão]. O gramado atrás do Encanto Bar é de verdade
const CHAO = [[6, 94.4, 7, 56.6, '#9a9387'], [48, 94.4, 71, 130.4, '#9c9488'], [18.4, 48, 85.6, 130.4, '#9c9488'], [17, 84, 16.5, 47.4, '#9d9588'], [80, 90, 17, 42, '#9d9588'], [44, 84, 73, 122, '#a0988a'], [18, 47.6, 94, 122, '#a0988a'], [4, 18.4, 108.6, 122, '#8f8c85'], [-127, -101, 109, 118.4, '#a39a8b']], GRAMA = [19, 32.4, 31.2, 45.6, '#5f8a3e'], PISCINA = [16, 20, 102.6, 107.4];
const MUROS = [[31, 17.5, 31, 27.2], [32.6, 31, 32.6, 45.6], [18.8, 31, 32.4, 31], [18.4, 81.8, 18.4, 94.4], [18.9, 94.4, 18.9, 111], [5.4, 110.4, 18.6, 110.4], [66.3, 92, 66.3, 119.4], [81.4, 80.4, 81.4, 107], [35.1, 96, 35.1, 119.4], [68.1, 17.5, 68.1, 42.6], [47.4, 19.4, 47.4, 40.2], [57.4, 86, 57.4, 118.8]];

const cruz = [-U[1], U[0]]; // o lado curto, no jeito do miolo.js
export const telhadosDoAlto = () => TELHADOS.map(([s0, s1, t0, t1, telha, alto], i) => { const [x, z] = emBarao((s0 + s1) / 2, (t0 + t1) / 2); return { x, z, ux: U[0], uz: U[1], L: s1 - s0, D: t1 - t0, r: Math.hypot(s1 - s0, t1 - t0) / 2, alto: alto + (i * 7 % 5) * .06, telha, cor: ['#f1ece0', '#ece4d2', '#e6dccb', '#f3f0e8', '#dfe3dc'][i * 3 % 5] }; });
export const arvoresDoAlto = () => ARVORES.map(([s, t, q], i) => { const [x, z] = emBarao(s, t); return [x, z, q, (i * .37 + .11) % 1]; });
const cantos = QUADRAS.map(([s0, s1, t0, t1]) => ({ m: emBarao((s0 + s1) / 2, (t0 + t1) / 2), a: (s1 - s0) / 2, b: (t1 - t0) / 2 }));
export const naQuadraDoAlto = (x, z) => cantos.some(({ m, a, b }) => { const dx = x - m[0], dz = z - m[1]; return Math.abs(dx * U[0] + dz * U[1]) < a && Math.abs(dx * cruz[0] + dz * cruz[1]) < b; });

// o chão e os muros, numa malha só
export function chaoDosQuintais(sup) {
  const pos = [], cor = [], c = new THREE.Color(), por = (p, q, f = 1) => { c.set(q); pos.push(...p); cor.push(c.r * f, c.g * f, c.b * f); }, quad = (A, B, C, D, q, f) => { for (const [v, k] of [[A, 0], [B, 1], [C, 2], [A, 0], [C, 2], [D, 3]]) por(v, q, Array.isArray(f) ? f[k] : f); };
  const mancha = (s, t) => .9 + .1 * Math.sin(s * 1.7 + t * .6) * Math.cos(t * 1.3 - s * .4) + .07 * Math.sin(s * .5 + 2) * Math.sin(t * .37);
  const deitar = ([s0, s1, t0, t1, q], sobe) => { const n = Math.ceil((s1 - s0) / 1.6), m = Math.ceil((t1 - t0) / 1.6), no = (i, k) => { const s = s0 + (s1 - s0) * i / n, t = t0 + (t1 - t0) * k / m, [x, z] = emBarao(s, t); return [[x, sup(x, z) + sobe, z], mancha(s, t)]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const A = no(i, k), B = no(i, k + 1), C = no(i + 1, k + 1), D = no(i + 1, k); quad(D[0], C[0], B[0], A[0], q, [D[1], C[1], B[1], A[1]]); } };
  CHAO.forEach((p, i) => deitar(p, .19 + i * .012)); deitar(GRAMA, .34); deitar([PISCINA[0] - .7, PISCINA[1] + .7, PISCINA[2] - .7, PISCINA[3] + .7, '#d8d2c4'], .32); deitar([...PISCINA, '#35a7ad'], .39);
  for (const [s0, t0, s1, t1] of MUROS) { const l = Math.hypot(s1 - s0, t1 - t0), ds = -(t1 - t0) / l * .09, dt = (s1 - s0) / l * .09, P = [[s0 + ds, t0 + dt], [s1 + ds, t1 + dt], [s1 - ds, t1 - dt], [s0 - ds, t0 - dt]].map(p => emBarao(...p)), y = P.map(p => sup(...p)), pe = P.map((p, i) => [p[0], y[i] - .4, p[1]]), topo = P.map((p, i) => [p[0], y[i] + 2.1, p[1]]);
    quad(topo[0], topo[1], topo[2], topo[3], '#ded6c6', 1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(pe[i], pe[j], topo[j], topo[i], '#e9e3d6', [.7, .7, 1, 1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}
