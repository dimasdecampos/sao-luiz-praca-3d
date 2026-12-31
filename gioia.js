// A R. Monsenhor Ignácio Gioia, dos quatro cantos à esquina da ladeira do Rosário, atrás da Matriz: plana até a biblioteca e dali subindo, com as casas dos dois lados na ordem, na cor e
// no lugar do Street View (ago. 2026), medidas em 14 pontos da rua. E o piso do calçadão (R. 31 de Março), que emenda a praça na R. Domingues de Castro. Usa os metros da R. Barão (barao.js).
import * as THREE from 'three';
import { casario } from './casario.js';
import { terrea, sobrado } from './carvalho.js';
import { pisoDePerto } from './praca.js';
import { vistasDoAlto } from './telhados.js';
import { fundir } from './leve.js';
import { juntarFachadas } from './relevo.js';
import { brilho } from './noite.js';
import { assentar, planta, sorteio } from './tempo.js';
import { emBarao, O, U, R, GIOIA, MEIA_G, FOLHA_G, FOLHA_M, eixoG, eixoM, naGioia } from './barao.js';

const LADO = 4.95, INCLINA = 4.4 / 108, TRAVESSA = [-19.1, -13.1], FLORESTA = [-43.2, -38]; // do meio da rua às fachadas; quanto a rua foge do rumo da R. Barão; as bocas das duas travessas
const reto = (s, w) => emBarao(s, GIOIA - INCLINA * (78 - s) + w); // o mesmo que naGioia, sem a curva do fim
const lugar = m => m + 3.3 * (m + 51.5) / 142.8; // dos metros medidos nas fotos para os do jogo (nos quatro cantos as quadras daqui ficam 3 m adiante)
const vao = {}; // sem casa: um muro ou um jardim, montado à parte
// ---------- à direita de quem sobe, da R. Floresta para baixo. [onde começa, casa] ----------
const DIREITA = [
  [-37.5, terrea(1, '#f8f5f0', '#d9573c', '#7d2b35', 'PPPPP', { H: 6.6, barra: 1.9, vaoAlto: 4.7, portas: '#efe6cc', filete: '#d9c9a0', friso: true, cunhal: '#f0b48c', faixas: ['#d9573c', '#f3cfa8', '#d9573c'], beiral: '#e9c98a', lateral: 'JJJJJP', madeira: '#efe6cc', corpo: 14, telha: { tipo: 'clara', esq: true } })],
  [-27.7, sobrado(1, '#f3e294', '#2f86b4', '#2a7ca8', 'PJ', 'VV', { alto: .64, paredeCima: '#f8f6ee', portas: '#5a2f22', madeira: '#e9edf0', folha: '#6a3a2a', tijolinhos: '#dfeaf0', cunhal: '#2f86b4', faixas: ['#2f86b4', '#efd873', '#efd873'], beiral: '#e9e0c4', corpo: 12, telha: { tipo: 'velha' } })], // 38
  [-24.6, terrea(1, '#ecd489', '#fbf6ea', '#b5545c', 'A', { H: 4.9, vaoAlto: 3.4, portas: '#c98a2e', cunhal: '#ecd489', faixas: ['#f4ecd2', '#ecd489', '#ecd489'], corpo: 10, telha: { tipo: 'palha' } })],
  [-22.9, terrea(1, '#efd98e', '#fbf6ea', '#b5545c', 'VV', { H: 4.9, barra: 1.55, folha: '#c45f52', ripas: '#9c463c', cunhal: '#fbf6ea', faixas: ['#f4ecd2', '#efd98e', '#efd98e'], beiral: '#efe6d0', corpo: 13, telha: { tipo: 'palha' } })], // 137
  [-17, terrea(1, '#f8f1de', '#2f5fd0', '#2456c0', 'PV', { H: 6, barra: 1.3, vaoAlto: 4.1, portas: '#2f66dc', filete: '#6f9af0', folha: '#2f66dc', ripas: '#1f48a8', cunhal: '#f8f1de', faixas: ['#1f3f8c', '#efb440', '#efb440'], beiral: '#1f3f8c', cano: '#f4f1e8', empena: '#efa050', corpo: 13, telha: { tipo: 'velha' } })], // 143
  [-12, terrea(1, '#ea8787', '#2f7fd8', '#2a86dc', 'PJJ', { H: 4.4, portas: '#b98a4c', listras: '#e0b878', madeira: '#c08a48', cunhal: '#2f6fd0', faixas: ['#1d4f74', '#ea8787', '#ea8787'], beiral: '#1d4f74', corpo: 13, telha: { tipo: 'velha' } })], // 151
  [-4.9, terrea(1, '#f7f6f0', '#ead6a8', '#3f8f7c', 'JPJJ', { H: 5.1, barra: 1.35, portas: '#6fa398', filete: '#4f8478', madeira: '#fafaf5', cunhal: '#f7f6f0', faixas: ['#1f5a48', '#f7f6f0', '#e6e3d8'], beiral: '#1f5a48', corpo: 14, telha: { tipo: 'palha' } })], // 159
  [6.1, terrea(1, '#e8b7a6', '#9a5f40', '#bd736a', 'PV', { H: 4.2, portas: '#a56a48', folha: '#9a5f40', ripas: '#6f3f28', cunhal: '#e8b7a6', canoDir: '#9a5f40', faixas: ['#8a5238', '#e8b7a6', '#dba898'], corpo: 13, telha: { tipo: 'velha' } })], // 167
  [10.8, vao], [17.4, vao], // a casinha branca de tábuas e a rosa da varanda, atrás dos muros
  [24.5, sobrado(1, '#eef4fb', '#8a4a2c', '#cfae7c', 'OU', 'UA', { alto: .82, arco: true, folha: '#8a4a2c', ripas: '#5f2f1a', madeira: '#8a4a2c', portas: '#8a4a2c', sacada: '#7a3f26', sacadaEm: [1], tijolinhos: '#b08a58', cunhal: '#eef4fb', cano: '#8a4a2c', canoDir: '#8a4a2c', faixas: ['#8a4a2c', '#cfe0f4', '#cfe0f4'], beiral: '#6f3a24', corpo: 13, telha: { tipo: 'velha' } })], // 197
  [29.4, terrea(1, '#e6f0de', '#9cc4a4', '#dfe6da', 'A', { H: 3.3, vaoAlto: 2.9, plano: true, portas: '#f5f6f3', cunhal: '#e6f0de', faixas: ['#e6f0de', '#e6f0de', '#cfdcc8'], corpo: 9 })], // 191
  [30.9, terrea(1, '#f8f5ee', '#8a5f52', '#94685a', 'O', { H: 4.1, barra: .8, cunhal: '#8a5f52', faixas: ['#8a5f52', '#f8f5ee', '#f8f5ee'], frontao: { h: .6, topo: 'pilares0', cor: '#f8f5ee', capa: '#8a5f52' }, toldos: [[0, 0, '#aebcab', '', '#fff']], corpo: 11, telha: { tipo: 'velha' } })],
  [34.2, terrea(1, '#f3cba2', '#e8a070', '#2f7fd8', 'OO', { H: 3.8, barra: .5, cunhal: '#f3cba2', faixas: ['#e8a070', '#f3cba2', '#f3cba2'], toldos: [[0, 1, '#ece2cc', 'Instrumentos', '#5a4a3a']], corpo: 11, telha: { tipo: 'laranja' } })],
  [38.6, terrea(1, '#f8f0cc', '#d8343a', '#cf4652', 'PVVP', { H: 4, barra: 1.1, folha: '#f4f4f0', ripas: '#c9c9c2', portas: '#e8b83a', cunhal: '#d8343a', faixas: ['#e9e4d4', '#d8343a', '#f0cf3c'], beiral: '#e9e4d4', toldos: [[3, 3, '#d8343a', 'PET SHOP', '#ffe95a']], corpo: 12, telha: { tipo: 'velha' } })],
  [46, terrea(1, '#f6f4ec', '#2f5f52', '#45786a', 'JJP', { H: 3.9, portas: '#2f5f52', madeira: '#f4f4ee', cunhal: '#f6f4ec', faixas: ['#2f5f52', '#f6f4ec', '#e4e2d8'], beiral: '#2f5f52', corpo: 12, telha: { tipo: 'palha' } })], // 207
  [51.1, terrea(1, '#e0edf5', '#a9cbe0', '#9cc4de', 'JP', { H: 4.1, portas: '#f3f7fa', madeira: '#fbfcfd', cunhal: '#cfe2ee', faixas: ['#a9cbe0', '#e0edf5', '#cfe2ee'], frontao: { h: .6, topo: 'pilares0', cor: '#e0edf5', capa: '#cfe2ee' }, corpo: 12, telha: { tipo: 'palha' } })],
  [55.3, sobrado(1, '#f6f0e0', '#e0553a', '#d9573c', 'OOP', 'JJ.', { H: 6.1, barra: .9, portas: '#f0b92e', madeira: '#d8d8d2', cunhal: '#f6f0e0', faixas: ['#e9a23c', '#f6f0e0', '#e6dfca'], beiral: '#f1eada', canoDir: '#efe9da', toldos: [[0, 1, '#3a3f46', 'ÓTICA', '#ffffff']], corpo: 12, telha: { tipo: 'palha' } })], // 221
  [61.2, terrea(1, '#f8f7f2', '#eef1f4', '#2f78dc', 'P', { H: 3.05, plano: true, vaoAlto: 2.55, barra: 1.1, portas: '#2f74d8', listras: '#eef1f6', cunhal: '#f8f7f2', faixas: ['#f8f7f2', '#f8f7f2', '#f8f7f2'], corpo: 9 })], // Artesanato da Vovó
  [66.1, terrea(1, '#f4c94e', '#f6f2e4', '#2f78dc', 'P', { H: 3.05, plano: true, vaoAlto: 2.55, barra: 1.1, portas: '#2f74d8', listras: '#eef1f6', cunhal: '#f4c94e', faixas: ['#f4c94e', '#f4c94e', '#f4c94e'], corpo: 9 })],
  [70.9],
];
// ---------- à esquerda de quem sobe, dos quatro cantos para cima ----------
const ESQUERDA = [
  [80.1, terrea(1, '#faf9f6', '#c8402f', '#cf4a36', 'j', { H: 4.9, plano: true, barra: 1.35, cunhal: '#faf9f6', canoDir: '#c8402f', faixas: ['#faf9f6', '#faf9f6', '#efeeea'], corpo: 10 })],
  [77.3, sobrado(1, '#faf9f6', '#c8402f', '#cf4a36', 'VjPV', 'V..V', { alto: .84, barra: 1.3, folha: '#d0503e', ripas: '#a33428', portas: '#a8382c', madeira: '#d0503e', cunhal: '#faf9f6', cano: '#c8402f', canoDir: '#c8402f', faixas: ['#c8402f', '#faf9f6', '#faf9f6'], beiral: '#c8402f', corpo: 12, telha: { tipo: 'laranja' } })], // 236
  [67.6, sobrado(1, '#f4d580', '#6b2a26', '#8e9fb8', 'AU', '.A', { alto: .7, arco: true, portas: '#6b2f26', folha: '#7a2f2a', ripas: '#4f1a18', sacada: '#e2d3a8', sacadaEm: [1], tijolinhos: '#c3cddc', cunhal: '#f4d580', faixas: ['#d9b45c', '#f4d580', '#f4d580'], corpo: 10, telha: { tipo: 'velha' } })], // 230
  [64.4, vao], // o portão azul
  [62, terrea(1, '#b8464f', '#e8cf9c', '#a9a39a', 'JJP', { H: 4.4, portas: '#3f8fae', madeira: '#5aa8dc', cunhal: '#dcc49a', faixas: ['#4fa0d8', '#e8cf9c', '#b8464f'], beiral: '#4fa0d8', corpo: 13, telha: { tipo: 'palha' } })],
  [55.8, terrea(1, '#fcf4e4', '#dc7c42', '#c25648', 'AJJ', { H: 4.2, portas: '#8a5a3a', madeira: '#e08a50', cunhal: '#fcf4e4', canoDir: '#e08a4a', faixas: ['#e08a4a', '#fcf4e4', '#fcf4e4'], beiral: '#e6a066', corpo: 13, telha: { tipo: 'laranja' } })],
  [48.8, terrea(1, '#fcfbf6', '#2a4fa8', '#2f5fae', 'JJP', { H: 4.1, portas: '#2a4fa8', filete: '#e9eef8', madeira: '#fbfcfd', cunhal: '#fcfbf6', faixas: ['#243f8a', '#fcfbf6', '#fcfbf6'], beiral: '#243f8a', corpo: 13, telha: { tipo: 'velha' } })],
  [43.1, sobrado(1, '#fcf9f4', '#2f5f9c', '#c25a4a', 'OAA', 'U.U', { alto: .8, arco: true, portas: '#74b8cc', filete: '#4f94ac', folha: '#9fd0e0', ripas: '#5f98ac', cunhal: '#d0705a', faixas: ['#d8735c', '#fcf9f4', '#d8735c'], beiral: '#efe6d0', corpo: 13, telha: { tipo: 'palha' } })], // 13
  [36.4, vao], [35.9, terrea(1, '#f8ecd4', '#e0ac62', '#a39a8c', 'UU', { H: 3.9, barra: 1.45, folha: '#d0706a', ripas: '#a04c48', cunhal: '#e8bc78', faixas: ['#e8d8b4', '#f8ecd4', '#f8ecd4'], corpo: 11, telha: { tipo: 'velha', esq: true, dir: true } })],
  [31.3, vao], // a grade branca
  [29.8, terrea(1, '#f8f0da', '#1f6a3c', '#d9b96a', 'JJP', { H: 4.1, portas: '#1f6a3c', listras: '#e6dfb8', madeira: '#f2eed8', cunhal: '#e8ca82', faixas: ['#d8b56a', '#e8ca82', '#f8f0da'], beiral: '#d8b56a', corpo: 13, telha: { tipo: 'palha' } })], // 186
  [24.5, vao], // o portãozinho amarelo
  [23.5, terrea(1, '#f6de72', '#9a2f3c', '#8a2436', 'V', { H: 3.3, plano: true, folha: '#efe2b8', ripas: '#c9b888', cunhal: '#9a2f3c', faixas: ['#9a2f3c', '#f6de72', '#f6de72'], corpo: 10 })], // 180
  [19.8, vao], [10.7], // o muro branco da biblioteca (ela está em casario.js: é a esquina da rua ao lado da Matriz)
];
const medir = (l, primeiro) => l.slice(0, -1).map(([m, c], i) => { const a = i || primeiro === undefined ? lugar(m) : primeiro, b = lugar(l[i + 1][0]); return { ...c, larg: Math.abs(b - a), s0: Math.min(a, b), s1: Math.max(a, b) }; });
const DIR = medir(DIREITA), ESQ = medir(ESQUERDA, 83.1);
vistasDoAlto(DIR, 'cLLLmBMBE.MBLBBB..'); vistasDoAlto(ESQ, '.LBLBBBcL.');
const LUZES = [[1, -33], [1, -20], [1, -8.4], [1, 5.5], [1, 28], [1, 40], [1, 50], [1, 63.5], [-1, 75], [-1, 64], [-1, 55], [-1, 46], [-1, 32], [-1, 24]]; // lanternas nas fachadas: [lado (1: direita de quem sobe), s]
export function luzesDaGioia({ chao }) {
  const lampioes = [], pontos = [];
  for (const [l, s] of LUZES) { const [x, z] = reto(s, l * (LADO - .5)); lampioes.push({ x, z, r: 8.5, f: .55 }); pontos.push({ x, y: chao(x, z) + 3.1, z, tam: 1.5 }); }
  for (let s = 76; s > -48; s -= 12) { const [x, z] = naGioia(s, 0); lampioes.push({ x, z, r: 9.5, f: .36 }); }
  for (const t of [76, 88, 100, 112, 122]) { const [x, z] = emBarao(-15.8, t); lampioes.push({ x, z, r: 9, f: .36 }); }
  for (let s = 20; s < 95; s += 12) { const [x, z] = emBarao(s, eixoM(s)); lampioes.push({ x, z, r: 9.5, f: .36 }); }
  return { lampioes, pontos };
}
export const AREAS_DA_GIOIA = [
  [naGioia(86, -4.3), naGioia(86, 4.3), naGioia(-30, 4.3), naGioia(-52, 3.4), naGioia(-52, -3.4), naGioia(-30, -3.9)],
  [[-17.3, 57], [-11.6, 57], [-12.4, 80], [-12.6, 136], [-19.3, 136], [-19.3, 110], [-18, 80]].map(c => emBarao(...c)), // a R. Cônego Costa Bueno, da praça para cá
  [[-42.8, 131], [-38.4, 131], [-38.4, 146], [-42.8, 146]].map(c => emBarao(...c)), // o começo da R. Floresta
  [emBarao(-4, 57), emBarao(-4, 64), emBarao(96, eixoM(96) + 3.3), emBarao(96, eixoM(96) - 3.3)], // o calçadão
];

export function* gioia({ onde, rua, aniso, celular }) {
  const { fino, chao, cobre } = rua, cores = {}, cor = c => (cores[c] ||= new THREE.MeshLambertMaterial({ color: c })), soltas = new THREE.Group(), pinturas = new THREE.Group();
  const [px0, pz0] = reto(0, 0), [px1, pz1] = reto(1, 0), giro = Math.atan2(px1 - px0, pz1 - pz0); // nas peças o x vai para a direita de quem sobe (+w) e o z, rua abaixo (+s)
  const por = (geo, mat, s, w, y) => { const [x, z] = reto(s, w), o = new THREE.Mesh(geo, typeof mat === 'string' ? cor(mat) : mat); o.position.set(x, y, z); o.rotation.y = giro; o.castShadow = o.receiveShadow = true; soltas.add(o); return o; };
  const caixa = (ds, h, dw, mat, s, w, sobre = 0) => por(new THREE.BoxGeometry(dw, h, ds), mat, s, w, chao(...reto(s, w)) + sobre + h / 2);
  const corta = (a, b, passo, quinas) => { const l = [a, b, ...quinas.flatMap(q => [q - .03, q + .03])]; for (let v = a + passo; v < b - .01; v += passo) if (quinas.every(q => Math.abs(q - v) > .3)) l.push(v); return l.sort((p, q) => p - q); };
  // uma folha de chão em metros de rua: s ao longo e w de través, em volta de eixo(s)
  const folha = (nome, { s0, s1, w }, eixo, tela, ls, lw) => {
    const mapa = new THREE.CanvasTexture(tela); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso; const pos = [], uv = [], tom = [], normal = [], idx = [], n = lw.length;
    for (const s of ls) for (const q of lw) { const [x, z] = emBarao(s, eixo(s) + q); pos.push(x, chao(x, z), z); uv.push((s - s0) / (s1 - s0), 1 - (q + w) / (2 * w)); normal.push(0, 1, 0); tom.push(1, 1, 1, cobre(x, z)); }
    for (let i = 0; i < ls.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); for (const [k, l, t] of [['position', pos, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', tom, 4]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(l, t)); geo.setIndex(idx);
    const o = new THREE.Mesh(geo, pisoDePerto(mapa, s1 - s0, 2 * w)); o.receiveShadow = true; o.renderOrder = 1.1; o.name = nome; onde.add(o); return [o, mapa];
  };
  const e = celular ? 8 : 14, desenho = ({ s0, s1, w }) => { const tela = document.createElement('canvas'); tela.width = Math.round((s1 - s0) * e); tela.height = Math.round(2 * w * e); const g = tela.getContext('2d'); g.setTransform(e, 0, 0, e, -s0 * e, w * e); return [tela, g]; };
  const r = sorteio(163), ret = (g, a, b, c, d, q) => { g.fillStyle = q; g.fillRect(a, c, b - a, d - c); };
  const sujar = (g, [a, b, c, d]) => { for (let i = 0; i < (b - a) * (d - c) * .9; i++) { g.fillStyle = r() < .5 ? 'rgba(80,74,64,.1)' : 'rgba(235,228,212,.12)'; g.beginPath(); g.arc(a + r() * (b - a), c + r() * (d - c), .15 + r() * .35, 0, 7); g.fill(); } };
  const gastar = (g, [a, b, c, d], n) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < .6 ? `rgba(48,44,40,${(.05 + r() * .1).toFixed(3)})` : `rgba(214,204,186,${(.05 + r() * .08).toFixed(3)})`; g.beginPath(); g.ellipse(a + r() * (b - a), c + r() * (d - c), .3 + r() * 1.5, .2 + r() * .6, 0, 0, 7); g.fill(); } };

  // ---------- o chão da rua ----------
  const { s0, s1, w: W } = FOLHA_G, [tela, g] = desenho(FOLHA_G), M = MEIA_G;
  ret(g, s0, s1, -W, W, '#94a06c'); for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(110,134,70,.35)', 'rgba(160,150,104,.3)', 'rgba(126,146,80,.35)'][i % 3]; g.beginPath(); g.ellipse(s0 + r() * (s1 - s0), (r() * 2 - 1) * W, .6 + r() * 2.4, .5 + r() * 1.4, r() * 3, 0, 7); g.fill(); }
  const CALCADAS = [[s0, s1, -LADO - .9, LADO + .9], [TRAVESSA[0] - 8, TRAVESSA[1] + 1.6, -W, 0], [FLORESTA[0] - 1, FLORESTA[1] + 1, 0, W]];
  for (const [a, b, c, d] of CALCADAS) ret(g, a, b, c, d, '#b8b2a6'); for (const c of CALCADAS) sujar(g, c);
  for (const [f, q] of [[.1, '#77736d'], [-.25, '#8f8b84']]) { ret(g, TRAVESSA[0] - f, TRAVESSA[1] + f, -W, 0, q); ret(g, FLORESTA[0] - f, FLORESTA[1] + f, 0, W, f > 0 ? q : '#8b8377'); ret(g, s0, s1, -M - f, M + f, q); }
  gastar(g, [s0, s1, -M, M], 420); gastar(g, [...TRAVESSA, -W, -M], 40);
  for (let i = 0; i < 1300; i++) { const v = 104 + Math.floor(r() * 70); g.fillStyle = `rgba(${v},${v - 6},${v - 16},.6)`; g.beginPath(); g.ellipse(FLORESTA[0] + .3 + r() * 4.6, M + .3 + r() * (W - M), .16 + r() * .22, .12 + r() * .14, r() * 3, 0, 7); g.fill(); } // as pedras brutas da R. Floresta
  const branca = 'rgba(236,234,226,.85)', faixa = s => { for (let w = -M + .4; w < M - .3; w += .95) ret(g, s, s + 2.3, w, w + .5, branca); }; // as faixas de pedestres
  faixa(TRAVESSA[1] + 1); faixa(FLORESTA[1] + 1.2); for (let s = TRAVESSA[0] + .4; s < TRAVESSA[1] - .3; s += .95) ret(g, s, s + .5, -M - 3.4, -M - 1.1, branca);
  for (let s = 14; s < 74; s += 2.6) ret(g, s, s + 1.3, -M + 1.95, -M + 2.07, 'rgba(236,234,226,.6)'); // a linha das vagas, do lado de lá
  yield;
  const [chaoG, mapaG] = folha('gioia', FOLHA_G, eixoG, tela, corta(s0, s1, 2, [...TRAVESSA, ...FLORESTA]), corta(-W, W, 2.4, [-M, M])); yield;
  // ---------- o calçadão: tudo num nível só, com a faixa do meio de bloquete entre duas guias rentes ----------
  const [telaM, h] = desenho(FOLHA_M), Q = FOLHA_M; ret(h, Q.s0, Q.s1, -Q.w, Q.w, '#94a06c'); ret(h, Q.s0, Q.s1, -4.9, 4.9, '#b8b2a6'); sujar(h, [Q.s0, Q.s1, -4.9, 4.9]); ret(h, Q.s0, Q.s1, -2.6, 2.6, '#dcd7ca'); ret(h, Q.s0, Q.s1, -2.4, 2.4, '#9c968c'); gastar(h, [Q.s0, Q.s1, -2.4, 2.4], 160);
  const [chaoM] = folha('calcadao', FOLHA_M, eixoM, telaM, corta(Q.s0, Q.s1, 2.4, []), corta(-Q.w, Q.w, 2.4, [])); yield;
  { // as guias, contínuas: um filete só de cada lado, com a pintura caiada ou amarela
    const guia = (a, b, w, q, onde_ = (s, k) => naGioia(s, w + k)) => { const n = Math.max(1, Math.ceil((b - a) / 1.2)), pos = [], y = s => fino(...onde_(s, 0)) + .175, p = (s, k, d) => { const [x, z] = onde_(s, k * .1); return [x, y(s) - d, z]; };
      for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n; for (const f of [[p(u, -1, 0), p(v, -1, 0), p(v, 1, 0), p(u, 1, 0)], [p(u, 1, 0), p(v, 1, 0), p(v, 1, .28), p(u, 1, .28)], [p(v, -1, 0), p(u, -1, 0), p(u, -1, .28), p(v, -1, .28)]]) pos.push(...f[0], ...f[1], ...f[2], ...f[0], ...f[2], ...f[3]); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: q, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); o.receiveShadow = true; onde.add(o); };
    const E = -M - .06, D = M + .06, cal = '#e6e3da', am = '#d9a83c';
    guia(72, 81, D, am); guia(FLORESTA[1] + 3, 72, D, cal); guia(FLORESTA[1], FLORESTA[1] + 3, D, am); guia(60, 81, E, am); guia(14, 60, E, cal); guia(TRAVESSA[1], 14, E, am); guia(-36, TRAVESSA[0], E, am);
    for (const s of [TRAVESSA[1] + .04, TRAVESSA[0] - .04]) guia(-14, -M - .1, 0, cal, (w, k) => naGioia(s + k, w)); // as da R. Cônego, até a esquina
  }
  yield;

  // ---------- as casas ----------
  const px = celular ? 32 : 48, linha = (a, b, casas) => ({ a, b, casas, rua: chao, recuo: 0, de: 0, ate: Math.hypot(b[0] - a[0], b[1] - a[1]), semVista: true, px });
  const quadras = [linha(reto(DIR[0].s0, LADO), reto(DIR[DIR.length - 1].s1, LADO), DIR), linha(reto(ESQ[0].s1, -LADO), reto(ESQ[ESQ.length - 1].s0, -LADO), ESQ)];
  const casas = yield* casario(fino, false, quadras), sombrear = o => { o.traverse(x => { if (x.isMesh) { x.receiveShadow = true; x.castShadow = !x.userData.soRecebe; } }); onde.add(o); return o; }; yield;
  const solidos = [sombrear(fundir(casas.lisos))]; yield; solidos.push(sombrear(fundir(casas.pintados))); yield; sombrear(juntarFachadas(casas.relevos)); yield;

  // ---------- telhados de uma água só, virados para a rua, muros, jardins e placas ----------
  const altoDe = (l, c) => Math.min(...[c.s0, (c.s0 + c.s1) / 2, c.s1].map(s => chao(...reto(s, l * LADO)))); // o piso da casa, como em casario.js
  const prisma = (perfil, w0, w1, mat) => { // perfil: [s, y] do mundo, de lado a lado; w0..w1: a profundidade
    const pos = [], P = (i, w) => { const [s, y] = perfil[i % perfil.length], [x, z] = reto(s, w); return [x, y, z]; }, n = perfil.length;
    for (let i = 1; i < n - 1; i++) { pos.push(...P(0, w0), ...P(i, w0), ...P(i + 1, w0)); pos.push(...P(0, w1), ...P(i + 1, w1), ...P(i, w1)); }
    for (let i = 0; i < n; i++) pos.push(...P(i, w0), ...P(i, w1), ...P(i + 1, w1), ...P(i, w0), ...P(i + 1, w1), ...P(i + 1, w0));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); geo.computeVertexNormals();
    const m = typeof mat === 'string' ? cor(mat) : mat; m.side = THREE.DoubleSide; const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; soltas.add(o); return o;
  };
  const agua = (l, a, b, ya, yb, base, recuo, fundo, parede, tabua, telha = '#b8603c') => { // o oitão torto (de a com ya até b com yb), a tábua pintada e as telhas
    const w0 = l * (LADO + recuo), w1 = l * (LADO + recuo + fundo), f = l * (LADO + recuo - .45), s = (yb - ya) / (b - a), v = q => ya + s * (q - a), A = a - .25, B = b + .25;
    prisma([[a, base], [b, base], [b, yb], [a, ya]], w0, w1, parede); prisma([[A, v(A) + .02], [B, v(B) + .02], [B, v(B) + .24], [A, v(A) + .24]], f, w1, tabua); prisma([[A, v(A) + .24], [B, v(B) + .24], [B, v(B) + .34], [A, v(A) + .34]], f - l * .08, w1, telha);
    for (let q = A + .2; q < B; q += .42) { const o = por(new THREE.CylinderGeometry(.09, .11, .5, 6, 1), telha === '#b8603c' ? '#a9543a' : telha, q, f + l * .1, v(q) + .36); o.rotation.set(Math.PI / 2, 0, giro, 'YXZ'); o.rotation.set(0, giro, Math.PI / 2, 'YXZ'); }
  };
  const casaEm = (l, m) => (l > 0 ? DIR : ESQ).find(c => m > c.s0 && m < c.s1), meioDe = c => (c.s0 + c.s1) / 2;
  { // a Vovó e a vizinha amarela: duas meias-águas que descem uma para a outra, com o telhadinho em cima de cada porta
    const a = casaEm(1, lugar(63)), b = casaEm(1, lugar(68)); for (const [c, y0, y1, parede] of [[a, 5, 3.6, '#f8f7f2'], [b, 3.6, 4.6, '#f4c94e']]) { const y = altoDe(1, c); agua(1, c.s0, c.s1, y + y0, y + y1, y + 3, 0, 8.8, parede, '#2f74d8'); const s = meioDe(c); const t = caixa(2.7, .1, .95, '#b8603c', s, LADO - .4, 3.02); t.rotation.z = .3; caixa(2.7, .16, .06, '#2f74d8', s, LADO - .84, 2.8); }
  }
  { const c = casaEm(-1, lugar(21)), y = altoDe(-1, c); agua(-1, c.s0, c.s1, y + 5.1, y + 3.5, y + 3.2, 0, 9.8, '#f6de72', '#d8b98a', '#a9563c'); prisma([[c.s0, y + 3.1], [c.s1, y + 3.1], [c.s1, y + 3.25], [c.s0, y + 3.25]], -LADO + .05, -LADO - .1, '#9a2f3c'); caixa(.3, 5.6, 9.8, '#f1efe9', c.s0 - .15, -LADO - 4.9); } // a amarela e vinho, encostada no muro
  { // o canto com o terraço coberto, em cima do muro branco e vermelho
    const c = ESQ[0], s = meioDe(c), L = c.s1 - c.s0; for (const l of [-1, 1]) for (const w of [.4, 5]) caixa(.28, 1.75, .28, '#d8c8b4', s + l * (L / 2 - .2), -LADO - w, 5); prisma([[c.s0 - .2, altoDe(-1, c) + 6.7], [c.s1 + .2, altoDe(-1, c) + 6.7], [c.s1 + .2, altoDe(-1, c) + 6.95], [c.s0 - .2, altoDe(-1, c) + 6.95]], -LADO + .5, -LADO - 7, '#b5623f'); caixa(L, 1.6, .2, '#a8745c', s, -LADO - 5.4, 5);
  }
  const grade = (l, a, b, w, h2, q, passo = .15) => { const n = Math.max(2, Math.round((b - a) / passo)), wf = l * (LADO + w); for (let i = 0; i <= n; i++) caixa(.03, h2, .03, q, a + (b - a) * i / n, wf, .05); for (const y of [.12, h2 * .55, h2 - .02]) caixa(b - a, .045, .045, q, (a + b) / 2, wf, y); };
  { // o portão azul-claro, entre a amarela e a vermelha
    const c = casaEm(-1, lugar(63.2)), s = meioDe(c), L = c.s1 - c.s0; caixa(L, 3.2, 6, '#b8464f', s, -LADO - 3.05); caixa(L - .25, 2.45, .1, '#4aa6e4', s, -LADO - .02); caixa(.1, 2.5, .14, '#e2c48e', s, -LADO); caixa(L, .22, .16, '#e8cf9c', s, -LADO + .02, 2.55); caixa(L + .1, .12, 6.1, '#a9563c', s, -LADO - 3.05, 3.2); for (let i = 0; i < 9; i++) caixa(.025, 2.35, .03, '#3587c4', s - L / 2 + .25 + i * (L - .5) / 8, -LADO + .05, .05);
  }
  { const c = casaEm(-1, lugar(30.5)); grade(-1, c.s0 + .05, c.s1 - .05, .2, 2, '#e9e7de'); caixa(c.s1 - c.s0, 2.9, .2, '#e6c0b0', meioDe(c), -LADO - 9); const d = casaEm(-1, lugar(36.1)); grade(-1, d.s0, d.s1, .1, 1.9, '#e9e7de'); caixa(d.s1 - d.s0, 3, .2, '#f1e6d0', meioDe(d), -LADO - 8); }
  { const c = casaEm(-1, lugar(24)), s = meioDe(c), L = c.s1 - c.s0; caixa(L, 2.35, .08, '#efb23a', s, -LADO - .1); grade(-1, c.s0 + .05, c.s1 - .05, .02, 2.3, '#d8962a', .12); caixa(L, .3, .3, '#f0c04a', s, -LADO - .1, 2.35); caixa(L, 3.4, .2, '#f6f3ea', s, -LADO - 7); }
  { // o muro branco e comprido, encardido embaixo, com a grade cor de ocre do terraço
    const c = casaEm(-1, lugar(15)); for (let a = c.s0; a < c.s1 - .05; a += 1.6) { const l = Math.min(1.6, c.s1 - a); caixa(l, 3.7, .3, '#efede7', a + l / 2, -LADO - .15, -.2); caixa(l, 1, .04, '#cbc6bb', a + l / 2, -LADO + .02, -.1); caixa(l, .12, .4, '#d8d3c8', a + l / 2, -LADO - .15, 3.5); caixa(.05, .95, .05, '#cf9a48', a + .05, -LADO - .2, 3.6); for (const y of [.25, .5, .75, .95]) caixa(l, .04, .04, '#cf9a48', a + l / 2, -LADO - .2, 3.6 + y); }
    caixa(3.4, 2.6, 3.4, '#4c4b4d', c.s0 + 2.8, -LADO - 5, 2.8); caixa(.45, .45, .06, '#e0a04a', c.s1 - 1.6, -LADO + .03, 1.55);
  }
  const murinho = (a, b, h2, corpo, capa) => { for (let k = a; k < b - .05; k += 1.2) { const l = Math.min(1.2, b - k); caixa(l, h2 + .5, .25, corpo, k + l / 2, LADO + .13, -.5); caixa(l + .01, .1, .38, capa, k + l / 2, LADO + .13, h2); } };
  { // a casinha branca de tábuas, atrás do murinho
    const c = casaEm(1, lugar(13)), y = altoDe(1, c), a = c.s0 + .1, b = a + 4.1; murinho(c.s0, c.s1, 1.6, '#f2efe6', '#b5614c'); caixa(b - a, 3.3, 8, '#fbfaf4', (a + b) / 2, LADO + 6.4, .1); agua(1, a, b, y + 5.3, y + 3.8, y + 3.3, 2.4, 8, '#fbfaf4', '#e9e2d0'); for (let k = 0; k < 9; k++) caixa(b - a, .025, .03, '#d9d5c8', (a + b) / 2, LADO + 2.38, .7 + k * .32);
    caixa(1.5, 1.6, .08, '#f1dfb0', a + 2, LADO + 2.36, 1.35); caixa(1.25, 1.36, .1, '#f7f7f4', a + 2, LADO + 2.34, 1.47); for (let k = 0; k < 8; k++) caixa(1.2, .02, .03, '#c9c9c4', a + 2, LADO + 2.28, 1.6 + k * .15);
    caixa(c.s1 - b, .14, 5, '#d5cfc2', (b + c.s1) / 2, LADO + 4.6, 2.9); for (const w of [2.4, 6.6]) caixa(.12, 2.9, .12, '#8f7a68', c.s1 - .3, LADO + w); caixa(c.s1 - b, 3, .2, '#efc3ac', (b + c.s1) / 2, LADO + 8);
  }
  { // a casa rosa da varanda: o muro com balaústres, a escadinha, a varanda à esquerda e o oitão com a janela azul
    const c = casaEm(1, lugar(20)), y = altoDe(1, c), a = c.s0, b = c.s1, esc = lugar(19.8), rosa = '#f6d9c2', salmao = '#d98468';
    for (const [p, q] of [[a, esc - .55], [esc + .55, b - 1.3]]) { murinho(p, q, 1.5, '#c09c88', '#f3e8d8'); const n = Math.round((q - p) / .28); for (let i = 1; i < n; i++) por(new THREE.CylinderGeometry(.05, .08, .5, 6), '#f6efe2', p + (q - p) * i / n, LADO + .13, chao(...reto(p + (q - p) * i / n, LADO)) + 1.86); for (let k = p; k < q - .05; k += 1.2) { const l = Math.min(1.2, q - k); caixa(l + .01, .1, .3, salmao, k + l / 2, LADO + .13, 2.1); } for (const k of [p + .15, q - .15]) caixa(.3, .75, .3, '#f3e8d8', k, LADO + .13, 1.5); }
    for (let i = 0; i < 8; i++) caixa(1, .19 * (i + 1), .36, i % 2 ? '#cdb59a' : '#dcc6ac', esc, LADO + .2 + i * .34); caixa(b - a - 1.3, 1.45, 11, '#c9b8a4', (a + b - 1.3) / 2, LADO + 8.4); // o jardim alto
    const m = esc + 1, W2 = b - 1.35; prisma([[m, y + 1.4], [W2, y + 1.4], [W2, y + 4.3], [(m + W2) / 2 - .6, y + 5.4], [m, y + 4.7]], LADO + 4.2, LADO + 12, rosa); agua(1, (m + W2) / 2 - .6, W2, y + 5.45, y + 4.35, y + 4.3, 4.2, 8, rosa, '#3f8fdc'); prisma([[m - .3, y + 4.75], [(m + W2) / 2 - .6, y + 5.45], [(m + W2) / 2 - .6, y + 5.65], [m - .3, y + 4.95]], LADO + 3.7, LADO + 12, '#a9543a');
    const jy = y + 2.5; for (const [ds, h2, dw, q] of [[1.5, 1.25, .06, '#d9a08a'], [1.28, 1.02, .1, '#2f74d0']]) por(new THREE.BoxGeometry(dw, h2, ds), q, (m + W2) / 2 + .3, LADO + 4.17, jy + .5);
    prisma([[a + .5, y + 1.4], [m, y + 1.4], [m, y + 4], [a + .5, y + 4]], LADO + 6.6, LADO + 12, '#f4cf6a'); prisma([[a + .3, y + 3.95], [m, y + 3.95], [m, y + 4.2], [a + .3, y + 4.2]], LADO + 3.8, LADO + 12.2, salmao); for (const s of [a + .55, m - .15]) por(new THREE.BoxGeometry(.28, 2.6, .28), rosa, s, LADO + 4.1, y + 2.7); por(new THREE.BoxGeometry(.08, 2.1, .85), '#3a2f2a', esc + .4, LADO + 6.56, y + 2.5); por(new THREE.BoxGeometry(.08, 1, .8), '#4d6a72', a + 1.4, LADO + 6.56, y + 3);
    for (let i = 0; i < 9; i++) caixa(.12, 1.85, .05, '#9a5a36', b - 1.25 + i * .15, LADO + .02, .08); for (const h2 of [.4, 1.5]) caixa(1.4, .1, .08, '#7f4628', b - .62, LADO - .02, h2); // o portão de ripas
  }
  yield;
  const quadro = (l, s, y, w, h2, desenhar, fora = .24) => { const c = document.createElement('canvas'), q = 90; c.width = Math.round(w * q); c.height = Math.round(h2 * q); const k = c.getContext('2d'); k.scale(q, q); desenhar(k, w, h2); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; const [x, z] = reto(s, l * (LADO - fora)), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h2), new THREE.MeshLambertMaterial({ map: m, alphaTest: .4 })); o.position.set(x, chao(x, z) + y, z); o.rotation.y = giro + (l > 0 ? -1 : 1) * Math.PI / 2; o.receiveShadow = true; pinturas.add(o); return o; };
  const placa = (l, s, y, w, h2, texto, fundo, tinta, fonte = '700 {}px Georgia, serif') => quadro(l, s, y, w, h2, (k, W2, H) => { if (fundo) { k.fillStyle = fundo; k.fillRect(0, 0, W2, H); k.strokeStyle = tinta; k.lineWidth = .03; k.strokeRect(.04, .04, W2 - .08, H - .08); } const t = [texto].flat(); k.fillStyle = tinta; k.textAlign = 'center'; k.textBaseline = 'middle'; t.forEach((q, i) => { k.font = fonte.replace('{}', H / t.length * .62); k.fillText(q, W2 / 2, H * (i + .54) / t.length, W2 - .2); }); });
  const cursiva = 'italic 700 {}px "Segoe Script", "Brush Script MT", cursive';
  placa(1, meioDe(casaEm(1, lugar(63))), 2.72, 2.5, .34, 'Artesanato da Vovó', '#8a4f30', '#f6ecd4', cursiva); placa(1, lugar(32.6), 1.75, .9, .42, 'IRIS', null, '#f6f4ee', '700 {}px Arial, sans-serif'); placa(1, lugar(58), 4.1, 2.2, .7, ['ÓTICA', 'exame de vista'], '#4a4f58', '#f3f3f1', '700 {}px Arial, sans-serif');
  placa(-1, lugar(41.3), 3.18, 1.4, .5, ['KRIS', 'DESPACHANTE'], '#3a2c22', '#f3cf5a'); placa(-1, lugar(38.4), 3.18, 1.4, .46, 'CORRETORA', '#2f4f8c', '#f2f4f8'); placa(-1, lugar(41.3), 4.0, 1.5, .5, 'escritório', '#8f8a80', '#f6f2e6', cursiva);
  for (const s of [lugar(41.1), lugar(43.4)]) quadro(1, s, 1.85, 1.05, 1.15, (k, W2, H) => { k.fillStyle = '#5fb0e0'; k.fillRect(0, 0, W2, H); k.fillStyle = '#fbfbf6'; k.fillRect(0, .28, W2, .45); k.fillStyle = '#d8343a'; k.beginPath(); k.moveTo(.2, .55); k.lineTo(W2 / 2, .25); k.lineTo(W2 - .2, .55); k.fill(); k.fillRect(.3, .55, W2 - .6, .2); k.fillStyle = '#20406a'; k.font = '700 .15px Arial'; k.textAlign = 'center'; k.fillText('BANHO E TOSA', W2 / 2, .98, W2 - .1); }, .12); // os cartazes do pet shop
  // as lanternas das fachadas
  const luz = brilho(new THREE.MeshLambertMaterial({ color: '#f1e6c4', emissive: '#ffe2ae' }), .05, 1);
  for (const [l, s] of LUZES) { const w = l * (LADO - .3); caixa(.2, .34, .2, luz, s, w, 2.92); caixa(.28, .06, .28, '#26282a', s, w, 3.26); caixa(.24, .05, .24, '#26282a', s, w, 2.87); caixa(.04, .04, .3, '#26282a', s, l * (LADO - .15), 3.35); }
  yield;
  fundir(soltas); onde.add(soltas); solidos.push(soltas); onde.add(pinturas); yield;
  g.setTransform(1, 0, 0, 1, 0, 0); { const a = R[0] - INCLINA * U[0], b = R[1] - INCLINA * U[1]; g.setTransform(U[0] * e, a * e, U[1] * e, b * e, (-(O[0] * U[0] + O[1] * U[1]) - s0) * e, (-(O[0] * a + O[1] * b) - (GIOIA - INCLINA * 78) + W) * e); } // de x, z do mundo para a folha
  assentar(g, casas.plantas.map(p => ({ p: planta(p.x, p.z, p.fz, -p.fx, p.L + .1, p.D), vai: 1, f: .5 }))); mapaG.needsUpdate = true;
  const miudos = []; casas.relevos.children.forEach(o => o.traverse(x => { if (!x.isMesh) return; x.updateWorldMatrix(true, false); const b = x.boundingSphere || (x.geometry.computeBoundingSphere(), x.geometry.boundingSphere); miudos.push({ o: x, meio: b.center.clone().applyMatrix4(x.matrixWorld), ate: b.radius + (x.userData.afastar ? 45 : 130) }); }));
  for (const o of pinturas.children) miudos.push({ o, meio: o.position, ate: 60 });
  const longe = camera => { for (const m of miudos) { const perto = camera.position.distanceTo(m.meio) < m.ate; if (m.o.userData.afastar) m.o.userData.afastar(!perto); else m.o.visible = perto; } };
  return { longe, alvos: [chaoG, chaoM, soltas], solidos, obstaculos: [], plantas: casas.plantas };
}
