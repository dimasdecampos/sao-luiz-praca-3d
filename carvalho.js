// A R. do Carvalho, a de baixo, paralela à ladeira: da pracinha até a balaustrada do Largo do Rosário. Casas na ordem, na largura e na cor do Street View (jul. 2025);
// telhados pelos voos de drone de 2020 e 2024. As alturas da rua, ladeira-relevo.js; quem monta, ladeira.js.
import * as THREE from 'three';
import { casa } from './casario.js';
import { noCarvalho, CR } from './ladeira-relevo.js';

const TERREA = { alto: .84 }, SOBRADO = { alto: .76 }; // aqui as casas ficam do tamanho que têm (as da praça são um pouco esticadas)
export const terrea = (larg, parede, moldura, barrado, vaos, mais = {}) => casa(larg, 1, parede, moldura, barrado, vaos, { ...TERREA, corpo: 9.5, ...mais, telha: { tipo: 'palha', ...mais.telha } });
export const sobrado = (larg, parede, moldura, barrado, vaos, cima, mais = {}) => casa(larg, 2, parede, moldura, barrado, vaos, { ...SOBRADO, corpo: 10, cima, ...mais, telha: { tipo: 'palha', ...mais.telha } });

const vao = larg => ({ larg }); // sem casa
// a, b: [metros rua acima, metros para a direita de quem sobe]; a é a ponta esquerda de quem olha as fachadas de frente
export const FILEIRAS = [
  // da esquerda de quem sobe (o lado do rio), de baixo para cima
  { a: [11.4, -4.35], b: [65.8, -4.4], casas: [
    terrea(4.9, '#e67fae', '#f3ecc6', '#46494b', 'JJP', { portas: '#efe2ac', madeira: '#efe2ac', cunhal: '#e67fae', faixas: ['#bd2f78', '#e67fae', '#bd2f78'], corpo: 13, empena: '#ecebe5', telha: { tipo: 'clara' } }), // 43
    terrea(5.5, '#f6ead0', '#c1553c', '#c0563f', 'AJJ', { portas: '#e6e4e0', faixas: ['#e9dcc0', '#f6ead0', '#e9dcc0'], cunhal: '#f6ead0', corpo: 13, telha: { tipo: 'clara' } }), // 5
    terrea(5.2, '#f5efde', '#3f5f55', '#4d6a5e', 'JP', { portas: '#de7b5d', madeira: '#e5987a', gasto: 1.5, corpo: 13, telha: { tipo: 'mista' } }), // 62
    vao(2),
    terrea(5.9, '#fbfaf6', '#7a2c2a', '#c0574e', 'JJP', { portas: '#7a2c2a', madeira: '#9a4a44', cunhal: '#fbfaf6', lateral: 'JJ', telha: { tipo: 'velha', esq: true } }), // 7
    sobrado(6.7, '#fbfbf8', '#1f62b8', '#1f62b8', 'PA', 'AA', { portas: '#1f62b8', madeira: '#dfe8f2', alto: .68, corpo: 12, empena: '#8b6a58', telha: { tipo: 'laranja' } }),
    terrea(6.1, '#f4efdb', '#dfa94e', '#5c6b5a', 'JJP', { portas: '#2e6a46', faixas: ['#4d5a4a', '#f4efdb', '#4d5a4a'], cunhal: '#f4efdb', gasto: 1.4, corpo: 11, telha: { tipo: 'laranja' } }), // 11
    terrea(6.6, '#b9cbe8', '#4f9fd0', '#3f72b0', 'JJJP', { portas: '#8fcbe6', cunhal: '#6fb6dc', corpo: 12, telha: { tipo: 'velha' } }), // 13
    terrea(5.1, '#f2bfae', '#f0e6c2', '#bf5f5a', 'PJJ', { arco: true, portas: '#f0e6c2', faixas: ['#b98f78', '#f2bfae', '#b98f78'], cunhal: '#f2bfae', corpo: 12, telha: { tipo: 'clara' } }), // 15
    terrea(5.1, '#efe3cf', '#b79ac6', '#cdb4d3', 'JJ', { madeira: '#a8453a', H: 3.6, corpo: 12, telha: { tipo: 'clara', dir: true } }), // 17
    vao(1.3),
  ] },
  { a: [65.8, -4.4], b: [130, -5.3], casas: [
    terrea(6.6, '#f8f7f3', '#2e62ac', '#5c93d0', 'JPJ', { arco: true, portas: '#2e62ac', cunhal: '#f8f7f3', lateral: 'JJ', telha: { tipo: 'mista' } }), // 19
    terrea(3.9, '#eeaa62', '#f1ddbd', '#e6d2b4', 'PJ', { portas: '#8f8a84', cunhal: '#eeaa62', telha: { tipo: 'mista' } }),
    terrea(6.4, '#f9f7f3', '#8f96d8', '#8f96d8', 'AJJ', { arco: true, portas: '#8f96d8', telha: { tipo: 'laranja' } }), // 21
    terrea(6.8, '#f7f5ef', '#31503f', '#8a9a66', 'JJP', { portas: '#26392f', cunhal: '#f7f5ef', faixas: ['#5d6a5a', '#f7f5ef', '#a5563c'], telha: { tipo: 'laranja' } }),
    terrea(4.8, '#f6f1ec', '#5b2138', '#9c8f94', 'JP', { portas: '#5b2138', cunhal: '#f6f1ec', telha: { tipo: 'velha' } }),
    terrea(6.1, '#f5d84c', '#2c6b3c', '#e8803a', 'JJP', { portas: '#2c6b3c', telha: { tipo: 'laranja' } }), // 129
    terrea(5.3, '#e3ecdd', '#8fb093', '#c4dcc0', 'PPP', { portas: '#cfe0c2', alto: .92, telha: { tipo: 'clara' } }),
    terrea(4.8, '#f7f7f5', '#21479c', '#2b4fa8', 'JP', { portas: '#d9a23a', cunhal: '#e9a93c', faixas: ['#21479c', '#e9a93c', '#21479c'], telha: { tipo: 'velha' } }), // 31
    terrea(4, '#cdb695', '#8c3330', '#8c3a38', 'PJ', { portas: '#dcdcd8', telha: { tipo: 'palha' } }), // 35
    terrea(5.5, '#f8f8f6', '#264d94', '#274a8c', 'JP', { portas: '#264d94', telha: { tipo: 'mista' } }), // 147
    terrea(4.5, '#f3f0e6', '#cfe0dc', '#b9cbc8', 'PJ', { portas: '#a8cfd8', cunhal: '#e2ddd0', telha: { tipo: 'velha' } }),
    terrea(5.5, '#f3b8b4', '#a3322e', '#b9564f', 'PJJ', { portas: '#b03a34', cunhal: '#f3b8b4', telha: { tipo: 'laranja', dir: true } }),
  ] },
  // da direita de quem sobe, de cima para baixo
  { a: [68.1, 4.3], b: [57.8, 4.3], casas: [
    sobrado(10.3, '#fbfbf9', '#2467c9', '#2467c9', 'JJAJ', 'JJJJ', { tri: true, portas: '#3f8ae0', lateral: '......', segue: true, corpo: 12.8, telha: { tipo: 'mista', fundos: true, esq: true, dir: true } }), // a da corporação musical: desce a travessa inteira, com seis janelas em cima; a ponta de lá é a casa da esquina do largo (ladeira.js)
  ] },
  { a: [39.8, 4.3], b: [13.4, 4.3], casas: [
    sobrado(6.5, '#dff2df', '#8fcfb0', '#9ed2b6', 'PO', 'JJ', { portas: '#f2f4ee', letreiro: { texto: 'MERCEARIA DO ZEZINHO', fundo: '#2f8a63', cor: '#ffffff' }, telha: { tipo: 'velha' } }), // 64
    terrea(5.2, '#fafaf8', '#2a63c4', '#5f9ae0', 'PJ', { plano: true, H: 4, portas: '#9db9d8', cunhal: '#2a63c4', faixas: ['#fafaf8', '#e6e6e2', '#fafaf8'], corpo: 9 }),
    sobrado(6.2, '#f7f7f5', '#dcdcd8', '#a3a6a3', 'PP', 'JJ', { portas: '#f4f3ee', barra: 2.6, telha: { tipo: 'laranja' } }), // 62: a garagem de chapisco
    terrea(8.5, '#f6c6a8', '#8fbf80', '#b5dca0', 'JPPJ', { portas: '#a9cba0', madeira: '#dfe9d5', cunhal: '#f6efe6', barra: 1.3, lateralDireita: 'JJ', telha: { tipo: 'mista', dir: true } }), // a da esquina
  ] },
  { a: [5.2, 4.1], b: [-14, 4.1], casas: [
    terrea(19.2, '#7cc6c8', '#e9efe9', '#f1f0ea', 'JJJJJJ', { madeira: '#a08a5c', cunhal: '#6db4b8', faixas: ['#5a4a3c', '#7cc6c8', '#69b2b5'], H: 5, barra: 2.1, vaoAlto: 4, peitoril: 2.5, corpo: 12, lateral: 'JJJ', telha: { tipo: 'mista', esq: true, dir: true } }), // o galpão azul da capoeira
  ] },
];
// os corpos de trás, mais baixos, que se veem do alto: quase toda casa daqui tem o seu
export const comPuxado = casas => { casas.forEach((c, i) => { if (!c.parede || c.plano || c.puxados || c.larg < 3.5) return; const D = 3.6 + (i * 7 % 4) * 1.3; c.puxados = [{ x: (i % 2 ? 1 : -1) * c.larg * .16, L: c.larg * .62, z: c.corpo, D, H: 3.1, telha: ['laranja', 'velha', 'mista', 'palha'][i * 3 % 4], fundos: i % 3 !== 0 }]; }); return casas; };
comPuxado(FILEIRAS[0].casas); comPuxado(FILEIRAS[1].casas); comPuxado(FILEIRAS[3].casas.slice(2));
export const POSTES_C = [[-9, -3.4], [11.3, -3.4], [27.4, 3.4], [57, 3.4], [88, -4.2], [112, -4.3]]; // postes de concreto: [s, t]
export const LANTERNAS_C = [[21.8, -1], [47.7, -1], [66.2, -1], [82.7, -1], [120, -1], [39.6, 1], [58, 1]];

const tijolos = (g, T) => { g.fillStyle = '#a8927c'; g.fillRect(0, 0, T, T); const n = 16, h = T / n; for (let k = 0; k < n; k++) for (let i = -1; i < 5; i++) { const v = (k * 7 + i * 13) % 5; g.fillStyle = ['#b9704e', '#c07c58', '#ab6344', '#c98a66', '#b4694a'][Math.abs(v)]; g.fillRect((i + (k % 2) / 2) * T / 4 + 1.5, k * h + 1.5, T / 4 - 3, h - 3); } };

// f: as ferramentas de ladeira.js. Vai aos poucos
export function* carvalho({ por, murar, soltas, instancias, textura, pedra, chao, nivel, obstaculos, mata, noLargo, pe }) {
  const C = noCarvalho, y = (s, t) => chao(...C(s, t)), giro = -Math.atan2(CR[1], CR[0]); // o x da peça fica para a direita de quem sobe
  const caixa = (comp, h, fundo, mat, s, t, sobre = 0) => { const [x, z] = C(s, t), o = por(soltas, new THREE.BoxGeometry(fundo, h, comp), mat, x, y(s, t) + sobre + h / 2, z); o.rotation.y = giro; return o; };
  const reto = (s0, s1, t, esp, alto, mat, baixo = -1) => { const m = Math.max(y(s0, t), y(s1, t)); murar(C(s0, t), C(s1, t), esp, m + alto, m + alto, m + baixo - .6, m + baixo - .6, mat); return m; }; // de topo nivelado
  const inclinado = (s0, s1, t, esp, de, ate, mat) => murar(C(s0, t), C(s1, t), esp, y(s0, t) + ate, y(s1, t) + ate, y(s0, t) + de, y(s1, t) + de, mat);

  { // a construção parada da esquina de baixo: paredes de tijolo sem telhado, atrás do tapume; e a frente amarela que sobrou da casa velha
    const tijolo = textura(tijolos, 256, 1.1), concreto = '#a9a398';
    for (let s = -13; s < -2.6; s += 3.4) { reto(s, s + 3.4, -5, .2, 1.5, tijolo); reto(s, s + 1.1, -5, .2, 3.6, tijolo); reto(s + 2.5, s + 3.4, -5, .2, 3.6, tijolo); caixa(.3, 4.1, .3, concreto, s, -5); inclinado(s, s + 3.4, -5, .24, 3.5, 3.95, tijolo); }
    for (const s of [-12.8, -6.2, -2.7]) { const a = C(s, -5), b = C(s, -11.4), m = Math.max(chao(...a), chao(...b)); murar(a, b, .2, m + 3.4, m + 3.4, m - 1.5, m - 1.5, tijolo); } reto(-12.8, -2.7, -11.4, .2, 3.4, tijolo);
    const m = reto(-2.6, 1.4, -4.95, .3, 3.2, '#e3bd62'); reto(1.4, 5, -4.95, .3, 3.2, '#c5743f'); const [x, z] = C(1.2, -4.8), o = por(soltas, new THREE.CylinderGeometry(.42, .42, 7.8, 3, 1).rotateX(Math.PI / 2).scale(1, .5, 1), '#7d5a44', x, m + 3.35, z); o.rotation.y = giro;
    for (let s = -13; s < 5; s += 1.5) { inclinado(s, Math.min(5, s + 1.48), -4.35, .07, -.3, 2.05, '#56534f'); }
  }
  { // o portão do depósito, com a platibanda de três ondas
    const m = reto(5, 11.4, -4.5, .3, 3.3, '#eeede8'); for (const s of [6.05, 8.2, 10.35]) { const [x, z] = C(s, -4.5), o = por(soltas, new THREE.CylinderGeometry(1.05, 1.05, .3, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).rotateX(0), '#eeede8', x, m + 3.28, z); o.rotation.y = giro + Math.PI / 2; }
    caixa(3.7, 2.7, .1, '#a9bcc6', 8, -4.34, .06); for (let k = -1.75; k <= 1.8; k += .5) caixa(.05, 2.6, .05, '#8b9fab', 8 + k, -4.28, .08); caixa(4.1, .22, .16, '#d6d5cf', 8, -4.33, 2.76);
  }
  yield;
  { // o portãozinho do corredor da nº 7 e a garagem coberta da nº 17
    const grade = (s0, s1, t, h, cor) => { for (let s = s0; s <= s1; s += .16) caixa(.03, h, .03, cor, s, t, .05); for (const k of [.1, .55, .97]) caixa(s1 - s0, .045, .045, cor, (s0 + s1) / 2, t, h * k); };
    grade(27.1, 28.9, -4.5, 2.1, '#8d9092'); grade(64.6, 65.7, -4.45, 1.7, '#7d2b28'); caixa(1.3, .12, 6, '#a5613f', 65.15, -7.4, 2.75); caixa(1.3, 2.6, .15, '#efe3cf', 65.15, -10.4);
    // o galpão azul: as portas de madeira, na frente e na travessa
    caixa(2, 2.4, .1, '#c0a582', -11.4, 4.05); caixa(.05, 2.3, .14, '#8f7756', -11.4, 4.03); const [x, z] = C(5.28, 10.4), p = por(soltas, new THREE.BoxGeometry(1.9, 2.3, .1), '#c9b290', x, chao(...C(5.8, 10.4)) + 1.15, z); p.rotation.y = giro; for (const k of [-.94, 0, .94]) { const [x2, z2] = C(5.36, 10.4 + k), v = por(soltas, new THREE.BoxGeometry(.05, 2.3, .06), '#8f7756', x2, chao(...C(5.8, 10.4)) + 1.15, z2); v.rotation.y = giro; }
  }
  { // o muro branco e azul com o portão, entre a mercearia e o sobrado da esquina
    const azul = '#2467c9', branco = '#fafaf8', M = (s0, s1, h, esp = .3) => { reto(s0, s1, 4.45, esp, h, branco); inclinado(s0, s1, 4.42, esp + .06, -.4, .95, azul); const m = Math.max(y(s0, 4.45), y(s1, 4.45)); murar(C(s0, 4.45), C(s1, 4.45), esp + .16, m + h + .16, m + h + .16, m + h, m + h, azul); };
    M(39.9, 42.9, 2.5); M(42.9, 45.7, 2.4); M(50, 53.9, 2.5); M(53.9, 57.7, 2.4);
    const m = reto(45.7, 50, 4.45, .36, 3.5, branco); caixa(3, 2.75, .12, '#2b79d8', 47.85, 4.24, .02); for (let k = -1.4; k <= 1.41; k += .28) caixa(.03, 2.65, .04, '#1d5cae', 47.85 + k, 4.17, .06);
    for (const s of [45.95, 49.75]) { const [x, z] = C(s, 4.42); por(soltas, new THREE.BoxGeometry(.44, 5, .5), azul, x, m + 1.75, z).rotation.y = giro; } murar(C(45.9, 4.42), C(49.8, 4.42), .46, m + 3.06, m + 3.06, m + 2.86, m + 2.86, azul); murar(C(45.8, 4.45), C(49.9, 4.45), .5, m + 3.68, m + 3.68, m + 3.5, m + 3.5, '#a5613f');
  }
  yield;
  { // os toldos: laranja na casa da esquina, verde na mercearia
    const perfil = new THREE.Shape([[0, 0], [0, .95], [.35, .86], [.72, .55], [.85, .18], [.85, 0], [.8, 0], [.8, .16], [0, .16]].map(c => new THREE.Vector2(...c)));
    const toldo = (s, w, cor, sobre, lado = 0) => { const [x, z] = lado ? [0, 0] : C(s, 4.27), g = new THREE.ExtrudeGeometry(perfil, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2), o = por(soltas, g, cor, x, y(s, 3.9) + sobre, z); o.rotation.y = giro + Math.PI; };
    for (const s of [14.6, 16.6, 18.6, 20.7]) toldo(s, 1.6, '#dd6a35', 2.35); toldo(35, 3.2, '#2f8a63', 2.75);
  }
  { // o muro do largo desce para a rua em degraus de pedra; adiante da balaustrada, a arquibancada de quatro
    const L = (p0, p1, q, esp, h, baixo = 2) => { const n = Math.max(1, Math.round((p1 - p0) / 2.6)); for (let i = 0; i < n; i++) { const a = noLargo(p0 + (p1 - p0) * i / n, q), b = noLargo(p0 + (p1 - p0) * (i + 1) / n, q), ya = h(a, p0 + (p1 - p0) * i / n), yb = h(b, p0 + (p1 - p0) * (i + 1) / n); murar(a, b, esp, ya, yb, ya - baixo, yb - baixo, pedra); } };
    const rua = p => chao(...noLargo(p, -19.4)), alto = pe + 13.75;
    L(-14.6, 7.6, -17.6, 2.3, (c, p) => rua(p) + .85); L(-14.9, 7.6, -16.9, .9, (c, p) => rua(p) + 1.5);
    for (let k = 0; k < 4; k++) L(7.6, 33, -18.2 + k * 1.15, 1.2, (c, p) => rua(p) + (alto - rua(p)) * (k + 1) / 4, 3.4);
    const [a, b, c2, d] = [[7.6, -14.3], [33, -14.3], [33, -7.7], [7.6, -7.7]].map(c => noLargo(...c)), g = new THREE.BufferGeometry(), v = (c, h) => [c[0], h, c[1]];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...v(a, alto), ...v(b, alto), ...v(c2, alto + .5), ...v(a, alto), ...v(c2, alto + .5), ...v(d, alto + .5)], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); const grama = new THREE.MeshLambertMaterial({ color: '#8f9c58', side: THREE.DoubleSide }); por(soltas, g, grama, 0, 0, 0).castShadow = false;
    [[11.5, -10.8, 2.7, 6.4, 'densa'], [18.5, -11.4, 3, 7, 'rala'], [26, -10.6, 2.8, 6.6, 'densa']].forEach(([p, q, R, H, jeito], i) => { const [x, z] = noLargo(p, q); mata.plantar({ x, y: alto + .2, z, R, H, jeito, semente: 1700 + i * 23, chao: () => alto + .3 }); });
  }
  { // os postes de concreto
    const l = POSTES_C.map(([s, t]) => { const [x, z] = C(s, t); obstaculos.push({ x, z, r: .4 }); return [x, nivel(x, z) ?? chao(x, z), z, giro + (t > 0 ? 0 : Math.PI)]; });
    return l;
  }
}
