// O monumento do Dr. Oswaldo Cruz, no meio da entrada do lado da Prefeitura (foto do usuário, 28/12/2026, e fotos da praça): dois degraus largos de granito
// cinza, o corpo que afina para cima, com painéis de granito avermelhado entre as quinas cinza, placas de bronze, duas camadas no topo e o busto.
// Olha para a rua, de costas para o coreto. São três desenhos: a pedra, o bronze e as placas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const LADO = 3.2; // do degrau de baixo (metros)
const CINZA = '#625f63', BORDA = '#716e72', RUBRO = '#58423d', D1 = .46, D2 = .92, TOPO = 2.5; // altura dos degraus e do corpo
const PE = .82, ALTO = .65, QUINA = .15, FUNDO = .025; // meia largura do corpo embaixo e em cima; a quina cinza; quanto o painel entra

function pedra() {
  const pos = [], cor = [], nor = [], uv = [], c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let k = 0; // o lado (0 a 3): u ao longo dele, d para fora
  const no = (u, y, d) => { const [s, t] = [[0, 1], [1, 0], [0, -1], [-1, 0]][k]; return new THREE.Vector3(s * d + t * u, y, t * d - s * u); };
  // claros: a claridade dos dois cantos de baixo e dos dois de cima
  const quadra = (p, hex, baixo = 1, alto = 1) => {
    const q = p.map(v => no(...v)); a.subVectors(q[1], q[0]); b.subVectors(q[2], q[0]); a.cross(b).normalize(); c.set(hex);
    for (const i of [0, 1, 2, 0, 2, 3]) { const l = i < 2 ? baixo : alto; pos.push(...q[i].toArray()); nor.push(...a.toArray()); cor.push(c.r * l, c.g * l, c.b * l); uv.push((p[i][0] + k * .37) * .9, (p[i][1] + p[i][2]) * .9); }
  };
  // um bloco de y0 a y1 com meia largura m, e a laje fina de cima, que passa um pouco da borda
  const bloco = (m, y0, y1, hex, laje = .05, sobra = .025) => {
    quadra([[-m, y0, m], [m, y0, m], [m, y1 - laje, m], [-m, y1 - laje, m]], hex, .74, .92);
    const f = m + sobra; quadra([[-m, y1 - laje, m], [m, y1 - laje, m], [f, y1 - laje, f], [-f, y1 - laje, f]].reverse(), hex, .4, .4);
    quadra([[-f, y1 - laje, f], [f, y1 - laje, f], [f, y1, f], [-f, y1, f]], BORDA); quadra([[-f, y1, f], [f, y1, f], [0, y1, 0], [0, y1, 0]], BORDA, 1.04, .86);
  };
  const larg = y => PE + (ALTO - PE) * (y - D2) / (TOPO - D2);
  for (k = 0; k < 4; k++) {
    bloco(LADO / 2, -.4, D1, CINZA); bloco(1.2, D1, D2, CINZA);
    const y0 = D2, y1 = TOPO - .05, w0 = larg(y0), w1 = larg(y1);
    for (const s of [-1, 1]) {
      const fora = [[s * w0, y0, w0], [s * w1, y1, w1]], dentro = [[s * (w0 - QUINA), y0, w0], [s * (w1 - QUINA), y1, w1]], fundo = dentro.map(([u, y, d]) => [u, y, d - FUNDO]);
      const vira = l => (s > 0 ? l : [l[1], l[0], l[3], l[2]]);
      quadra(vira([dentro[0], fora[0], fora[1], dentro[1]]), CINZA, .78, 1); quadra(vira([fundo[0], dentro[0], dentro[1], fundo[1]]), CINZA, .5, .6);
    }
    const p0 = w0 - QUINA, p1 = w1 - QUINA; quadra([[-p0, y0, w0 - FUNDO], [p0, y0, w0 - FUNDO], [p1, y1, w1 - FUNDO], [-p1, y1, w1 - FUNDO]], RUBRO, .74, .96);
    bloco(ALTO + .005, TOPO - .05, TOPO, CINZA); bloco(.49, TOPO, TOPO + .16, RUBRO, .03, .02); bloco(.38, TOPO + .16, TOPO + .3, RUBRO, .03, .02);
  }
  const g = new THREE.BufferGeometry(); for (const [nome, l, n] of [['position', pos, 3], ['normal', nor, 3], ['color', cor, 3], ['uv', uv, 2]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(l, n)); return g;
}

// o granito: grãos claros, escuros e um ou outro brilho, por cima da cor de cada peça
function graos() {
  const T = 256, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = T; g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, T, T);
  let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const m = new THREE.CanvasTexture(c); let i = 0;
  const pintar = () => { // aos poucos, com a praça já aberta: são muitos grãos
  for (const ate = i + 1500; i < ate; i++) { const t = r(), v = t < .45 ? 150 + r() * 50 : t < .55 ? 70 + r() * 50 : 225 + r() * 30, l = .7 + r() * 1.3; g.fillStyle = `rgba(${v},${v},${v},.75)`; g.fillRect(r() * T, r() * T, l, .7 + r() * 1.2); }
  if (i < 15000) setTimeout(pintar, 60); else m.needsUpdate = true; };
  setTimeout(pintar, 800);
  m.colorSpace = THREE.SRGBColorSpace; m.wrapS = m.wrapT = THREE.RepeatWrapping; m.anisotropy = 4; return m;
}

// as placas: moldura em relevo, brasão e as linhas do texto (só o nome se lê; o resto são riscos)
function placa(nome) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 352;
  g.fillStyle = '#4c4a3b'; g.fillRect(0, 0, 256, 352); g.strokeStyle = '#8a8158'; g.lineWidth = 7; g.strokeRect(6, 6, 244, 340); g.strokeStyle = '#2a2a24'; g.lineWidth = 3; g.strokeRect(14, 14, 228, 324); g.fillStyle = '#33342e'; g.fillRect(17, 17, 222, 318);
  g.fillStyle = '#a39a6e'; g.beginPath(); g.arc(128, 50, 17, 0, 7); g.fill(); g.fillStyle = '#3c3c33'; g.beginPath(); g.arc(128, 50, 11, 0, 7); g.fill(); g.fillStyle = '#a39a6e'; g.fillRect(125, 42, 6, 16);
  g.textAlign = 'center'; g.font = 'bold 25px Georgia, serif'; let y = 98; if (nome) for (const l of ['DR.', 'OSWALDO', 'CRUZ']) { g.fillText(l, 128, y); y += 28; }
  let s = nome ? 5 : 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = 'rgba(163,154,110,.75)';
  for (y += 6; y < 318; y += 15) { const l = 90 + r() * 90; for (let x = 128 - l / 2; x < 128 + l / 2;) { const p = 8 + r() * 22; g.fillRect(x, y - 6, p, 5); x += p + 6; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// o busto: peito de paletó, com lapelas e gravata, pescoço, cabeça, cabelo penteado de lado e bigode. Mede uns 62 cm, a partir de y = 0
function busto() {
  const e = (r, [sx, sy, sz], [x, y, z], n = 14, gira = 0) => new THREE.SphereGeometry(r, n, Math.round(n * .7)).scale(sx, sy, sz).rotateX(gira).translate(x, y, z);
  const peito = new THREE.LatheGeometry([[0, 0], [.16, 0], [.19, .03], [.2, .09], [.225, .17], [.215, .22], [.16, .265], [.09, .295], [.066, .32], [.062, .4]].map(([r, y]) => new THREE.Vector2(r, y)), 20).scale(1.16, 1, .68);
  const lapela = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([s * .055, .3, .075, s * .015, .06, .152, s * .12, .2, .142, s * .055, .3, .075, s * .12, .2, .142, s * .105, .262, .1], 3)); if (s < 0) { const p = g.attributes.position.array; for (let i = 0; i < 18; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]]; } g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); return g; };
  // cada parte com a sua claridade: o cabelo mais escuro que o rosto, a camisa mais clara que o paletó
  const Y = -.05, partes = [[.82, peito], [1.25, e(.1, [.86, 1.14, .98], [0, .49 + Y, .012], 18)], [1.2, e(.076, [.9, .74, .88], [0, .425 + Y, .034])], // o crânio e o queixo
    [.5, e(.11, [.93, .9, 1], [0, .538 + Y, -.024], 18)], [.55, e(.058, [1.5, .62, .8], [.018, .6 + Y, .046], 12, .35)], [.5, e(.04, [1, .8, 1.1], [-.066, .578 + Y, .03], 8, .3)], [.5, e(.04, [.8, 1, 1.1], [.07, .57 + Y, .02], 8, .3)], // o cabelo, com o topete de lado
    [1.35, new THREE.ConeGeometry(.018, .056, 6).rotateX(-.28).translate(0, .484 + Y, .114)], [.5, e(.031, [1.4, .36, .6], [0, .45 + Y, .1], 10)], // nariz e bigode
    ...[-1, 1].flatMap(s => [[1.1, e(.021, [.5, 1.3, .9], [s * .088, .487 + Y, .002], 8)], [.55, e(.028, [1.05, .28, .5], [s * .037, .522 + Y, .091], 8)], [.5, e(.014, [1.25, .6, .5], [s * .036, .502 + Y, .098], 8)], [.86, e(.1, [1.1, .72, .8], [s * .165, .19, -.005], 12)]]), // orelhas, sobrancelhas, olhos e ombros
    [1.35, new THREE.CylinderGeometry(.07, .082, .045, 14).translate(0, .318, .004)], [1.3, e(.05, [.9, 1.5, .5], [0, .235, .108], 10)], [.45, e(.02, [.8, 2.6, .5], [0, .24, .134], 8)], [.7, new THREE.BoxGeometry(.32, .04, .25).translate(0, .012, 0)], [1.05, lapela(1)], [1.05, lapela(-1)]]; // colarinho, camisa, gravata, a base e as lapelas
  return mergeGeometries(partes.map(([claro, g]) => { g = g.index ? g.toNonIndexed() : g; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(claro), 3)); return g; }));
}

export function monumento() {
  const m = new THREE.Group(), por = (g, mat) => { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; m.add(o); return o; };
  por(pedra(), new THREE.MeshLambertMaterial({ map: graos(), vertexColors: true }));
  por(busto().scale(1.18, 1.18, 1.18).translate(0, TOPO + .3, 0), new THREE.MeshLambertMaterial({ color: '#45463f', vertexColors: true }));
  const inclina = Math.atan((PE - ALTO) / (TOPO - D2)), y = 1.82, d = PE + (ALTO - PE) * (y - D2) / (TOPO - D2) - FUNDO + .022;
  const bordas = [], lisa = new THREE.MeshLambertMaterial({ color: '#4c4a3b' });
  for (const [lado, nome, l, h] of [[0, true, .66, .9], [1, false, .52, .84], [3, false, .52, .84]]) { // na frente, a do nome; e uma de cada lado
    const t = new THREE.MeshLambertMaterial({ map: placa(nome) });
    const caixa = new THREE.BoxGeometry(l, h, .04).rotateX(-inclina).translate(0, y, d).rotateY(lado * Math.PI / 2), lados = Array.from(caixa.index.array), cara = lados.splice(24, 6), so = i => { const g = caixa.clone(); g.clearGroups(); g.setIndex(i); return g; }; // a cara (o quinto lado da caixa) tem o letreiro; os outros lados das três placas vão num desenho só
    por(so(cara), t).castShadow = false; bordas.push(so(lados));
  }
  por(mergeGeometries(bordas), lisa).castShadow = false;
  return m;
}
