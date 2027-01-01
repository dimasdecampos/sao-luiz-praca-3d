// O calçadão (R. 31 de Março), da praça à R. Domingues de Castro, e a pracinha do coretinho (Praça Euclides Vaz da Cunha). Tudo num nível só, o da calçada: os degraus
// ficam nas duas pontas (Street View, 2025 e 2026). Lugares e larguras pelo voo de Edson Nagase (abr. 2024) posto em planta; fachadas pelas fotos dos comércios. Metros da R. Barão (barao.js).
import * as THREE from 'three';
import { casa, casario } from './casario.js';
import { terrea, sobrado } from './carvalho.js';
import { pisoDePerto } from './praca.js';
import { vistasDoAlto } from './telhados.js';
import { bosque } from './arvores.js';
import { jerivas } from './jerivas.js';
import { fundir } from './leve.js';
import { juntarFachadas } from './relevo.js';
import { brilho } from './noite.js';
import { assentar, planta, sorteio } from './tempo.js';
import { emBarao, O, U, R, FOLHA_M, eixoM, CORETINHO } from './barao.js';

// as linhas das fachadas (t em cada s): a do Encanto Bar, a da Smidi e o fundo da pracinha
export const ladoA = s => 56.9 + 4.5 * (s - 3) / 91.6, ladoB = s => 65.8 + 3.8 * (s - 8.6) / 86;
const FUNDO = 84.3, NORTE_P = 19, SUL_P = 47.4; // a pracinha: do lado da Balacobaco ao da casa creme
const vao = larg => ({ larg });

// ---------- do lado do Encanto Bar, da Domingues de Castro para a praça ----------
const LADO_A = [
  vao(1.6), // o portão branco
  terrea(6.3, '#e4f0d8', '#f6f4ea', '#c2b394', 'OPJ', { H: 4.2, barra: 1.1, tijolinhos: '#b3a79c', portas: '#f4f1e8', madeira: '#fbfaf4', cunhal: '#e4f0d8', faixas: ['#e4f0d8', '#e4f0d8', '#d6e6c6'], frontao: { h: 1.15, cor: '#e4f0d8', capa: '#ef7a4a' }, toldos: [[0, 0, '#b9b4a6', 'DOCERIA DOCE RECANTO', '#2c2a28']], corpo: 17, telha: { tipo: 'palha', borda: '#efece2', caiada: .34 } }),
  terrea(9, '#eef0dd', '#f7f6f0', '#c6b58e', 'PJPJ', { H: 4.3, barra: 1.25, tijolinhos: '#a49472', portas: '#fbfaf6', filete: '#d8d8d0', madeira: '#6f9a78', cunhal: '#eef0dd', faixas: ['#cfd8b4', '#eef0dd', '#dfe3c8'], corpo: 9.5, telha: { tipo: 'palha' }, puxados: [{ x: -1.6, L: 5.6, z: 9.5, D: 7.5, H: 3.6, telha: 'barro' }, { x: 2.7, L: 3.4, z: 9.5, D: 6.5, H: 3.4, telha: 'laranja', fundos: true }] }),
  terrea(4.8, '#f4f4f1', '#e6e6e1', '#dedfda', 'P', { H: 5.6, plano: true, vaoAlto: 2.9, portas: '#8d9092', filete: '#c9cccd', cunhal: '#f4f4f1', faixas: ['#e6e6e1', '#f4f4f1', '#e6e6e1'], frontao: { h: .3, cor: '#f4f4f1', capa: '#e2e2dc' }, corpo: 17, laje: '#dcdad2' }), // a parte baixa do prédio do Banco do Brasil
  terrea(10.6, '#f4f4f1', '#e6e6e1', '#dedfda', 'OOO', { H: 5.6, vaoAlto: 2.9, portas: '#4a4e50', cunhal: '#e9e9e4', faixas: ['#e6e6e1', '#f4f4f1', '#e6e6e1'], corpo: 20, telha: { tipo: 'escura', fundos: true, borda: '#efeee8' } }),
  terrea(6.9, '#ee9440', '#b5382e', '#a8452f', 'OO', { H: 4.6, barra: 1, portas: '#7a2a24', cunhal: '#ee9440', faixas: ['#b5382e', '#ee9440', '#d9802e'], toldos: [[0, 0, '#b3292b', '', '#fff'], [1, 1, '#c23a34', 'BAR', '#fff3d8']], corpo: 14, telha: { tipo: 'laranja', borda: '#efece2', caiada: .34 } }),
  terrea(6.4, '#f3f1ea', '#2f63ae', '#2c4f94', 'OO', { H: 4, portas: '#24407c', cunhal: '#2f63ae', faixas: ['#2f63ae', '#f3f1ea', '#dfe2e6'], frontao: { h: .5, cor: '#f3f1ea', capa: '#2f63ae' }, toldos: [[0, 1, '#2a4aa0', '', '#fff']], corpo: 11, telha: { tipo: 'cinza' } }),
  terrea(5.8, '#f7f5ee', '#3f86c4', '#8fb4d0', 'PO', { H: 4, portas: '#3f86c4', cunhal: '#f7f5ee', faixas: ['#2f74b4', '#f7f5ee', '#e6e4da'], beiral: '#2f74b4', toldos: [[1, 1, '#3558b0', '', '#fff']], corpo: 11, telha: { tipo: 'cinza', borda: '#e9e7e0', caiada: .3 } }),
  casa(17.35, 2, '#f3f4ee', '#68ab38', '#4f9440', 'OPOOPOPO', { loja: 'bar', cima: 'JJJJJJJJ', alto: .92, portas: '#3f8a3a', madeira: '#eef4ea', cunhal: '#68ab38', faixas: ['#68ab38', '#f3f4ee', '#68ab38'], beiral: '#4f9440', corpo: 12, toldos: [[0, 2, '#2f9a4c', 'PORÇÕES · PETISCOS', '#f4fbf0'], [3, 5, '#2f9a4c', 'CANTO BAR E LANCHONETE', '#f4fbf0'], [6, 7, '#2f9a4c', 'PIZZA · SALGADOS', '#f4fbf0']], telha: { tipo: 'palha' } }), // os fundos do Encanto Bar, ao longo da rua
];
const A0 = 86.6;
// ---------- do lado da Smidi, da praça para a Domingues de Castro ----------
const BALACOBACO = [
  sobrado(10.4, '#efa468', '#c5302c', '#4f2826', 'OOPO', 'OOOO', { alto: .92, H: 8.8, barra: 1.1, portas: '#a92a26', madeira: '#f4efe6', sacada: '#efe9dc', cunhal: '#c5302c', faixas: ['#c5302c', '#efa468', '#f3ead8'], beiral: '#c5302c', toldos: [[0, 1, '#efe4cc', 'BALACOBACO', '#b5302a'], [2, 3, '#efe4cc', 'LUIZENSE', '#b5302a']],
    lateralDireita: 'OJJPJ', aoLado: { sacada: null, cima: 'JJJJJ' }, corpo: 15, telha: { tipo: 'velha', dir: true, capa: '#efebe2' } }),
];
const LADO_B = [
  terrea(5.8, '#f8eecb', '#79c3d6', '#8c2f2b', 'JJ', { H: 4, barra: 1.15, madeira: '#fbfdfd', cunhal: '#f8eecb', faixas: ['#e9dcb0', '#f8eecb', '#e9dcb0'], lateral: 'JJ', corpo: 6.4, telha: { tipo: 'laranja', esq: true } }), // a esquina de baixo da pracinha
  terrea(5.5, '#bfe092', '#6a479c', '#6a479c', 'OO', { H: 4, portas: '#3a2a4c', cunhal: '#6a479c', faixas: ['#4f8f3c', '#bfe092', '#a8cc7c'], beiral: '#2f6f5a', toldos: [[0, 1, '#62b83c', 'Tropical Sorvetes', '#ffb3d2']], corpo: 6.4, telha: { tipo: 'laranja' } }),
  sobrado(5.9, '#eab0b2', '#8a2f3a', '#c98088', 'PO', 'JJ', { alto: .8, portas: '#7a2a34', madeira: '#f6f1ec', cunhal: '#eab0b2', faixas: ['#8a2f3a', '#eab0b2', '#d99a9e'], corpo: 7, telha: { tipo: 'laranja' }, puxados: [{ x: 0, L: 5.2, z: 7, D: 6, H: 4.4, telha: 'mista' }] }),
  terrea(14, '#f7f5ee', '#8a5a3c', '#d2cabb', 'PJOPJ', { H: 4.3, barra: 1, portas: '#6f4430', madeira: '#fbfaf6', cunhal: '#f7f5ee', faixas: ['#8a5a3c', '#f7f5ee', '#e6e0d2'], beiral: '#7a4c34', toldos: [[2, 2, '#e9dfc8', '', '#5a4a3a']], corpo: 11, telha: { tipo: 'palha' } }),
];
// ---------- o fundo da pracinha (de frente para o calçadão) e o lado de baixo dela ----------
const FUNDOS = [
  sobrado(6.6, '#f6f5f0', '#7a3b26', '#9d978c', 'JPJ', 'JJJ', { alto: .72, portas: '#6a3222', madeira: '#8a4a30', cunhal: '#f6f5f0', faixas: ['#e6e3da', '#f6f5f0', '#e6e3da'], corpo: 11, telha: { tipo: 'barro' } }),
  terrea(3.6, '#3b8a72', '#e07a2e', '#6e2a2c', 'OO', { H: 3.7, portas: '#a82a32', cunhal: '#e07a2e', faixas: ['#e07a2e', '#3b8a72', '#2f7560'], toldos: [[0, 1, '#f0982e', 'Digital Garden', '#5a2450']], corpo: 11, telha: { tipo: 'barro' } }),
  terrea(5, '#f0a27c', '#f3c6a2', '#8a4a34', 'PU', { H: 3.8, barra: 1.2, arco: true, portas: '#5a2f22', folha: '#4a2a20', ripas: '#2f1a14', cunhal: '#f0a27c', faixas: ['#a86a4c', '#f0a27c', '#e08f68'], empena: '#cfe0ea', corpo: 11, telha: { tipo: 'palha' } }),
  terrea(6.2, '#93c7e8', '#f2f6f8', '#6aa6cf', '.PJ', { H: 3.6, plano: true, barra: 1, portas: '#5a2a30', madeira: '#f6f8f8', cunhal: '#93c7e8', faixas: ['#2f6f9c', '#93c7e8', '#7ab4da'], corpo: 11, laje: '#d3d6d6' }), // a casa azul listrada
  terrea(5.9, '#f6c12e', '#c5302c', '#c5302c', 'OJ', { H: 3.9, barra: .7, portas: '#a92a26', madeira: '#2f62ae', cunhal: '#2f62ae', faixas: ['#c5302c', '#f6c12e', '#e6ae22'], toldos: [[0, 0, '#cf2f34', 'Sorveteria da Pracinha', '#ffe36a']], corpo: 10, telha: { tipo: 'barro' } }),
];
const EMBAIXO = [
  terrea(5.4, '#f3d03c', '#6a3a24', '#d9b22e', 'OP', { H: 4, portas: '#4a2a1c', cunhal: '#f3d03c', faixas: ['#6a3a24', '#f3d03c', '#dcb82e'], corpo: 9, telha: { tipo: 'velha' } }),
  terrea(4.6, '#c23a38', '#8a2422', '#8a2422', 'O.', { H: 3.8, portas: '#5a1c1a', cunhal: '#c23a38', faixas: ['#f4efe6', '#c23a38', '#a8302e'], toldos: [[0, 1, '#a81f26', 'SR. PASTEL', '#ffd94a']], corpo: 9, telha: { tipo: 'palha' } }),
];
vistasDoAlto(FUNDOS, 'bvC.b', 0); // os fundos, em quintais.js

const JERIVAS = [[24.6, 8.2], [40.5, 7.4], [56.4, 8], [73.4, 7.6], [90.4, 8.4]]; // os do meio da rua, cada um com os bancos em volta: [s, altura do tronco]
const ARVORES = [[21.6, 9, 2.3, 5, 'densa'], [21.8, 14.6, 2.1, 4.6, 'rala'], [22.4, 19, 2, 4.4, 'rala'], [43.6, 8.2, 2.2, 4.8, 'densa'], [44, 13, 2.5, 5.2, 'densa'], [43.4, 18, 2.3, 4.8, 'densa']]; // na pracinha: s, metros a partir do meio da rua, copa, altura
const no = (s, w) => emBarao(s, eixoM(s) + w);
const PAREDE = [[1, 22], [1, 33], [-1, 13], [-1, 18.2], [-1, 34.8], [-1, 41.3], [-1, 58], [-1, 74], [1, 50], [1, 62], [1, 73], [1, 84]]; // lanternas nas fachadas, nos cheios entre os vãos: [lado, s]
export function luzesDoCalcadao({ chao }) {
  const lampioes = [], pontos = [];
  for (const [l, s] of PAREDE) { if (l > 0 && s > 20 && s < 47) continue; const [x, z] = emBarao(s, l > 0 ? ladoB(s) - .5 : ladoA(s) + .5); lampioes.push({ x, z, r: 8.5, f: .5 }); pontos.push({ x, y: chao(x, z) + 3.1, z, tam: 1.5 }); }
  for (let s = 6; s < 95; s += 11) { const [x, z] = no(s, 0); lampioes.push({ x, z, r: 10, f: .38 }); }
  for (const s of [22, 32, 42]) { const [x, z] = emBarao(s, FUNDO - .8); lampioes.push({ x, z, r: 9, f: .45 }); }
  { const [x, z] = emBarao(CORETINHO.s, CORETINHO.t); lampioes.push({ x, z, r: 11, f: .8 }); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3, [px, pz] = emBarao(CORETINHO.s + Math.cos(a) * 1.9, CORETINHO.t + Math.sin(a) * 1.9); pontos.push({ x: px, y: chao(px, pz) + 3.05, z: pz, tam: 1.1 }); } }
  for (const t of [70, 76]) { const [x, z] = emBarao(NORTE_P + 1.2, t); lampioes.push({ x, z, r: 8, f: .5 }); } // a lateral da Balacobaco
  return { lampioes, pontos };
}
export const AREAS_DO_CALCADAO = [
  [[-4, 56.6], [-4, 64.6], [8.6, 65.4], [96, 69.1], [96, 62], [3, 57.4]].map(([s, t]) => emBarao(s, t)),
  [[NORTE_P + .5, 64], [NORTE_P + .5, FUNDO - .5], [SUL_P - .5, FUNDO - .5], [SUL_P - .5, 64]].map(([s, t]) => emBarao(s, t)), // a pracinha
];

export function* calcadao({ onde, rua, aniso, celular, sol, rumoSol }) {
  const { fino, chao, cobre } = rua, cores = {}, cor = c => (cores[c] ||= new THREE.MeshLambertMaterial({ color: c })), soltas = new THREE.Group(), pinturas = new THREE.Group(), obstaculos = [];
  const giro = Math.atan2(U[0], U[1]); // nas peças o x vai para +t e o z para +s
  const por = (geo, mat, s, t, y) => { const [x, z] = emBarao(s, t), o = new THREE.Mesh(geo, typeof mat === 'string' ? cor(mat) : mat); o.position.set(x, y, z); o.rotation.y = giro; o.castShadow = o.receiveShadow = true; soltas.add(o); return o; };
  const caixa = (ds, h, dt, mat, s, t, sobre = 0) => por(new THREE.BoxGeometry(dt, h, ds), mat, s, t, chao(...emBarao(s, t)) + sobre + h / 2);
  const barreira = (s, t, r) => { const [x, z] = emBarao(s, t); obstaculos.push({ x, z, r }); };
  const quadro = (s, t, y, w, h, vira, desenhar) => { const c = document.createElement('canvas'), q = 80; c.width = Math.round(w * q); c.height = Math.round(h * q); const k = c.getContext('2d'); k.scale(q, q); desenhar(k, w, h); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; const [x, z] = emBarao(s, t), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: m, alphaTest: .4, side: THREE.DoubleSide })); o.position.set(x, chao(x, z) + y, z); o.rotation.y = giro + vira; o.receiveShadow = true; pinturas.add(o); return o; }; // vira: 0 olha para +s; PI/2, para +t

  // ---------- o chão: um piso só, de fachada a fachada, com o desenho amarelo da pracinha ----------
  const { s0, s1, w0, w1 } = FOLHA_M, e = celular ? 8 : 14, tela = document.createElement('canvas'); tela.width = Math.round((s1 - s0) * e); tela.height = Math.round((w1 - w0) * e);
  const g = tela.getContext('2d'), r = sorteio(311), ret = (a, b, c, d, q) => { g.fillStyle = q; g.fillRect(a, c, b - a, d - c); }; g.setTransform(e, 0, 0, e, -s0 * e, -w0 * e); // x é s; y, metros a partir do meio da rua
  ret(s0, s1, w0, w1, '#9a9387'); const P0 = NORTE_P - .2, P1 = SUL_P + .2, PW = 22.6;
  ret(s0, s1, -4.9, 4.9, '#9c968c'); ret(P0, P1, 0, PW, '#9c968c');
  { // o que se vê do alto: só um filete em volta da pracinha, sem guia; dentro, o losango amarelo do coretinho e as faixas que saem dele
    const cs = CORETINHO.s, cw = CORETINHO.t - eixoM(cs); g.strokeStyle = '#c4bdae'; g.lineWidth = .22; g.strokeRect(NORTE_P + 1.4, 4.7, SUL_P - NORTE_P - 2.8, 15.6);
    g.strokeStyle = '#c9a955'; g.lineJoin = 'miter'; g.lineWidth = .8; const l = 5.2; g.beginPath(); g.moveTo(cs - l, cw); g.lineTo(cs, cw - l); g.lineTo(cs + l, cw); g.lineTo(cs, cw + l); g.closePath(); g.stroke();
    for (const [a, b, c, d] of [[cs - l, cw, NORTE_P + 1.4, cw], [cs + l, cw, SUL_P - 1.4, cw], [cs, cw - l, cs, 4.7], [cs, cw + l, cs, 20.3]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  }
  const gastar = (a, b, c, d, n) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < .6 ? `rgba(48,44,40,${(.05 + r() * .1).toFixed(3)})` : `rgba(214,204,186,${(.05 + r() * .08).toFixed(3)})`; g.beginPath(); g.ellipse(a + r() * (b - a), c + r() * (d - c), .3 + r() * 1.5, .2 + r() * .6, 0, 0, 7); g.fill(); } }; gastar(s0, s1, -4.4, 4.4, 260); gastar(P0, P1, 4.4, 21, 170);
  yield;
  const mapa = new THREE.CanvasTexture(tela); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso; let piso;
  {
    const corta = (a, b, passo) => { const l = []; for (let v = a; v < b - .01; v += passo) l.push(v); l.push(b); return l; }, ls = corta(s0, s1, 2.2), lw = corta(w0, w1, 2.4), pos = [], uv = [], tom = [], normal = [], idx = [], n = lw.length;
    for (const s of ls) for (const w of lw) { const [x, z] = no(s, w); pos.push(x, chao(x, z), z); uv.push((s - s0) / (s1 - s0), 1 - (w - w0) / (w1 - w0)); normal.push(0, 1, 0); tom.push(1, 1, 1, cobre(x, z)); }
    for (let i = 0; i < ls.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); for (const [k, l, q] of [['position', pos, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', tom, 4]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(l, q)); geo.setIndex(idx);
    piso = new THREE.Mesh(geo, pisoDePerto(mapa, s1 - s0, w1 - w0)); piso.receiveShadow = true; piso.renderOrder = 1.1; piso.name = 'calcadao'; onde.add(piso);
  }
  yield;

  // ---------- as casas ----------
  const px = celular ? 32 : 48, larg = l => l.reduce((q, c) => q + c.larg, 0), linha = (a, b, casas) => { const p = emBarao(...a), q = emBarao(...b); return { a: p, b: q, casas, rua: chao, recuo: 0, de: 0, ate: Math.hypot(q[0] - p[0], q[1] - p[1]), semVista: true, px }; };
  const A1 = A0 - larg(LADO_A), quadras = [
    linha([A0, ladoA(A0)], [A1, ladoA(A1)], LADO_A), linha([8.6, ladoB(8.6)], [NORTE_P, ladoB(NORTE_P)], BALACOBACO), linha([SUL_P, ladoB(SUL_P)], [78.6, ladoB(78.6)], LADO_B),
    linha([NORTE_P + .3, FUNDO], [SUL_P - .2, FUNDO], FUNDOS), linha([SUL_P, FUNDO], [SUL_P, ladoB(SUL_P) + 6.5], EMBAIXO)];
  const casas = yield* casario(fino, false, quadras), sombrear = o => { o.traverse(x => { if (x.isMesh) { x.receiveShadow = true; x.castShadow = !x.userData.soRecebe; } }); onde.add(o); return o; }; yield;
  const solidos = [sombrear(fundir(casas.lisos))]; yield; solidos.push(sombrear(fundir(casas.pintados))); yield; sombrear(juntarFachadas(casas.relevos)); yield;

  // ---------- o que cada fachada tem de seu ----------
  const deA = i => { const k = LADO_A.slice(0, i).reduce((q, c) => q + c.larg, 0); return A0 - k - LADO_A[i].larg / 2; }, texto = (t, fundo, tinta, fonte) => (k, w, h) => { if (fundo) { k.fillStyle = fundo; k.fillRect(0, 0, w, h); } k.fillStyle = tinta; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = fonte.replace('{}', h * .66); k.fillText(t, w / 2, h * .54, w - .16); };
  { // o portão branco, entre a Casa Santo Antônio e a doceria
    { // a doceria (foto do usuário, 31/12/2026): a parede do lado verde, com a beirada laranja que desce em curva, e o painel laranja no alto da frente
      const c = LADO_A[1], sL = A0 - 1.6 + .04, tF = ladoA(sL), y = chao(...emBarao(sL, tF)), f = new THREE.Shape(), alto = 5.45, baixo = 4.25; f.moveTo(0, 0); f.lineTo(0, alto); f.lineTo(.55, alto); f.quadraticCurveTo(.75, baixo + .1, 2, baixo); f.lineTo(9, baixo); f.lineTo(9, 0);
      const lado = por(new THREE.ExtrudeGeometry(f, { depth: .1, bevelEnabled: false, curveSegments: 10 }), '#9ccb45', sL, tF, y); lado.rotation.y = giro + Math.PI; caixa(.14, .95, 9, '#3f6b4a', sL + .02, tF - 4.5);
      const borda = [[0, alto], [.55, alto], [.62, alto - .45], [.85, baixo + .4], [1.3, baixo + .12], [2, baixo], [9, baixo]]; for (let i = 1; i < borda.length; i++) { const [a, b] = borda[i - 1], [q, r3] = borda[i], l = Math.hypot(q - a, r3 - b), o = por(new THREE.BoxGeometry(l + .06, .13, .26), '#ef7a4a', sL + .02, tF - (a + q) / 2, y + (b + r3) / 2 + .03); o.rotation.set(0, giro + Math.PI, 0); o.rotateZ(Math.atan2(r3 - b, q - a)); }
      const sF = deA(1), tP = ladoA(sF) + .08; for (const [ds, h, w, y0] of [[0, .16, c.larg - .9, 4.42], [0, .16, c.larg - .9, 5.02], [-(c.larg - 1.06) / 2, .76, .16, 4.42], [(c.larg - 1.06) / 2, .76, .16, 4.42]]) caixa(w, h, .1, '#ef7a4a', sF + ds, tP, y0);
    }
    const s = deA(0), t = ladoA(s); for (let i = 0; i <= 10; i++) caixa(.035, 2.3, .035, '#f4f3ec', s - .7 + i * .14, t - .1, .05); for (const y of [.15, 1.2, 2.3]) caixa(1.5, .05, .05, '#f4f3ec', s, t - .1, y); caixa(1.6, 3.2, .2, '#8fbf3f', s, t - 7);
  }
  { // o Banco do Brasil: o frontão curvo em degraus, as janelinhas gradeadas no alto, as pilastras, o totem e a placa
    const s = deA(4), t = ladoA(s), y = chao(...emBarao(s, t)), L = 10.6, B = 5.6, f = new THREE.Shape(); f.moveTo(-L / 2, 0); f.lineTo(-L / 2, .9); f.quadraticCurveTo(-L / 2 + 1.1, .95, -L / 2 + 1.7, 1.7); f.quadraticCurveTo(-L / 2 + 2, 2.1, -2.2, 2.2); f.lineTo(-2.2, 2.6); f.lineTo(2.2, 2.6); f.lineTo(2.2, 2.2); f.quadraticCurveTo(L / 2 - 2, 2.1, L / 2 - 1.7, 1.7); f.quadraticCurveTo(L / 2 - 1.1, .95, L / 2, .9); f.lineTo(L / 2, 0);
    const o = por(new THREE.ExtrudeGeometry(f, { depth: .4, bevelEnabled: false, curveSegments: 8 }), '#f4f4f1', s, t - .28, y + B); o.rotation.y = giro + Math.PI / 2; caixa(4.6, .14, .6, '#e2e2dc', s, t - .05, B + 2.58); caixa(L + 4.8, .16, .3, '#e2e2dc', s + 2.4, t + .08, B - .05); caixa(L, .1, .2, '#e2e2dc', s, t + .06, B - .75);
    for (const q of [-L / 2 + .3, -1.75, 1.75, L / 2 - .3]) { caixa(.55, B + .9, .14, '#eaeae5', s + q, t + .07); caixa(.62, .5, .2, '#dededa', s + q, t + .08); }
    for (const q of [-3.4, 0, 3.4]) { caixa(1.75, .85, .1, '#e2e2dc', s + q, t + .06, 3.55); caixa(1.5, .62, .12, '#2c3134', s + q, t + .07, 3.66); for (const k of [-.38, 0, .38]) caixa(.04, .62, .15, '#d9dad6', s + q + k, t + .07, 3.66); caixa(1.5, .04, .15, '#d9dad6', s + q, t + .07, 3.96); }
    caixa(.42, 2.4, .16, '#f5cf1e', s + 4.35, t + .12, .1); caixa(.08, .6, .75, '#f5cf1e', s - 1.75, t + .55, 3.1); for (const l of [-1, 1]) quadro(s - 1.75 + l * .05, t + .55, 3.4, .6, .45, l > 0 ? 0 : Math.PI, texto('BB', null, '#20409a', '900 {}px Arial, sans-serif'));
    quadro(s + 4.35, t + .22, 1.3, 2.2, .3, Math.PI / 2, texto('Autoatendimento', null, '#2a2a2a', '700 {}px Arial, sans-serif')).rotation.set(0, giro + Math.PI / 2, Math.PI / 2, 'YXZ');
  }
  { // o toldo do lado da Casa Santo Antônio (a casa está em domingues.js)
    const s = 91.1, t = 61.42; const o = caixa(3, .06, 1.2, '#e9e6da', s, t + .6, 2.95); o.rotation.z = -.3; caixa(3, .34, .05, '#e9e6da', s, t + 1.18, 2.5); quadro(s, t + 1.22, 2.67, 2.9, .3, Math.PI / 2, texto('CASA SANTO ANTÔNIO', '#e9e6da', '#4a4a48', '700 {}px Arial, sans-serif'));
  }
  { // a casa azul: a platibanda em dois degraus com as listras, o cobogó, a grade e o zigue-zague amarelo e preto embaixo
    const s = NORTE_P + .3 + (6.6 + 3.6 + 5 + 3.1) * (SUL_P - NORTE_P - .5) / larg(FUNDOS), t = FUNDO; for (const [ds, w, h] of [[-1.55, 3.1, 1.5], [1.55, 3.1, 2.3]]) { caixa(w, h, .3, '#93c7e8', s + ds, t + .1, 3.6); for (let k = .25; k < h; k += .42) caixa(w + .02, .16, .36, '#2f6f9c', s + ds, t + .1, 3.6 + k); }
    caixa(6.1, .14, 1.4, '#2f6f9c', s, t - .55, 3.35);
    quadro(s - 2, t - .14, 2.1, 1.7, 2, -Math.PI / 2, (k, w, h) => { k.fillStyle = '#c7ccd0'; k.fillRect(0, 0, w, h); k.fillStyle = '#4b565e'; for (let x = 0; x < 6; x++) for (let y = 0; y < 7; y++) { k.beginPath(); k.arc((x + .5) * w / 6, (y + .5) * h / 7, .1, 0, 7); k.fill(); } });
    quadro(s, t - 1.28, .36, 6.1, .72, -Math.PI / 2, (k, w, h) => { k.fillStyle = '#e8a92c'; k.fillRect(0, 0, w, h); k.fillStyle = '#3a2f28'; for (let y = 0; y < 6; y++) for (let x = -1; x < 26; x++) k.fillRect(x * .25 + (y % 3) * .083, y * .12, .125, .12); }); caixa(6.1, .72, .12, '#8a6a34', s, t - 1.2);
    for (let q = -2.95; q <= 2.96; q += .42) caixa(.03, .7, .03, '#e6eaec', s + q, t - 1.2, .72); for (const y of [.8, 1.38]) caixa(6.1, .04, .04, '#e6eaec', s, t - 1.2, y);
  }
  { // o muro pintado, da Balacobaco até o fundo da pracinha: o rio, o bote amarelo e as torres da Matriz
    const a = ladoB(NORTE_P) + 15, b = FUNDO, t = (a + b) / 2, s = NORTE_P - .15; caixa(.3, 3.4, b - a, '#c98a5a', s, t); caixa(.4, .14, b - a, '#a8543a', s, t, 3.4); caixa(.36, 3.6, .35, '#a83a2c', NORTE_P - .1, a + .2);
    if (b - a > 1.5) quadro(NORTE_P + .03, t + .15, 1.85, b - a - .5, 2.4, 0, (k, w, h) => { k.fillStyle = '#7fb4cf'; k.fillRect(0, 0, w, h); k.fillStyle = '#4f8a56'; k.beginPath(); k.moveTo(0, 1.1); for (let x = 0; x <= w + .2; x += .3) k.lineTo(x, .75 + Math.sin(x * 1.7) * .16); k.lineTo(w, 1.4); k.lineTo(0, 1.4); k.fill(); k.fillStyle = '#f4f1e6'; for (const x of [.36, .6]) k.fillRect(w * x, .55, .16, .6); k.fillRect(w * .36, .8, w * .24 + .16, .35); k.fillStyle = '#b5603c'; k.fillRect(w * .36, .74, w * .24 + .16, .09); k.fillStyle = '#2f6f94'; k.fillRect(0, 1.3, w, h); k.strokeStyle = 'rgba(240,250,255,.6)'; k.lineWidth = .05; for (let y = 1.45; y < h; y += .22) { k.beginPath(); for (let x = 0; x <= w; x += .15) k.lineTo(x, y + Math.sin(x * 5 + y * 9) * .05); k.stroke(); } k.lineCap = 'round'; k.strokeStyle = '#f2c22c'; k.lineWidth = .34; k.beginPath(); k.moveTo(w * .2, 1.75); k.quadraticCurveTo(w * .5, 2.05, w * .8, 1.75); k.stroke(); for (let i = 0; i < 4; i++) { k.fillStyle = '#c5302c'; k.fillRect(w * (.3 + i * .13), 1.35, .16, .3); k.fillStyle = '#e8b88f'; k.beginPath(); k.arc(w * (.3 + i * .13) + .08, 1.27, .08, 0, 7); k.fill(); } });
  }
  yield;

  // ---------- o coretinho (Antônio Nicolau de Toledo): sextavado, base de pedra, colunas e balaústres amarelos, ferro azul e o telhado cinza de ponta ----------
  {
    const { s: cs, t: ct, A, H, a0, degraus } = CORETINHO, y0 = chao(...emBarao(cs, ct)), Rb = A / Math.cos(Math.PI / 6), sexto = (r0, r1, h, mat, y, ini = a0 + Math.PI / 6) => por(new THREE.CylinderGeometry(r0, r1, h, 6, 1, false, ini), mat, cs, ct, y0 + y + h / 2);
    sexto(Rb, Rb, H, '#9f998c', 0); sexto(Rb + .06, Rb + .06, .08, '#c3bdb0', H - .07);
    const r2 = sorteio(77); for (let k = 0; k < 6; k++) for (let i = 0; i < 26; i++) { const a = a0 + k * Math.PI / 3, l = (r2() - .5) * (Rb - .3), h = .08 + r2() * (H - .24), o = por(new THREE.BoxGeometry(.1 + r2() * .1, .05 + r2() * .05, .03), ['#8a8478', '#b5afa2', '#78736a'][i % 3], cs + Math.cos(a) * A - Math.sin(a) * l, ct + Math.sin(a) * A + Math.cos(a) * l, y0 + h); o.rotation.y = giro + a; o.castShadow = false; } // as pedrinhas da base
    for (const [r3, h] of degraus) { const o = por(new THREE.CylinderGeometry(r3, r3, h, 22, 1, false, a0 - Math.PI / 2, Math.PI), '#a7a194', cs + Math.cos(a0) * (A - .02), ct + Math.sin(a0) * (A - .02), y0 + h / 2); o.material = cor('#a7a194'); por(new THREE.CylinderGeometry(r3 + .03, r3 + .03, .05, 22, 1, false, a0 - Math.PI / 2, Math.PI), '#d0cabd', cs + Math.cos(a0) * (A - .02), ct + Math.sin(a0) * (A - .02), y0 + h - .015); }
    const rc = Rb - .16, am = '#e2a92a', az = '#2a5fae', canto = k => a0 + Math.PI / 6 + k * Math.PI / 3, em = (a, q) => [cs + Math.cos(a) * q, ct + Math.sin(a) * q], ALTO = 2.55;
    const renda = document.createElement('canvas'); renda.width = 256; renda.height = 40; { const k = renda.getContext('2d'); k.strokeStyle = '#22355c'; k.lineWidth = 4; k.strokeRect(0, 3, 256, 34); for (let i = 0; i < 8; i++) { for (const q of [9, 4]) { k.beginPath(); k.arc(16 + i * 32, 20, q + 3, 0, 7); k.stroke(); } k.beginPath(); k.moveTo(i * 32, 3); k.lineTo(i * 32, 37); k.stroke(); } } const mR = new THREE.CanvasTexture(renda); mR.colorSpace = THREE.SRGBColorSpace; const ferro = new THREE.MeshLambertMaterial({ map: mR, transparent: true, alphaTest: .35, side: THREE.DoubleSide });
    const saia = document.createElement('canvas'); saia.width = 256; saia.height = 32; { const k = saia.getContext('2d'); k.fillStyle = '#a9bccd'; k.fillRect(0, 0, 256, 18); for (let i = 0; i < 16; i++) { k.beginPath(); k.arc(8 + i * 16, 18, 8, 0, Math.PI); k.fill(); } k.fillStyle = 'rgba(60,80,100,.35)'; k.fillRect(0, 0, 256, 3); } const mS = new THREE.CanvasTexture(saia); mS.colorSpace = THREE.SRGBColorSpace; const babado = new THREE.MeshLambertMaterial({ map: mS, transparent: true, alphaTest: .4, side: THREE.DoubleSide });
    for (let k = 0; k < 6; k++) {
      const a = canto(k), b = canto(k + 1), [s1_, t1_] = em(a, rc), [s2_, t2_] = em(b, rc), m = a + Math.PI / 6, L = rc, ms = (s1_ + s2_) / 2, mt = (t1_ + t2_) / 2, viga = (geo, mat, y, fs = ms, ft = mt) => { const o = por(geo, mat, fs, ft, y0 + H + y); o.rotation.y = giro + m; return o; };
      por(new THREE.CylinderGeometry(.065, .075, ALTO, 10), am, s1_, t1_, y0 + H + ALTO / 2); por(new THREE.CylinderGeometry(.11, .11, .1, 10), am, s1_, t1_, y0 + H + .05); barreira(s1_, t1_, .1);
      viga(new THREE.PlaneGeometry(L, .34), ferro, ALTO - .3); viga(new THREE.BoxGeometry(L, .1, .1), az, ALTO - .06);
      const [f1, f2] = [Rb + .5, (Rb + .5) * Math.cos(Math.PI / 6)]; viga(new THREE.PlaneGeometry(f1, .26), babado, ALTO - .02, cs + Math.cos(m) * f2, ct + Math.sin(m) * f2);
      if (k === 5) continue; // o lado da escada fica aberto
      for (const [y, h, q] of [[.12, .16, az], [.86, .1, az], [.74, .05, az]]) viga(new THREE.BoxGeometry(L - .1, h, .05), q, y);
      const n = 11; for (let i = 1; i < n; i++) { const f = i / n; por(new THREE.CylinderGeometry(.022, .03, .58, 6), am, s1_ + (s2_ - s1_) * f, t1_ + (t2_ - t1_) * f, y0 + H + .47); } for (const f of [.2, .4, .6, .8]) barreira(s1_ + (s2_ - s1_) * f, t1_ + (t2_ - t1_) * f, .1);
    }
    sexto(Rb + .46, Rb + .46, .05, '#d8cdb8', H + ALTO); sexto(.05, Rb + .52, 1.15, '#ccd3d9', H + ALTO + .05); sexto(.02, .07, .4, '#8f9aa6', H + ALTO + 1.15); por(new THREE.SphereGeometry(.07, 8, 6), '#8f9aa6', cs, ct, y0 + H + ALTO + 1.3);
    for (let k = 0; k < 6; k++) { const [s_, t_] = em(canto(k), Rb + .46); por(new THREE.CylinderGeometry(.01, .05, .3, 6), '#5a6878', s_, t_, y0 + H + ALTO + .22); }
    const luz = brilho(new THREE.MeshLambertMaterial({ color: '#f1e6c4', emissive: '#ffe2ae' }), .05, 1.2); por(new THREE.SphereGeometry(.13, 10, 8), luz, cs, ct, y0 + H + ALTO - .2); for (const [l, s] of PAREDE) { if (l > 0 && s > 20 && s < 47) continue; const t = l > 0 ? ladoB(s) - .3 : ladoA(s) + .3; caixa(.2, .34, .2, luz, s, t, 2.92); caixa(.28, .06, .28, '#26282a', s, t, 3.26); caixa(.24, .05, .24, '#26282a', s, t, 2.87); }
  }
  yield;

  // ---------- jerivás com os bancos em volta, árvores, bancos, mesas e guarda-sóis ----------
  const mata = bosque(onde, { sol, rumoSol }); ARVORES.forEach(([s, w, Rc, h, jeito], i) => { const [x, z] = no(s, w), { grossura } = mata.plantar({ x, y: chao(x, z), z, R: Rc, H: h, jeito, semente: 3100 + i * 23, chao }); obstaculos.push({ x, z, r: grossura + .3 }); const t = eixoM(s) + w; caixa(1.3, .06, 1.3, '#6a5a44', s, t); for (const [ds, dt, a, b] of [[-.68, 0, .1, 1.45], [.68, 0, .1, 1.45], [0, -.68, 1.45, .1], [0, .68, 1.45, .1]]) caixa(a, .1, b, '#c4bdae', s + ds, t + dt); }); yield;
  const palmas = JERIVAS.map(([s, H]) => { const [x, z] = no(s, 0); return { x, y: chao(x, z), z, H }; }); mata.pronto(); yield; jerivas(onde, palmas, mata.luz); yield;
  // onde dá para sentar (passeio.js), como em praca.js; estes não têm encosto: a frente é para fora da palmeira ou para o coretinho
  const bancos = [], senta = (s, t, fs, ft) => {
    const [x, z] = emBarao(s, t), [qx, qz] = emBarao(s + fs, t + ft), frente = [qx - x, qz - z], giro_ = Math.atan2(...frente), eixo = [Math.cos(giro_), -Math.sin(giro_)], y = chao(x, z) + .46;
    bancos.push({ c: [x, z], eixo, frente, y, meia: .85, uso: .55, assento(u) { const sx = x + eixo[0] * u, sz = z + eixo[1] * u, cx = sx + frente[0] * .95, cz = sz + frente[1] * .95; return { trilho: [[cx, cz], [sx, sz]], y, giro: giro_, chao: chao(cx, cz) }; } });
  };
  const banco = (s, t, deitado, q = '#8f3b2c') => { const c = (l, h, d, m, ds, dt, y) => (deitado ? caixa(l, h, d, m, s + ds, t + dt, y) : caixa(d, h, l, m, s + dt, t + ds, y)); for (const d of [-.16, 0, .16]) c(1.7, .04, .12, q, 0, d, .42); for (const l of [-.7, .7]) c(.07, .42, .42, '#2c2c2e', l, 0, 0); };
  for (const [s] of JERIVAS) { const t = eixoM(s); caixa(1, .12, 1, '#c4bdae', s, t); for (const l of [-1, 1]) { banco(s + l * .85, t, false); senta(s + l * .85, t, l, 0); banco(s, t + l * .85, true); senta(s, t + l * .85, 0, l); } barreira(s, t, 1.05); }
  for (const [s, w] of [[27, 6.6], [37.6, 6.6], [23.4, 16.6], [41.4, 15.6]]) { const t = eixoM(s) + w; banco(s, t, w < 8); senta(s, t, w < 8 ? 0 : Math.sign(CORETINHO.s - s), w < 8 ? Math.sign(CORETINHO.t - t) : 0); barreira(s, t, .6); }
  const mesa = (s, t, tampo, cadeira, sombra) => { caixa(.7, .05, .7, tampo, s, t, .7); caixa(.08, .7, .08, '#3a3634', s, t); for (const [ds, dt] of [[-.68, 0], [.68, 0]]) { caixa(.4, .05, .42, cadeira, s + ds, t + dt, .43); caixa(.05, .45, .42, cadeira, s + ds + Math.sign(ds) * .2, t + dt, .46); for (const l of [-.17, .17]) for (const k of [-.17, .17]) caixa(.04, .43, .04, cadeira, s + ds + l, t + dt + k); } if (sombra) { por(new THREE.CylinderGeometry(.025, .025, 2.3, 6), '#e6e4de', s, t, chao(...emBarao(s, t)) + 1.15); por(new THREE.ConeGeometry(1.25, .45, 8), sombra, s, t, chao(...emBarao(s, t)) + 2.35); } barreira(s, t, .75); };
  for (const s of [20.6, 24.2, 28.2, 31.6]) mesa(s, ladoA(s) + 1.25, '#f0c419', '#f0c419'); // as de plástico amarelo do Canto Bar
  for (const s of [81.4, 84.6, 88]) mesa(s, ladoB(s) - 1.35, '#a8683a', '#a8452f'); // as de madeira da Calçadaluzense
  for (const s of [12.4, 16.4]) mesa(s, ladoB(s) - 1.2, '#c08a50', '#c08a50'); for (const s of [55, 57.4]) mesa(s, ladoB(s) - 1.4, '#a8683a', '#a8683a', '#2f8f5a');
  mesa(26.8, FUNDO - 2.6, '#c8252b', '#c8252b', '#d8352f'); mesa(30.6, FUNDO - 2.6, '#c8252b', '#c8252b', '#f2efe8'); mesa(44.2, FUNDO - 2.2, '#f0c419', '#f0c419', '#f2c83a'); mesa(SUL_P - 2, FUNDO - 6, '#f0c419', '#f0c419', '#f2c83a');
  yield;

  fundir(soltas); onde.add(soltas); solidos.push(soltas); onde.add(pinturas); yield;
  { const dt = 4.4 / 92.3, a = R[0] - dt * U[0], b = R[1] - dt * U[1]; g.setTransform(U[0] * e, a * e, U[1] * e, b * e, (-(O[0] * U[0] + O[1] * U[1]) - s0) * e, (-(O[0] * a + O[1] * b) - eixoM(0) - w0) * e); } // de x, z do mundo para a folha
  assentar(g, casas.plantas.map(p => ({ p: planta(p.x, p.z, p.fz, -p.fx, p.L + .1, p.D), vai: 1, f: .5 }))); mapa.needsUpdate = true;
  const miudos = []; casas.relevos.children.forEach(o => o.traverse(x => { if (!x.isMesh) return; x.updateWorldMatrix(true, false); const b = x.boundingSphere || (x.geometry.computeBoundingSphere(), x.geometry.boundingSphere); miudos.push({ o: x, meio: b.center.clone().applyMatrix4(x.matrixWorld), ate: b.radius + (x.userData.afastar ? 45 : 130) }); }));
  for (const o of pinturas.children) miudos.push({ o, meio: o.position, ate: 60 });
  const longe = camera => { for (const m of miudos) { const perto = camera.position.distanceTo(m.meio) < m.ate; if (m.o.userData.afastar) m.o.userData.afastar(!perto); else m.o.visible = perto; } };
  return { longe, alvos: [piso, soltas], solidos, obstaculos, plantas: casas.plantas, mata, bancos };
}
