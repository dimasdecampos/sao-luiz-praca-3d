// O morro da R. Monsenhor Ignácio Gioia, atrás da Matriz, e do Largo do Rosário: as alturas da rua, medidas foto a foto no Street View (jul. 2025).
// Só as contas do chão, que o terreno (cidade.js) precisa saber já ao abrir; o que se vê é montado depois (ladeira.js e rosario.js).
import { arredondar } from './curvas.js';
export const O = [101, 31.5], U = [.4476, -.8942], R = [.8942, .4476]; // o pé da ladeira, o rumo de quem sobe e a direita dele
export const em = (s, t) => [O[0] + U[0] * s + R[0] * t, O[1] + U[1] * s + R[1] * t]; // s: metros ladeira acima; t: metros para a direita do meio da rua
export const naRua = (x, z) => [(x - O[0]) * U[0] + (z - O[1]) * U[1], (x - O[0]) * R[0] + (z - O[1]) * R[1]];
// a igreja: o meio da frente; p: metros para dentro dela, q: para a direita de quem a olha
export const F0 = [158, -85], P = [.5395, -.842], Q = [.842, .5395];
export const noLargo = (p, q) => [F0[0] + P[0] * p + Q[0] * q, F0[1] + P[1] * p + Q[1] * q];
export const doLargo = (x, z) => [(x - F0[0]) * P[0] + (z - F0[1]) * P[1], (x - F0[0]) * Q[0] + (z - F0[1]) * Q[1]];

// a R. do Carvalho, a de baixo: s, metros rua acima desde a travessa do pé; t, para a direita de quem sobe
export const CU = [.559, -.829], CR = [.829, .559], noCarvalho = (s, t) => [84.5 + CU[0] * s + CR[0] * t, -16.5 + CU[1] * s + CR[1] * t], doCarvalho = (x, z) => [(x - 84.5) * CU[0] + (z + 16.5) * CU[1], (x - 84.5) * CR[0] + (z + 16.5) * CR[1]];
// a quadra que se monta à parte (ladeira.js, carvalho.js): as casas genéricas do mapa não entram ali
export const daLadeira = (x, z) => { const [s, t] = doCarvalho(x, z), [a, b] = naRua(x, z); return s > -16 && s < 132 && t > -15 && b < -2 || a > -16 && a < 84 && b > 2 && b < 22; }; // e as da direita de quem sobe a ladeira: as do mapa ficavam dentro delas e apareciam pelos vãos

// a folha do chão detalhado, em metros de rua (s, t)
export const FOLHA = { s0: -19, s1: 168, t0: -46, t1: 36 };
export const PRACA = 14, ADRO = 15.2; // o piso do largo e o do adro, acima do pé da ladeira

// [x, z, altura acima do pé da ladeira]; w: largura, de guia a guia
const sobe = l => l.map(([s, h]) => [...em(s, 0), h]);
const TRACADO = [
  { w: 5.2, p: sobe([[0, 0], [10, .9], [21, 2], [31, 3], [41, 4], [51, 5], [61, 6.2], [71, 7.6], [81, 9.1], [92, 10.7], [101, 12], [105, 12.2]]) }, // a ladeira
  { w: 7, p: [[95.5, 46, null], [101, 31.5, 0], [97.4, 29.9, -.05], [92.2, 28, null], [84.4, 24.9, null], [71.8, 16.5, null], [66.6, 9.2, null]] }, // null: a altura que já estava
  { w: 6, p: [[89.5, -24, 1.35], [95.5, -20.2, 1.8], [108.5, -14.4, 3.2], [121.1, -8.8, 4.4], [128, -5.3, 5.4], [136, -1.3, 6.6], [147, 4.2, 7.7], [166, 13.8, 9]] }, // R. Cel. Domingos de Castro
  { w: 6, p: [[67.5, 7.8, null], [77.2, -5.7, null], [84.5, -16.5, null], [89.5, -24, 1.35], [98.4, -37.2, 3], [110.6, -55.2, 5.4], [124.2, -75.6, 7.3], [135.2, -93.4, 9], [155.9, -124, 9.7]] }, // R. do Carvalho
  { w: 6, p: [[124.2, -75.6, 7.3], [135, -68.4, 9.9], [148, -61.5, 12], [154.4, -60.5, 13]] },
  { w: 7, p: [[154.4, -60.5, 13], [161.3, -70, 14], [172.6, -87.2, 15], [188, -110, 15.5], [196, -122, 15.7]] }, // Largo do Rosário
  { w: 5.2, p: [[97.1, 41.7, null], [102.5, 44.5, -.3], [112.2, 49.5, 1.2], [127.3, 57.3, 3.2]] }, // R. Floresta, de pedra, para o morro
  { w: 6, p: [[154.4, -60.5, 13], [155, -48.7, 13.3], [156.5, -43.4, 13.5], [159.6, -37.5, 14], [165, -30, 14.5], [176, -20, 15]] }, // R. Pe. Rodolfo Komorek
];
export const RUAS = TRACADO.map(r => ({ w: r.w, p: arredondar(r.p) })); // as dobras do mapa viram curvas
export const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PRACA_VELHA = [1.5, 5], PERTO = 88, DAQUI = 104; // dos 88 aos 104 m do coreto o chão passa do que era para o medido
const AFUNDA = .8; // o terreno grosso fica embaixo do chão detalhado

// quanto (x, z) está dentro da folha, descontada a beira (0 a 1)
const naFolha = (s, t, de, ate) => suave(de, ate, Math.min(s + 14 + 5 * suave(1, 5, t) /* na R. Floresta, até a parede da casa da esquina; em frente, a folha da R. Gioia chega antes */, FOLHA.s1 - s, t - FOLHA.t0, FOLHA.t1 - t));
const aoLado = (x, z) => x + 15 * suave(9.5, 6.5, Math.abs(doCarvalho(x, z)[1])) * suave(5, -2, z); // na R. do Carvalho a folha emenda antes na da praça, que ali já vai sumindo
export const cobre = (x, z) => { if (x < 68) return 0; const [s, t] = naRua(x, z); return naFolha(s, t, 0, 5) * suave(74, 82, Math.max(x, Math.min(82, aoLado(x, z) - 9))); }; // inteira antes de a da praça começar a sumir (80 m)

// antes(x, z): a altura do terreno do mapa. Devolve { alt: a do terreno, com o rebaixo; fino: a do chão de verdade; pe: a do pé da ladeira }
export function morroDoRosario(antes, certo = antes, gioia = () => 0) { // certo: o chão da R. Barão sem o rebaixo; gioia: quanto (x, z) já é da rua que vem dos quatro cantos (barao.js)
  const pe = antes(...O);
  for (const r of RUAS) for (const q of r.p) q[2] = q[2] === null ? certo(q[0], q[1]) : pe + q[2];
  const largo = [[-6, 2, PRACA], [6, 2, ADRO], [22, 0, ADRO + .2], [36, 0, ADRO + .2]].map(([p, q, h]) => [...noLargo(p, q), pe + h]); // debaixo da igreja
  const linhas = [...RUAS.map(r => r.p), largo];
  function medido(x, z) { // a altura das ruas em volta, mais a das mais perto: em cima de uma, é a dela. E a que distância está a mais perto
    let soma = 0, pesos = 0, perto = Infinity;
    for (const p of linhas) {
      let d = Infinity, h = 0;
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), ex = x - a[0] - dx * k, ez = z - a[1] - dz * k, e = ex * ex + ez * ez;
        if (e < d) { d = e; h = a[2] + (b[2] - a[2]) * k; }
      }
      const w = 1 / (d * d + .02); soma += h * w; pesos += w; if (d < perto) perto = d;
    }
    return [soma / pesos, Math.sqrt(perto)];
  }
  const fino = (x, z) => {
    if (x < 78 || x > 230 || z > 78 || z < -160) return antes(x, z);
    const k = suave(PERTO, DAQUI, Math.hypot(x - PRACA_VELHA[0], z - PRACA_VELHA[1])); if (!k) return antes(x, z);
    const [h, d] = medido(x, z), v = k * (1 - suave(15, 36, d)) * (1 - gioia(x, z)); return v ? antes(x, z) + (h - antes(x, z)) * v : antes(x, z);
  };
  const rebaixo = (x, z) => { if (x < 73) return 0; const [s, t] = naRua(x, z); return AFUNDA * naFolha(s, t, 5, 12) * suave(88, 98, aoLado(x, z)); };
  return { pe, fino, rebaixo, alt: (x, z) => (x < 78 || x > 230 ? antes(x, z) : fino(x, z) - rebaixo(x, z)) };
}
