// A R. Monsenhor Ignácio Gioia, da esquina atrás da Matriz até o Largo do Rosário, pelo Street View de jul. 2025: o calçamento na ladeira, as casas dos dois
// lados na ordem e na largura de lá, o jardinzinho do pé, o painel de azulejos do alto e o largo com a escadaria. A igreja é outra (rosario.js); as alturas, ladeira-relevo.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { casario } from './casario.js';
import { pisoDePerto, DO_OUTRO_LADO } from './praca.js';
import { sinais } from './sinais.js';
import { bosque } from './arvores.js';
import { jerivas } from './jerivas.js';
import { brilho, iluminar } from './noite.js';
import { recebeGente } from './sombras.js';
import { fundir } from './leve.js';
import { juntarFachadas } from './relevo.js';
import { assentar, planta, sorteio } from './tempo.js';
import { carvalho, terrea, sobrado, comPuxado, FILEIRAS, CLARIDADE_C, LANTERNAS_C } from './carvalho.js';
import { noCarvalho, doCarvalho, CR, em, naRua, noLargo, doLargo, FOLHA, RUAS, PRACA, ADRO, U, R, Q, F0, O, cobre, suave } from './ladeira-relevo.js';

const GUIA = .15, FACHADA = 4.2; // a altura da calçada; do meio da rua até as fachadas

// ---------- as casas ----------
// a: [s, t] da ponta esquerda de quem olha as fachadas de frente; b: a da direita (ladeira-relevo.js)
// a esquina do largo: a ponta de cima do sobrado da R. do Carvalho, na mesma altura dele (H é acertada ao montar), com uma janelinha de cada lado
const ESQUINA = terrea(4.7, '#fbfbf9', '#2467c9', '#2467c9', 'j', { lateralDireita: 'j', segue: true, corpo: 6.6, telha: { tipo: 'mista', fundos: true, esq: true } });
const LISTRA = [ // da direita de quem sobe: a esquerda delas é o lado de cima
  { a: [41.5, FACHADA], b: [-8, FACHADA], casas: [
    sobrado(3, '#e3b84f', '#c0504a', '#c0504a', 'PP', 'JJ', { portas: '#a83f38', faixas: ['#b9473f', '#e3b84f', '#b9473f'], vaoAlto: 2.9, lateral: 'JJJ', telha: { tipo: 'mista', esq: true } }), // nº 63
    sobrado(7.05, '#f3e3c8', '#5f7f8c', '#b7ad97', 'PPPJ', 'JJJJ', { portas: '#6d7a55', madeira: '#5f8296', cunhal: '#eadcc0', telha: { tipo: 'mista' } }), // 67
    terrea(5.75, '#f0cfc8', '#2f8a3c', '#3f8f56', 'JP', { portas: '#b23a34', madeira: '#2f8a3c', cunhal: '#f3dcd6', telha: { tipo: 'velha' } }), // 77
    terrea(4.43, '#e6c3ba', '#f2ece2', '#8d9a80', 'PJ', { portas: '#8a5a48', madeira: '#3f7a50', gasto: 1.5, telha: { tipo: 'clara' } }), // 85
    terrea(4.21, '#f6f3ec', '#d99aa0', '#c3a878', 'JP', { portas: '#8b4d3a', telha: { tipo: 'laranja' } }), // 91
    terrea(4.99, '#f8f5ef', '#dfa3a8', '#b5483c', 'PJ', { portas: '#6b4532', madeira: '#6b4532', telha: { tipo: 'escura' } }), // 93
    sobrado(5.32, '#e79a8c', '#f6f1e8', '#cf8577', 'PPJ', 'JJJ', { portas: '#2f5c48', madeira: '#2f5c48', telha: { tipo: 'velha' } }), // 49
    sobrado(6.55, '#f3cf72', '#2b4fae', '#9c978d', 'PJP', 'JPJ', { portas: '#2b4fae', madeira: '#2b4fae', sacada: '#2b4fae', sacadaEm: [1], cunhal: '#f6dc92', telha: { tipo: 'palha' } }), // 38
    terrea(8.2, '#f7f5ee', '#2f5a43', '#a5a39a', 'JJPJ', { portas: '#2f5a43', madeira: '#2f5a43', lateralDireita: 'JJJ', telha: { tipo: 'escura', dir: true } }), // a da esquina
  ] },
  { a: [81.5, FACHADA], b: [48.7, FACHADA], casas: [
    sobrado(6.4, '#f0c3a5', '#c3d2c0', '#cdb9a5', 'JP', 'JJ', { portas: '#7a2430', madeira: '#7a2430', telha: { tipo: 'clara' } }), // 31
    sobrado(10.35, '#f7f6f1', '#2b4fae', '#c9603f', 'PJJPJ', 'JJJJJ', { portas: '#2b4fae', madeira: '#2b4fae', barra: 1.35, faixas: ['#2b4fae', '#f7f6f1', '#b9563c'], telha: { tipo: 'clara' } }), // 37
    terrea(10.6, '#efe3d6', '#1f5f50', '#1f6a5a', 'AJJJJ', { portas: '#f3f0e6', madeira: '#1f5f50', barra: 1.5, peitoril: 1.55, H: 4.4, telha: { tipo: 'mista' } }), // 36
    sobrado(5.45, '#f5f4ee', '#3f6b52', '#3f6b52', 'PP', 'JJ', { portas: '#33604a', madeira: '#3f6b52', barra: 1.6, lateralDireita: 'JJJ', telha: { tipo: 'velha', dir: true } }), // 50
  ] },
  // da esquerda de quem sobe: a esquerda delas é o lado de baixo
  { a: [28.5, -FACHADA], b: [40.5, -FACHADA], casas: [
    terrea(12, '#efb27c', '#2f69ad', '#a88a70', 'JJJAJJ', { portas: '#2f69ad', madeira: '#2f69ad', faixas: ['#2f69ad', '#efb27c', '#2f69ad'], cunhal: '#efb27c', lateral: 'JJ', lateralDireita: 'JJJ', telha: { tipo: 'laranja', fundos: true, esq: true }, corpo: 14 }), // 21
  ] },
  { a: [48.5, -FACHADA], b: [100.5, -FACHADA], casas: [
    terrea(9.15, '#dc9c88', '#23493b', '#c98672', 'JJJJA', { portas: '#23493b', madeira: '#f2f0ea', elevar: .5, H: 4.5, barra: 1.3, lateral: 'JJJ', telha: { tipo: 'mista', esq: true } }),
    terrea(5.35, '#f7f6f1', '#2f7fc9', '#6d9acb', 'JJP', { portas: '#2f7fc9', madeira: '#2f7fc9', telha: { tipo: 'velha' } }), // 16
    terrea(6.1, '#e2cba9', '#6d4a35', '#cdb591', 'JRJ', { madeira: '#6d4a35', H: 3.3, vaoAlto: 2.5, peitoril: 1.2, plano: true, faixas: ['#d8bf9b', '#e2cba9', '#d8bf9b'], cunhal: '#e2cba9', corpo: 7 }),
    terrea(5.65, '#e9cf9c', '#8a5b3f', '#b99a6b', 'PJJ', { arco: true, portas: '#7a4a34', cunhal: '#eed9ae', telha: { tipo: 'laranja' } }), // 24
    terrea(6.65, '#e6b3a6', '#f4f1e9', '#d79f92', 'RP', { portas: '#f1efe8', H: 2.7, vaoAlto: 2.15, plano: true, faixas: ['#f4f1e9', '#e6b3a6', '#e6b3a6'], cunhal: '#e6b3a6', corpo: 4 }), // 33: muro com o portão
    terrea(5.2, '#edbfa6', '#f1ede4', '#e9e5e6', 'JJJ', { madeira: '#f1efe8', barra: 1.35, peitoril: 1.45, telha: { tipo: 'velha' } }),
    terrea(9.2, '#fbfbf9', '#2467c9', '#2467c9', 'UP', { portas: '#1f5cb8', segue: true, barra: .9, H: 3.5, vaoAlto: 2.75, peitoril: 1.2, telha: { tipo: 'mista' }, corpo: 6 }), // 10
    ESQUINA, // a da esquina de cima
  ] },
];
const noBaixo = (x, z) => { const [s, t] = doCarvalho(x, z); return s > -15 && s < 12 && t > -13 && t < 0 || s > 26 && s < 30 && t > -14 && t < 0; }; // a construção parada, o depósito e o corredor
comPuxado(LISTRA[0].casas); comPuxado(LISTRA[1].casas);
// onde não nasce árvore nem casa de fundo de quintal (miolo.js)
export const reservadoNoRosario = (x, z) => {
  if (x < 88) return false; const [s, t] = naRua(x, z), [p, q] = doLargo(x, z);
  return s > 2 && s < 29 && t > -14 && t < 0 || s > -12 && s < 104 && Math.abs(t) < 13 /* as fileiras da ladeira */ || s > 80 && s < 104 && t > 0 && t < 15 || p > -31 && p < 42 && q > -21 && q < 37 && t > -24 || ateGuia(x, z) < 2.2 || noBaixo(x, z);
};
// as fileiras do largo, em metros do mundo: a colorida, no alto do gramado
const DO_LARGO = [
  { a: [183.9, -82.7], b: [165, -46], alto: 17, casas: [ // cores de uma foto que o dono do jogo mandou; as duas da esquerda, pelo Street View
    terrea(5.2, '#e8607f', '#2f8f63', '#b93a5b', 'VVP', { portas: '#2f8f63', cunhal: '#e8607f', beiral: '#8f2f48', telha: { tipo: 'laranja', esq: true } }),
    terrea(5.6, '#8fdcd2', '#13968f', '#f4f1e6', 'VVP', { portas: '#13968f', folha: '#f4f1e6', cunhal: '#f4f1e6', beiral: '#13968f', telha: { tipo: 'clara' } }),
    terrea(5.6, '#d9262c', '#8fd3e6', '#c01f27', 'PU', { arco: true, portas: '#5fb9d6', cunhal: '#d9262c', faixas: ['#8fd3e6', '#d9262c', '#8fd3e6'], canoDir: '#8fd3e6', telha: { tipo: 'laranja' } }),
    terrea(5.2, '#f2b632', '#6f1f22', '#7a2226', 'VP', { portas: '#6f1f22', filete: '#f0b93a', ripas: '#f2b632', cunhal: '#6f1f22', beiral: '#7a4a2a', lanterna: .35, telha: { tipo: 'velha' } }),
    terrea(4.6, '#ef8d74', '#e07a62', '#ef8d74', 'VP', { portas: '#138048', cunhal: '#ef8d74', faixas: ['#c9604c', '#ef8d74', '#e07a62'], telha: { tipo: 'laranja' } }),
    terrea(5.6, '#157a43', '#fbf8ee', '#126a3a', 'AA', { abertas: '#f4662a', cunhal: '#157a43', faixas: ['#fbf8ee', '#f4662a', '#fbf8ee'], beiral: '#f4662a', cano: '#fbf8ee', canoDir: '#fbf8ee', letreiro: { texto: 'ARTESANATO', fundo: '#157a43', cor: '#ffd94a', solto: true }, telha: { tipo: 'mista' } }),
    terrea(4.8, '#fbdf4e', '#1c3f9a', '#1c3f9a', 'PV', { portas: '#1c3f9a', cunhal: '#1c3f9a', beiral: '#1c3f9a', telha: { tipo: 'velha' } }),
    terrea(5.4, '#e2332e', '#2b63c6', '#c92a28', 'VPV', { portas: '#2b63c6', cunhal: '#2b63c6', telha: { tipo: 'laranja', dir: true } }),
  ] },
];

// ---------- o largo (p, q) ----------
const ESCADA = { p: -14.4, q0: -4, q1: 7, n: 10, passo: .34 }, BALAUSTRE = { p0: -15.2, p1: 7.4, q: -16.4 }, MURO = { p: -4.5, q0: -7.6, q1: 7, fim: 36 }, PORTAO = 1.25;
const IGREJA = 5.4; // meia largura do que a igreja ocupa
const barriga = q => 1.1 * (1 - ((q - 1.5) / 5.5) ** 2); // a escadaria faz uma curva para a rua
const pisoDoLargo = p => PRACA + .04 * Math.min(10, Math.max(0, p - ESCADA.p)); // sobe um palmo, junto com a rua do lado
const noPiso = (p, q) => q > BALAUSTRE.q && q < 7.15 && p < MURO.fim && (q < ESCADA.q0 ? p > BALAUSTRE.p0 : p > ESCADA.p) && (p < BALAUSTRE.p1 || q > MURO.q0); // o piso do largo e, dentro dele, o adro
const noAdro = (p, q) => p > MURO.p && q > MURO.q0 && q < MURO.q1 && p < MURO.fim;

// a que distância de cada guia (menor que zero: no leito da rua)
function ateGuia(x, z, menos = null) {
  let m = Infinity;
  for (const r of RUAS) if (r !== menos) for (let i = 1; i < r.p.length; i++) {
    const [ax, az] = r.p[i - 1], dx = r.p[i][0] - ax, dz = r.p[i][1] - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - ax - dx * k, z - az - dz * k) - r.w / 2);
  }
  return m;
}

// morro: de morroDoRosario. { altura(x, z): onde se pisa (null: não é daqui; Infinity: parede), nivel(x, z): o mesmo, sem as paredes }
export function andarNoRosario(morro) {
  const { pe, fino } = morro;
  // o caminho do boneco pergunta a altura dezenas de milhares de vezes: guardadas de metro em metro, a do chão (que é lisa) e a distância até a guia
  const X0 = 78, Z0 = -150, NX = 134, NZ = 226, alturas = new Float32Array(NX * NZ).fill(NaN), guias = new Float32Array(NX * NZ).fill(NaN);
  const no = (i, k) => { const n = k * NX + i, h = alturas[n]; return h === h ? h : (alturas[n] = fino(X0 + i, Z0 + k)); };
  function liso(x, z) {
    const fx = x - X0, fz = z - Z0, i = Math.floor(fx), k = Math.floor(fz); if (i < 0 || k < 0 || i > NX - 2 || k > NZ - 2) return fino(x, z);
    const u = fx - i, v = fz - k; return (no(i, k) * (1 - u) + no(i + 1, k) * u) * (1 - v) + (no(i, k + 1) * (1 - u) + no(i + 1, k + 1) * u) * v;
  }
  function calcada(x, z) {
    const i = Math.floor(x - X0), k = Math.floor(z - Z0); if (i < 0 || k < 0 || i >= NX || k >= NZ) return ateGuia(x, z) > 0;
    const n = k * NX + i; let d = guias[n]; if (d !== d) d = guias[n] = ateGuia(X0 + i + .5, Z0 + k + .5); return d > .72 || (d > -.72 && ateGuia(x, z) > 0);
  }
  const chao = (x, z) => liso(x, z) + (calcada(x, z) ? GUIA * suave(84, 92, x) : 0);
  function degraus(p, q) { // a escadaria e os cinco degraus do portão; null fora deles
    if (q > ESCADA.q0 && q < ESCADA.q1 && p <= ESCADA.p) { const k = Math.floor((ESCADA.p - p - barriga(q)) / ESCADA.passo) + 1; if (k <= 0) return PRACA; if (k < ESCADA.n) return PRACA - k * .165; }
    const d = Math.hypot(p - MURO.p, q); if (p <= MURO.p && d < PORTAO + 5 * .32) return Math.max(pisoDoLargo(p), ADRO - Math.max(0, Math.ceil((d - PORTAO) / .32)) * .16);
    return null;
  }
  function nivel(x, z) {
    if (cobre(x, z) < .5) return null;
    const [p, q] = doLargo(x, z);
    if (p > -21 && p < 40 && q > -18 && q < 8) { const d = degraus(p, q); if (d !== null) return Math.max(pe + d, p < ESCADA.p ? chao(x, z) : -99); if (noAdro(p, q)) return pe + ADRO; if (noPiso(p, q)) return pe + pisoDoLargo(p); }
    return chao(x, z);
  }
  function altura(x, z) {
    if (cobre(x, z) < .5) return null;
    const [p, q] = doLargo(x, z);
    if (p > -21 && p < 40 && q > -18 && q < 8) {
      if (Math.abs(q) < IGREJA + .3 && p > (Math.abs(q) < 3.1 ? -1.9 : -.7)) return Infinity; // a igreja
      if (p > MURO.p - .3 && p < MURO.p + .3 && q > MURO.q0 - .3 && q < MURO.q1 + .3 && Math.abs(q) > PORTAO - .1) return Infinity; // o muro do adro e, embaixo, os dos lados
      if (p > MURO.p && (Math.abs(q - MURO.q0) < .35 || Math.abs(q - MURO.q1) < .35)) return Infinity;
      if (p > BALAUSTRE.p0 - .3 && p < BALAUSTRE.p1 + .3 && Math.abs(q - BALAUSTRE.q) < .45 || q > BALAUSTRE.q && q < ESCADA.q0 + .1 && Math.abs(p - BALAUSTRE.p0) < .45 || Math.abs(p - BALAUSTRE.p1) < .4 && q < MURO.q0) return Infinity;
    }
    return nivel(x, z);
  }
  return { chao, nivel, altura };
}
export const naIgrejaDoRosario = (x, z) => { const [p, q] = doLargo(x, z); return p > -1.8 && p < 36 && Math.abs(q) < IGREJA + 1; };

// por onde se anda, depois de montado: a rua, desde a praça; o jardinzinho; a travessa; e o largo
export const AREAS_DO_ROSARIO = [
  [[62, 5], [75, 14.6], [83, 20.6], [92, 23.8], em(6, -4), em(101, -4), em(101, 4), em(-4, 4), [97, 34.4], [57, 17]],
  [em(4, -3.5), em(19.6, -3.5), em(19.6, -12.4), em(4, -12.4)], [em(41.4, -34), em(48, -34), em(48, 13), em(42.2, 13)],
  [[62, 5], [75, 14.6], noCarvalho(-14, 3.3), noCarvalho(5, 3.3), noCarvalho(60, 3.7), noCarvalho(71, 3.7), noCarvalho(126, 2.7), noCarvalho(126, -4.6), noCarvalho(66, -3.8), noCarvalho(-12, -3.7)], [em(102, -29), em(108.8, -29), em(108, 1), em(101.6, 1)], // a R. do Carvalho e a travessa de cima
  [[-30.4, -22], [-29.3, 0], [-29.6, 8.6], [-24, 14.2], [-14, 13.9], [30, 13.9], [35, 9], [35, -8.2], [7, -8.2], [7, -16], [-15, -16], [-19.6, -18]].map(c => noLargo(...c)),
];

// ---------- as luzes da noite ----------
const GLOBOS = [[-13.7, 6.4], [-13.6, -4.6], [-9.5, -15.2], [0, -15.2], [6.4, -9.2]]; // postes de globo do largo (p, q)
const PILARES = [[-4.5, -7.6], [-4.5, -PORTAO - .2], [-4.5, PORTAO + .2], [-4.5, 7], [6, 7], [16.5, 7], [27, 7], [6, -7.6], [16.5, -7.6], [27, -7.6]];
const VERMELHOS = [[84.6, 4.75], [91.4, 4.75], [98.2, 4.75]]; // postinhos vermelhos do painel (s, t)
const NA_PAREDE = [[2.5, 1], [16.6, 1], [30.8, -1], [38.1, 1], [48.9, -1], [60.4, 1], [68.7, -1], [78, 1], [88.1, -1], [99, -1]]; // lanternas nas fachadas, nos cheios entre os vãos: [s, lado]
const CLARIDADE = [[-13, 12.6], [3, 12.6], [19, 12.6]]; // onde havia postes de concreto (tirados a pedido do usuário, 31/12/2026): fica só a luz no chão (p, q)
export function luzesDoRosario({ nivel, chao }, pe) {
  const lampioes = [], pontos = [], por = ([x, z], y, r, f, tam) => { lampioes.push({ x, z, r, f }); pontos.push({ x, y, z, tam }); };
  for (const [p, q] of GLOBOS) por(noLargo(p, q), pe + pisoDoLargo(p) + 3.3, 8, .6, 2.6); for (const [p, q] of PILARES) por(noLargo(p, q), pe + ADRO + 1.95, 4.5, .4, 1.5);
  for (const [s, t] of VERMELHOS) { const c = em(s, t); por(c, nivel(...c) + 2.55, 6, .5, 1.8); }
  for (const [s, l] of NA_PAREDE) { const c = em(s, l * (FACHADA - .45)); por(c, nivel(...c) + 3.05, 8, .62, 1.8); }
  for (const [p, q] of CLARIDADE) { const [x, z] = noLargo(p, q); lampioes.push({ x, z, r: 12, f: .5 }); }
  for (const s of [8, 24, 44, 56, 73, 84, 95]) { const [x, z] = em(s, 0); lampioes.push({ x, z, r: 9, f: .32 }); } // a claridade no meio da rua
  for (const [s, t] of CLARIDADE_C) { const [x, z] = noCarvalho(s, t * .7); lampioes.push({ x, z, r: 12, f: .5 }); }
  for (const [s, l] of LANTERNAS_C) { const p = noCarvalho(s, l * 3.85); por(p, nivel(...p) + 3.05, 8, .55, 1.7); }
  for (const s of [17, 38, 72, 100, 124]) { const [x, z] = noCarvalho(s, 0); lampioes.push({ x, z, r: 9, f: .32 }); }
  for (const [x, z] of [[93, 27], [83, 22], [128, -72], [140, -66]]) lampioes.push({ x, z, r: 10, f: .4 });
  return { lampioes, pontos };
}

// ---------- texturas de pedra, em metros ----------
const tijolinho = (T, pintar, metros) => { const c = document.createElement('canvas'); c.width = c.height = T; pintar(c.getContext('2d'), T); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / metros); t.anisotropy = 8; return t; };
function lajes(g, T) { // o piso do largo: pedras claras de recorte irregular
  const N = 7, r = sorteio(31), pt = Array.from({ length: N * N }, (_, i) => [(i % N + .15 + r() * .7) / N * T, (Math.floor(i / N) + .15 + r() * .7) / N * T, .84 + r() * .16, r()]), px = g.createImageData(T, T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    let a = 1e9, b = 1e9, qual = null; const i0 = Math.floor(x / T * N), k0 = Math.floor(y / T * N);
    for (let k = k0 - 1; k <= k0 + 1; k++) for (let i = i0 - 1; i <= i0 + 1; i++) { const q = pt[((k + N) % N) * N + (i + N) % N], ex = q[0] + (i < 0 ? -T : i >= N ? T : 0) - x, ey = q[1] + (k < 0 ? -T : k >= N ? T : 0) - y, d = Math.hypot(ex, ey); if (d < a) { b = a; a = d; qual = q; } else if (d < b) b = d; }
    const junta = b - a < T * .012 ? .62 : 1, v = qual[2] * junta * (.96 + r() * .06), n = (y * T + x) * 4; px.data[n] = 214 * v; px.data[n + 1] = (qual[3] < .3 ? 200 : 206) * v; px.data[n + 2] = (qual[3] < .3 ? 182 : 194) * v; px.data[n + 3] = 255;
  }
  g.putImageData(px, 0, 0);
}
const pedras = (cores, alto) => (g, T) => { // muro de blocos de pedra
  const r = sorteio(47 + alto); g.fillStyle = '#6f6a60'; g.fillRect(0, 0, T, T);
  for (let k = 0, h = T / alto; k < alto; k++) for (let x = -r() * h, w; x < T; x += w) { w = h * (1.1 + r() * 1.2); if (T - x - w < h * .7) w = T - x; g.fillStyle = cores[Math.floor(r() * cores.length)]; g.fillRect(x + 1.5, k * h + 1.5, w - 3, h - 3); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 2, k * h + 2, w - 4, 2.5); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 2, (k + 1) * h - 5, w - 4, 3); }
  for (let i = 0; i < T * 6; i++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.06)'; g.fillRect(r() * T, r() * T, 2 + r() * 5, 2 + r() * 4); }
};
const reboco = (g, T) => { // o muro do adro: reboco amarelo-creme, com umas manchas de tempo
  const r = sorteio(31); g.fillStyle = '#ecd193'; g.fillRect(0, 0, T, T);
  for (let i = 0; i < 40; i++) { const x = r() * T, y = r() * T, q = T * (.05 + r() * .12), cor = r() < .6 ? '176,132,62' : '255,240,200'; for (const a of [-T, 0, T]) for (const b of [-T, 0, T]) { const d = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, q); d.addColorStop(0, `rgba(${cor},.16)`); d.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = d; g.fillRect(x + a - q, y + b - q, q * 2, q * 2); } }
  for (let i = 0; i < T * 5; i++) { g.fillStyle = r() < .5 ? 'rgba(110,80,30,.07)' : 'rgba(255,255,255,.09)'; g.fillRect(r() * T, r() * T, 1 + r() * 3, 1 + r() * 3); }
};
function azulejos() { // o painel do alto da ladeira: azul e branco, com a igreja e as casas; desenho nosso, não a cópia do de lá
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'), az = (a, k = 1) => `rgba(${36 * k},${74 * k},${150 * k},${a})`, r = sorteio(8);
  g.fillStyle = '#eef1f3'; g.fillRect(0, 0, 1024, 256);
  const morro = (y, a, f) => { g.fillStyle = az(a); g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + Math.sin(x / 130 + f) * 18 + Math.sin(x / 47 + f * 3) * 7); g.lineTo(1024, 256); g.fill(); };
  morro(96, .2, 1); morro(130, .3, 4); morro(176, .22, 2);
  const caixa = (x, y, w, h, a) => { g.fillStyle = '#f4f6f7'; g.fillRect(x, y, w, h); g.strokeStyle = az(.85); g.lineWidth = 2; g.strokeRect(x, y, w, h); g.fillStyle = az(a); g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + w / 2, y - h * .32); g.lineTo(x + w + 4, y); g.fill(); };
  for (let i = 0; i < 17; i++) { const x = 40 + i * 57, w = 48, h = 34 + r() * 18, y = 214 - h; if (Math.abs(x - 500) < 60) continue; caixa(x, y, w, h, .6); g.fillStyle = az(.75); for (const k of [.16, .43, .7]) g.fillRect(x + w * k, y + h * .35, 7, h * .4); }
  caixa(470, 118, 84, 96, .5); g.fillStyle = '#f4f6f7'; g.fillRect(495, 62, 34, 150); g.strokeRect(495, 62, 34, 150); g.fillStyle = az(.7); g.beginPath(); g.moveTo(493, 62); g.lineTo(512, 14); g.lineTo(531, 62); g.fill(); g.fillStyle = az(.85); g.beginPath(); g.arc(512, 176, 11, Math.PI, 0); g.lineTo(523, 213); g.lineTo(501, 213); g.fill();
  g.fillStyle = az(.4); for (let i = 0; i < 26; i++) { const x = r() * 1024; g.beginPath(); g.arc(x, 214 - r() * 12, 7 + r() * 9, 0, 7); g.fill(); }
  g.fillStyle = az(.28); g.fillRect(0, 214, 1024, 42); g.strokeStyle = az(.9); g.lineWidth = 10; g.strokeRect(5, 5, 1014, 246); g.strokeStyle = '#f1f4f6'; g.lineWidth = 2; g.strokeRect(10, 10, 1004, 236);
  g.strokeStyle = 'rgba(120,130,140,.45)'; g.lineWidth = 1; for (let x = 0; x < 1024; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// monta tudo, um pouco por passo. onde: { add } de quem recebe as peças. Devolve o que o jogo precisa para andar e tocar ali
export function* ladeira({ onde, morro, passeio, aniso, celular, sol, rumoSol }) {
  const { pe, fino } = morro, { chao, nivel } = passeio, obstaculos = [], alvos = [], V = THREE.Vector3, CIMA = new V(0, 1, 0);
  const liso = {}, cor = c => (liso[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  const daRua = new THREE.Group(), doLargo_ = new THREE.Group(); // nos dois a direita é x; na rua, -z é ladeira acima; no largo, para dentro da igreja
  daRua.position.set(O[0], 0, O[1]); daRua.rotation.y = -Math.atan2(R[1], R[0]); doLargo_.position.set(F0[0], pe, F0[1]); doLargo_.rotation.y = -Math.atan2(Q[1], Q[0]);
  const por = (pai, geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, typeof mat === 'string' ? cor(mat) : mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const bloco = (pai, w, h, d, mat, x, y, z) => por(pai, new THREE.BoxGeometry(w, h, d), mat, x, y, z); // y: o meio
  const naLadeira = (w, h, comp, mat, s, t, y = 0) => bloco(daRua, w, h, comp, mat, t, chao(...em(s, t)) + y + h / 2, -s); // y: do chão até a base
  // muro reto de a até b (x, z do mundo): topo e base em cada ponta; a textura fica em metros
  const muro = (a, b, esp, topoA, topoB, baseA, baseB, mat) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * esp / 2, nz = (b[0] - a[0]) / l * esp / 2, pos = [], uv = [];
    const c = [[a, 1, baseA, 0], [b, 1, baseB, l], [b, 1, topoB, l], [a, 1, topoA, 0], [a, -1, baseA, 0], [b, -1, baseB, l], [b, -1, topoB, l], [a, -1, topoA, 0]].map(([p, k, y, u]) => ({ p: [p[0] + nx * k, y, p[1] + nz * k], u, y }));
    const face = (l4, topo) => { for (const i of [0, 1, 2, 0, 2, 3]) { const q = c[l4[i]]; pos.push(...q.p); uv.push(topo ? q.u : q.u, topo ? (l4[i] > 3 ? 0 : esp) : q.y); } };
    face([0, 1, 2, 3]); face([5, 4, 7, 6]); face([3, 2, 6, 7], true); face([4, 0, 3, 7]); face([1, 5, 6, 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  };
  const soltas = new THREE.Group(), murar = (...a) => por(soltas, muro(...a.slice(0, -1)), a[a.length - 1], 0, 0, 0);
  const instanciadas = [], instancias = (geo, mat, lista, sombra = true) => { // [x, y, z, giro, escala]
    const m = new THREE.InstancedMesh(geo, typeof mat === 'string' ? cor(mat) : mat, lista.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new V();
    lista.forEach(([x, y, z, giro = 0, k = 1], i) => m.setMatrixAt(i, m4.compose(new V(x, y, z), q.setFromAxisAngle(CIMA, giro), Array.isArray(k) ? e.set(...k) : e.setScalar(k)))); m.castShadow = sombra; m.receiveShadow = true; m.computeBoundingSphere(); onde.add(m); instanciadas.push(m); return m;
  };

  // ---------- o chão ----------
  const { s0, s1, t0, t1 } = FOLHA, S = s1 - s0, T = t1 - t0, e = celular ? 8 : 14, tela = document.createElement('canvas'); tela.width = Math.round(S * e); tela.height = Math.round(T * e);
  const g = tela.getContext('2d'), metros = () => g.setTransform(U[0] * e, R[0] * e, U[1] * e, R[1] * e, (-O[0] * U[0] - O[1] * U[1] - s0) * e, (-O[0] * R[0] - O[1] * R[1] - t0) * e);
  const linha = (p, w, c, ponta = 'round') => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.lineWidth = w; g.strokeStyle = c; g.lineCap = ponta; g.lineJoin = 'round'; g.stroke(); };
  const area = (p, c) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fillStyle = c; g.fill(); };
  metros(); const r = sorteio(19);
  area([em(s0, t0), em(s1, t0), em(s1, t1), em(s0, t1)], '#94a06c');
  for (let i = 0; i < 900; i++) { const [x, z] = em(s0 + r() * S, t0 + r() * T); g.fillStyle = ['rgba(110,134,70,.35)', 'rgba(160,150,104,.3)', 'rgba(126,146,80,.35)'][i % 3]; g.beginPath(); g.ellipse(x, z, .6 + r() * 2.4, .5 + r() * 1.4, r() * 3, 0, 7); g.fill(); }
  RUAS.forEach(rua => linha(rua.p, rua.w + 3.4, '#b8b2a6')); area([em(3.4, -4), em(20.4, -4), em(20.4, -13), em(3.4, -13)], '#b9b0a0'); area([[-26, -20], [-26, 10], [-10, 10], [-10, -20]].map(c => noLargo(...c)), '#b8b2a6'); area([em(81.5, 4), em(101, 4), em(101, 9), em(81.5, 9)], '#b3a898');
  area(DO_OUTRO_LADO, '#b8b2a6'); // a calçada até a parede da Matriz
  for (const rua of RUAS) linha(rua.p, rua.w + .4, '#77736d'); RUAS.forEach((rua, i) => linha(rua.p, rua.w - .3, i === 2 ? '#8b8377' : '#8f8b84'));
  yield;
  // o encardido do leito: manchas no trilho das rodas, remendos e, na travessa, as pedras brutas
  for (const rua of RUAS) for (let i = 1; i < rua.p.length; i++) { const [ax, az] = rua.p[i - 1], [bx, bz] = rua.p[i], l = Math.hypot(bx - ax, bz - az);
    for (let k = 0; k < l / 2; k++) { const f = r(), lado = (r() < .5 ? -1 : 1) * rua.w * (.12 + r() * .26), x = ax + (bx - ax) * f - (bz - az) / l * lado, z = az + (bz - az) * f + (bx - ax) / l * lado; g.fillStyle = r() < .6 ? `rgba(48,44,40,${(.06 + r() * .12).toFixed(3)})` : `rgba(214,204,186,${(.05 + r() * .1).toFixed(3)})`; g.beginPath(); g.ellipse(x, z, .4 + r() * 1.6, .25 + r() * .7, Math.atan2(bz - az, bx - ax) + (r() - .5) * .5, 0, 7); g.fill(); }
    if (rua === RUAS[2]) for (let k = 0; k < l * 9; k++) { const f = r(), lado = (r() - .5) * (rua.w - .5), x = ax + (bx - ax) * f - (bz - az) / l * lado, z = az + (bz - az) * f + (bx - ax) / l * lado, v = 96 + Math.floor(r() * 74); g.fillStyle = `rgba(${v},${v - 6},${v - 16},.6)`; g.beginPath(); g.ellipse(x, z, .16 + r() * .2, .12 + r() * .12, r() * 3, 0, 7); g.fill(); } }
  g.save(); metros(); sinais(g); g.restore(); // as vagas ao lado da Matriz, que passam para esta folha
  const mapa = new THREE.CanvasTexture(tela); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso;
  const debaixo = (p, q) => p > ESCADA.p - .2 && p < MURO.fim - .8 && q > BALAUSTRE.q + .3 && q < 6.5 && (p < BALAUSTRE.p1 - .4 || q > MURO.q0 + .3); // sob o largo o chão some
  const alturaDaFolha = (x, z, [p, q] = doLargo(x, z)) => (debaixo(p, q) ? Math.min(chao(x, z), pe + PRACA - 1.2) : chao(x, z));
  const passo = celular ? 1.15 : .75, linhasS = [], linhasT = []; for (let s = s0; s < s1 + .01; s += passo) linhasS.push(Math.min(s, s1)); for (let t = t0; t < t1 + .01; t += passo) linhasT.push(Math.min(t, t1));
  for (const l of [-1, 1]) for (const d of [-.04, .04]) { const v = l * (RUAS[0].w / 2) + d, perto = linhasT.reduce((a, b, i) => (Math.abs(b - v) < Math.abs(linhasT[a] - v) ? i : a), 0); if (d < 0) linhasT[perto] = v; else linhasT.push(v); } linhasT.sort((a, b) => a - b); // a quina da calçada, certinha
  const pos = [], uv = [], cores = [], idx = [], nt = linhasT.length;
  for (const s of linhasS) { for (const t of linhasT) { const [x, z] = em(s, t); pos.push(x, alturaDaFolha(x, z), z); uv.push((s - s0) / S, 1 - (t - t0) / T); cores.push(1, 1, 1, cobre(x, z)); } yield; }
  { // longe das guias o chão é liso: um bloco inteiro vira um leque a partir do meio, com os mesmos pontos na beira (um terço dos triângulos, sem fresta)
    const B = 6, ns = linhasS.length, longeDaGuia = new Uint8Array(ns * nt), ve = n => cores[n * 4 + 3] > 0;
    for (let i = 0; i < ns; i++) { for (let j = 0; j < nt; j++) { const [x, z] = em(linhasS[i], linhasT[j]), [p, q] = doLargo(x, z); longeDaGuia[i * nt + j] = Math.abs(ateGuia(x, z)) > passo * 1.5 && !(p > -22 && p < 42 && q > -22 && q < 17) ? 1 : 0; } if (i % 8 === 0) yield; }
    for (let i0 = 0; i0 < ns - 1; i0 += B) for (let j0 = 0; j0 < nt - 1; j0 += B) {
      const i1 = Math.min(i0 + B, ns - 1), j1 = Math.min(j0 + B, nt - 1); let inteiro = i1 - i0 === B && j1 - j0 === B; for (let i = i0; i <= i1 && inteiro; i++) for (let j = j0; j <= j1; j++) if (!longeDaGuia[i * nt + j]) { inteiro = false; break; }
      if (inteiro) {
        const meio = (i0 + B / 2) * nt + j0 + B / 2, volta = []; for (let j = j0; j < j1; j++) volta.push(i0 * nt + j); for (let i = i0; i < i1; i++) volta.push(i * nt + j1); for (let j = j1; j > j0; j--) volta.push(i1 * nt + j); for (let i = i1; i > i0; i--) volta.push(i * nt + j0);
        if (ve(meio) || volta.some(ve)) volta.forEach((a, k) => idx.push(a, volta[(k + 1) % volta.length], meio)); continue;
      }
      for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { const a = i * nt + j, b = a + nt; if (ve(a) || ve(b + 1) || ve(b) || ve(a + 1)) idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
  }
  const geo = new THREE.BufferGeometry(); for (const [n, l, k] of [['position', pos, 3], ['uv', uv, 2], ['color', cores, 4]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(l, k)); geo.setIndex(idx); geo.computeVertexNormals();
  const folha = new THREE.Mesh(geo, pisoDePerto(mapa, S, T)); folha.receiveShadow = true; folha.renderOrder = 1.05; folha.name = 'ladeira'; onde.add(folha); alvos.push(folha); yield;
  { // a guia, dos dois lados de cada rua, menos nos cruzamentos e onde a praça já pôs a dela
    const fio = [], quad = (a, b, c, d) => fio.push(...a, ...b, ...c, ...a, ...c, ...d);
    const vale = (x, z, rua, lado) => { const [p, q] = doLargo(x, z); return x > (rua === RUAS[3] && lado > 0 ? 73 : 84.5) && cobre(x, z) > .7 && ateGuia(x, z) > -.12 && !(p > ESCADA.p - 5 && p < ESCADA.p && q > ESCADA.q0 && q < ESCADA.q1); };
    for (const rua of RUAS) for (const lado of [1, -1]) for (let i = 1; i < rua.p.length; i++) {
      const [ax, az] = rua.p[i - 1], [bx, bz] = rua.p[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, nx = -uz * lado, nz = ux * lado, n = Math.max(1, Math.ceil(l / 1)); let antes = null;
      for (let k = 0; k <= n; k++) {
        const x = ax + ux * l * k / n + nx * rua.w / 2, z = az + uz * l * k / n + nz * rua.w / 2;
        const v = vale(x, z, rua, lado) ? { x, z, y: fino(x, z) } : null;
        if (v && antes) { const f = (o, d, h) => [o.x + nx * d, o.y + h, o.z + nz * d], a = lado > 0 ? antes : v, b = lado > 0 ? v : antes; quad(f(a, .16, .185), f(b, .16, .185), f(b, -.03, .185), f(a, -.03, .185)); quad(f(a, -.03, .185), f(b, -.03, .185), f(b, -.03, -.1), f(a, -.03, -.1)); }
        antes = v;
      }
    }
    // nas curvas, o arco entre um trecho e o outro, do lado de fora (antes a guia parava e recomeçava adiante); nas pontas, a volta inteira. Só onde há mesmo um degrau
    for (const rua of RUAS) rua.p.forEach(([cx, cz], i) => {
      const rumo = j => { const a = rua.p[j - 1], b = rua.p[j]; return a && b ? Math.atan2(b[1] - a[1], b[0] - a[0]) : null; }, r1 = rumo(i), r2 = rumo(i + 1), raio = rua.w / 2, volta = r1 === null || r2 === null ? Math.PI : Math.atan2(Math.sin(r2 - r1), Math.cos(r2 - r1));
      if (Math.abs(volta) < .03) return;
      const de = r1 === null ? r2 + Math.PI / 2 : r2 === null ? r1 - Math.PI / 2 : volta > 0 ? r1 - Math.PI / 2 : r1 + Math.PI / 2, n = Math.ceil(Math.abs(volta) * raio / .7); let antes = null;
      for (let k = 0; k <= n; k++) {
        const a = de + volta * k / n, nx = Math.cos(a), nz = Math.sin(a), x = cx + nx * raio, z = cz + nz * raio, v = vale(x, z, rua, volta > 0 ? -1 : 1) ? { x, z, nx, nz, y: fino(x, z) } : null;
        if (v && antes) { const f = (o, d, h) => [o.x + o.nx * d, o.y + h, o.z + o.nz * d]; quad(f(antes, .16, .185), f(v, .16, .185), f(v, -.03, .185), f(antes, -.03, .185)); quad(f(antes, -.03, .185), f(v, -.03, .185), f(v, -.03, -.1), f(antes, -.03, -.1)); }
        antes = v;
      }
    });
    const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.Float32BufferAttribute(fio, 3)); gf.computeVertexNormals();
    const m = new THREE.Mesh(gf, new THREE.MeshLambertMaterial({ color: '#d2cdc2', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); m.receiveShadow = true; onde.add(m);
  }
  yield;

  // ---------- as casas, do pé da ladeira para cima ----------
  const px = celular ? 34 : 50, quadras = [
    ...LISTRA.map(l => ({ a: em(...l.a), b: em(...l.b), casas: l.casas, rua: chao })),
    ...FILEIRAS.map(l => ({ a: noCarvalho(...l.a), b: noCarvalho(...l.b), casas: l.casas, rua: chao, px: celular ? 30 : 44 })),
    ...DO_LARGO.map(l => ({ a: l.a, b: l.b, casas: l.casas, rua: l.alto ? () => pe + l.alto : chao, noAlto: !!l.alto, px: celular ? 32 : 48 })),
  ].map(l => ({ recuo: 0, de: 0, ate: Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]), semVista: true, px, ...l }));
  { const alto = (a, b, k) => Math.max(...[0, .5, 1].map(q => chao(a[0] + (b[0] - a[0]) * q * k, a[1] + (b[1] - a[1]) * q * k))); ESQUINA.H = alto(noCarvalho(68.1, 4.3), noCarvalho(57.8, 4.3), 1) + 8 * 1.2 * .76 - alto(em(100.5, -FACHADA), em(95.8, -FACHADA), 1); } // os beirais do sobrado e da esquina numa linha só
  const casas = yield* casario(fino, false, quadras), sombrear = o => { o.traverse(x => { if (x.isMesh) { x.receiveShadow = true; x.castShadow = !x.userData.soRecebe; } }); onde.add(o); return o; }; yield;
  const solidos = [sombrear(fundir(casas.lisos))]; yield; solidos.push(sombrear(fundir(casas.pintados))); yield; sombrear(juntarFachadas(casas.relevos)); yield;
  const manchas = casas.plantas.map(p => ({ p: planta(p.x, p.z, p.fz, -p.fx, p.L + .1, p.D), vai: 1, f: .5 }));

  // ---------- o que há entre as casas ----------
  const textura = (f, T2, m) => { const mat = new THREE.MeshLambertMaterial({ map: tijolinho(T2, f, m) }); return mat; };
  const pedra = textura(pedras(['#a49b8b', '#968d7e', '#b0a797', '#8b8377', '#a89c86'], 8), 512, 2.6), azulejoBranco = textura((k, T2) => { k.fillStyle = '#f0f1ee'; k.fillRect(0, 0, T2, T2); k.strokeStyle = '#c4c9c8'; k.lineWidth = 2; for (let i = 0; i < 4; i++) k.strokeRect(i * T2 / 4, -4, T2 / 4, T2 + 8), k.strokeRect(-4, i * T2 / 4, T2 + 8, T2 / 4); }, 128, .8);
  const mata = bosque(onde, { sol, rumoSol }), palmeiras = [], copa = (x, z, y, R2, H, jeito, n) => { const { grossura } = mata.plantar({ x, y, z, R: R2, H, jeito, semente: 900 + n * 17, chao: nivel }); if (H > 2.5) { obstaculos.push({ x, z, r: grossura + .4 }); manchas.push({ x, z, r: .35, vai: 1.2, f: .5 }); } };
  { // o jardinzinho do pé da ladeira
    const mureta = (sa, ta, sb, tb, alto, mat = azulejoBranco) => { const a = em(sa, ta), b = em(sb, tb), n = Math.max(1, Math.round(Math.hypot(sb - sa, tb - ta) / 2.5)); for (let i = 0; i < n; i++) { const m = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], u = m(i), v = m(i + 1), y = Math.max(chao(...u), chao(...v)); murar(u, v, .28, y + alto, y + alto, y - 1.2, y - 1.2, mat); murar(u, v, .36, y + alto + .06, y + alto + .06, y + alto, y + alto, '#c9c3b6'); } };
    mureta(7.2, -5.9, 12.2, -5.9, .5); mureta(14.2, -5.9, 18.4, -5.9, .5); mureta(20.3, -4.4, 20.3, -13, 2.4, cor('#f1efe8')); mureta(3.6, -13, 20.3, -13, 1.9, cor('#f1efe8'));
    for (const [s, l] of [[7.2, 5], [14.2, 4.2]]) { for (let i = 0; i < 4; i++) naLadeira(.09, .035, l - .4, '#a5382f', s + l / 2, -5.62 - i * .125, .6); for (let k = .3; k < l; k += .6) { const [x, z] = em(s + k, -5.9); obstaculos.push({ x, z, r: .42 }); } }
    const arvore = em(11.6, -11.6); copa(...arvore, nivel(...arvore), 7.8, 13.6, 'densa', 1); { const c = em(7, -9.8); copa(...c, nivel(...c) - .7, 1.25, 2.2, 'densa', 2); }
    for (const [s, t, H] of [[16.4, -10.4, 5.6], [5.2, -11.4, 4.6]]) { const [x, z] = em(s, t); palmeiras.push({ x, y: nivel(x, z), z, H }); obstaculos.push({ x, z, r: .95 }); const anel = por(daRua, new THREE.TorusGeometry(.72, .17, 6, 18).rotateX(Math.PI / 2).scale(1, 1.6, 1), '#a9a294', t, nivel(x, z) + .1, -s); anel.castShadow = false; }
    naLadeira(.7, 1.25, .7, '#8d8a84', 17.4, -7.7); naLadeira(.82, .12, .82, '#a7a49d', 17.4, -7.7, 1.25); { const [x, z] = em(17.4, -7.7), y = nivel(x, z) + 1.37; por(daRua, new THREE.LatheGeometry([[.15, 0], [.25, .14], [.31, .32], [.29, .42], [.12, .52], [.1, .62]].map(c => new THREE.Vector2(...c)), 12).scale(1, 1, .68), '#5b4a36', -7.7, y, -17.4); por(daRua, new THREE.SphereGeometry(.15, 12, 9).scale(.88, 1.2, 1), '#5b4a36', -7.7, y + .76, -17.4); obstaculos.push({ x, z, r: .75 }); }
    // o muro laranja de capa de telha e o portão azul da garagem, com o telhadinho
    const y0 = chao(...em(22.4, -4.2)), y1 = chao(...em(26.4, -4.2)); murar(em(20.4, -4.35), em(24.5, -4.35), .3, y0 + 2.7, y0 + 2.7, y0 - 1.2, y0 - .8, '#dc8a4c'); por(daRua, new THREE.CylinderGeometry(.24, .24, 4.1, 3, 1).rotateX(Math.PI / 2), '#a5613f', -4.35, y0 + 2.76, -22.45);
    naLadeira(.14, 2.5, 3.2, '#2b5fa8', 26.4, -4.5); for (let k = -1.4; k <= 1.41; k += .28) naLadeira(.06, 2.4, .05, '#214c8a', 26.4 + k, -4.4, .04); for (const s of [24.7, 28.1]) naLadeira(.4, 2.8, .4, '#e9a469', s, -4.45);
    const cobre_ = por(daRua, new THREE.BoxGeometry(1.7, .12, 4.1), '#a86a45', -4.6, y1 + 3.02, -26.4); cobre_.rotation.z = -.3;
  }
  yield;
  { // o alto da ladeira: a entrada com grade, a escadinha, o painel de azulejos, a estátua e os postinhos vermelhos
    naLadeira(3.6, 5.4, 1.8, '#efc7ab', 82.4, 6.4, -.8); naLadeira(.1, 2.3, 1.1, '#5b3a30', 82.4, 4.58, .05); naLadeira(.9, .1, 1.7, '#8d877c', 82.4, 4.3, 2.7); for (let k = -.75; k <= .76; k += .15) naLadeira(.035, .9, .035, '#2f3436', 82.4 + k, 3.9, 2.8); naLadeira(.05, .05, 1.65, '#2f3436', 82.4, 3.9, 3.7);
    const base = s => chao(...em(s, 5));
    for (let i = 0; i < 8; i++) naLadeira(.42, .19 * (i + 1) + .5, 2.2, '#a09787', 84.7, 5.6 + i * .42, -.5);
    murar(em(86, 5.9), em(100.4, 5.9), .4, base(93) + .85, base(100) + .55, base(86) - 1, base(100) - 1, pedra); { const k = (93.2 - 86) / 14.4, m = (a, b) => a + (b - a) * k; murar(em(86, 9.6), em(93.2, 9.6), .4, base(93) + 1.9, m(base(93) + 1.9, base(100) + 1.6), base(86) - 1, m(base(86), base(100)) - 1, pedra); } /* o de trás para antes da R. Pe. Rodolfo Komorek */
    const cx = 92.6, frente_ = 6.75, y = base(92.6) + 1.3, RAIO = 9, A = .84, em9 = (a, d) => [frente_ - RAIO + Math.cos(a) * (RAIO + d), -cx - Math.sin(a) * (RAIO + d)]; // o painel faz uma curva, com a barriga para o morro
    const arte = new THREE.MeshLambertMaterial({ map: azulejos(), side: THREE.DoubleSide }); arte.map.wrapS = THREE.RepeatWrapping; arte.map.repeat.x = -1; arte.map.offset.x = 1; // visto por dentro da curva
    por(daRua, new THREE.CylinderGeometry(RAIO, RAIO, 1.9, 24, 1, true, Math.PI / 2 - A / 2, A), arte, frente_ - RAIO, y + .95, -cx);
    por(daRua, new THREE.CylinderGeometry(RAIO + .3, RAIO + .3, 3.4, 24, 1, true, Math.PI / 2 - A / 2 - .02, A + .04), new THREE.MeshLambertMaterial({ color: '#e6dfcf', side: THREE.DoubleSide }), frente_ - RAIO, y + .35, -cx);
    const beira = por(daRua, new THREE.RingGeometry(RAIO - .08, RAIO + .36, 24, 1, -A / 2 - .02, A + .04).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#efe9db', side: THREE.DoubleSide }), frente_ - RAIO, y + 1.95, -cx); beira.castShadow = false;
    const voluta = (a, r2, arco, gira) => { const [x, z] = em9(a, .12); por(daRua, new THREE.TorusGeometry(r2, .075, 7, 18, arco).rotateZ(gira).rotateY(Math.PI / 2 + a), '#efe9db', x, y + 1.98 + r2 * .5, z); }; // o arremate do alto, em volutas
    voluta(0, .42, Math.PI, 0); voluta(0, .2, 6.28, 0); for (const l of [-1, 1]) { voluta(l * .105, .3, 4.4, l > 0 ? -.6 : -.7); voluta(l * .2, .2, 4.4, l > 0 ? -.6 : -.7); voluta(l * .4, .24, 4.4, l > 0 ? -.6 : -.7); }
    { // o homem de cartola, de bronze
      const s = 97.6, t = 5.15, y2 = chao(...em(s, t)), bronze = '#6a5236', p = (geo2, h, dx = 0, dz = 0) => por(daRua, geo2, bronze, t + dx, y2 + h, -s + dz);
      naLadeira(.9, .35, .9, '#9b9386', s, t); p(new THREE.CylinderGeometry(.09, .1, .8, 8), .75, 0, -.12); p(new THREE.CylinderGeometry(.09, .1, .8, 8), .75, 0, .12); p(new THREE.LatheGeometry([[.27, 0], [.22, .25], [.2, .5], [.25, .72], [.23, .82], [.08, .9], [.07, .98]].map(c => new THREE.Vector2(...c)), 12).scale(.75, 1, 1), 1.02);
      p(new THREE.SphereGeometry(.125, 12, 9), 2.1); p(new THREE.CylinderGeometry(.22, .22, .03, 14), 2.2); p(new THREE.CylinderGeometry(.14, .13, .26, 14), 2.34); for (const l of [-1, 1]) p(new THREE.CylinderGeometry(.055, .06, .68, 7).rotateX(l * .16), 1.55, -.02, l * .3); const [x, z] = em(s, t); obstaculos.push({ x, z, r: .75 });
    }
    { const [x, z] = em(90.4, 10.8); palmeiras.push({ x, y: nivel(x, z) + 1, z, H: 8.4 }); }
    [[87.2, 7.8, 1.1, 1.9], [96.9, 7.1, 1, 1.7], [88.4, 9, .9, 1.7], [86.4, 11.8, 1.6, 3.4], [94.4, 7.9, 2.1, 5]].forEach(([s, t, R2, H], i) => { const c = em(s, t); mata.plantar({ x: c[0], y: nivel(...c) + (t > 9 ? .6 : .4) - (H < 2.5 ? H * .3 : 0), z: c[1], R: R2, H, jeito: 'densa', semente: 1200 + i * 31, chao: nivel }); });
    const postinho = VERMELHOS.map(([s, t]) => { const [x, z] = em(s, t); obstaculos.push({ x, z, r: .35 }); return [x, nivel(x, z), z]; });
    instancias(mergeGeometries([new THREE.CylinderGeometry(.035, .06, 2.4, 8).translate(0, 1.2, 0), new THREE.CylinderGeometry(.12, .15, .25, 8).translate(0, .12, 0), new THREE.CylinderGeometry(.02, .17, .16, 6).translate(0, 2.78, 0)]), '#a5281f', postinho); instancias(new THREE.CylinderGeometry(.13, .09, .28, 6).translate(0, 2.55, 0), brilho(new THREE.MeshLambertMaterial({ color: '#f3ecd8', emissive: '#ffdca0' }), .12, 1), postinho, false);
  }
  yield;
  { // lanternas nas fachadas
    const l = [...NA_PAREDE.map(([s, lado]) => { const [x, z] = em(s, lado * (FACHADA - .02)); return [x, nivel(...em(s, lado * 3.7)), z, Math.atan2(-R[0] * lado, -R[1] * lado)]; }), ...LANTERNAS_C.map(([s, lado]) => { const t = lado * (s > 66 ? 4.4 + (s - 66) * .0139 : 4.33), [x, z] = noCarvalho(s, t); return [x, nivel(...noCarvalho(s, lado * 3.8)), z, Math.atan2(-CR[0] * lado, -CR[1] * lado)]; })];
    instancias(mergeGeometries([new THREE.BoxGeometry(.05, .05, .5).translate(0, 3.36, .24), new THREE.BoxGeometry(.12, .3, .04).translate(0, 3.25, .02), new THREE.CylinderGeometry(.03, .17, .14, 6).translate(0, 3.27, .43)]), '#26302c', l); instancias(new THREE.CylinderGeometry(.13, .08, .28, 6).translate(0, 3.06, .43), brilho(new THREE.MeshLambertMaterial({ color: '#efe9da', emissive: '#ffdca0' }), .1, 1), l, false);
  }

  // ---------- o largo ----------
  const claro = m => { m.onBeforeCompile = sh => { iluminar(sh, false); recebeGente(sh); }; return m; }, pisoLargo = claro(textura(lajes, celular ? 256 : 512, 3.4)), degrau = claro(textura(pedras(['#cfc8ba', '#c4bcad', '#d6d0c3', '#bdb5a6'], 3), 256, 1.5));
  const plano = (contorno, alto, fundo, mat) => { const o = por(doLargo_, new THREE.ExtrudeGeometry(new THREE.Shape(contorno.map(([p, q]) => new THREE.Vector2(q, p))), { depth: fundo, bevelEnabled: false }).rotateX(-Math.PI / 2), mat, 0, alto - fundo, 0); return o; };
  yield;
  { // o piso, que sobe um palmo até o adro; e o adro
    const f = (p0, q0, p1, q1) => { const n = 12, pos2 = [], uv2 = []; for (let i = 0; i < n; i++) { const a = p0 + (p1 - p0) * i / n, b = p0 + (p1 - p0) * (i + 1) / n, ya = pisoDoLargo(a), yb = pisoDoLargo(b); for (const [q, p, y] of [[q0, a, ya], [q1, a, ya], [q1, b, yb], [q0, a, ya], [q1, b, yb], [q0, b, yb]]) { pos2.push(q, y, -p); uv2.push(q, p); } } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv2, 2)); g2.computeVertexNormals(); por(doLargo_, g2, pisoLargo, 0, 0, 0).castShadow = false; };
    f(ESCADA.p - .05, ESCADA.q0, MURO.p, 7.2); f(BALAUSTRE.p0, BALAUSTRE.q, MURO.p, ESCADA.q0); f(MURO.p, BALAUSTRE.q, BALAUSTRE.p1, MURO.q0);
    plano([[MURO.p, MURO.q0], [MURO.fim, MURO.q0], [MURO.fim, MURO.q1], [MURO.p, MURO.q1]], ADRO, .3, pisoLargo);
    const arco = (q0, q1, n, k) => Array.from({ length: n + 1 }, (_, i) => { const q = q0 + (q1 - q0) * i / n; return [ESCADA.p - barriga(q) - k * ESCADA.passo, q]; });
    for (let k = 0; k < ESCADA.n; k++) plano([...arco(ESCADA.q0, ESCADA.q1, 16, k), [ESCADA.p + .1, ESCADA.q1], [ESCADA.p + .1, ESCADA.q0]], PRACA - k * .165, 2.2, degrau);
    for (let k = 0; k <= 5; k++) plano([...Array.from({ length: 19 }, (_, i) => { const a = Math.PI * i / 18; return [MURO.p - Math.sin(a) * (PORTAO + k * .32), -Math.cos(a) * (PORTAO + k * .32)]; }), [MURO.p + .2, PORTAO + k * .32], [MURO.p + .2, -PORTAO - k * .32]], ADRO - k * .16, .8, degrau);
  }
  yield;
  { // os muros de pedra que seguram o largo, com a balaustrada creme por cima
    const y = pe + PRACA, B = BALAUSTRE, cantos = [[B.p1, B.q], [B.p0, B.q], [B.p0, ESCADA.q0]], cheios = [], creme = '#e9dfc6';
    const chaoEm = (p, q) => fino(...noLargo(p, q)) - 1;
    const parapeito = (a, b) => {
      const A = noLargo(...a), C = noLargo(...b), l = Math.hypot(C[0] - A[0], C[1] - A[1]), n = Math.round(l / 2.6), giro = Math.atan2(-(C[1] - A[1]), C[0] - A[0]), topo = p => pe + pisoDoLargo(p) + .02, m = k => [A[0] + (C[0] - A[0]) * k, A[1] + (C[1] - A[1]) * k], pp = k => a[0] + (b[0] - a[0]) * k;
      for (let i = 0; i < n; i++) { const u = m(i / n), v = m((i + 1) / n), qa = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], qb = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n], ya = topo(pp(i / n)), yb = topo(pp((i + 1) / n)); murar(u, v, .5, ya, yb, chaoEm(...qa), chaoEm(...qb), pedra); murar(u, v, .42, ya + .14, yb + .14, ya, yb, creme); murar(u, v, .36, ya + .92, yb + .92, ya + .78, yb + .78, creme); }
      for (let i = 0; i <= n; i++) { const [x, z] = m(i / n), o = por(soltas, new THREE.BoxGeometry(.4, 1.12, .4), creme, x, topo(pp(i / n)) + .56, z); o.rotation.y = giro; }
      for (let d = .3; d < l - .2; d += .24) { const [x, z] = m(d / l); if (Math.abs((d / l * n) % 1 - .5) > .4) continue; cheios.push([x, topo(pp(d / l)) + .14, z]); }
    };
    parapeito(cantos[0], cantos[1]); parapeito(cantos[1], cantos[2]); parapeito([B.p1, MURO.q0], cantos[0]);
    instancias(new THREE.LatheGeometry([[.06, 0], [.085, .06], [.05, .12], [.09, .27], [.045, .46], [.07, .56], [.07, .64]].map(c => new THREE.Vector2(...c)), celular ? 6 : 8), creme, cheios);
    const lado = (p0, p1, q, topo) => { const n = 8; for (let i = 0; i < n; i++) { const a = p0 + (p1 - p0) * i / n, b = p0 + (p1 - p0) * (i + 1) / n; murar(noLargo(a, q), noLargo(b, q), .35, pe + topo(a), pe + topo(b), chaoEm(a, q), chaoEm(b, q), pedra); } }; lado(ESCADA.p, MURO.p, 7.1, p => pisoDoLargo(p) - .02);
    for (const [q, l] of [[ESCADA.q0 - .15, 0], [ESCADA.q1 + .15, 1]]) { const a = noLargo(ESCADA.p - 3.5, q), b = noLargo(ESCADA.p + (l ? .2 : -.6), q); murar(a, b, .34, y - 1.05, y + .35, y - 4.5, y - 4.5, pedra); } // os lados da escadaria
    // o adro: o muro, os pilares com globo e o gradil de ferro claro
    const barras = [], M = MURO, ferro = '#e6d6d0', trecho = (a, b, base) => {
      const A = noLargo(...a), C = noLargo(...b), l = Math.hypot(C[0] - A[0], C[1] - A[1]), giro = Math.atan2(-(C[1] - A[1]), C[0] - A[0]), topo = pe + ADRO + .32; murar(A, C, .34, topo, topo, base(...a), base(...b), textoMuro); murar(A, C, .44, topo + .08, topo + .08, topo, topo, '#f3ead2');
      for (const h of [.16, .98]) murar(A, C, .045, topo + h + .04, topo + h + .04, topo + h, topo + h, ferro); for (let d = .12; d < l; d += .16) barras.push([A[0] + (C[0] - A[0]) * d / l, topo + .08, A[1] + (C[1] - A[1]) * d / l, giro]);
    }, textoMuro = textura(reboco, 256, 2), doPiso = () => pe + PRACA - .3, daRua2 = (p, q) => chaoEm(p, q);
    trecho([M.p, M.q0], [M.p, -PORTAO - .2], doPiso); trecho([M.p, PORTAO + .2], [M.p, M.q1], doPiso); trecho([M.p, M.q0], [M.fim, M.q0], (p, q) => (p < B.p1 ? doPiso() : chaoEm(p, q))); trecho([M.p, M.q1], [M.fim, M.q1], daRua2); trecho([M.fim, M.q0], [M.fim, M.q1], daRua2);
    instancias(mergeGeometries([new THREE.BoxGeometry(.022, .98, .022).translate(0, .49, 0), new THREE.ConeGeometry(.028, .12, 4).translate(0, 1.03, 0)]), ferro, barras);
    const pil = PILARES.map(([p, q]) => { const [x, z] = noLargo(p, q); return [x, pe + ADRO, z, -Math.atan2(Q[1], Q[0])]; }); instancias(mergeGeometries([new THREE.BoxGeometry(.5, 2.9, .5).translate(0, .05, 0), new THREE.BoxGeometry(.62, .1, .62).translate(0, 1.54, 0), new THREE.CylinderGeometry(.05, .08, .16, 8).translate(0, 1.66, 0)]), '#f4f0e4', pil);
    const globo = brilho(new THREE.MeshLambertMaterial({ color: '#f6f3ea', emissive: '#ffe2ae' }), .18, 1.05); instancias(new THREE.SphereGeometry(.19, 14, 10).translate(0, 1.93, 0), globo, pil, false);
    const altos = GLOBOS.map(([p, q]) => { const [x, z] = noLargo(p, q); obstaculos.push({ x, z, r: .4 }); return [x, pe + pisoDoLargo(p), z]; }); instancias(mergeGeometries([new THREE.CylinderGeometry(.05, .085, 3, 8).translate(0, 1.5, 0), new THREE.CylinderGeometry(.13, .19, .4, 8).translate(0, .2, 0), new THREE.CylinderGeometry(.12, .05, .12, 8).translate(0, 3.05, 0)]), '#2c4d7d', altos); instancias(new THREE.SphereGeometry(.24, 14, 10).translate(0, 3.32, 0), globo, altos, false);
    // o canteiro redondo de pedra e as árvores do largo
    const [cp, cq] = [-8.6, -9.6], [cx, cz] = noLargo(cp, cq), yc = pisoDoLargo(cp); por(doLargo_, new THREE.CylinderGeometry(1.7, 1.75, .55, 24, 1, true), pedra2(pedra), cq, yc + .27, -cp); por(doLargo_, new THREE.CylinderGeometry(1.5, 1.5, .1, 20), '#7d8f4c', cq, yc + .46, -cp); por(doLargo_, new THREE.TorusGeometry(1.62, .13, 6, 28).rotateX(Math.PI / 2), '#cfc8ba', cq, yc + .56, -cp); obstaculos.push({ x: cx, z: cz, r: 1.95 });
    copa(cx, cz, pe + yc + .45, 3.1, 6, 'cobre', 20); [[-4.4, -13.8, 2.5, 5.2, 'cobre'], [2.6, -13.2, 2.7, 5.6, 'densa']].forEach(([p, q, R2, H, jeito], i) => { const c = noLargo(p, q); copa(...c, pe + pisoDoLargo(p), R2, H, jeito, 21 + i); });
    for (const q of [-5.6, -8.4]) { const [x, z] = noLargo(-12.6, q); por(doLargo_, new THREE.CylinderGeometry(.045, .06, 6.4, 7), '#e9e7e0', q, PRACA + 3.2, 12.6); obstaculos.push({ x, z, r: .3 }); } // os mastros
  }
  yield;
  { // do outro lado da rua da igreja: o muro de pedra, o gramado que sobe e a fileira colorida lá em cima
    const baixo = v => noLargo(-17 + 35.5 * v, 14.35), alto = v => { const u = v < .318 ? v * 1.777 : v < .364 ? .565 + (v - .318) * .87 : .605 + (v - .364) * .621; return [163.6 + 18.9 * u, -46.7 - 36.7 * u]; } /* a escada, em v = .34, sobe reta */, n = 22, m = 7, pos2 = [], cor2 = [], id = [], c = new THREE.Color(), yb = v => fino(...baixo(v)) + 1.25;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const v = i / n, w = j / m, a = baixo(v), b = alto(v), y = yb(v) + (pe + 16.95 - yb(v)) * suave(-.15, 1.02, w); pos2.push(a[0] + (b[0] - a[0]) * w, y, a[1] + (b[1] - a[1]) * w); c.set('#6fa23f').lerp(new THREE.Color('#93a850'), r() * .55); cor2.push(c.r, c.g, c.b); }
    const DEGRAUS = 7; // a coluna do gramado que dá lugar à escada pintada
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { if (i === DEGRAUS) continue; const a = i * (m + 1) + j, b = a + m + 1; id.push(a, a + 1, b, b, a + 1, b + 1); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(cor2, 3)); gg.setIndex(id); gg.computeVertexNormals(); const gm = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); gm.receiveShadow = true; onde.add(gm);
    for (let i = 0; i < n; i++) { if (i === DEGRAUS) continue; const a = baixo(i / n), b = baixo((i + 1) / n); murar(a, b, .4, yb(i / n) + .08, yb((i + 1) / n) + .08, yb(i / n) - 2.4, yb((i + 1) / n) - 2.4, pedra); }
    for (const v of [0, 1]) for (let j = 0; j < m; j++) { const f = w => { const a = baixo(v), b = alto(v); return [[a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w], yb(v) + (pe + 16.95 - yb(v)) * suave(-.15, 1.02, w) + .06]; }, [a, ya] = f(j / m), [b, yb2] = f((j + 1) / m); murar(a, b, .4, ya, yb2, fino(...a) - 1.5, fino(...b) - 1.5, pedra); }
    murar([163.9, -45.7], [183.6, -83.8], 1.6, pe + 17, pe + 17, pe + 13, pe + 13, '#b8b2a6'); // a calçada da fileira
    { // a escada pintada: em cada degrau, uma fileira de casinhas; dos lados, as muretas caiadas com os pilaretes e o corrimão
      const N = 18, v0 = DEGRAUS / n, v1 = (DEGRAUS + 1) / n, topo = pe + 16.98, pt = (v, w) => { const a = baixo(v), b = alto(v); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]; }, vm = (v0 + v1) / 2, y0 = fino(...baixo(vm)) + .02, sobe = (topo - y0) / N;
      const tela = document.createElement('canvas'); tela.width = 512; tela.height = 512; const g2 = tela.getContext('2d'), cores = ['#e0382f', '#f4b92e', '#2f7fc4', '#2f9a58', '#ef8d74', '#8fd3e6', '#7a2226', '#f28a2c', '#6a4fa3'], F = 8;
      for (let f = 0; f < F; f++) for (let k = 0, x = 0, antes = -1; k < 6; k++) { let q; do q = Math.floor(r() * cores.length); while (q === antes); antes = q; const w = 512 / 6, y = f * 64; g2.fillStyle = cores[q]; g2.fillRect(x, y, w + 1, 64); g2.fillStyle = 'rgba(60,30,20,.55)'; g2.fillRect(x, y, w + 1, 7); const vaos = cores[(q + 2 + Math.floor(r() * 5)) % cores.length]; g2.fillStyle = '#fbf6e6'; g2.fillRect(x + 9, y + 18, 22, 46); g2.fillRect(x + 46, y + 18, 26, 26); g2.fillStyle = vaos === cores[q] ? '#1c3f9a' : vaos; g2.fillRect(x + 12, y + 21, 16, 43); g2.fillRect(x + 49, y + 21, 20, 20); x += w; }
      const t2 = new THREE.CanvasTexture(tela); t2.colorSpace = THREE.SRGBColorSpace; t2.anisotropy = 8; const pos3 = [], uv3 = [], piso3 = [], quad = (l, a, b, c2, d) => { for (const p of [a, b, c2, a, c2, d]) l.push(...p); };
      const M = .24; for (let i = 0; i < N; i++) { const w0 = i / N, w1 = (i + 1) / N, lado = (v, w) => { const e = pt(v0, w), d = pt(v1, w), c2 = Math.hypot(d[0] - e[0], d[1] - e[1]), k = (v ? c2 - M : M) / c2; return [e[0] + (d[0] - e[0]) * k, e[1] + (d[1] - e[1]) * k]; }, a = lado(0, w0), b = lado(1, w0), c2 = lado(1, w1), d = lado(0, w1), y = y0 + sobe * i, f = (i * 3) % F / F;
        quad(pos3, [a[0], y, a[1]], [a[0], y + sobe, a[1]], [b[0], y + sobe, b[1]], [b[0], y, b[1]]); for (const [u, h] of [[1, 0], [1, 1], [0, 1], [1, 0], [0, 1], [0, 0]]) uv3.push(u, 1 - f - (1 - h) / F); quad(piso3, [a[0], y + sobe, a[1]], [d[0], y + sobe, d[1]], [c2[0], y + sobe, c2[1]], [b[0], y + sobe, b[1]]); }
      const malha = (p, u, m2) => { const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g3.setAttribute('uv', new THREE.Float32BufferAttribute(u || new Array(p.length / 3 * 2).fill(0), 2)); g3.computeVertexNormals(); m2.side = THREE.DoubleSide; por(soltas, g3, m2, 0, 0, 0); }; malha(pos3, uv3, new THREE.MeshLambertMaterial({ map: t2 })); malha(piso3, null, new THREE.MeshLambertMaterial({ color: '#d8d0bf' }));
      const Y = w => y0 + (topo - y0) * w, cal = '#f6f3ea', K = 4; for (const v of [v0, v1]) { for (let k = 0; k < K; k++) { const a = pt(v, k / K), b = pt(v, (k + 1) / K), alt = w => Math.max(Y(w) + .35, yb(v) + (topo - yb(v)) * suave(-.15, 1.02, w) + .1); murar(a, b, .34, alt(k / K), alt((k + 1) / K), Y(k / K) - 1.2, Y((k + 1) / K) - 1.2, cal); murar(a, b, .06, alt(k / K) + .62, alt((k + 1) / K) + .62, alt(k / K) + .55, alt((k + 1) / K) + .55, '#2f9a86'); }
        for (let k = 0; k <= K; k++) { const w = k / K, [x, z] = pt(v, w), y = Math.max(Y(w) + .35, yb(v) + (topo - yb(v)) * suave(-.15, 1.02, w) + .1); const o = por(soltas, new THREE.BoxGeometry(.4, .95, .4), cal, x, y + .32, z); o.rotation.y = -Math.atan2(U[1], U[0]); } }
      const e = pt(v0, .04), d = pt(v1, .04), l = Math.hypot(d[0] - e[0], d[1] - e[1]) / 2, arco = new THREE.CatmullRomCurve3([[-l, 0], [-l, 1.6], [-l * .92, 2.4], [0, 3], [l * .92, 2.4], [l, 1.6], [l, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0))); const o = por(soltas, new THREE.TubeGeometry(arco, 24, .03, 5), '#5a3a30', (e[0] + d[0]) / 2, y0 + 1.6, (e[1] + d[1]) / 2); o.rotation.y = -Math.atan2(d[1] - e[1], d[0] - e[0]); // o arco de ferro
    }
    { // os arbustos podados em bola, verde-amarelos, e umas moitas de flor
      const bola = (s2, cor2) => { const g3 = new THREE.SphereGeometry(1, 14, 10), p = g3.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .09 * Math.sin(x * 9 + s2) * Math.cos(z * 11 - s2) + .06 * Math.sin(y * 17 + x * 13); p.setXYZ(i, x * k, y * k * .86, z * k); } g3.computeVertexNormals(); return [g3, cor2]; };
      for (const [v, w, R3, tronco, cor2] of [[.07, .3, .5, .35, '#c9c22f'], [.17, .55, .55, .3, '#b9bd35'], [.26, .35, .5, .35, '#c9c22f'], [.52, .55, .6, .3, '#b4b833'], [.6, .3, .5, .35, '#c9c22f'], [.42, .7, .62, .9, '#bcbf33'], [.7, .4, .6, .3, '#c6559a'], [.8, .62, .5, .35, '#c9c22f'], [.9, .35, .55, .3, '#b9bd35']]) { const a = baixo(v), b = alto(v), y = yb(v) + (pe + 16.95 - yb(v)) * suave(-.15, 1.02, w), x = a[0] + (b[0] - a[0]) * w, z = a[1] + (b[1] - a[1]) * w, [g3, c3] = bola(v * 40, cor2); por(soltas, g3.scale(R3, R3, R3), c3, x, y + tronco + R3 * .7, z); por(soltas, new THREE.CylinderGeometry(.05, .07, tronco + .5, 6), '#6b5540', x, y + tronco / 2, z); }
    }
    [[.12, .8, .5], [.93, .75, .6]].forEach(([v, w, R2], i) => { const a = baixo(v), b = alto(v), y = yb(v) + (pe + 16.95 - yb(v)) * suave(-.15, 1.02, w); mata.plantar({ x: a[0] + (b[0] - a[0]) * w, y: y - .5, z: a[1] + (b[1] - a[1]) * w, R: R2, H: R2 * 1.9, jeito: 'densa', semente: 1500 + i * 13, chao: () => y }); });
    yield* carvalho({ por, murar, soltas, instancias, textura, pedra, chao, nivel, obstaculos, mata, noLargo, pe });
  }
  yield; mata.pronto(); jerivas(onde, palmeiras, mata.luz); yield;
  for (const o of [daRua, doLargo_, soltas]) { fundir(o); onde.add(o); alvos.push(o); solidos.push(o); yield; }
  metros(); assentar(g, manchas); mapa.needsUpdate = true;
  // de longe (da praça, por exemplo) o miúdo não se vê: balaústres, grades e postinhos a mais de 90 m, as paredes laterais das casas a mais de 130; e o relevo das fachadas a mais de 45 vira pintura
  const miudos = [], junta = (o, ate) => { o.updateWorldMatrix(true, false); const e = o.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); miudos.push({ o, meio: e.center.clone().applyMatrix4(o.matrixWorld), ate: e.radius + ate }); }, fileiras = [];
  casas.relevos.children.forEach(o => o.traverse(x => { if (!x.isMesh) return; const n = miudos.length; junta(x, x.userData.afastar ? 45 : 130); if (x.userData.afastar) fileiras.push(...miudos.splice(n)); })); instanciadas.forEach(o => junta(o, 90));
  const longe = camera => { for (const m of miudos) m.o.visible = camera.position.distanceTo(m.meio) < m.ate; for (const m of fileiras) m.o.userData.afastar(camera.position.distanceTo(m.meio) > m.ate); };
  return { longe, alvos, solidos, obstaculos, plantas: casas.plantas, mata };
}
const pedra2 = m => { const n = m.clone(); n.map = m.map.clone(); n.map.repeat.set(3, .22); n.map.needsUpdate = true; return n; }; // a mesma pedra, para o que não tem a textura em metros
