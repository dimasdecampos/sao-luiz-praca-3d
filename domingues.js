// A R. Cel. Domingues de Castro, do fim da R. Barão do Paraitinga até os quatro cantos da Padaria São Luiz: reta e plana. As casas seguem a ordem, a cor e o lugar do
// Street View (ago. 2026), com as divisas medidas em 13 pontos da rua. Usa os metros da R. Barão (barao.js): t cresce para os quatro cantos; s, para o lado do sul.
import * as THREE from 'three';
import { casario } from './casario.js';
import { terrea, sobrado } from './carvalho.js';
import { pisoDePerto } from './praca.js';
import { aguas, materialDeTelha, vistasDoAlto } from './telhados.js';
import { fundir } from './leve.js';
import { juntarFachadas } from './relevo.js';
import { brilho } from './noite.js';
import { assentar, planta, sorteio } from './tempo.js';
import { emBarao, O, U, R, CRUZA, MEIA_C, GIOIA, MEIA_G, FOLHA_D, SUL, NORTE, eixoM } from './barao.js';

const vao = larg => ({ larg });
const VERDE = '#93bd4e', LARANJA = '#f0803a';
// ---------- o lado de lá (sul), de quem olha as fachadas de frente: dos quatro cantos para o rio ----------
const DE_SUL = [
  terrea(7.9, '#f8f5ee', '#1f4596', '#c98f1e', 'JJJ', { H: 6.3, arco: true, barra: 1.75, peitoril: 2.4, vaoAlto: 4.7, madeira: '#fbfaf6', realce: '#e6a92e', cunhal: '#f8f5ee', faixas: ['#1f3f8c', '#1f3f8c', '#e6a92e'], beiral: '#1f3f8c', lateral: 'JJJJ', gasto: .4, corpo: 13, telha: { tipo: 'clara', esq: true } }),
  terrea(10.9, '#ebe0cd', '#6b2030', '#5f2233', 'AUUU', { H: 6, barra: 1.8, peitoril: 2.3, vaoAlto: 4.6, portas: '#6b2030', folha: '#6b2030', filete: '#7d2c3c', ripas: '#531723', cunhal: '#6b2030', faixas: ['#6b2030', '#6b2030', '#7a2636'], beiral: '#5f1c2a', corpo: 14, telha: { tipo: 'clara' } }),
  terrea(5.2, '#f8d767', '#e8622f', '#85837f', 'UA', { H: 4.3, portas: '#e8622f', folha: '#c9402a', ripas: '#a83020', listras: '#c94f22', cunhal: '#f8d767', faixas: ['#e05a2c', '#f8d767', '#eac550'], beiral: '#e05a2c', corpo: 12, telha: { tipo: 'laranja' } }),
  terrea(5.4, '#e5dfd6', '#1f5a3f', '#96353f', 'OJP', { H: 4.3, madeira: '#f7f5ef', portas: '#2a3a34', cunhal: '#e5dfd6', faixas: ['#1f4a38', '#96353f', '#e5dfd6'], beiral: '#1f4a38', toldos: [[0, 0, '#1f7d50'], [1, 1, '#1f7d50']], corpo: 12, telha: { tipo: 'velha' } }),
  terrea(4.3, '#f3e8d2', '#a87432', '#b98576', 'UA', { H: 4.2, portas: '#d9a441', folha: '#d9a441', filete: '#c48c2e', tijolinhos: '#96604f', cunhal: '#f3e8d2', faixas: ['#7a4a2c', '#f3e8d2', '#dccfb4'], beiral: '#6b3f26', corpo: 12, telha: { tipo: 'velha' } }),
  sobrado(9.3, '#f7f7f8', '#3a72b0', '#2f68a8', 'AAA', 'AAA', { alto: .94, portas: '#e0a040', filete: '#f7f3e8', sacada: '#c98f2e', estandartes: '#2a3a86', cunhal: '#3a72b0', faixas: ['#1f4a86', '#f3f1ea', '#d9a441'], beiral: '#d9a441', gasto: .5, corpo: 16, telha: { tipo: 'clara', junto: 'C' } }),
  sobrado(9.9, '#f7f7f8', '#3a72b0', '#2f68a8', 'AAAA', 'AAAA', { alto: .94, portas: '#e0a040', filete: '#c98f2e', sacada: '#c98f2e', cunhal: '#3a72b0', faixas: ['#1f4a86', '#f3f1ea', '#d9a441'], beiral: '#d9a441', gasto: .5, corpo: 16, telha: { tipo: 'clara', junto: 'C' } }),
  sobrado(11.1, '#efc0a8', '#e2a68c', '#dba086', 'PPAPP', 'PPPPP', { alto: .96, tri: true, portas: '#a9cbc4', filete: '#c8ded8', sacada: '#d3d3cb', cunhal: '#e6ab92', faixas: ['#e6ab92', '#f3cdb8', '#e2a68c'], frontao: { h: .7, topo: 'pilares', capa: '#dc9c84' }, corpo: 16, empena: '#f1ebe2', telha: { tipo: 'velha' } }),
  terrea(6.1, '#25b5b5', '#189a9e', '#1aa0a2', 'OO', { H: 4.4, cunhal: '#25b5b5', faixas: ['#1fa8a8', '#25b5b5', '#1fa8a8'], frontao: { h: .5, topo: 'telhas0', capa: '#1fa8a8' }, corpo: 12, telha: { tipo: 'velha' } }),
  terrea(8.5, '#c9b6b4', '#5a4a4c', '#4a4244', 'POOO', { H: 4, portas: '#d8cdc9', cunhal: '#c9b6b4', faixas: ['#8a5a4a', '#c9b6b4', '#b8a4a2'], beiral: '#8a5a4a', corpo: 13, telha: { tipo: 'laranja', junto: 'E' } }),
  terrea(3.2, '#f1e2d0', '#f7f2ea', '#e0966c', 'P', { H: 4, portas: '#f0b394', cunhal: '#f1e2d0', faixas: ['#d98a5c', '#f1e2d0', '#e6d4be'], beiral: '#d98a5c', corpo: 13, telha: { tipo: 'laranja', junto: 'E' } }),
  terrea(3.1, '#efe6d2', '#4a3328', '#8a8a8c', 'O', { H: 3.9, cunhal: '#efe6d2', faixas: ['#5a3a2a', '#efe6d2', '#ddd2ba'], beiral: '#5a3a2a', corpo: 12, telha: { tipo: 'laranja' } }),
  terrea(3.5, '#efe6cf', '#7a5232', '#9aa0a8', 'UA', { H: 3.9, gasto: 1.8, folha: '#9a6a40', portas: '#9a6a40', filete: '#845630', cunhal: '#efe6cf', faixas: ['#6b4630', '#efe6cf', '#d8cdb2'], corpo: 12, telha: { tipo: 'velha' } }),
  sobrado(4.2, '#f3ead8', '#6fae84', '#a83a40', 'POO', '.VV', { alto: .82, portas: '#8a6a4a', folha: '#7dbd90', cunhal: '#8cc0a0', faixas: ['#4f9068', '#f3ead8', '#e4dac6'], beiral: '#4f9068', toldos: [[1, 2, '#c8453a', 'PADARIA TEM PÃO', '#ffffff', '#d8574a']], corpo: 13, empena: '#f6f3ec', telha: { tipo: 'escura' } }),
  terrea(4.4, '#a9e0c6', '#7cc4a4', '#8fcfb0', 'OO', { H: 3.9, cunhal: '#a9e0c6', faixas: ['#8fd0b2', '#a9e0c6', '#8fd0b2'], frontao: { h: .9, topo: 'pilares0', capa: '#8fd0b2' }, toldos: [[0, 1, '#2450a8']], corpo: 12, telha: { tipo: 'velha' } }),
  terrea(4.9, '#efab8c', '#f3e6d4', '#e59a7a', '..', { H: 3.6, cunhal: '#f3e6d4', faixas: ['#8a6a50', '#efab8c', '#e59a7a'], corpo: 12, telha: { tipo: 'palha' } }),
  terrea(3.9, '#efb760', '#e2a448', '#dc9c40', '..', { H: 3.7, cunhal: '#f6e4c0', faixas: ['#f3e6d0', '#efb760', '#dca048'], beiral: '#f3e6d0', corpo: 12, telha: { tipo: 'palha' } }),
  terrea(4.9, '#b8323c', '#2f6fd8', '#a82a34', 'PJJ', { H: 4.3, arco: true, portas: '#e8e6e0', madeira: '#fbfaf6', cunhal: '#2f6fd8', faixas: ['#f3f1ea', '#2f6fd8', '#b8323c'], beiral: '#f3f1ea', corpo: 12, telha: { tipo: 'laranja' } }),
  terrea(4.1, '#f6f7fa', '#2456b0', '#ecedf2', 'VP', { H: 4.5, folha: '#2456b0', portas: '#2f63c0', ripas: '#1b4690', cunhal: '#2456b0', faixas: ['#2456b0', '#f6f7fa', '#e4e6ee'], corpo: 12, telha: { tipo: 'velha' } }),
  terrea(3.9, '#fbfbf9', '#2f8f45', '#8d8c88', 'AA', { H: 5, barra: 1.35, vaoAlto: 3.7, portas: '#d8352e', listras: '#f4f1e8', cunhal: '#fbfbf9', faixas: ['#2f8f45', '#d8352e', '#c02c26'], beiral: '#d8352e', corpo: 12, telha: { tipo: 'palha' } }),
  // a casa de 1941, a toda colorida do fim da R. Barão: azul, rosa no meio e azul de novo, quatro pilastras roxas; os enfeites amarelos vêm mais abaixo
  terrea(3.7, '#3f9fc6', '#f2bf35', '#cf5a9f', 'JJ', { ...CASA_1941(), arco: true }),
  terrea(2.4, '#d565a6', '#f2bf35', '#d565a6', 'P', { ...CASA_1941(), barra: 4.2, portas: '#fbfaf6', filete: '#e2ddea' }),
  terrea(2.7, '#3f9fc6', '#f2bf35', '#cf5a9f', 'JJ', { ...CASA_1941(), arco: true }),
  terrea(5.4, '#fafafb', '#23489c', '#c3913f', 'JJP', { H: 4.7, portas: '#23489c', listras: '#e9edf6', madeira: '#fbfbfb', barra: 1.35, cunhal: '#d9a23f', faixas: ['#23489c', '#d9a23f', '#fafafb'], beiral: '#23489c', corpo: 11, telha: { tipo: 'palha' } }),
  terrea(4, '#f5e6c6', '#7a2a2c', '#c9705f', 'PV', { portas: '#7a2a2c', folha: '#5a3024', H: 3.9, cunhal: '#b9594f', faixas: ['#7a2a2c', '#f5e6c6', '#e6d4b0'], corpo: 11, telha: { tipo: 'palha' } }),
  terrea(3.6, '#f5e4c4', '#8a3036', '#d3796a', 'PV', { portas: '#f1eee6', listras: '#b9b2a6', folha: '#f1eee6', H: 3.9, cunhal: '#f5e4c4', faixas: ['#d8c49c', '#f5e4c4', '#e6d4b0'], corpo: 11, telha: { tipo: 'palha' } }),
  terrea(7, '#efb5a2', '#3f8a4a', '#d99a86', 'VP', { portas: '#f3f1ea', folha: '#f3f1ea', H: 3.9, cunhal: '#efb5a2', corpo: 11, telha: { tipo: 'laranja' } }),
];
function CASA_1941() { return { H: 5, tijolinhos: '#f4d3e4', barra: 1.3, madeira: '#f8f8f4', cunhal: '#7a5fc0', faixas: ['#3f9fc6', '#3f9fc6', '#f2bf35'], frontao: { h: .75, capa: '#7a5fc0', cor: '#3f9fc6' }, gasto: .3, corpo: 13, telha: { tipo: 'velha', junto: 'M' } }; }
// ---------- o lado de cá (norte): do fundo da casa amarela da esquina para os quatro cantos ----------
const DE_NORTE = [
  vao(7), // o muro amarelo com o portão da garagem
  terrea(6.1, '#f3bf55', '#f3bf55', '#c08a3c', '..', { H: 4.6, barra: 1.3, cunhal: '#f3bf55', faixas: ['#f1e4c6', '#f3bf55', '#e6b04a'], corpo: 12, telha: { tipo: 'palha' } }),
  terrea(1.9, '#4a90dc', '#3a78c4', '#a8694c', 'P', { H: 3.1, vaoAlto: 2.5, tijolinhos: '#8a5038', portas: '#26364e', cunhal: '#4a90dc', faixas: ['#4a90dc', '#4a90dc', '#3a78c4'], frontao: { h: .1, topo: 'telhas', capa: '#8a9a94' }, corpo: 7, telha: { tipo: 'laranja' } }),
  terrea(4.4, '#4a90dc', '#8a9a94', '#a8694c', '.J.', { H: 3.7, tijolinhos: '#8a5038', barra: 1.1, madeira: '#fbfcfd', cunhal: '#8a9a94', faixas: ['#8a9a94', '#4a90dc', '#4a90dc'], frontao: { h: 1.25, topo: 'telhas', capa: '#8a9a94' }, corpo: 12, telha: { tipo: 'laranja' } }), // 57
  terrea(3.9, VERDE, VERDE, '#2f7d3e', 'O', { H: 3.7, plano: true, cunhal: VERDE, faixas: [VERDE, VERDE, '#7fb838'], toldos: [[0, 0, '#1f9560', 'JORNAIS E REVISTAS', '#ffffff']], corpo: 10 }),
  sobrado(20.7, VERDE, LARANJA, '#2f7d3e', 'JJPPJ..', 'VVVVVVV', { alto: .82, gasto: .4, folha: '#f3f2ec', portas: '#f6f5f0', ripas: '#c9c8c0', madeira: '#f3f2ec', cunhal: LARANJA, faixas: [LARANJA, LARANJA, VERDE], beiral: LARANJA, cano: '#f1f0ea', toldos: [[2, 2, '#f1efe8']], lateralDireita: 'O', aoLado: { emCima: 'VV', barrado: '#3f6b4a', vaoAlto: 2.75, larguraVao: 2.5, toldos: null }, corpo: 8, telha: { tipo: 'laranja', dir: true } }), // Moça Bonita e Casa Santo Antônio
  vao(7), // o calçadão
  terrea(5.6, '#2f5f96', '#7a4a34', '#bf7a52', 'UA', { H: 4.3, barra: 1.35, tijolinhos: '#e0b08c', folha: '#5f2f26', portas: '#5f2f26', filete: '#74402f', cunhal: '#bf7a52', faixas: ['#23483c', '#8a4a30', '#2f5f96'], beiral: '#23483c', lateral: 'PVPVPV', corpo: 16, telha: { tipo: 'escura', esq: true } }), // Calçadaluzense
  sobrado(10.2, '#ccd0dc', '#e8e4da', '#ece6da', '..P.', 'VVVV', { alto: .86, barra: 3, folha: '#e4e6ea', ripas: '#aab0ba', portas: '#33302e', cunhal: '#ccd0dc', faixas: ['#6a7488', '#ccd0dc', '#bcc2d0'], corpo: 14, telha: { tipo: 'velha' } }), // Cantinho dos Amigos
  terrea(10.8, '#1fa3b8', '#f8f8f4', '#2bb0c4', 'AJAJJ', { H: 5.2, arco: true, vaoAlto: 3.75, barra: 1.3, tijolinhos: '#d8f0f2', realce: '#1f4f8c', portas: '#f8f8f4', filete: '#dfe6ea', madeira: '#fbfcfc', cunhal: '#1fa3b8', faixas: ['#f3f1ea', '#1c4f86', '#1fa3b8'], beiral: '#f3f1ea', cano: '#f3f1ea', canoDir: '#f3f1ea', corpo: 13, telha: { tipo: 'velha' } }),
  terrea(6.7, '#a5a9c4', '#f4c62e', '#9a9eba', 'OOPO', { H: 4.7, vaoAlto: 3.1, barra: .5, portas: '#2f94a4', cunhal: '#a5a9c4', faixas: ['#f4c62e', '#f4c62e', '#a5a9c4'], frontao: { h: .7, topo: 'pilares', capa: '#f4c62e' }, gasto: .4, corpo: 13, telha: { tipo: 'velha' } }), // 1938
  terrea(6, '#f2f6fb', '#2f6fb4', '#2a68a8', 'AJJ', { H: 5.9, arco: true, barra: 1.6, peitoril: 2.2, vaoAlto: 4.4, portas: '#f6f7f8', filete: '#dde3ea', madeira: '#fbfcfd', cunhal: '#2f6fb4', faixas: ['#efeae0', '#efeae0', '#2f6fb4'], beiral: '#efeae0', corpo: 13, telha: { tipo: 'clara' } }), // 14
  terrea(5.6, '#f5ecdf', '#5f3a2c', '#c08a64', 'PJJ', { H: 5.8, barra: 1.8, peitoril: 2.4, vaoAlto: 4.1, tijolinhos: '#a06e4c', portas: '#5f3a2c', madeira: '#6b4030', cunhal: '#f5ecdf', faixas: ['#4a2620', '#5a2f26', '#4a2620'], beiral: '#4a2620', corpo: 13, telha: { tipo: 'clara' } }),
  terrea(8.9, '#b05a3c', '#8a4630', '#dcc09a', 'POOP', { H: 4.1, plano: true, barra: 1.5, portas: '#7a4a30', tijolinhos: '#c4a47c', cunhal: '#b05a3c', faixas: ['#b05a3c', '#b05a3c', '#a05034'], corpo: 13 }),
  terrea(6.3, '#2a86dc', '#dfe3e6', '#2276c8', 'OO', { H: 4, cunhal: '#2a86dc', faixas: ['#dfe3e6', '#2a86dc', '#2276c8'], frontao: { h: .5, topo: 'pilares0', cor: '#2a86dc', capa: '#1f74c4' }, corpo: 12, telha: { tipo: 'laranja' } }),
  terrea(3.9, '#eaf1e6', '#1f4fae', '#e0683f', 'PP', { H: 4, portas: '#2458c0', listras: '#eef1f6', cunhal: '#eaf1e6', faixas: ['#1f4a8c', '#eaf1e6', '#dbe4d6'], beiral: '#1f4a8c', lateralDireita: 'PPVPP', aoLado: { folha: '#2458c0' }, corpo: 11.4, telha: { tipo: 'laranja', dir: true } }),
];
// ---------- do outro lado da R. Mons. Ignácio Gioia ----------
const PADARIA = [terrea(11, '#f7f1e4', '#2f8f4a', '#c23f86', 'POOP', { H: 4.8, portas: '#6fc08c', filete: '#58ab78', barra: 1.35, cunhal: '#f7f1e4', faixas: ['#7cc08c', '#7cc08c', '#f7f1e4'], beiral: '#6fb880', lateral: '.JPJAPP', arco: true, gasto: .4, corpo: 20.9, telha: { tipo: 'velha', esq: true } }), terrea(8, '#f1ece2', '#a8453c', '#a8453c', 'JPJ', { corpo: 12, telha: { tipo: 'laranja' } })];
const DEPOSITO = [terrea(7, '#2f78c8', '#f1f1ec', '#2a68b0', 'PJP', { portas: '#f1f1ec', corpo: 12, telha: { tipo: 'velha' } }), terrea(12, '#f6f3ec', '#eab044', '#b9ab94', 'PPPO', { H: 4.8, barra: 1.2, portas: '#f0c878', filete: '#f8e0ac', cunhal: '#f6f3ec', faixas: ['#eab044', '#f6f3ec', '#e6dfd0'], beiral: '#eab044', lateralDireita: 'OPPJP', corpo: 14, telha: { tipo: 'laranja', dir: true } })];

vistasDoAlto(DE_SUL, 'vvLvvCCMBBBbCeCBcLCBbbbCCCC'); vistasDoAlto(DE_NORTE.slice(0, 7), 'epp.s', 0) /* os fundos, em quintais.js; atrás do sobrado verde vinha um puxado em cima da doceria do calçadão */; vistasDoAlto(DE_NORTE.slice(7), 'epLvLL.BB', 0); vistasDoAlto(PADARIA, 'sB', 0); vistasDoAlto(DEPOSITO, 'Cv', 9);
const A_GIOIA = [GIOIA - MEIA_G - 1.6, GIOIA + MEIA_G + 1.6]; // as esquinas: 133 e 142,8
const LUZES = [[-1, 14.3], [1, 25.2], [-1, 27.2], [1, 37.4], [-1, 36], [-1, 48.1], [1, 50.4], [-1, 54.4], [1, 60.8], [-1, 69], [1, 74.6], [-1, 80.1], [1, 84.8], [-1, 90], [1, 95.6], [-1, 99.3], [1, 108.3], [-1, 109], [-1, 114.2], [1, 122.8], [-1, 125.1], [1, 132.5], [-1, 143.6], [1, 143.4]]; // lanternas nas fachadas: [lado (1: norte), t]
export function luzesDaDomingues({ chao }) {
  const lampioes = [], pontos = [];
  for (const [l, t] of LUZES) { const [x, z] = emBarao(l > 0 ? NORTE + .5 : SUL - .5, t); lampioes.push({ x, z, r: 8.5, f: .55 }); pontos.push({ x, y: chao(x, z) + 3.3, z, tam: 1.5 }); }
  for (let t = 24; t < 160; t += 12) { const [x, z] = emBarao(CRUZA, t); lampioes.push({ x, z, r: 9.5, f: .34 }); }
  for (const s of [86, 112]) { const [x, z] = emBarao(s, GIOIA); lampioes.push({ x, z, r: 9, f: .4 }); }
  return { lampioes, pontos };
}
export const AREAS_DA_DOMINGUES = [
  [[95.1, 14], [103.9, 14], [103.9, 160], [95.1, 160]], [[82, A_GIOIA[0] + .6], [122, A_GIOIA[0] + .6], [122, A_GIOIA[1] - .6], [82, A_GIOIA[1] - .6]], [[82, 62.7], [97, 62.7], [97, 68.4], [82, 68.4]],
].map(l => l.map(([s, t]) => emBarao(s, t)));

export function* domingues({ onde, rua, aniso, celular }) {
  const { fino, chao, cobre } = rua, cores = {}, cor = c => (cores[c] ||= new THREE.MeshLambertMaterial({ color: c })), soltas = new THREE.Group(), pinturas = new THREE.Group(), giro = -Math.atan2(R[1], R[0]);
  const por = (geo, mat, s, t, y) => { const [x, z] = emBarao(s, t), o = new THREE.Mesh(geo, typeof mat === 'string' ? cor(mat) : mat); o.position.set(x, y, z); o.rotation.y = giro; o.castShadow = o.receiveShadow = true; soltas.add(o); return o; };
  const caixa = (ds, h, dt, mat, s, t, sobre = 0) => por(new THREE.BoxGeometry(dt, h, ds), mat, s, t, chao(...emBarao(s, t)) + sobre + h / 2);

  // ---------- o chão ----------
  const { s0, s1, t0, t1 } = FOLHA_D, S = s1 - s0, T = t1 - t0, e = celular ? 8 : 14, tela = document.createElement('canvas'); tela.width = Math.round(S * e); tela.height = Math.round(T * e);
  const g = tela.getContext('2d'), r = sorteio(141), ret = (a, b, c, d, q) => { g.fillStyle = q; g.fillRect(a, c, b - a, d - c); }; g.setTransform(e, 0, 0, e, -s0 * e, -t0 * e);
  ret(s0, s1, t0, t1, '#94a06c'); for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(110,134,70,.35)', 'rgba(160,150,104,.3)', 'rgba(126,146,80,.35)'][i % 3]; g.beginPath(); g.ellipse(s0 + r() * S, t0 + r() * T, .6 + r() * 2.4, .5 + r() * 1.4, r() * 3, 0, 7); g.fill(); } ret(s0, NORTE, 8, 130, '#9a9387'); /* o miolo dos quarteirões, cimento (quintais.js) */
  const [ga, gb] = A_GIOIA, LEITO = [[CRUZA - MEIA_C, CRUZA + MEIA_C, t0, t1], [s0, s1, GIOIA - MEIA_G, GIOIA + MEIA_G]];
  const CALCADAS = [[NORTE - 1.4, SUL + 1.5, t0, t1], [s0, s1, ga - 1, gb + 1], [s0, NORTE, 61, 70]];
  for (const [a, b, c, d] of CALCADAS) ret(a, b, c, d, '#b8b2a6');
  for (const [a, b, c, d] of CALCADAS) for (let i = 0; i < (b - a) * (d - c) * .9; i++) { g.fillStyle = r() < .5 ? 'rgba(80,74,64,.1)' : 'rgba(235,228,212,.12)'; g.beginPath(); g.arc(a + r() * (b - a), c + r() * (d - c), .15 + r() * .35, 0, 7); g.fill(); }
  for (const [f, q] of [[.1, '#77736d'], [-.25, '#8f8b84']]) { ret(CRUZA - MEIA_C - f, CRUZA + MEIA_C + f, t0, t1, q); ret(s0, s1, GIOIA - MEIA_G - f, GIOIA + MEIA_G + f, q); }
  g.fillStyle = '#9c968c'; g.beginPath(); for (const [s, k] of [[s0, -4.9], [NORTE + .2, -4.4], [NORTE + 1.4, -4.4], [NORTE + 1.4, 4.3], [NORTE + .2, 4.3], [s0, 4.9]]) g.lineTo(s, eixoM(s) + k); g.fill(); // a boca do calçadão: o mesmo bloquete, de fachada a fachada, até a guia
  for (let i = 0; i < 380; i++) { const [a, b, c, d] = LEITO[r() < .75 ? 0 : 1], s = a + r() * (b - a), t = c + r() * (d - c); g.fillStyle = r() < .6 ? `rgba(48,44,40,${(.05 + r() * .1).toFixed(3)})` : `rgba(214,204,186,${(.05 + r() * .08).toFixed(3)})`; g.beginPath(); g.ellipse(s, t, .2 + r() * .6, .3 + r() * 1.5, 0, 0, 7); g.fill(); }
  const branca = 'rgba(236,234,226,.85)'; // as faixas de pedestres dos quatro cantos e a do calçadão
  for (const t of [GIOIA - MEIA_G - 3.2, GIOIA + MEIA_G + .9, 64.4]) for (let s = CRUZA - MEIA_C + .4; s < CRUZA + MEIA_C - .3; s += .95) ret(s, s + .5, t, t + 2.3, branca);
  for (const s of [CRUZA - MEIA_C - 3.4, CRUZA + MEIA_C + 1]) for (let t = GIOIA - MEIA_G + .4; t < GIOIA + MEIA_G - .3; t += .95) ret(s, s + 2.3, t, t + .5, branca);
  yield;
  const mapa = new THREE.CanvasTexture(tela); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso; let folha;
  {
    const corta = (a, b, passo, quinas) => { const l = [a, b, ...quinas.flatMap(q => [q - .03, q + .03])]; for (let v = a + passo; v < b - .01; v += passo) if (quinas.every(q => Math.abs(q - v) > .3)) l.push(v); return l.sort((p, q) => p - q); };
    const ls = corta(s0, s1, 2, [CRUZA - MEIA_C, CRUZA + MEIA_C]), lt = corta(t0, t1, 2.4, [GIOIA - MEIA_G, GIOIA + MEIA_G]), pos = [], uv = [], tom = [], idx = [], n = lt.length;
    for (const s of ls) for (const t of lt) { const [x, z] = emBarao(s, t); pos.push(x, chao(x, z), z); uv.push((s - s0) / S, 1 - (t - t0) / T); tom.push(1, 1, 1, cobre(x, z)); }
    for (let i = 0; i < ls.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); for (const [nome, l, k] of [['position', pos, 3], ['uv', uv, 2], ['color', tom, 4]]) geo.setAttribute(nome, new THREE.Float32BufferAttribute(l, k)); geo.setIndex(idx); geo.computeVertexNormals();
    const { normal } = geo.attributes; for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
    folha = new THREE.Mesh(geo, pisoDePerto(mapa, S, T)); folha.receiveShadow = true; folha.renderOrder = 1.1; folha.name = 'domingues'; onde.add(folha);
  }
  { // as guias: amarelas, com trechos caiados
    const guia = (a, b, aoLongo, fixo, q) => { for (let k = a; k < b - .05; k += 1.2) { const l = Math.min(1.2, b - k) - .03, c = k + l / 2, [s, t] = aoLongo ? [fixo, c] : [c, fixo]; caixa(aoLongo ? .2 : l, .2, aoLongo ? l : .2, q, s, t).position.y = fino(...emBarao(s, t)) + .075; } };
    const n = CRUZA - MEIA_C - .06, s = CRUZA + MEIA_C + .06, a = GIOIA - MEIA_G - .06, b = GIOIA + MEIA_G + .06;
    guia(28, 60, true, n, '#c9c4b8'); guia(60, 71.2, true, n, '#d9a83c'); guia(71.2, a, true, n, '#c9c4b8'); guia(28, 58, true, s, '#e2dfd6'); guia(58, a, true, s, '#d9a83c'); for (const q of [n, s]) guia(b, t1 - 3, true, q, '#d9a83c');
    for (const q of [a, b]) { guia(s0 + 3, n, false, q, '#d9a83c'); guia(s, s1 - 3, false, q, '#d9a83c'); }
  }
  yield;

  // ---------- as casas ----------
  const px = celular ? 32 : 48, larg = l => l.reduce((q, c) => q + c.larg, 0), linha = (a, b, casas) => ({ a, b, casas, rua: chao, recuo: 0, de: 0, ate: Math.hypot(b[0] - a[0], b[1] - a[1]), semVista: true, px });
  const INI = 18, quadras = [linha(emBarao(SUL, ga), emBarao(SUL, ga - larg(DE_SUL)), DE_SUL), linha(emBarao(NORTE, INI), emBarao(NORTE, ga), DE_NORTE), linha(emBarao(NORTE, gb), emBarao(NORTE, gb + larg(PADARIA)), PADARIA), linha(emBarao(SUL, gb + larg(DEPOSITO)), emBarao(SUL, gb), DEPOSITO)];
  const casas = yield* casario(fino, false, quadras), sombrear = o => { o.traverse(x => { if (x.isMesh) { x.receiveShadow = true; x.castShadow = !x.userData.soRecebe; } }); onde.add(o); return o; }; yield;
  const solidos = [sombrear(fundir(casas.lisos))]; yield; solidos.push(sombrear(fundir(casas.pintados))); yield; sombrear(juntarFachadas(casas.relevos)); yield;

  // ---------- placas, portões e enfeites. lado: 1 no norte, -1 no sul ----------
  const naParede = (lado, fora = 0) => (lado > 0 ? NORTE + fora : SUL - fora);
  const quadro = (lado, t, y, w, h, desenho, fora = .24, giroExtra = 0, s = naParede(lado, fora)) => { // uma pintura presa na fachada, w × h metros, com o meio em t e y
    const c = document.createElement('canvas'), q = 90; c.width = Math.round(w * q); c.height = Math.round(h * q); const k = c.getContext('2d'); k.scale(q, q); desenho(k, w, h);
    const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; const [x, z] = emBarao(s, t), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: m, alphaTest: .4 }));
    o.position.set(x, chao(x, z) + y, z); o.rotation.y = giro + (lado > 0 ? 0 : Math.PI) + giroExtra; o.receiveShadow = true; pinturas.add(o); return o; };
  const placa = (lado, t, y, w, h, texto, fundo, tinta, fonte = '700 {}px Georgia, serif', mais = null, ...resto) => quadro(lado, t, y, w, h, (k, W, H) => {
    if (fundo) { k.fillStyle = fundo; k.fillRect(0, 0, W, H); k.strokeStyle = tinta; k.lineWidth = .03; k.strokeRect(.04, .04, W - .08, H - .08); } mais?.(k, W, H);
    const l = [texto].flat(); k.fillStyle = tinta; k.textAlign = 'center'; k.textBaseline = 'middle'; l.forEach((q, i) => { k.font = fonte.replace('{}', H / l.length * .62); k.fillText(q, W / 2, H * (i + .54) / l.length, W - .2); }); }, ...resto);
  const cursiva = 'italic 700 {}px "Segoe Script", "Brush Script MT", cursive';
  placa(-1, 107.9 - .8, 3.45, 1.5, .34, 'EMPÓRIO PARAHYTINGA', '#1f5a3f', '#f4f1e8'); placa(-1, 94.7, 4.05, 2.1, .72, ['CASARÃO', 'MÓVEIS'], '#f3efe4', '#a8323a'); placa(-1, 82.6, 4.1, 3, .62, ['CASARÃO', 'MATERIAIS DE CONSTRUÇÃO'], '#f3efe4', '#8a2f3a');
  placa(-1, 64.6, 4, 1.9, .36, 'Patvan Modas', '#5f3a26', '#f4ead2', cursiva); for (const t of [67.4, 64.5]) placa(-1, t, 3.35, 2, .32, 'PATVAN MODAS', '#4a5068', '#f0f0f4', '700 {}px Arial, sans-serif');
  placa(-1, 58.2, 3.42, 5.4, .72, 'Pozze  MEGA STORE', null, '#fdfdfd', cursiva, (k, W, H) => { const d = k.createLinearGradient(0, 0, W, 0); ['#5cae5a', '#e6b93a', '#ee8a4a', '#d9568c', '#8a5ab0'].forEach((q, i) => d.addColorStop(i / 4, q)); k.fillStyle = d; k.fillRect(0, 0, W, H); });
  placa(-1, 52.8, 3.45, 1, .5, ['ARTE', 'LOCAL'], '#8a5230', '#f3d98a'); placa(-1, 49.6, 3.5, 2.1, .42, 'Moda Mania', '#3a251c', '#f4ead2', cursiva); placa(-1, 42, 4.5, 3, .72, 'PADARIA', '#f3d568', '#c8322e', 'italic 900 {}px Georgia, serif');
  quadro(-1, 38.2, 4.45, 3.2, .8, (k, W, H) => { k.fillStyle = '#5a463a'; k.fillRect(0, .14, W, H - .28); k.fillStyle = '#e8c04a'; k.beginPath(); k.arc(W / 2, H / 2, .38, 0, 7); k.fill(); k.fillStyle = '#3f8f5a'; k.beginPath(); k.arc(W / 2, H / 2, .3, .2, 2.9); k.fill(); k.fillStyle = '#f1e6d0'; for (const x of [.25, W - 1.05]) for (const y of [.26, .4, .54]) k.fillRect(x, y, .8, .05); });
  // a casa de 1941: a faixa do alto com as estrelas, os enfeites e o ano, e as vergas amarelas sobre cada par de janelas
  { const ini = 14.3, fim = 5.5, W = ini - fim, xs = [.3, 3.7, 6.1, W - .3];
    quadro(-1, (ini + fim) / 2, 5.33, W, 1.02, (k, w, h) => { k.fillStyle = '#3f9fc6'; k.fillRect(0, 0, w, h); k.fillStyle = '#f2bf35'; k.fillRect(0, h - .12, w, .12);
      const estrela = (x, y, q) => { k.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? q * .42 : q; k[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } k.fill(); };
      for (const x of xs) { k.fillStyle = '#7a5fc0'; k.fillRect(x - .3, 0, .6, h - .12); k.fillStyle = '#f2bf35'; estrela(x, .5, .19); } k.fillStyle = '#f2bf35'; for (const x of [2, 7.3]) { k.beginPath(); k.ellipse(x - .2, .5, .2, .09, 0, 0, 7); k.ellipse(x + .2, .5, .2, .09, 0, 0, 7); k.fill(); }
      k.font = '700 .42px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('1941', 4.9, .5); }, .3);
    for (const x of xs) { caixa(.44, .34, .52, '#7a5fc0', SUL - .02, ini - x, 5.95); const o = caixa(.28, .2, .28, '#f2bf35', SUL - .02, ini - x, 6.29); o.scale.set(1, 1, 1); }
    for (const [t, w] of [[12.45, 2.7], [6.85, 2]]) { caixa(.1, .2, w, '#f2bf35', SUL - .3, t, 3.72); for (const l of [-1, 1]) caixa(.1, .55, .2, '#f2bf35', SUL - .3, t + l * (w / 2 - .1), 3.2); caixa(.12, .1, w - .3, '#f2bf35', SUL - .28, t, 1.4); }
  }
  // os portões de grade das garagens: a sombra de dentro e as barras claras
  const garagem = (lado, t, w, h, fundo, barra, passo = .17, y0 = .05) => { caixa(.06, h, w, fundo, naParede(lado, .05), t, y0); const n = Math.round(w / passo); for (let i = 0; i <= n; i++) caixa(.04, h - .1, .04, barra, naParede(lado, .12), t - w / 2 + w * i / n, y0 + .05); for (const y of [.05, h * .5, h - .08]) caixa(.05, .06, w, barra, naParede(lado, .13), t, y0 + y); };
  garagem(-1, 33.5, 3.9, 2.7, '#5a4640', '#ece6da'); garagem(-1, 29.1, 3.1, 2.75, '#4a3a2e', '#8a6a48'); garagem(1, 77.3, 3.2, 3.05, '#8a332c', '#eceae4', .2);
  { // o andar recuado da casa cor de pêssego
    caixa(5, 2.5, 3, '#e59a7a', SUL + 4.6, 33.5, 3.7); caixa(5.6, .16, 3.5, '#8a5a44', SUL + 4.5, 33.5, 6.2); for (const t of [32.8, 34.2]) { caixa(.06, 1, .8, '#f3e6d4', SUL + 2.08, t, 4.5); caixa(.08, .86, .66, '#7a4630', SUL + 2.05, t, 4.57); }
  }
  yield;
  { // o muro amarelo com o portão vermelho
    const t = INI + 3.5; caixa(.35, 3.2, 7, '#f3bf55', NORTE - .18, t); caixa(.1, 1.2, 7, '#c08a3c', NORTE + .03, t); caixa(.5, .14, 7, '#b5653f', NORTE - .15, t, 3.2); for (let i = 0; i < 17; i++) { const o = por(new THREE.CylinderGeometry(.12, .14, .6, 7), '#d9c2a0', NORTE - .15, INI + .2 + i * .41, chao(...emBarao(NORTE, t)) + 3.36); o.rotation.x = Math.PI / 2; }
    caixa(.12, 2.85, 5.1, '#8a2f30', NORTE + .06, 21.8); caixa(.14, 2.6, 4.7, '#a83a38', NORTE + .08, 21.8, .08); for (let i = 0; i <= 23; i++) caixa(.03, 2.6, .05, '#8a2c2c', NORTE + .17, 19.45 + i * .204, .08);
  }
  { // a casa azul 57: as folhas abertas da janela, o losango e as duas ripas no alto
    const t = 35.3; for (const l of [-1, 1]) { caixa(.07, 1.35, .5, '#1f3fb0', NORTE + .12, t + l * .82, 1.25); for (let y = 0; y < 8; y++) caixa(.03, .04, .4, '#3a5cd0', NORTE + .165, t + l * .82, 1.36 + y * .155); caixa(.06, 1.05, .13, '#8a9a94', NORTE + .06, t + l * 1.2, 3.88); }
    quadro(1, t, 4.42, 1.3, 1.1, (k, w, h) => { k.strokeStyle = '#8a9a94'; k.lineWidth = .1; for (const q of [1, .5]) { k.beginPath(); k.moveTo(w / 2, h / 2 - .48 * q); k.lineTo(w / 2 + .58 * q, h / 2); k.lineTo(w / 2, h / 2 + .48 * q); k.lineTo(w / 2 - .58 * q, h / 2); k.closePath(); k.stroke(); } }, .06);
    for (const [q, w] of [[-1.75, .8], [0, 1.3], [1.75, .8]]) { caixa(.28, .34, w, '#4a90dc', NORTE - .14, t + q, 5.05); caixa(.4, .1, w + .05, '#b5503f', NORTE - .14, t + q, 5.39); }
  }
  // o sobrado verde e o que há perto do calçadão
  quadro(1, 45.9, 3.52, 2.1, .62, (k, W, H) => { k.scale(W / 2.6, H / .8); ((k, w, h) => { k.fillStyle = '#fbfbf6'; k.beginPath(); k.arc(.42, h / 2, .34, 0, 7); k.fill(); k.fillStyle = '#7fb838'; k.font = '700 .3px Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('mb', .42, h / 2); k.fillStyle = '#fbfbf6'; k.font = '400 .42px "Trebuchet MS", sans-serif'; k.textAlign = 'left'; k.fillText('moça', .9, .2); k.fillText('bonita', 1.1, .58); })(k, 2.6, .8); }, .08);
  placa(1, 71.6, 3.5, 1.5, .5, ['RESTAURANTE', 'CALÇADALUZENSE'], '#5a3a2c', '#f1ead8'); placa(1, 80.2, 3.35, 1.7, .6, ['CANTINHO DOS', 'AMIGOS'], '#6b2f26', '#f4ead8'); caixa(1.1, .22, 5.6, '#e6e4dc', NORTE + .5, 81.8, 3.75); caixa(1.14, .1, 5.7, '#7a8498', NORTE + .5, 81.8, 3.95);
  placa(1, 94.6, 3.6, 1.3, .55, ['CONVENIÊNCIA'], '#23423a', '#e8b04a'); placa(1, 99, 4.02, .8, .34, '1938', null, '#f8f6ee', '700 {}px Georgia, serif', (k, W, H) => { k.fillStyle = '#a5a9c4'; k.fillRect(0, 0, W, H); }, .06); placa(1, 100.3, 3.4, .7, .8, ['EMPÓRIO', 'CAFÉ'], '#5a3a26', '#f1dca8');
  { // a loja cor de tijolo: a varanda de cobogó em cima da calçada e o andar recuado
    const t = 118.35, w = 8.9; caixa(1.25, .2, w, '#ece2cc', NORTE + .5, t, 4.05); caixa(.16, .42, w, '#e6bf6a', NORTE + 1.05, t, 4.2); caixa(.2, .12, w, '#d8ac54', NORTE + 1.05, t, 5.45); for (const q of [-w / 2 + .1, 0, w / 2 - .1]) caixa(.18, .9, .22, '#e6bf6a', NORTE + 1.05, t + q, 4.6);
    for (const l of [-1, 1]) quadro(1, t + l * w / 4, 5.03, w / 2 - .3, .85, (k, W, H) => { k.strokeStyle = '#7a4632'; k.lineWidth = .05; for (let i = 0; i < W / .21; i++) for (let j = 0; j < 4; j++) { k.beginPath(); k.arc(.1 + i * .21, .1 + j * .21, .095, 0, 7); k.stroke(); } }, 1.05).material.side = THREE.DoubleSide;
    caixa(9, 2.7, w - .1, '#eaa03a', NORTE - 7, t, 4.3); caixa(10.4, .22, w + .3, '#e8943a', NORTE - 6.7, t, 7); { const q = aguas({ L: 10.5, D: w - .6 }), y = chao(...emBarao(NORTE - 6.7, t)) + 7.2; por(q.aguas, materialDeTelha('laranja'), NORTE - 6.7, t, y).rotation.y = giro + Math.PI / 2; for (const k of q.oitoes) por(k, '#eaa03a', NORTE - 6.7, t, y).rotation.y = giro + Math.PI / 2; for (const k of q.capas) por(k, '#e6dccb', NORTE - 6.7, t, y).rotation.y = giro + Math.PI / 2; } for (const q of [-2.6, 0, 2.6]) { caixa(.06, 1.9, 1.3, '#f1e8d6', NORTE - 2.47, t + q, 4.4); caixa(.08, 1.7, 1.1, '#5a4030', NORTE - 2.45, t + q, 4.45); }
  }
  { const o = por(new THREE.CylinderGeometry(1, 1, .26, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#2a86dc', NORTE - .13, 126, chao(...emBarao(NORTE - .13, 126)) + 4.6); o.scale.set(2.5, .75, 1); } // a platibanda curva da loja azul
  caixa(1.1, .2, 6.2, '#dfe3e2', NORTE + .5, 126, 3.95); placa(1, 127.1, 4.95, 2.3, .5, 'OPÇÃO', '#2f86d8', '#f1f3f4', cursiva);
  // os quatro cantos: a placa da padaria nas duas ruas e a do depósito
  { const flores = (k, W, H) => { for (const [x, y] of [[.28, .2], [W - .28, .2], [.28, H - .2], [W - .28, H - .2]]) { k.fillStyle = '#d8453a'; k.beginPath(); k.arc(x, y, .1, 0, 7); k.fill(); k.fillStyle = '#4a9a4a'; k.fillRect(x - .16, y + .06, .32, .05); } };
    placa(1, gb + 3.2, 3.74, 3.4, .74, ['Padaria · São Luiz', 'Desde 1927'], '#f4e6bc', '#2a2622', '700 {}px Georgia, serif', flores); placa(1, gb - .06, 3.74, 3.4, .74, ['Padaria · São Luiz', 'Desde 1927'], '#f4e6bc', '#2a2622', '700 {}px Georgia, serif', flores, .2, -Math.PI / 2, NORTE - 5);
    placa(-1, gb + 5.4, 3.75, 3.6, .58, ['DEPÓSITO MÁRCIO MIKILIM', 'MATERIAIS PARA CONSTRUÇÃO'], '#6b4a34', '#f1e6cc'); placa(-1, gb - .06, 3.75, 3.6, .58, ['DEPÓSITO MÁRCIO MIKILIM', 'MATERIAIS PARA CONSTRUÇÃO'], '#6b4a34', '#f1e6cc', '700 {}px Georgia, serif', null, .2, Math.PI / 2, SUL + 5); }
  // as lanternas das fachadas
  const luz = brilho(new THREE.MeshLambertMaterial({ color: '#f1e6c4', emissive: '#ffe2ae' }), .05, 1);
  for (const [l, t] of LUZES) { const s = naParede(l, .3); caixa(.2, .34, .2, luz, s, t, 3.12); caixa(.28, .06, .28, '#26282a', s, t, 3.46); caixa(.24, .05, .24, '#26282a', s, t, 3.07); caixa(.3, .04, .04, '#26282a', naParede(l, .15), t, 3.55); }
  yield;
  fundir(soltas); onde.add(soltas); solidos.push(soltas); onde.add(pinturas); yield;
  g.setTransform(1, 0, 0, 1, 0, 0); g.setTransform(U[0] * e, R[0] * e, U[1] * e, R[1] * e, (-(O[0] * U[0] + O[1] * U[1]) - s0) * e, (-(O[0] * R[0] + O[1] * R[1]) - t0) * e); // de x, z do mundo para a folha
  assentar(g, casas.plantas.map(p => ({ p: planta(p.x, p.z, p.fz, -p.fx, p.L + .1, p.D), vai: 1, f: .5 }))); mapa.needsUpdate = true;
  const miudos = []; casas.relevos.children.forEach(o => o.traverse(x => { if (!x.isMesh) return; x.updateWorldMatrix(true, false); const b = x.boundingSphere || (x.geometry.computeBoundingSphere(), x.geometry.boundingSphere); miudos.push({ o: x, meio: b.center.clone().applyMatrix4(x.matrixWorld), ate: b.radius + (x.userData.afastar ? 45 : 130) }); }));
  for (const o of pinturas.children) miudos.push({ o, meio: o.position, ate: 60 });
  const longe = camera => { for (const m of miudos) { const perto = camera.position.distanceTo(m.meio) < m.ate; if (m.o.userData.afastar) m.o.userData.afastar(!perto); else m.o.visible = perto; } };
  return { longe, alvos: [folha, soltas], solidos, obstaculos: [], plantas: casas.plantas };
}
