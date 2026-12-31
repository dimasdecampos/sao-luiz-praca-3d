// A R. Barão do Paraitinga: sai do canto da praça (entre a Prefeitura e o restaurante) e desce, plana e reta, até a R. Cel. Domingues de Castro.
// Casas na ordem, na largura e na cor do Street View (ago. 2026), dos dois lados, e as que fecham o fim da rua. Quem monta é cidade.js, em segundo plano.
import * as THREE from 'three';
import { casario } from './casario.js';
import { terrea, sobrado } from './carvalho.js';
import { pisoDePerto } from './praca.js';
import { vistasDoAlto } from './telhados.js';
import { bosque } from './arvores.js';
import { fundir } from './leve.js';
import { juntarFachadas } from './relevo.js';
import { assentar, planta, sorteio } from './tempo.js';

// s: metros rua abaixo, do canto da praça; t: metros para a esquerda de quem desce (o lado do restaurante)
export const O = [-39, 17], U = [-.4594, .8882], R = [.8882, .4594];
export const emBarao = (s, t) => [O[0] + U[0] * s + R[0] * t, O[1] + U[1] * s + R[1] * t];
export const daBarao = (x, z) => [(x - O[0]) * U[0] + (z - O[1]) * U[1], (x - O[0]) * R[0] + (z - O[1]) * R[1]];
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const CRUZA = 99.4, MEIA_C = 3.2, GIOIA = 137.9, MEIA_G = 3.3, SUL = 104.6, NORTE = 94.6; // a Domingues de Castro (o meio, a meia largura e as linhas das fachadas) e a R. Mons. Ignácio Gioia, nos quatro cantos (domingues.js)
const GUIA = .15, MEIA = 3.5; // altura da calçada; meia largura da rua; onde passa a Domingues de Castro e a meia largura dela
const FOLHA = { s0: 15, s1: 124, t0: -34, t1: 34 }, AFUNDA = .6;
export const FOLHA_D = { s0: 78, s1: 124, t0: 34, t1: 166 };
// a R. Mons. Ignácio Gioia, dos quatro cantos à ladeira do Rosário (gioia.js): plana no começo e depois subindo. w: metros para a direita de quem sobe, a partir do meio dela
export const FOLHA_G = { s0: -44, s1: 78, w: 17 }, FIM_G = -51.4, eixoG = s => (s >= 78 ? GIOIA : s >= -30 ? GIOIA - 4.4 * (78 - s) / 108 : 133.5 - 2.5 * Math.min(1, (-30 - s) / 21.4));
// o calçadão (R. 31 de Março), da praça à R. Domingues de Castro, com a pracinha do coretinho, num nível só (calcadao.js). w: metros para +t, a partir do meio dele
export const FOLHA_M = { s0: 12, s1: 78, w0: -8, w1: 27 }, eixoM = s => 61 + 4.4 * (s - 4.8) / 92.3;
// o coretinho: A, do meio a cada lado; H, a altura do piso; a0, para onde olha a escada (o calçadão); os degraus em meia-lua: [raio, altura]
export const CORETINHO = { s: 32, t: eixoM(32) + 12.6, A: 1.9, H: .74, a0: -Math.PI / 2, degraus: [[1.5, .18], [1.12, .37], [.74, .56]] };
const noCoretinho = (s, t) => { const { A, H, a0, degraus } = CORETINHO, x = s - CORETINHO.s, y = t - CORETINHO.t; if (Math.hypot(x, y) > 4) return 0; let m = 0; for (let k = 0; k < 6; k++) m = Math.max(m, x * Math.cos(a0 + k * Math.PI / 3) + y * Math.sin(a0 + k * Math.PI / 3)); if (m < A) return H; const fora = x * Math.cos(a0) + y * Math.sin(a0) - A, lado = y * Math.cos(a0) - x * Math.sin(a0), r = Math.hypot(fora, lado); return fora < 0 ? 0 : degraus.reduce((h, [q, alto]) => (r < q ? Math.max(h, alto) : h), 0); };
export const naGioia = (s, w) => emBarao(s, eixoG(s) + w);
const subidaG = s => (s >= 26 ? 0 : s >= 14 ? (26 - s) ** 2 / 24 : 20 - Math.max(s, FIM_G)) / 71.4; // de 0 (plano) a 1 (o pé da ladeira)
const LESTE = { a: [28.7, 6.75], b: [94.6, 5.7] }, OESTE = { a: [94.6, -5.4], b: [13.9, -4.7] }; // as linhas das fachadas

// o chão do mapa ali é torto; a rua de verdade é plana (o usuário, 31/12/2026). antes(x, z): o terreno do mapa. Devolve { alt: o do terreno, com o rebaixo; fino: o da rua }
export function ruaPlana(antes, aoRio = () => 99) {
  const alto = antes(...emBarao(12, 0)), nivel = s => alto - .3 * suave(12, 100, s);
  const sobeG = antes(101, 31.5) - nivel(78), dentroG = (s, t) => (s > 84 || t < 95 ? 0 : suave(-42, -35, s) * (1 - suave(13, 30, Math.abs(t - eixoG(s)))));
  const fino = (x, z) => { const [s, t] = daBarao(x, z); let h = semGioia(x, z, s, t); if (s > 10 && s < 84 && t > 40 && t < 108) { const w = t - eixoM(s), m = suave(12, 24, s) * (w < 0 ? 1 - suave(9, 20, -w) : 1 - suave(28, 42, w)); h += (nivel(s) - h) * m; } if (s > 78 || s < -52 || t < 95 || t > 175) return h; const g = suave(-52, -44, s) * (1 - suave(13, 30, Math.abs(t - eixoG(s)))); return h + (nivel(78) + sobeG * subidaG(s) - h) * g; };
  const semGioia = (x, z, s, t) => { const p = suave(12, 24, s) * (1 - suave(124, 150, s)) * (1 - suave(20, 38, Math.abs(t))), q = t > 0 ? suave(64, 77, s) * (1 - suave(124, 150, s)) * (1 - suave(166, 190, t)) : 0, k = Math.max(p, q) * (1 - suave(0, 7, Math.max(-22 - t, s - 121)) * (1 - suave(-2, 4, aoRio(x, z)))); /* passadas as casas da esquina, quem manda é o leito do rio */ return k ? antes(x, z) * (1 - k) + nivel(s) * k : antes(x, z); };
  const beira = (x, z) => { const [s, t] = daBarao(x, z), nela = t > 0 ? Math.min(s - FOLHA_D.s0, FOLHA_D.s1 - s, FOLHA_D.t1 - t) : -1; const g = t < 95 ? -1 : Math.min(s - FOLHA_G.s0, FOLHA_G.s1 + 9 - s, FOLHA_G.w - Math.abs(t - eixoG(s))); const m = Math.min(s - FOLHA_M.s0, FOLHA_M.s1 + 9 - s, t - eixoM(s) - FOLHA_M.w0, FOLHA_M.w1 - t + eixoM(s)); return Math.max(nela, naBarao(s, t), g, m); };
  const naBarao = (s, t) => { if (s < 31 && Math.abs(t) > 8) return 0; /* entre os casarões, só a rua e as calçadas */ return Math.min(s - FOLHA.s0, FOLHA.s1 - s, t - FOLHA.t0, FOLHA.t1 - t); };
  const alt = (x, z) => { const [s, t] = daBarao(x, z); return fino(x, z) - AFUNDA * suave(3, 7, beira(x, z)) * (t > 45 && t < 92 ? suave(18, 25, s) : 1); }; // na boca do calçadão o terreno só afunda mais para dentro: a malha dele é larga e puxava o chão da praça para baixo
  const ateGuia = (s, t) => Math.min(s < CRUZA ? Math.abs(t) - MEIA : Infinity, Math.abs(s - CRUZA) - MEIA_C, t > 95 ? Math.abs(t - eixoG(s)) - MEIA_G : Infinity, t > 95 && s < 0 ? (t > eixoG(s) ? Math.abs(s + 40.6) - 2.6 : Math.abs(s + 16.1) - 3) : Infinity); // a R. Floresta e a rua do lado da Matriz // menor que zero: no leito
  const chao = (x, z) => fino(x, z) + (ateGuia(...daBarao(x, z)) > 0 ? GUIA : 0);
  const cobre = (x, z) => suave(1, 4, beira(x, z)); // quanto o chão da rua cobre ali (0 a 1)
  return { alt, fino, chao, ateGuia, cobre, naGioia: (x, z) => dentroG(...daBarao(x, z)), altura: (x, z) => (cobre(x, z) < .5 ? null : chao(x, z) + noCoretinho(...daBarao(x, z))) };
}
// onde só entram as casas daqui
export const reservadoNaBarao = (x, z, soFrente = false) => { // soFrente: atrás das casas do calçadão podem entrar as do miolo da quadra (miolo.js)
  const [s, t] = daBarao(x, z); return (s > 13 && s < 118 && t > -19 && t < 21) || (s > 78 && s < 121 && t > 0 && t < 165) || (s > -46 && s < 80 && t > 95 && Math.abs(t - eixoG(s)) < 19) || (s > 9 && s < 95 && t > eixoM(s) - (soFrente ? 14 : 20) && t < eixoM(s) + (!soFrente ? 38 : s < 60 ? 32 : 13)); };
export const AREAS_DA_BARAO = [[emBarao(-3, 5.4), emBarao(28.7, 6.1), emBarao(94.4, 5.1), emBarao(95, 16.5), emBarao(103.9, 16.5), emBarao(103.9, -16.5), emBarao(95, -16.5), emBarao(94.4, -4.8), emBarao(14, -4.1), emBarao(-6, -3.2)]];

// ---------- as casas ----------
const vao = larg => ({ larg });
const DE_LESTE = [ // da praça para baixo
  terrea(4.1, '#fbfaf7', '#3f76c4', '#d3a49b', 'P', { H: 4.3, portas: '#2f78d2', listras: '#5d9ae6', cunhal: '#fbfaf7', faixas: ['#f1efe9', '#fbfaf7', '#e6e3dc'], frontao: { h: .35, capa: '#e9e4dc' }, corpo: 11, telha: { tipo: 'velha' } }),
  terrea(4.9, '#fbfafc', '#7d62ad', '#7d62ad', 'O', { H: 4.4, barra: 1.6, cunhal: '#8a72b8', faixas: ['#f4f2f6', '#fbfafc', '#e9e6ee'], frontao: { h: .5, capa: '#7d62ad' }, toldos: [[0, 0, '#f3f1ec', 'ELIJU', '#6a4fa0']], corpo: 11, telha: { tipo: 'mista' } }), // 29
  terrea(6.8, '#fbfaf6', '#2f77d0', '#c69b78', 'OO', { cunhal: '#8cc7d8', barra: 1.1, tijolinhos: '#e2c9ae', faixas: ['#8cc7d8', '#fbfaf6', '#d9d4c8'], toldos: [[0, 0, '#ef8f3c', 'MODINHA', '#ffffff', '#f3a85e'], [1, 1, '#2456c0', 'ÓTICA', '#ffffff']], corpo: 13, telha: { tipo: 'laranja' } }),
  terrea(4.6, '#ead9b8', '#8a6a4a', '#c69b78', 'O', { barra: 1, vaoAlto: 3, toldos: [[0, 0, '#efbf63', 'Toda Chic', '#5a3a22', '#f3cf86']], corpo: 12, telha: { tipo: 'velha' } }),
  terrea(7.8, '#fcfbf9', '#2f6fd0', '#c9666c', 'PPPP', { portas: '#fdfcfa', filete: '#fdfcfa', listras: '#b5503f', beiral: '#2f5f93', cunhal: '#fcfbf9', faixas: ['#fcfbf9', '#fcfbf9', '#efece6'], letreiro: { texto: 'Canto da Praça', fundo: '#f3f0e4', cor: '#3a6a4a' }, toldos: [[0, 1, '#dd6b58', 'CANTO DA PRAÇA', '#ffffff']], corpo: 13, telha: { tipo: 'palha' } }), // 47
  terrea(5.6, '#fbfbf8', '#7d4a34', '#8a4a45', 'PJ', { H: 4.5, metade: '#f8ebcf', losango: .25, tijolinhos: '#c79a90', barra: 1.45, portas: '#9a6844', madeira: '#f7f4ec', frontao: { h: .35, topo: 'telhas', capa: '#8a4a45' }, corpo: 12, telha: { tipo: 'velha' } }),
  terrea(5.6, '#f5f2e8', '#b4c6b8', '#e6e0d0', 'JJP', { H: 4.15, gasto: 2, barra: .85, peitoril: 1, portas: '#f0ede3', madeira: '#f6f4ec', cunhal: '#cfdccf', faixas: ['#f5f2e8', '#f5f2e8', '#dcd8ca'], canoDir: '#cfd6d2', corpo: 13, telha: { tipo: 'velha' } }),
  sobrado(7.2, '#f3ead8', '#ab5230', '#8e5138', 'OPO', '.JJ', { portas: '#f4f0e8', cunhal: '#e6d9c2', faixas: ['#8e4a32', '#e6d9c2', '#d9ccb4'], beiral: '#e9e0cf', toldos: [[1, 2, '#ee86b4', '', '#ffffff']], corpo: 11, empena: '#a88b78', telha: { tipo: 'laranja' } }),
  terrea(2.8, '#ee7a62', '#fbf5ec', '#f6efe4', 'P', { H: 4.1, vaoAlto: 2.7, barra: .5, cobogo: true, portas: '#fbf5ec', cunhal: '#ee7a62', faixas: ['#ee7a62', '#ee7a62', '#e06c55'], corpo: 9, telha: { tipo: 'palha' } }),
  terrea(6.9, '#ee7f67', '#f08e76', '#cfcdc8', 'JJ', { H: 4, painel: '#fdf9f3', barra: .8, madeira: '#fdfcf8', cunhal: '#fdf9f3', faixas: ['#fdf9f3', '#ee7f67', '#fdf9f3'], enxaimel: '#fdf9f3', corpo: 13, telha: { tipo: 'laranja', fundos: true } }),
  vao(2.3), // o portãozinho branco
  terrea(6.4, '#f5c665', '#b23a35', '#dcb161', 'JJA', { H: 4, portas: '#b8403a', madeira: '#fbfaf4', cunhal: '#e9e2cf', faixas: ['#f3ecd8', '#f5c665', '#e6b654'], beiral: '#f1e4c6', corpo: 12, telha: { tipo: 'palha', junto: 'E' } }),
  terrea(6.2, '#fcfaf4', '#c0483f', '#b98d4a', 'JJ', { H: 4, barra: 1.25, madeira: '#fbfaf4', cunhal: '#f0b840', faixas: ['#f0c255', '#fcfaf4', '#e4b04a'], beiral: '#f1e4c6', lateralDireita: 'JJJJJ', aoLado: { parede: '#eeb545', moldura: '#8e2f2c', barrado: '#bd8a3c', arco: true, cunhal: '#eeb545' }, corpo: 12, telha: { tipo: 'palha', dir: true, junto: 'E' } }),
];
const DE_OESTE = [ // da Domingues de Castro para a praça
  terrea(1.9, '#a9c7ee', '#eef3fb', '#3a64a8', 'A', { H: 4.1, portas: '#1f5ac0', filete: '#5e92e6', cunhal: '#a9c7ee', faixas: ['#dfe9f8', '#a9c7ee', '#8fb2e0'], frontao: { h: .3, topo: 'telhas', capa: '#dfe9f8' }, lateral: 'JJ', corpo: 8, telha: { tipo: 'palha' } }),
  sobrado(7.4, '#a9c7ee', '#3a6fc4', '#3a64a8', 'JJJJ', '.VV.', { folha: '#2563c8', tri: true, madeira: '#fbfcfe', barra: 1.3, beiral: '#f3f6fa', cunhal: '#9fbfe8', faixas: ['#f3f6fa', '#a9c7ee', '#8fb2e0'], lateral: 'JJJ', corpo: 11, telha: { tipo: 'palha', esq: true } }),
  sobrado(5.8, '#f9f7f4', '#8c2f3a', '#8b94a6', 'UA', 'AA', { portas: '#2b4098', folha: '#2b4098', sacada: '#2a2f3a', estandartes: '#1f3fa0', cunhal: '#8b94a6', faixas: ['#8c2f3a', '#f9f7f4', '#8c2f3a'], barra: 1.3, lanterna: 0, corpo: 12, telha: { tipo: 'velha' } }),
  terrea(6.4, '#fcfaf8', '#cf5863', '#2c6557', 'JP', { arco: true, portas: '#f4f2ee', filete: '#dcd8d0', madeira: '#fbfaf6', cunhal: '#fcfaf8', faixas: ['#fcfaf8', '#fcfaf8', '#e6e2da'], beiral: '#d9cbb4', corpo: 12, telha: { tipo: 'palha' } }),
  terrea(6.6, '#f4b99f', '#a9765c', '#eeb094', 'VVA', { H: 4.1, folha: '#6d4a30', ripas: '#4a3020', portas: '#8a5a36', cunhal: '#f4b99f', cano: '#7a3a34', canoDir: '#7a3a34', barra: .5, faixas: ['#7a3a34', '#f4b99f', '#e6a88e'], corpo: 13, telha: { tipo: 'escura' } }), // 66
  terrea(4.8, '#fcfbf8', '#3f9db4', '#efece4', 'PJ', { arco: true, portas: '#f6f4ef', filete: '#dfe6e6', madeira: '#f6f4ef', cunhal: '#fcfbf8', faixas: ['#2f8f94', '#fcfbf8', '#dfe6e6'], beiral: '#2f8f94', corpo: 12, telha: { tipo: 'velha' } }),
  terrea(5.6, '#45b4c8', '#f6f4ee', '#2f62a8', 'JJP', { portas: '#f6f4ee', filete: '#dcd8d0', madeira: '#fbfaf6', cunhal: '#45b4c8', faixas: ['#f6f4ee', '#45b4c8', '#3aa0b4'], barra: 1.2, corpo: 12, telha: { tipo: 'velha' } }),
  terrea(4.3, '#3fa9c6', '#e8806f', '#d96c62', 'J', { H: 4.4, barra: 1.45, madeira: '#6d5844', losango: .5, cunhal: '#3fa9c6', faixas: ['#e8806f', '#3fa9c6', '#3697b2'], frontao: { h: .45, capa: '#e8806f' }, corpo: 12, telha: { tipo: 'laranja' } }),
  vao(1.7), // o portão azul do corredor
  terrea(2.2, '#f8e3a8', '#f8f2e0', '#eed48c', 'P', { H: 3.2, vaoAlto: 2.4, portas: '#fbf8ee', cunhal: '#f8e3a8', faixas: ['#f8e3a8', '#f8e3a8', '#eed48c'], frontao: { h: .15, topo: 'telhas', capa: '#eed48c' }, corpo: 6, telha: { tipo: 'velha' } }),
  terrea(5.2, '#f3da9c', '#c0714a', '#e6ca8e', 'J', { H: 4.1, madeira: '#fbfaf6', cunhal: '#f8ecc8', faixas: ['#f8ecc8', '#f3da9c', '#e6ca8e'], frontao: { h: .8, topo: 'telhas', capa: '#f8ecc8' }, corpo: 13, telha: { tipo: 'velha' } }), // 58
  terrea(6.4, '#f9f3ee', '#ee8270', '#b8454a', 'JJJ', { H: 4.3, barra: 1.2, madeira: '#fbfaf6', cunhal: '#ee8270', faixas: ['#ee8270', '#f9f3ee', '#ee8270'], frontao: { h: .75, topo: 'arco', cor: '#f9f3ee', capa: '#ee8270' }, estandartes: '#1f3fa0', corpo: 14, telha: { tipo: 'laranja' } }),
  vao(2.3), // o portão branco
  vao(9.5), // o terreno com tapume de madeira
  terrea(5.4, '#eff1d4', '#9aa878', '#e2e4c8', 'J', { H: 3.9, madeira: '#f8f8ee', cunhal: '#a3b083', faixas: ['#a3b083', '#eff1d4', '#a3b083'], enxaimel: '#a3b083', corpo: 13, telha: { tipo: 'laranja', fundos: true } }), // 34
  vao(1.5), // a grade
  vao(8), // a obra parada, com o tapume de zinco
];
vistasDoAlto(DE_LESTE, 'BeBBCLLBcCVV', 0); /* os fundos deste lado estão em quintais.js */ vistasDoAlto(DE_OESTE, 'LLCCECBEBBLL', 11);
const NA_PAREDE = [[32.9, 1], [43.7, 1], [57.4, 1], [72, 1], [88.4, 1], [30, -1], [55, -1], [67.5, -1], [83.2, -1]]; // lanternas nas fachadas, nos cheios entre os vãos: [s, lado]
export function luzesDaBarao({ chao }) {
  const lampioes = [], pontos = [], por = ([x, z], alto, r, f, tam) => { lampioes.push({ x, z, r, f }); pontos.push({ x, y: chao(x, z) + alto, z, tam }); };
  for (const [s, l] of NA_PAREDE) por(emBarao(s, l * (l > 0 ? 5.7 : 4.7)), 3.05, 8, .55, 1.6);
  for (const s of [22, 36, 50, 64, 78, 92]) { const [x, z] = emBarao(s, 0); lampioes.push({ x, z, r: 10.5, f: .42 }); } // sem postes (o usuário, 31/12/2026): a luz das casas
  for (const t of [-13, 0, 13]) { const [x, z] = emBarao(CRUZA, t); lampioes.push({ x, z, r: 10, f: .4 }); }
  return { lampioes, pontos };
}

// monta tudo, um pouco por passo. onde: { add } de quem recebe as peças
export function* barao({ onde, rua, aniso, celular, sol, rumoSol }) {
  const { fino, chao, ateGuia, cobre } = rua, obstaculos = [], cores = {}, cor = c => (cores[c] ||= new THREE.MeshLambertMaterial({ color: c })), soltas = new THREE.Group();
  const giro = -Math.atan2(R[1], R[0]); // o x da peça fica para a esquerda de quem desce (+t); o z, rua abaixo (+s)
  const por = (geo, mat, s, t, y) => { const [x, z] = emBarao(s, t), o = new THREE.Mesh(geo, typeof mat === 'string' ? cor(mat) : mat); o.position.set(x, y, z); o.rotation.y = giro; o.castShadow = o.receiveShadow = true; soltas.add(o); return o; };
  const caixa = (comp, h, larg, mat, s, t, sobre = 0) => por(new THREE.BoxGeometry(larg, h, comp), mat, s, t, chao(...emBarao(s, t)) + sobre + h / 2); // comp: ao longo da rua; larg: de través

  // ---------- o chão ----------
  const { s0, s1, t0, t1 } = FOLHA, S = s1 - s0, T = t1 - t0, e = celular ? 8 : 14, tela = document.createElement('canvas'); tela.width = Math.round(S * e); tela.height = Math.round(T * e);
  const g = tela.getContext('2d'), r = sorteio(77), ret = (a, b, c, d, q) => { g.fillStyle = q; g.fillRect(a, c, b - a, d - c); }; g.setTransform(e, 0, 0, e, -s0 * e, -t0 * e); // em metros: x é s, y é t
  ret(s0, s1, t0, t1, '#94a06c'); // os quintais
  for (let i = 0; i < 700; i++) { g.fillStyle = ['rgba(110,134,70,.35)', 'rgba(160,150,104,.3)', 'rgba(126,146,80,.35)'][i % 3]; g.beginPath(); g.ellipse(s0 + r() * S, t0 + r() * T, .6 + r() * 2.4, .5 + r() * 1.4, r() * 3, 0, 7); g.fill(); } ret(s0, 97, 7, t1, '#9a9387'); // do lado do calçadão, cimento (quintais.js)
  ret(s0, 97, -7, 8, '#b8b2a6'); ret(93, SUL + 1.5, t0, t1, '#b8b2a6'); // as calçadas
  for (const [a, b, c, d] of [[s0, 97, -7, -MEIA], [s0, 97, MEIA, 8], [93, 96, t0, t1], [102.8, SUL + 1, t0, t1]]) for (let i = 0; i < (b - a) * (d - c) * 1.2; i++) { g.fillStyle = r() < .5 ? 'rgba(80,74,64,.1)' : 'rgba(235,228,212,.12)'; g.beginPath(); g.arc(a + r() * (b - a), c + r() * (d - c), .15 + r() * .35, 0, 7); g.fill(); }
  const leito = (f, q) => { ret(s0, CRUZA, -MEIA - f, MEIA + f, q); ret(CRUZA - MEIA_C - f, CRUZA + MEIA_C + f, t0, t1, q); }; leito(.1, '#77736d'); leito(-.25, '#8f8b84');
  for (let i = 0; i < 260; i++) { const cruz = r() < .3, s = cruz ? CRUZA + (r() - .5) * 5 : s0 + r() * 82, t = cruz ? t0 + r() * T : (r() < .5 ? -1 : 1) * (.7 + r() * 2.2); g.fillStyle = r() < .6 ? `rgba(48,44,40,${(.05 + r() * .1).toFixed(3)})` : `rgba(214,204,186,${(.05 + r() * .08).toFixed(3)})`; g.beginPath(); g.ellipse(s, t, .3 + r() * 1.5, .15 + r() * .5, cruz ? 1.57 : 0, 0, 7); g.fill(); }
  for (let t = -MEIA + .45; t < MEIA - .3; t += .95) ret(93.2, 95.4, t, t + .5, 'rgba(236,234,226,.85)'); // a faixa de pedestres da esquina
  yield;
  const mapa = new THREE.CanvasTexture(tela); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso;
  { // a malha: larga longe das guias e certinha nelas, para o degrau ficar reto
    const corta = (a, b, passo, quinas) => { const l = [a, b, ...quinas.flatMap(q => [q - .03, q + .03])]; for (let v = a + passo; v < b - .01; v += passo) if (quinas.every(q => Math.abs(q - v) > .3)) l.push(v); return l.sort((p, q) => p - q); };
    const ls = [.5, 1, 1.5, 2.5, 3, 3.5, 4.5].map(d => s0 + d).concat(corta(s0, s1, 2, [CRUZA - MEIA_C, CRUZA + MEIA_C])).sort((a, b) => a - b), /* fina no começo, onde emenda na da praça */ lt = corta(t0, t1, 1.7, [-MEIA, MEIA]), pos = [], uv = [], tom = [], idx = [], n = lt.length;
    for (const s of ls) for (const t of lt) { const [x, z] = emBarao(s, t); pos.push(x, chao(x, z), z); uv.push((s - s0) / S, 1 - (t - t0) / T); tom.push(1, 1, 1, cobre(x, z)); }
    for (let i = 0; i < ls.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; if ([a, a + 1, b, b + 1].some(k => tom[k * 4 + 3] > 0)) idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); for (const [nome, l, k] of [['position', pos, 3], ['uv', uv, 2], ['color', tom, 4]]) geo.setAttribute(nome, new THREE.Float32BufferAttribute(l, k)); geo.setIndex(idx); geo.computeVertexNormals();
    const { normal } = geo.attributes; for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0); // plana: a luz não quebra na guia
    const folha = new THREE.Mesh(geo, pisoDePerto(mapa, S, T)); folha.receiveShadow = true; folha.renderOrder = 1.1; folha.name = 'barao'; onde.add(folha); barao.folha = folha;
  }
  { // as guias: amarelas do lado do restaurante e no fim, de pedra do outro (Street View)
    const naFrente = {}, guia = (a, b, larg, comp, s, t, c) => { const q = naFrente[c] ||= new THREE.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }); /* senão o chão da emenda, puxado para a frente, a encobre */ for (let k = a; k < b - .05; k += 1) { const l = Math.min(1, b - k) - .03, c = k + l / 2; caixa(comp ? l : larg, .2, comp ? larg : l, q, comp ? c : s, comp ? t : c, 0).position.y = fino(...emBarao(comp ? c : s, comp ? t : c)) + .075; } };
    const fim = CRUZA - MEIA_C, ini = 17.35; guia(ini, fim, .2, true, 0, MEIA + .06, '#d9a83c'); guia(ini, fim, .2, true, 0, -MEIA - .06, '#c9c4b8');
    guia(MEIA, 28, .2, false, fim - .06, 0, '#d9a83c'); guia(-28, -MEIA, .2, false, fim - .06, 0, '#d9a83c'); guia(-28, 28, .2, false, CRUZA + MEIA_C + .06, 0, '#d2a548');
  }
  yield;

  // ---------- as casas ----------
  const px = celular ? 34 : 50, linha = (a, b, casas) => ({ a, b, casas, rua: chao, recuo: 0, de: 0, ate: Math.hypot(b[0] - a[0], b[1] - a[1]), semVista: true, px });
  const quadras = [linha(emBarao(...LESTE.a), emBarao(...LESTE.b), DE_LESTE), linha(emBarao(...OESTE.a), emBarao(...OESTE.b), DE_OESTE)];
  const casas = yield* casario(fino, false, quadras), sombrear = o => { o.traverse(x => { if (x.isMesh) { x.receiveShadow = true; x.castShadow = !x.userData.soRecebe; } }); onde.add(o); return o; }; yield;
  const solidos = [sombrear(fundir(casas.lisos))]; yield; solidos.push(sombrear(fundir(casas.pintados))); yield; sombrear(juntarFachadas(casas.relevos)); yield;

  // ---------- o que há entre as casas ----------
  // onde ficou cada vão: { s: o meio, t: a linha das fachadas, L }
  const lugar = (fila, casas_, i) => { const l = Math.hypot(fila.b[0] - fila.a[0], fila.b[1] - fila.a[1]), k = l / casas_.reduce((q, c) => q + c.larg, 0), antes = casas_.slice(0, i).reduce((q, c) => q + c.larg, 0) + casas_[i].larg / 2, f = antes * k / l; return { s: fila.a[0] + (fila.b[0] - fila.a[0]) * f, t: fila.a[1] + (fila.b[1] - fila.a[1]) * f, L: casas_[i].larg * k }; };
  const vazios = (fila, l) => l.flatMap((c, i) => (c.parede ? [] : [lugar(fila, l, i)])), [portaozinho] = vazios(LESTE, DE_LESTE), [azul, branco, terreno, grade, obra] = vazios(OESTE, DE_OESTE);
  const barras = (l, q, h, passo = .16, sobre = .08) => { const n = Math.floor((l.L - .5) / passo); for (let i = 0; i <= n; i++) caixa(.035, h, .035, q, l.s - (l.L - .5) / 2 + i * passo, l.t, sobre); for (const k of [.06, .5, .96]) caixa(l.L - .5, .05, .05, q, l.s, l.t, sobre + h * k); };
  { // o portãozinho branco entre a casa salmão e a amarela, com a casinha de trás
    const { s, t, L } = portaozinho; for (const l of [-1, 1]) caixa(.34, 2.1, .34, '#fbf9f3', s + l * (L / 2 - .17), t + .2); caixa(L - .6, 1.05, .08, '#f6f4ee', s, t + .2); barras({ s, t: t + .2, L: L - .3 }, '#fbfbf7', .5, .14, 1.05);
    caixa(L, 3.2, .3, '#fbf6ea', s, t + 7); caixa(.8, 1.2, .1, '#5a6570', s, t + 6.82, 1.2); caixa(L, .04, 7, '#c9c2b4', s, t + 3.6, .01);
  }
  { // o corredor da casa azul e o portão da rosa
    barras({ ...azul, t: azul.t - .2 }, '#2f6f9c', 2.2); caixa(azul.L, 3.4, .2, '#e9e2d2', azul.s, azul.t - 6);
    for (const l of [-1, 1]) caixa(.4, 2.5, .4, '#e8705f', branco.s + l * (branco.L / 2 - .2), branco.t - .2); caixa(branco.L - .8, 1.7, .07, '#f6f5f0', branco.s, branco.t - .2, .06); for (let k = -3; k <= 3; k++) for (const l of [-1, 1]) { const o = caixa(.05, 1.6, .09, '#cfd2d2', branco.s + k * (branco.L - 1) / 7, branco.t - .18, .1); o.rotation.x = l * .5; }
    caixa(branco.L, 3.6, .25, '#f7f1ec', branco.s, branco.t - 8); caixa(branco.L, .25, .35, '#ee8270', branco.s, branco.t - 8, 3.6);
  }
  yield;
  { // o terreno vazio: as chapas de compensado, cada uma de um tom, e o mato atrás
    const { s, t, L } = terreno, n = Math.round(L / 1.22), T2 = 256, c = document.createElement('canvas'); c.width = T2; c.height = T2; const k = c.getContext('2d');
    k.fillStyle = '#c59763'; k.fillRect(0, 0, T2, T2); for (let i = 0; i < 260; i++) { k.fillStyle = r() < .5 ? 'rgba(120,74,36,.14)' : 'rgba(240,206,158,.16)'; k.fillRect(r() * T2, r() * T2, 2 + r() * 5, 30 + r() * 140); } k.fillStyle = 'rgba(70,44,24,.4)'; k.fillRect(0, 0, 4, T2); k.fillRect(0, T2 - 30, T2, 30);
    const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; const mat = new THREE.MeshLambertMaterial({ map: m });
    for (let i = 0; i < n; i++) caixa(L / n - .02, 2.35 + (i * 7 % 3) * .07, .05, mat, s - L / 2 + L * (i + .5) / n, t - .1 - (i % 2) * .05, .02);
    const tijolo = '#a9704c'; caixa(.22, 3.6, 13, tijolo, s - L / 2 + .15, t - 6.8); for (let i = 0; i < 5; i++) caixa(.26, 3.7, .26, '#9d9184', s - L / 2 + .14, t - .8 - i * 3); // o muro de tijolo do vizinho
  }
  { // a grade da casa 34 e a obra parada: o zinco na frente, os três vãos de concreto e a parede alta de reboco atrás
    barras({ ...grade, t: grade.t - .2 }, '#e9ebdc', 2.3); caixa(grade.L, 3, .2, '#e6e8cc', grade.s, grade.t - 9);
    const { s, t, L } = obra, concreto = '#a59c8c', zinco = '#c3c4c2', n = Math.round(L / .5); for (let i = 0; i < n; i++) caixa(L / n - .03, 2.25, .05 + (i % 2) * .05, i % 5 ? zinco : '#a9785c', s - L / 2 + L * (i + .5) / n, t - .05, .03);
    for (let i = 0; i <= 3; i++) caixa(.4, 4.1, .4, concreto, s - L / 2 + .2 + (L - .4) * i / 3, t - 1.1); caixa(L, .5, .45, concreto, s, t - 1.1, 3.7); caixa(L, .3, 8.5, '#968d7e', s, t - 5.2, 4.2); caixa(L, 1.1, .2, '#9b7a62', s, t - 1.05, 0); caixa(L, 4.2, .25, '#8c8375', s, t - 9.3); for (const l of [-1, 1]) caixa(.25, 4.2, 8.4, '#b1a898', s + l * (L / 2 - .13), t - 5.2);
    for (let i = 0; i < 5; i++) caixa(.03, .9, .03, '#7a4a34', s - L / 2 + .8 + i * 1.5, t - 1.1, 4.5);
  }
  yield;
  // ---------- as árvores do terreno ----------
  const mata = bosque(onde, { sol, rumoSol }); [[terreno.s + 1.5, terreno.t - 7, 2.6, 5.2, 'densa'], [terreno.s - 2.2, terreno.t - 9, 2, 4, 'rala'], [terreno.s + 3, terreno.t - 11.5, 2.2, 4.6, 'densa']].forEach(([s, t, Rc, H, jeito], i) => { const [x, z] = emBarao(s, t); mata.plantar({ x, y: chao(x, z), z, R: Rc, H, jeito, semente: 2300 + i * 19, chao }); });
  mata.pronto(); yield;
  fundir(soltas); onde.add(soltas); solidos.push(soltas); yield;
  g.setTransform(1, 0, 0, 1, 0, 0); { const [ax, az] = [U[0], U[1]], [bx, bz] = [R[0], R[1]]; g.setTransform(ax * e, bx * e, az * e, bz * e, (-(O[0] * ax + O[1] * az) - s0) * e, (-(O[0] * bx + O[1] * bz) - t0) * e); } // de x, z do mundo para a folha
  assentar(g, [...casas.plantas.map(p => ({ p: planta(p.x, p.z, p.fz, -p.fx, p.L + .1, p.D), vai: 1, f: .5 })), ...obstaculos.map(({ x, z }) => ({ x, z, r: .3, vai: .8, f: .5 }))]); mapa.needsUpdate = true;
  // de longe o relevo das fachadas vira pintura
  const miudos = []; casas.relevos.children.forEach(o => o.traverse(x => { if (!x.isMesh) return; x.updateWorldMatrix(true, false); const b = x.boundingSphere || (x.geometry.computeBoundingSphere(), x.geometry.boundingSphere); miudos.push({ o: x, meio: b.center.clone().applyMatrix4(x.matrixWorld), ate: b.radius + (x.userData.afastar ? 45 : 130) }); }));
  const longe = camera => { for (const m of miudos) { const perto = camera.position.distanceTo(m.meio) < m.ate; if (m.o.userData.afastar) m.o.userData.afastar(!perto); else m.o.visible = perto; } };
  return { longe, alvos: [barao.folha, soltas], solidos, obstaculos, plantas: casas.plantas, mata };
}
