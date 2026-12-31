// A Igreja de Nossa Senhora do Rosário, no alto da ladeira atrás da Matriz: neogótica, azul-celeste com os frisos brancos, a torre na frente, a agulha dourada e a nave comprida.
// Medidas tiradas das fotos do Street View (jul. 2025), em metros, com o piso do adro em 0; ESCALA a acerta com a cidade daqui.
import * as THREE from 'three';
import { materialDeTelha } from './telhados.js';
import { acender } from './noite.js';
import { fundir } from './leve.js';
import { sorteio } from './tempo.js';
import { noLargo, Q, ADRO } from './ladeira-relevo.js';

const ESCALA = 1.08;
const PAREDE = '#bfe0f9', AZUL = '#bfe0f9', CLARO = '#eaf4fc', FUNDO = '#94c2e8', BRANCO = '#fbfaf4', AGULHA = '#e2b65f', OURO = '#ecd08e', RODAPE = '#9fc4e0', VAZIO = '#232a33';
const V2 = THREE.Vector2;

// o contorno de um arco em ponta: meia largura m, do chão y0 até a ponta; y1: onde o arco começa
const ogiva = (m, y0, y1, x = 0, alarga = 1.15) => { // alarga: o raio, em vãos (1: o arco de triângulo)
  const l = m * 2 * alarga, c = l - m, ponta = Math.sqrt(l * l - c * c), a = Math.atan2(ponta, c), p = [[x - m, y0], [x + m, y0]];
  for (let i = 0; i <= 8; i++) { const t = a * i / 8; p.push([x - c + Math.cos(t) * l, y1 + Math.sin(t) * l]); }
  for (let i = 7; i >= 0; i--) { const t = a * i / 8; p.push([x + c - Math.cos(t) * l, y1 + Math.sin(t) * l]); }
  return p;
};
const altoDaOgiva = (m, y1, alarga = 1.15) => { const l = m * 2 * alarga, c = l - m; return y1 + Math.sqrt(l * l - c * c); };
const formar = p => new THREE.Shape(p.map(q => new V2(...q)));
const furar = (forma, ...vaos) => { for (const p of vaos) forma.holes.push(new THREE.Path(p.map(q => new V2(...q)))); return forma; };

// a caiação: manchas largas, escorridos e poeira. 4 x 4 m que se repetem; a cor vem do material
function caiacao(forca) {
  const T = 256, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'), r = sorteio(63); g.fillStyle = '#fff'; g.fillRect(0, 0, T, T);
  const volta = f => { for (const a of [-T, 0, T]) for (const b of [-T, 0, T]) { g.save(); g.translate(a, b); f(); g.restore(); } };
  for (let i = 0; i < 26; i++) { const x = r() * T, y = r() * T, q = 18 + r() * 50, a = (.05 + r() * .1) * forca; volta(() => { const d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, `rgba(92,90,84,${a})`); d.addColorStop(1, 'rgba(92,90,84,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }); }
  for (let i = 0; i < 30; i++) { const x = r() * T, y = r() * T, h = 30 + r() * 90, w = 1 + r() * 3, a = (.06 + r() * .12) * forca; volta(() => { const d = g.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, `rgba(70,66,58,${a})`); d.addColorStop(1, 'rgba(70,66,58,0)'); g.fillStyle = d; g.fillRect(x, y, w, h); }); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? 'rgba(60,56,50,.05)' : 'rgba(255,255,255,.2)'; g.fillRect(r() * T, r() * T, 1 + r() * 2, 1 + r() * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(.25); t.anisotropy = 8; return t;
}

// vidraças: a folha inteira (w x h metros) com chumbo e caixilhos; o vidro acende à noite (noite.js)
function folhaDeVidro(w, h, px, pintar) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const g = c.getContext('2d'); g.scale(px, px); g.translate(0, h); g.scale(1, -1); pintar(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: t }); m.defines = { JANELAS: 1 }; return m;
}
const PEDRARIA = '#f1efe6';
const risco = (g, l, esp, cor) => { g.strokeStyle = cor; g.lineWidth = esp; g.lineCap = 'round'; g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const roda = (g, x, y, r, esp, cor) => { g.strokeStyle = cor; g.lineWidth = esp; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
// o janelão da frente: três lancetas, e em cima a rosácea de seis lóbulos entre outras menores
function janelao(g, w, h) {
  const r = sorteio(12), cores = ['#3d5a7d', '#54758f', '#6e8ea2', '#8a6a4a', '#7b8f5e', '#93504a', '#a88a52', '#415e74'];
  g.fillStyle = '#3c4f60'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += .17) for (let x = 0; x < w; x += .14) { g.fillStyle = cores[Math.floor(r() * (r() < .7 ? 3 : 8))]; g.globalAlpha = .55; g.fillRect(x, y, .14, .17); } g.globalAlpha = 1;
  g.strokeStyle = 'rgba(28,30,34,.75)'; g.lineWidth = .014; for (let i = -14; i < 26; i++) { g.beginPath(); g.moveTo(i * .17, 0); g.lineTo(i * .17 + h * .55, h); g.stroke(); g.beginPath(); g.moveTo(i * .17, 0); g.lineTo(i * .17 - h * .55, h); g.stroke(); }
  acender(g, 0, 0, w, h);
  const y1 = h * .47, m = w / 6; for (let i = 0; i < 3; i++) { const cx = m * (2 * i + 1); risco(g, ogiva(m * .94, .02, y1 - .1, cx).concat([[cx - m * .94, .02]]), .085, PEDRARIA); }
  const R = w * .27, cy = y1 + R + .5; roda(g, w / 2, cy, R, .1, PEDRARIA); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; roda(g, w / 2 + Math.cos(a) * R * .56, cy + Math.sin(a) * R * .56, R * .33, .055, PEDRARIA); } roda(g, w / 2, cy, R * .2, .05, PEDRARIA);
  for (const l of [-1, 1]) roda(g, w / 2 + l * w * .335, y1 + .33, w * .1, .06, PEDRARIA); risco(g, ogiva(w / 2 - .04, .03, h - altoDaOgiva(w / 2, 0) + 0, w / 2).concat([[.04, .03]]), .1, PEDRARIA);
}
// as dos lados: renda branca sobre o vidro
function lanceta(g, w, h) {
  g.fillStyle = '#5d7488'; g.fillRect(0, 0, w, h); acender(g, 0, 0, w, h);
  const c = '#eef0ee'; for (let y = .1; y < h; y += .26) for (let x = w / 8; x < w; x += w / 4) { roda(g, x, y, .095, .02, c); roda(g, x, y + .13, .045, .016, c); }
  for (const k of [0, .5, 1]) risco(g, [[w * k, 0], [w * k, h]], k === .5 ? .06 : .09, c); for (let y = 0; y < h; y += .92) risco(g, [[0, y], [w, y]], .045, c); roda(g, w / 2, h - w * .62, w * .27, .05, c);
}
// as da nave: vidro escuro e caixilho branco fino
function caixilho(g, w, h) {
  g.fillStyle = '#34495e'; g.fillRect(0, 0, w, h); acender(g, 0, 0, w, h);
  const c = '#e8eef2'; for (const k of [0, .5, 1]) risco(g, [[w * k, 0], [w * k, h]], k === .5 ? .05 : .1, c); for (let y = 0; y < h; y += .52) risco(g, [[0, y], [w, y]], .035, c);
}
// a porta de duas folhas, com almofadas e ferragens
function portao(g, w, h, cor = '#5a3a26') {
  g.fillStyle = cor; g.fillRect(0, 0, w, h); const r = sorteio(4); for (let i = 0; i < 90; i++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.1)' : 'rgba(255,220,180,.05)'; g.fillRect(r() * w, 0, .012 + r() * .02, h); }
  for (const k of [0, 1]) for (const [y, a, ponta] of [[.12, .55], [.76, .5], [1.35, h - 1.55, true]]) { const x = k * w / 2 + w * .06, l = w * .38, p = ponta ? ogiva(l / 2, y, y + a - l * .8, x + l / 2) : [[x, y], [x + l, y], [x + l, y + a], [x, y + a]]; const f = (d, cor2) => { g.fillStyle = cor2; g.beginPath(); p.forEach(([px, py], i) => (i ? g.lineTo(px + d, py - d) : g.moveTo(px + d, py - d))); g.fill(); }; f(.02, 'rgba(255,225,185,.22)'); f(0, 'rgba(20,10,4,.45)'); f(.035, cor); }
  risco(g, [[w / 2, 0], [w / 2, h]], .03, '#1c100a'); for (const l of [-1, 1]) { g.fillStyle = '#c7a45a'; g.beginPath(); g.arc(w / 2 + l * .09, 1.12, .035, 0, 7); g.fill(); }
}
function timpano(g, w, h) { // o relevo ocre acima da porta: a cruz entre ramagens
  g.fillStyle = '#a9793f'; g.fillRect(0, 0, w, h); const claro = '#dcb873', escuro = '#6b4522', cx = w / 2;
  for (const [d, cor] of [[.022, escuro], [0, claro]]) { for (const l of [-1, 1]) for (let k = 0; k < 3; k++) { const x = cx + l * (.26 + k * .17), y = .2 + (2 - k) * .1; g.strokeStyle = cor; g.lineWidth = .04; g.beginPath(); g.arc(x + d, y - d, .1 - k * .015, l > 0 ? 0 : Math.PI, (l > 0 ? 0 : Math.PI) + 4.6); g.stroke(); } risco(g, [[cx + d, .1 - d], [cx + d, h * .72 - d]], .07, cor); risco(g, [[cx - .15 + d, h * .5 - d], [cx + .15 + d, h * .5 - d]], .07, cor); risco(g, [[.1, .06 - d], [w - .1, .06 - d]], .05, cor); }
}

// pe: a altura do pé da ladeira. Devolve o grupo pronto para pôr na cena
export function* igrejaDoRosario(pe) {
  const raiz = new THREE.Group(), [x0, z0] = noLargo(0, 0); raiz.position.set(x0, pe + ADRO, z0); raiz.rotation.y = -Math.atan2(Q[1], Q[0]); raiz.scale.setScalar(ESCALA); // x: a direita de quem a olha; -z: para dentro
  const cal = caiacao(.38), pouca = caiacao(.25), mats = {}, cor = (c, limpa) => (mats[c + limpa] ||= new THREE.MeshLambertMaterial({ color: c, map: limpa ? pouca : cal })), liso = {}, so = c => (liso[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  const por = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? cor(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; raiz.add(o); return o; };
  const placa = (forma, fundo, m, x, y, z, giro = 0) => { const o = por(new THREE.ExtrudeGeometry(forma, { depth: fundo, bevelEnabled: false, curveSegments: 6 }), m, x, y, z); o.rotation.y = giro; return o; }; // a frente fica em z + fundo
  const caixa = (w, h, d, m, x, y, z) => { // y: a base; a textura em metros
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const larg = Math.abs(n.getX(i)) > .5 ? d : w, alt = Math.abs(n.getY(i)) > .5 ? d : h; uv.setXY(i, uv.getX(i) * larg + x + z, uv.getY(i) * alt + y); }
    return por(g, m, x, y + h / 2, z);
  };
  const folha = (contorno, m, x, y, z, giro = 0) => { // um recorte plano com a folha de vidro (ou de porta) esticada nele
    const g = new THREE.ShapeGeometry(formar(contorno), 6), p = g.attributes.position, xs = contorno.map(q => q[0]), ys = contorno.map(q => q[1]), [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (p.getX(i) - a) / (b - a), (p.getY(i) - c) / (d - c)); const o = por(g, m, x, y, z); o.rotation.y = giro; return o;
  };
  // a moldura de um vão em ponta: um friso em volta dele
  const volta = (m, y0, y1, alarga) => { const [a, ...l] = ogiva(m, y0, y1, 0, alarga); return [...l, a]; }; // da direita, pelo arco, até a esquerda
  const moldura = (m, y0, y1, larg, fundo, mat, x, z, giro = 0, alarga) => placa(formar([...volta(m + larg, y0, y1, alarga), ...volta(m, y0, y1, alarga).reverse()]), fundo, mat, x, 0, z, giro);
  // pináculo: fuste, quatro empenas miúdas, a agulha com os cogulhos e o florão
  const pinaculo = (x, z, y, larg, fuste, agulha, mat = CLARO) => {
    caixa(larg, fuste, larg, mat, x, y, z); caixa(larg * 1.3, larg * .22, larg * 1.3, BRANCO, x, y + fuste, z);
    const e = formar([[-larg * .62, 0], [larg * .62, 0], [0, larg * 1.05]]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; placa(e, larg * .1, BRANCO, x + Math.sin(a) * larg * .55, y + fuste + larg * .2, z + Math.cos(a) * larg * .55, a); }
    const b = y + fuste + larg * .22; por(new THREE.ConeGeometry(larg * .62, agulha, 4, 1).rotateY(Math.PI / 4).translate(0, agulha / 2, 0), OURO, x, b, z);
    for (const k of [.3, .52, .72]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, d = larg * .62 * (1 - k); por(new THREE.IcosahedronGeometry(larg * .11, 0), so(BRANCO), x + Math.sin(a) * d, b + agulha * k, z + Math.cos(a) * d); }
    por(new THREE.OctahedronGeometry(larg * .22), so(AGULHA), x, b + agulha + larg * .08, z);
  };
  // cogulhos: as folhinhas de pedra que sobem pela empena, de a até b
  const cogulhos = (a, b, z, n, r) => { for (let i = 1; i < n; i++) { const k = i / n; por(new THREE.IcosahedronGeometry(r, 0), so(BRANCO), a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + r * .5, z); } };
  const inclinada = (a, b, esp, fundo, m, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = caixa(l, esp, fundo, m, 0, 0, 0); o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return o; };

  // a sombra que fica nos cantos: debaixo dos beirais e ao lado dos botaréus, onde o céu não alcança. Escura no alto da faixa (canto 0), some embaixo
  const penumbra = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, 'rgba(22,44,74,.5)'); d.addColorStop(.35, 'rgba(22,44,74,.2)'); d.addColorStop(1, 'rgba(22,44,74,0)'); g.fillStyle = d; g.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); })();
  const sombra = (w, h, x, y, z, giro = 0, deita = 0) => { const g = new THREE.PlaneGeometry(w, h).translate(0, -h / 2, 0).rotateZ(deita).rotateY(giro), o = por(g, penumbra, x, y, z); return o; }; // (x, y): o meio da beirada escura
  // ---------- a frente ----------
  const C = 2.24, FRENTE = 1; // meia largura do corpo do meio, que avança um metro
  const vidro = folhaDeVidro(2.1, 3.6, 110, janelao), deLado = folhaDeVidro(1.1, 3, 110, lanceta);
  const VM = 1.05, VB = 4.0, VA = 5.25; // o janelão: meia largura, base e onde o arco começa
  placa(furar(formar([[-C, 0], [C, 0], [C, 7.9], [1.35, 7.9], [0, 9.35], [-1.35, 7.9], [-C, 7.9]]), ogiva(.94, .001, 2, 0, .75), ogiva(VM, VB, VA)), 1, PAREDE, 0, 0, FRENTE - 1);
  folha(ogiva(VM, VB, VA), vidro, 0, 0, FRENTE - .62); moldura(VM, VB, VA, .2, .14, BRANCO, 0, FRENTE); moldura(VM + .2, VB, VA, .1, .2, BRANCO, 0, FRENTE - .02); caixa(2.9, .14, .3, BRANCO, 0, VB - .14, FRENTE + .08);
  // o portal: três arcos, um dentro do outro, com as colunetas; a porta marrom e o tímpano ocre
  for (const [k, z] of [[0, .22], [1, .02], [2, -.18]]) { const m = 1.3 - k * .15; moldura(m - .15, 0, 2, .15, .22, k === 1 ? FUNDO : BRANCO, 0, FRENTE + z, 0, .75); for (const l of [-1, 1]) por(new THREE.CylinderGeometry(.06, .06, 2.05, 8), so(BRANCO), l * (m - .12), 1.05, FRENTE + z + .22), por(new THREE.CylinderGeometry(.1, .06, .16, 8), so(BRANCO), l * (m - .12), 2.12, FRENTE + z + .22); }
  const porta = folhaDeVidro(1.76, 2.2, 150, (g, w, h) => portao(g, w, h)); porta.defines = {}; const tim = folhaDeVidro(1.76, 1.6, 130, timpano); tim.defines = {};
  folha([[-.95, 0], [.95, 0], [.95, 2.05], [-.95, 2.05]], porta, 0, 0, FRENTE - .6); folha(ogiva(.95, 2.05, 2.06, 0, .75), tim, 0, 0, FRENTE - .58); caixa(1.9, .05, .9, '#cfc8ba', 0, 0, FRENTE - .3); caixa(1.9, .12, .2, BRANCO, 0, 2.0, FRENTE - .52);
  // o gablete do portal, com cogulhos, florão e um pináculo de cada lado
  placa(formar([[-1.42, 2.5], ...ogiva(1.3, 0, 2, 0, .75).slice(2).filter(q => q[1] >= 2.5).reverse(), [1.42, 2.5], [0, 4.75]]), .16, PAREDE, 0, 0, FRENTE + .3);
  for (const l of [-1, 1]) { inclinada([l * 1.5, 2.45], [0, 4.86], .13, .3, BRANCO, FRENTE + .38); cogulhos([l * 1.5, 2.55], [0, 4.95], FRENTE + .4, 7, .085); caixa(.3, 2.5, .34, PAREDE, l * 1.6, 0, FRENTE + .22); pinaculo(l * 1.6, FRENTE + .24, 2.5, .26, .55, 1.15); }
  por(new THREE.OctahedronGeometry(.15), so(BRANCO), 0, 5.02, FRENTE + .38); por(new THREE.TorusGeometry(.13, .035, 6, 14), so(BRANCO), 0, 4.12, FRENTE + .46);
  yield;
  // os botaréus do meio, em três lances, com os pináculos; os frisos e a empena com a cruz de pedra
  for (const l of [-1, 1]) {
    for (const [y, h, w, d] of [[0, 3.1, .62, .62], [3.1, 2.6, .54, .5], [5.7, 2.5, .46, .4]]) { caixa(w, h, d, CLARO, l * C, y, FRENTE + d / 2 - .1); caixa(w + .12, .12, d + .12, BRANCO, l * C, y + h - .06, FRENTE + d / 2 - .1); placa(formar(ogiva(w * .24, y + .5, y + h - .75)), .02, so(FUNDO), l * C, 0, FRENTE + d - .1); }
    pinaculo(l * C, FRENTE + .1, 8.2, .42, .6, 1.75); inclinada([l * 1.5, 7.85], [0, 9.46], .16, .42, BRANCO, FRENTE - .2); cogulhos([l * 1.5, 7.98], [0, 9.58], FRENTE - .1, 7, .1);
    caixa(.9, .16, .44, BRANCO, l * 1.72, 7.86, FRENTE - .18);
  }
  caixa(C * 2 + .1, .13, .12, BRANCO, 0, 7.25, FRENTE + .04); const trevo = [[0, .16], [-.15, -.09], [.15, -.09]]; for (const [a, b] of trevo) por(new THREE.TorusGeometry(.13, .035, 6, 14), so(BRANCO), a, 8.22 + b, FRENTE + .02), por(new THREE.CircleGeometry(.11, 12), so(VAZIO), a, 8.22 + b, FRENTE + .012);
  // os lados: a parede que sobe para o meio, a janela de renda, os frisos e o pináculo da quina
  for (const l of [-1, 1]) {
    const F = [[2.1, 0], [4.86, 0], [4.86, 4.95], [2.1, 5.75]], cx = 3.55, p = l > 0 ? F : F.map(([a, b]) => [-a, b]).reverse(), Z = -.06;
    placa(furar(formar(p), ogiva(.55, .75, 2.9, l * cx)), .45, PAREDE, 0, 0, Z - .45); folha(ogiva(.55, .75, 2.9, l * cx), deLado, 0, 0, Z - .4); moldura(.55, .75, 2.9, .14, .12, BRANCO, l * cx, Z); caixa(1.5, .12, .24, BRANCO, l * cx, .63, Z + .05);
    inclinada([l * 5, 4.98], [l * 2.1, 5.82], .2, .7, BRANCO, Z - .22); for (let i = 0; i < 6; i++) { const k = (i + .5) / 6; placa(formar(ogiva(.13, -.42, -.2)), .05, so(BRANCO), l * (4.7 - k * 2.3), 4.86 + k * .72, Z - .02); } // a arcada miúda sob o beiral
    const quadro = [[2.5, 4.35], [4.45, 4.35]].map(([a, b]) => [l * a, b]); inclinada(quadro[0], quadro[1], .09, .1, BRANCO, Z + .03);
    for (const [y, h, w] of [[0, 2.6, .5], [2.6, 2.5, .42]]) { caixa(w, h, w, CLARO, l * 4.82, y, Z + .02); caixa(w + .1, .1, w + .1, BRANCO, l * 4.82, y + h - .05, Z + .02); } pinaculo(l * 4.82, Z + .02, 5.1, .4, .6, 1.7);
  }
  for (const l of [-1, 1]) { // a penumbra da frente
    sombra(4.6, .5, l * (C - .24), 5, FRENTE, 0, -l * Math.PI / 2); if (l > 0) sombra(C * 2, .45, 0, 7.24, FRENTE);
    sombra(5.6, 1, l * (C + .02), 2.8, -.06, 0, l * Math.PI / 2); sombra(4.8, .4, l * 4.58, 2.5, -.06, 0, -l * Math.PI / 2); sombra(2.4, .7, l * 3.5, 4.3, -.06);
  }
  caixa(9.9, .4, .3, RODAPE, 0, 0, -.05); for (const l of [-1, 1]) caixa(1.2, .42, .2, RODAPE, l * 1.95 - l * .1, 0, FRENTE + .02).scale.x = .55;
  yield;

  // ---------- a torre: a base escondida atrás da empena, o campanário de oito lados e a agulha ----------
  const TZ = -1.62, prisma = (r0, r1, h, y, m, lados = 8) => { const g = new THREE.CylinderGeometry(r1, r0, h, lados, 1).rotateY(Math.PI / lados), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r0 * 6, uv.getY(i) * h + y); const q = g.toNonIndexed(); q.computeVertexNormals(); return por(q, m, 0, y + h / 2, TZ); };
  caixa(4.3, 8.3, 4.3, PAREDE, 0, 0, TZ - .5); caixa(4.55, .2, 4.5, BRANCO, 0, 7.86, TZ - .5);
  prisma(2.12, 1.86, 1.2, 8.3, PAREDE); prisma(1.95, 1.95, .16, 9.42, BRANCO); prisma(1.72, 1.72, 3, 9.5, PAREDE);
  const AP = 1.72 * Math.cos(Math.PI / 8); // do meio até cada face
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, s = Math.sin(a), c = Math.cos(a), em = d => [s * d, TZ + c * d], face = (forma, fundo, m, d) => { const [x, z] = em(d); return placa(forma, fundo, m, x, 0, z, a); };
    if (i % 2 === 0) { // as quatro faces de frente: a janela dos sinos, com as venezianas, e a empena em ponta
      face(formar(ogiva(.4, 9.85, 11.35)), .02, so(VAZIO), AP); for (let k = 0; k < 9; k++) { const [x, z] = em(AP + .05), o = caixa(.78, .03, .14, so('#8d959b'), 0, 0, 0); o.position.set(x, 9.98 + k * .19, z); o.rotation.set(.6, a, 0, 'YXZ'); }
      const [x, z] = em(AP - .02); moldura(.4, 9.85, 11.35, .13, .14, BRANCO, x, z, a);
      face(furar(formar([[-.86, 11.9], [.86, 11.9], [0, 13.5]]), ogiva(.17, 12.15, 12.45)), .24, PAREDE, AP - .12);  face(formar(ogiva(.2, 12.12, 12.45)), .02, so(VAZIO), AP - .06);
      for (const l of [-1, 1]) { const o = caixa(1.86, .13, .34, BRANCO, 0, 0, 0), [px, pz] = em(AP + .02); o.position.set(px + c * l * .45, 12.74, pz - s * l * .45); o.rotation.set(0, a, -l * Math.atan2(1.64, .9), 'YXZ'); }
      const [fx, fz] = em(AP + .04); por(new THREE.OctahedronGeometry(.14), so(BRANCO), fx, 13.68, fz);
    } else { // nas quinas, uma torrinha em cada uma
      const [x, z] = em(AP + .14); caixa(.4, 2.9, .4, CLARO, 0, 0, 0).position.set(x, 9.5 + 1.45, z); const g = raiz.children[raiz.children.length - 1]; g.rotation.y = a; pinaculo(x, z, 12.35, .36, .75, 2.05);
    }
  }
  prisma(1.84, 1.84, .16, 12.05, BRANCO);
  prisma(1.5, .07, 7.2, 12.2, AGULHA); for (const [k, h] of [[.24, .14], [.47, .12], [.68, .1]]) { const r = 1.5 - 1.43 * k; prisma(r + .05, r + .03, h, 12.2 + 7.2 * k, BRANCO); }
  for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, b0 = new THREE.Vector3(Math.sin(a) * 1.5, 12.2, Math.cos(a) * 1.5), b1 = new THREE.Vector3(Math.sin(a) * .07, 19.4, Math.cos(a) * .07), d = b1.clone().sub(b0), g = new THREE.CylinderGeometry(.03, .055, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); por(g, so(BRANCO), (b0.x + b1.x) / 2, 15.8, TZ + (b0.z + b1.z) / 2);
    for (const k of [.16, .34, .56]) if (i % 2) { const q = b0.clone().lerp(b1, k); por(new THREE.IcosahedronGeometry(.075, 0), so(BRANCO), q.x * 1.05, q.y, TZ + q.z * 1.05); } }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, r = (1.5 - 1.43 * .12) * Math.cos(Math.PI / 8); placa(formar(ogiva(.15, 13.05, 13.45)), .1, so(VAZIO), Math.sin(a) * (r - .06), 0, TZ + Math.cos(a) * (r - .06), a); } // os olhinhos da agulha
  por(new THREE.SphereGeometry(.17, 12, 9), so(BRANCO), 0, 19.5, TZ); const ferro = so('#4c4f52'); por(new THREE.BoxGeometry(.07, 1.45, .07), ferro, 0, 20.35, TZ); por(new THREE.BoxGeometry(.72, .07, .07), ferro, 0, 20.55, TZ); for (const [x, y] of [[-.36, 20.55], [.36, 20.55], [0, 21.08]]) por(new THREE.SphereGeometry(.065, 8, 6), ferro, x, y, TZ);
  yield;

  // ---------- o corpo comprido, azul-claro, com as faixas brancas ----------
  const FIM = -31, NAVE = 2.75, ALA = 4.75, z1 = -.5, comp = z1 - FIM, zm = (z1 + FIM) / 2, telha = materialDeTelha('escura');
  const lateral = folhaDeVidro(1, 2.6, 90, caixilho), portinha = folhaDeVidro(1.1, 2.3, 110, (g, w, h) => portao(g, w, h, '#6a4227')); portinha.defines = {};
  const vaos = [-3.4, -8, -12.6, -17.2], naPorta = -21.3; // onde ficam as janelas e a porta de cada lado
  for (const l of [-1, 1]) { // o comprimento da parede fica no x da forma: gira um quarto de volta
    const giro = l * Math.PI / 2, u = z => -l * z, m = l > 0 ? 1 : -1, ponta = [[u(z1), 0], [u(FIM), 0], [u(FIM), 4.5], [u(z1), 4.5]], janelas = vaos.map(z => ogiva(.5, 1.25, 2.9, u(z)));
    placa(furar(formar(m > 0 ? ponta : [...ponta].reverse()), ...janelas, ogiva(.55, .001, 1.75, u(naPorta))), .4, AZUL, l * (ALA - .4), 0, 0, giro);
    for (const z of vaos) { folha(ogiva(.5, 1.25, 2.9), lateral, l * (ALA - .34), 0, z, giro); moldura(.5, 1.25, 2.9, .14, .1, BRANCO, l * ALA, z, giro); caixa(.22, .12, 1.4, BRANCO, l * (ALA + .04), 1.13, z); }
    folha(ogiva(.55, 0, 1.75), portinha, l * (ALA - .34), 0, naPorta, giro); moldura(.55, 0, 1.75, .15, .12, BRANCO, l * ALA, naPorta, giro);
    for (const z of [-1.1, -5.7, -10.3, -14.9, -19.4, -23.2]) { caixa(.46, 4.1, .5, CLARO, l * (ALA + .14), 0, z); for (const s of [-1, 1]) sombra(4, .45, l * (ALA + .006), 2.1, z + s * .25, giro, s * l * -Math.PI / 2); caixa(.54, .14, .58, BRANCO, l * (ALA + .14), 3.5, z); const o = caixa(.42, .1, .58, BRANCO, l * (ALA + .08), 4.08, z); o.rotation.z = -l * .5; }
    caixa(.14, .5, comp, RODAPE, l * (ALA + .03), 0, zm); sombra(comp, .6, l * (ALA + .008), 4.12, zm, giro); sombra(comp, .55, l * (NAVE + .008), 7.36, zm, giro); caixa(.16, .2, comp, BRANCO, l * (ALA + .04), 4.1, zm); caixa(.36, .16, comp, BRANCO, l * (ALA + .1), 4.44, zm);
    // a parede alta do meio, com os óculos redondos
    caixa(.4, 8.0 - 5.2, comp, AZUL, l * (NAVE - .2), 5.2, zm); caixa(.16, .16, comp, BRANCO, l * (NAVE + .04), 7.35, zm); caixa(.44, .16, comp, BRANCO, l * (NAVE + .08), 7.92, zm);
    for (const z of [...vaos, naPorta]) { por(new THREE.TorusGeometry(.42, .08, 7, 22).rotateY(Math.PI / 2), so(BRANCO), l * (NAVE + .02), 6.55, z); const o = folha(Array.from({ length: 20 }, (_, i) => [Math.cos(i * Math.PI / 10) * .4, Math.sin(i * Math.PI / 10) * .4]), lateral, l * (NAVE + .015), 6.55, z, giro); o.castShadow = false; }
    const pos = [], uv = [], agua = (a, b, ya, yb) => { const d = Math.hypot(b - a, yb - ya) / 4, q = [[a, ya, z1, 0], [a, ya, FIM, 0], [b, yb, FIM, d], [b, yb, z1, d]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(l * q[i][0], q[i][1], q[i][2]); uv.push(q[i][2] / 4, q[i][3]); } };
    agua(ALA + .45, NAVE - .02, 4.5, 5.95); agua(NAVE + .42, 0, 7.98, 9.75); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); por(g, telha);
  }
  caixa(ALA * 2 - .8, 5, comp - .1, AZUL, 0, 0, zm); caixa(NAVE * 2 - .8, 3, comp - .1, AZUL, 0, 5, zm); por(new THREE.CylinderGeometry(.14, .14, comp, 7).rotateX(Math.PI / 2), so('#c9ae84'), 0, 9.78, zm);
  yield;
  // o cruzeiro, mais alto e largo, com a janela de oito lados, e a capela-mor
  const TX = 5.15, TZ0 = -24, TZ1 = -29.4, tz = (TZ0 + TZ1) / 2, tl = TZ0 - TZ1; caixa(TX * 2, 6.7, tl, AZUL, 0, 0, tz); caixa(TX * 2 + .3, .18, tl + .3, BRANCO, 0, 6.62, tz); caixa(TX * 2 + .1, .5, tl + .1, RODAPE, 0, 0, tz); caixa(TX * 2 + .12, .16, tl + .12, BRANCO, 0, 4.1, tz);
  for (const l of [-1, 1]) {
    placa(formar([[-tl / 2 - .1, 6.75], [tl / 2 + .1, 6.75], [0, 8.9]]), .3, AZUL, l * (TX - .3), 0, tz, l * Math.PI / 2); por(new THREE.TorusGeometry(.72, .13, 6, 8).rotateZ(Math.PI / 8).rotateY(Math.PI / 2), so(BRANCO), l * (TX + .02), 5.35, tz); folha(Array.from({ length: 8 }, (_, i) => [Math.cos((i + .5) * Math.PI / 4) * .7, Math.sin((i + .5) * Math.PI / 4) * .7]), lateral, l * (TX + .02), 5.35, tz, l * Math.PI / 2);
    for (const z of [TZ0, TZ1]) { caixa(.5, 6.6, .5, BRANCO, l * TX, 0, z + (z === TZ0 ? -.2 : .2)); pinaculo(l * TX, z + (z === TZ0 ? -.2 : .2), 6.75, .36, .4, 1.1, BRANCO); }
    const pos = [], uv = []; for (const s of [-1, 1]) { const a = tl / 2 + .35, h = Math.hypot(a, 2.25) / 4, q = [[0, 6.72, s * a, 0, 0], [l * (TX + .3), 6.72, s * a, TX / 4, 0], [l * (TX + .3), 8.98, 0, TX / 4, h], [0, 8.98, 0, 0, h]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i][0], q[i][1], tz + q[i][2]); uv.push(q[i][3], q[i][4]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); por(g, telha);
  }
  placa(formar([[-NAVE, 5], [NAVE, 5], [NAVE, 7.95], [0, 9.7], [-NAVE, 7.95]]), .3, AZUL, 0, 0, FIM - .02); caixa(ALA * 2, 4.5, .3, AZUL, 0, 0, FIM + .1);
  yield; fundir(raiz); yield;
  for (const o of raiz.children) o.castShadow = o.receiveShadow = true; raiz.name = 'rosario';
  return raiz;
}
