// A paisagem em volta da cidade, para quem voa (pedido do usuário, 31/12/2026): os morros de verdade até o horizonte (relevo.json, "serra"), pasto e mata,
// estradas de terra, sítios, gado, cercas, cupinzeiros, eucaliptos, roças e açudes. Da praça nada disto é desenhado nítido: tudo entra em `longe` (fundo.js).
// Só o que é longe e grande é pesado: o resto são poucas formas repetidas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sorteio } from './tempo.js';

const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const HORIZONTE = 2050; // metros do coreto

// junta formas com uma cor cada uma, numa malha só
function juntar(partes) {
  return mergeGeometries(partes.map(([g, cor, escuro = 1]) => {
    const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(cor), l = [], p = q.attributes.position; q.deleteAttribute('uv'); q.computeBoundingBox(); const { min, max } = q.boundingBox;
    for (let i = 0; i < p.count; i++) { const k = escuro + (1 - escuro) * (p.getY(i) - min.y) / (max.y - min.y || 1); l.push(c.r * k, c.g * k, c.b * k); } // escuro: quanto sobra de luz no pé
    q.setAttribute('color', new THREE.Float32BufferAttribute(l, 3)); return q;
  }));
}
const caixa = (l, h, d, x, y, z) => new THREE.BoxGeometry(l, h, d).translate(x, y + h / 2, z);
const moita = (r, x, y, z, a = 1, liso = 0) => { const g = new THREE.IcosahedronGeometry(1, liso), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + Math.sin(p.getX(i) * 5.1 + x * 3) * Math.cos(p.getZ(i) * 4.3 + y) * .15; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.setAttribute('normal', new THREE.BufferAttribute(p.array.slice(), 3)); g.normalizeNormals(); return g.scale(r, r * a, r).translate(x, y, z); };
const tronco = (r, h, y = 0) => new THREE.CylinderGeometry(r * .7, r, h, 5, 1, true).translate(0, y + h / 2, 0);
const agua4 = (L, D, h, y) => { // telhado de quatro águas
  const a = L / 2, b = D / 2, q = Math.max(.1, a - b), P = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-q, h, 0], [q, h, 0]], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 5, 0, 5, 4, 2, 3, 4, 2, 4, 5, 1, 2, 5, 3, 0, 4].flatMap(i => P[i]), 3)); g.computeVertexNormals(); return g.translate(0, y, 0); };

// a copa das árvores do pasto e da mata: três moitas, mais escuras embaixo; também para o mato do morro (cidade.js)
export const copaCheia = () => juntar([[moita(.8, 0, .05, 0), '#fff', .55], [moita(.58, .55, -.2, .2), '#f2f2f2', .55], [moita(.55, -.42, -.12, .42), '#f7f7f7', .55], [moita(.52, -.1, -.1, -.58), '#eee', .55]]);
export const arvoreDoPasto = () => juntar([[tronco(.09, .9), '#7a6248'], [moita(.55, 0, 1.2, 0, .8, 1), '#fff', .55], [moita(.4, .42, 1.02, .12, .8), '#f2f2f2', .55], [moita(.38, -.34, 1.05, .3, .8), '#eee', .55]]);
const FORMAS = {
  eucalipto: () => juntar([[tronco(.05, 1.4), '#d8d0be'], [moita(.24, 0, 1.55, 0, 2.3), '#fff', .6], [moita(.19, .1, 1.15, .08, 1.5), '#e6e6e6', .6]]),
  boi: () => juntar([[caixa(1.7, .75, .62, 0, .72, 0), '#fff', .82], [caixa(.42, .3, .5, .52, 1.42, 0), '#fff'], [caixa(.55, .42, .34, 1.12, 1.12, 0), '#f1ede4'], [caixa(.2, .24, .3, 1.42, 1.1, 0), '#8d7f74'], ...[[-.68, -.2], [-.68, .2], [.66, -.2], [.66, .2]].map(([x, z]) => [caixa(.15, .75, .15, x, 0, z), '#e3ddd0'])]),
  boiPastando: () => juntar([[caixa(1.7, .75, .62, 0, .72, 0), '#fff', .82], [caixa(.42, .3, .5, .52, 1.42, 0), '#fff'], [caixa(.36, .7, .3, 1.02, .55, 0), '#f6f2ea'], [caixa(.42, .3, .3, 1.24, .2, 0), '#d9d0c4'], ...[[-.68, -.2], [-.68, .2], [.66, -.2], [.66, .2]].map(([x, z]) => [caixa(.15, .75, .15, x, 0, z), '#e3ddd0'])]),
  cupim: () => juntar([[moita(.5, 0, .3, 0, 1.3), '#957052', .75], [moita(.3, .4, .12, .2, 1.1), '#8b684c', .75]]),
  mourao: () => juntar([[new THREE.CylinderGeometry(.07, .08, 1.5, 4, 1).translate(0, .6, 0), '#8f8069']]),
  sitio: () => { // a casa de fazenda: branca, de telha e varanda na frente, com a caixa-d'água, o paiol e o curral
    const l = [[caixa(11, 3.4, 7, 0, -.4, 0), '#f4f1e6', .9], [caixa(11.1, .7, 7.1, 0, -.4, 0), '#2f63a8'], [agua4(12.4, 8.4, 2.2, 3), '#b0613f'], [caixa(11, .3, 2.6, 0, -.2, 4.7), '#b9a78f'], [agua4(12, 5, 1, 2.35).translate(0, 0, 4), '#a85a3a']];
    for (const x of [-5.2, -1.8, 1.8, 5.2]) l.push([caixa(.16, 2.4, .16, x, 0, 5.8), '#2f63a8']); for (const x of [-3.6, 3.4]) l.push([caixa(1.3, 1.3, .1, x, 1, 3.52), '#2f63a8']); l.push([caixa(1.1, 2.2, .1, 0, 0, 3.52), '#2f63a8']);
    for (const x of [-3.2, 0, 3.2]) l.push([caixa(1.2, 1.2, .1, x, 1, -3.52), '#2f63a8']); for (const z of [-1.6, 1.6]) for (const s of [-1, 1]) l.push([caixa(.1, 1.2, 1.2, s * 5.52, 1, z), '#2f63a8']);
    l.push([caixa(8, 3.2, 5, -17, -.4, -3), '#a98a66', .8], [agua4(9.4, 6.4, 1.7, 2.8).translate(-17, 0, -3), '#8d5a43'], [caixa(2.4, 2.5, .1, -17, 0, -.46), '#5d4634']);
    l.push([tronco(.18, 4.2).translate(9.5, 0, -4), '#b7b2a6'], [new THREE.CylinderGeometry(1.1, 1.1, 1.3, 8).translate(9.5, 4.8, -4), '#4f8fc0']);
    for (const [x0, z0, x1, z1] of [[-26, 4, -12, 4], [-26, 14, -12, 14], [-26, 4, -26, 14], [-12, 4, -12, 14]]) { const n = 5; for (let i = 0; i <= n; i++) l.push([caixa(.16, 1.7, .16, x0 + (x1 - x0) * i / n, -.2, z0 + (z1 - z0) * i / n), '#8a745a']); for (const y of [.5, 1, 1.4]) l.push([caixa(Math.abs(x1 - x0) || .07, .12, Math.abs(z1 - z0) || .07, (x0 + x1) / 2, y, (z0 + z1) / 2), '#97806300'.slice(0, 7)]); }
    return juntar(l);
  },
};

// uma fita ao longo de um traçado, com as curvas arredondadas (a água do rio); faixas: em quantas partes a largura é cortada, passo: metros de cada pedaço
export function fita(p, meia, y, faixas = 1, passo = Infinity) {
  for (let v = 0; v < 2; v++) p = p.flatMap(([x, z], i) => { if (!i) return [[x, z]]; const [a, b] = p[i - 1], q = [[a * .75 + x * .25, b * .75 + z * .25], [a * .25 + x * .75, b * .25 + z * .75]]; return i === p.length - 1 ? [...q, [x, z]] : q; });
  p = p.filter(([x, z], i) => !i || Math.hypot(x - p[i - 1][0], z - p[i - 1][1]) > .05);
  if (passo < Infinity) p = p.flatMap(([x, z], i) => { if (!i) return [[x, z]]; const [a, b] = p[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, z - b) / passo)); return Array.from({ length: n }, (_, k) => [a + (x - a) * (k + 1) / n, b + (z - b) * (k + 1) / n]); });
  const lados = p.map(([x, z], i) => { const [a, b] = p[Math.max(0, i - 1)], [c, d] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l * meia, nz = (c - a) / l * meia, h = typeof y === 'function' ? y(x, z) : y; return [[x + nx, h, z + nz], [x - nx, h, z - nz]]; });
  const pos = []; for (let i = 1; i < lados.length; i++) { const [A, B] = lados[i - 1], [C, D] = lados[i], no = (p, q, t) => p.map((v, n) => v + (q[n] - v) * t); for (let k = 0; k < faixas; k++) { const a = no(A, B, k / faixas), b = no(A, B, (k + 1) / faixas), c = no(C, D, k / faixas), d = no(C, D, (k + 1) / faixas); for (const [p, q, r] of [[a, b, d], [a, d, c]]) pos.push(...p, ...((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) >= 0 ? [...q, ...r] : [...r, ...q])); } } return pos; // sempre virados para cima, também no lado de dentro das curvas
}

// perto: { x0, x1, z0, z1 } o quadrado do chão já montado; sup: a altura dele; alt: a do terreno em qualquer lugar; por(malha, batida): põe na cena, na lista `longe`; batida: o avião esbarra
export function* paisagem({ por, perto: Q, sup, alt, centro, RIO, mato, MATO, nuvem, acaso, aoRio, d, cidade, bairro, celular, anisotropia }) {
  const r = sorteio(9120), fora = (x, z) => Math.max(Q.x0 - x, x - Q.x1, Q.z0 - z, z - Q.z1), ate = (x, z) => Math.hypot(x - centro.x, z - centro.z);
  const alto = (x, z) => { const f = fora(x, z), h = alt(x, z); if (f <= 0) return h; const k = suave(0, 60, f) * (1 - suave(26, 110, aoRio(x, z))); return h + (RIO - .6 - h) * k; }, chao = (x, z) => (fora(x, z) < -7 ? sup(x, z) : alto(x, z));
  const estradas = d.ruas.flatMap(q => q.p.slice(1).map(([bx, bz], i) => [q.p[i][0], q.p[i][1], bx - q.p[i][0], bz - q.p[i][1], q.w / 2])), daEstrada = (x, z) => { let m = Infinity; for (const [ax, az, dx, dz, w] of estradas) { const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), e = Math.hypot(x - ax - dx * t, z - az - dz * t) - w; if (e < m) m = e; } return m; };
  const inclina = (x, z, p = 6) => Math.hypot(chao(x + p, z) - chao(x - p, z), chao(x, z + p) - chao(x, z - p)) / (2 * p);

  // ---------- os morros até o horizonte ----------
  const eixo = (a, b, c) => { const l = [], P = celular ? 52 : 36; for (let v = a, p = P; v > c - HORIZONTE; v -= p, p = Math.min(130, p * (Math.abs(v - c) > 900 ? 1.12 : 1))) l.unshift(v); l.pop(); const n = Math.round((b - a) / 30); l.push(a); l.push(a + 24); for (let i = 2; i < n - 1; i++) l.push(a + (b - a) * i / n); l.push(b - 24); l.push(b); for (let v = b + P, p = P; v < c + HORIZONTE; v += p, p = Math.min(130, p * (Math.abs(v - c) > 900 ? 1.12 : 1))) l.push(v); return l; };
  const xs = eixo(Q.x0, Q.x1, centro.x), zs = eixo(Q.z0, Q.z1, centro.z), nx = xs.length, pos = [], uv = [], idx = [], LADO = 2 * HORIZONTE + 200, u0 = centro.x - LADO / 2, v0 = centro.z - LADO / 2;
  for (const z of zs) { for (const x of xs) { const f = fora(x, z); pos.push(x, alto(x, z) - (f < -5 ? 4 : 0), z); uv.push((x - u0) / LADO, 1 - (z - v0) / LADO); } yield; }
  for (let k = 0; k < zs.length - 1; k++) for (let i = 0; i < nx - 1; i++) { if (Math.max(fora(xs[i], zs[k]), fora(xs[i + 1], zs[k + 1]), fora(xs[i + 1], zs[k]), fora(xs[i], zs[k + 1])) < -5) continue; const a = k * nx + i, b = a + nx; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const terra = new THREE.BufferGeometry(); terra.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); terra.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); terra.setIndex(idx); terra.computeVertexNormals(); yield;
  const N = celular ? 640 : 1024, tela = document.createElement('canvas'); tela.width = tela.height = N; const g = tela.getContext('2d'), im = g.createImageData(N, N), M = LADO / N;
  for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) {
    const x = u0 + (i + .5) * M, z = v0 + (j + .5) * M, o = (j * N + i) * 4; if (fora(x, z) < -30) { im.data[o + 3] = 255; continue; }
    const m = mato(x, z), k = suave(MATO - .015, MATO + .02, m), a = nuvem(x / 90 + 3, z / 90 + 7), b = nuvem(x / 23, z / 23 + 11), t = b * .5 + a * .5, grao = .94 + .12 * acaso(i, j), seco = suave(.55, .8, a) * .6;
    const R1 = 128 + 34 * t + 22 * seco, G1 = 154 + 24 * t - 4 * seco, B1 = 72 + 16 * t + 12 * seco, f = .8 + .4 * b; // o pasto; a mata
    im.data[o] = (R1 + (66 * f - R1) * k) * grao; im.data[o + 1] = (G1 + (92 * f - G1) * k) * grao; im.data[o + 2] = (B1 + (45 * f - B1) * k) * grao; im.data[o + 3] = 255;
  } if (j % 6 === 0) yield; }
  g.putImageData(im, 0, 0); g.setTransform(1 / M, 0, 0, 1 / M, -u0 / M, -v0 / M); g.lineCap = g.lineJoin = 'round';
  const risco = (p, w, q) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.strokeStyle = q; g.lineWidth = w; g.stroke(); };
  for (const q of d.rios) { risco(q.p, q.w + (q.w > 10 ? 46 : 20), 'rgba(74,102,48,.8)'); risco(q.p, q.w + 8, '#5f7d3a'); if (q.w <= 10) risco(q.p, Math.max(3, q.w), '#6f7258'); }
  for (let n = 0, v = 0; n < 60 && v < 900; v++) { // as roças, no que é mais plano: riscadas de carreiras
    const x = centro.x + (r() * 2 - 1) * 1500, z = centro.z + (r() * 2 - 1) * 1500; if (fora(x, z) < 40 || aoRio(x, z) < 45 || inclina(x, z, 25) > .16 || mato(x, z) > MATO) continue; n++;
    const L = 40 + r() * 70, D = 30 + r() * 50, q = Math.floor(r() * 4); g.save(); g.translate(x, z); g.rotate(r() * 3); g.fillStyle = ['#a07a52', '#6f9440', '#b3a45c', '#7c5a3c'][q]; g.fillRect(-L / 2, -D / 2, L, D); g.fillStyle = ['rgba(80,120,50,.6)', 'rgba(50,86,36,.6)', 'rgba(140,122,60,.6)', 'rgba(72,104,46,.8)'][q]; for (let y = -D / 2; y < D / 2; y += 8) g.fillRect(-L / 2, y, L, 4); g.restore();
  }
  for (const q of d.ruas) if (!q.fora) risco(q.p, Math.max(6, q.w + 2), q.w >= 7 ? '#a59d90' : '#c2a276');
  const mapa = new THREE.CanvasTexture(tela); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = anisotropia; yield;
  const serra = new THREE.Mesh(terra, new THREE.MeshLambertMaterial({ map: mapa })); serra.name = 'serra'; por(serra); yield;

  // ---------- formas repetidas ----------
  const o = new THREE.Object3D(), tinta = new THREE.Color(), povoar = (forma, lista, nome, batida = false) => { // lista: [x, z, tamanho, giro, cor, afunda, estica]
    if (!lista.length) return; const m = new THREE.InstancedMesh(forma, new THREE.MeshLambertMaterial({ vertexColors: true }), lista.length);
    lista.forEach(([x, z, q, a, c, y = 0, e = 1], i) => { o.position.set(x, chao(x, z) + y, z); o.rotation.set(0, a, 0); o.scale.set(q, q * e, q); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, tinta.set(c)); }); m.name = nome; por(m, batida); };
  const VERDES = ['#5c7a3e', '#4d6b36', '#688546', '#557240', '#73904c'], livre = (x, z, folga) => daEstrada(x, z) > folga && aoRio(x, z) > 20 + folga && cidade(x, z) < .05 && !bairro.some(c => Math.abs(c.x - x) < folga + 7 && Math.abs(c.z - z) < folga + 7);

  // os sítios: um lugar plano de pasto cada um, longe uns dos outros
  const sitios = []; for (let v = 0; v < 4000 && sitios.length < 16; v++) {
    const longe_ = sitios.length >= 6, raio = longe_ ? 420 + r() * 700 : 150 + r() * 170, a = r() * 6.283, x = centro.x + Math.cos(a) * raio, z = centro.z + Math.sin(a) * raio; if (!longe_ && fora(x, z) > -34 || longe_ && fora(x, z) < 30) continue;
    if (mato(x, z) > MATO - .02 || inclina(x, z, 14) > (longe_ ? .16 : .2) || !livre(x, z, 24) || sitios.some(q => Math.hypot(q[0] - x, q[1] - z) < 105)) continue; sitios.push([x, z, 1, r() * 6.283, '#fff', .3]);
  }
  yield; const noSitio = (x, z, f = 30) => sitios.some(q => Math.hypot(q[0] - x, q[1] - z) < f); povoar(FORMAS.sitio(), sitios, 'bairro', true); yield;

  // o gado, em rebanhos; os cupinzeiros; as árvores soltas do pasto, e em volta dos sítios
  const bois = [[], []], cupins = [], arvores = [], PELOS = ['#f4f0e6', '#f4f0e6', '#ece4d4', '#d9c7ab', '#8f5a3c', '#4a3a33'];
  for (let n = 0, v = 0; n < 15 && v < 1500; v++) { const a = r() * 6.283, q = 125 + r() * 330, x = centro.x + Math.cos(a) * q, z = centro.z + Math.sin(a) * q; if (mato(x, z) > MATO - .05 || inclina(x, z, 10) > .42 || !livre(x, z, 12) || noSitio(x, z, 26)) continue; n++; const pelo = r() < .7 ? 0 : 3, rumo = r() * 6;
    for (let i = 0, k = 5 + r() * 8; i < k; i++) { const bx = x + (r() - .5) * 34, bz = z + (r() - .5) * 26; if (mato(bx, bz) > MATO - .02 || !livre(bx, bz, 3) || bois.some(l => l.some(b => Math.hypot(b[0] - bx, b[1] - bz) < 2.8))) continue; bois[r() < .6 ? 1 : 0].push([bx, bz, .95 + r() * .2, rumo + (r() - .5) * 2.4, PELOS[Math.floor(pelo + r() * 3)], -.05]); } if (n % 4 === 0) yield; }
  for (let v = 0; v < 900 && cupins.length < 110; v++) { const a = r() * 6.283, q = 118 + r() * 260, x = centro.x + Math.cos(a) * q, z = centro.z + Math.sin(a) * q; if (mato(x, z) < MATO - .06 && livre(x, z, 4) && !noSitio(x, z)) cupins.push([x, z, .7 + r() * .8, r() * 6, '#fff', -.05]); } yield;
  for (const [x, z] of sitios) for (let i = 0; i < 9; i++) { const a = r() * 6.283, q = 20 + r() * 16, tx = x + Math.cos(a) * q, tz = z + Math.sin(a) * q; if (livre(tx, tz, 2)) arvores.push([tx, tz, 3.4 + r() * 2.4, r() * 6, r() < .14 ? '#e0b93a' : VERDES[Math.floor(r() * 5)], -.2]); }
  for (let v = 0; v < 1400 && arvores.length < 330; v++) { const a = r() * 6.283, q = 118 + Math.sqrt(r()) * 640, x = centro.x + Math.cos(a) * q, z = centro.z + Math.sin(a) * q; if (mato(x, z) > MATO || !livre(x, z, 4) || noSitio(x, z, 20)) continue; const s = r(); arvores.push([x, z, 3.4 + r() * 3.4, r() * 6, s < .05 ? '#e3b92f' : s < .1 ? '#c77fb4' : VERDES[Math.floor(r() * 5)], -.2]); if (v % 120 === 0) yield; }
  povoar(FORMAS.boi(), bois[0], 'gado'); povoar(FORMAS.boiPastando(), bois[1], 'gado'); povoar(FORMAS.cupim(), cupins, 'cupins'); povoar(arvoreDoPasto(), arvores, 'árvores do pasto', true); yield;

  // os eucaliptos, em carreiras
  const altas = []; for (let n = 0, v = 0; n < 7 && v < 900; v++) { const a = r() * 6.283, q = (n < 3 ? 180 : 420) + r() * (n < 3 ? 130 : 420), x = centro.x + Math.cos(a) * q, z = centro.z + Math.sin(a) * q; if (mato(x, z) > MATO || !livre(x, z, 26) || noSitio(x, z, 60) || Math.abs(fora(x, z)) < 30) continue; n++; const t = r() * 3, c = Math.cos(t), s = Math.sin(t);
    for (let i = -4; i <= 4; i++) for (let k = -2; k <= 2; k++) { const px = x + c * i * 4.2 - s * k * 5.2 + r(), pz = z + s * i * 4.2 + c * k * 5.2 + r(); if (r() > .06 && livre(px, pz, 2)) altas.push([px, pz, 8.5 + r() * 2.5, r() * 6, ['#6f8a5c', '#64805a', '#7b9464'][Math.floor(r() * 3)], -.3]); } }
  povoar(FORMAS.eucalipto(), altas, 'eucaliptos', true); yield;

  // a mata além do chão de perto: tufos grandes; mais longe, só a pintura
  const tufos = [], PASSO = celular ? 34 : 25, ALCANCE = celular ? 640 : 900; for (let x = centro.x - ALCANCE; x < centro.x + ALCANCE; x += PASSO) { for (let z = centro.z - ALCANCE; z < centro.z + ALCANCE; z += PASSO) { const px = x + acaso(x, z) * PASSO, pz = z + acaso(z, x) * PASSO; if (fora(px, pz) < 4 || ate(px, pz) > ALCANCE || mato(px, pz) < MATO + .012 && !(Math.abs(aoRio(px, pz) - 14) < 9) || aoRio(px, pz) < 6 || daEstrada(px, pz) < 9 || noSitio(px, pz)) continue; tufos.push([px, pz, PASSO * (.36 + acaso(px, pz) * .16), acaso(pz, px) * 6, VERDES[Math.floor(acaso(pz, px) * 997) % 4], PASSO * .1, .8]); } yield; }
  povoar(copaCheia(), tufos, 'mata de longe'); yield;

  // as cercas, dos dois lados das estradas de fora da cidade: mourões e três fios
  const paus = [], fios = []; for (const q of d.ruas) if (!q.fora && q.w >= 4 && q.p.reduce((s, [x, z], i) => s + (i ? Math.hypot(x - q.p[i - 1][0], z - q.p[i - 1][1]) : 0), 0) > 130 && Math.hypot(q.p[0][0] - q.p.at(-1)[0], q.p[0][1] - q.p.at(-1)[1]) > 60) for (const lado of [-1, 1]) { let antes = null; for (let i = 1; i < q.p.length; i++) { const [ax, az] = q.p[i - 1], [bx, bz] = q.p[i], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 3.6)); if (Math.min(ate(ax, az), ate(bx, bz)) > 520) { antes = null; continue; }
    for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * k / n - (bz - az) / l * lado * (q.w / 2 + 2.6), z = az + (bz - az) * k / n + (bx - ax) / l * lado * (q.w / 2 + 2.6); if (ate(x, z) < 118 || ate(x, z) > 480 || cidade(x, z) > .05 || aoRio(x, z) < 6 || daEstrada(x, z) < 1.6 || bairro.some(c => Math.abs(c.x - x) < 8 && Math.abs(c.z - z) < 8)) { antes = null; continue; } const y = chao(x, z); paus.push([x, z, 1, k, '#fff']); if (antes) for (const h of [.45, .8, 1.15]) fios.push(antes[0], antes[1] + h, antes[2], x, y + h, z); antes = [x, y, z]; } } yield; }
  povoar(FORMAS.mourao(), paus, 'cercas'); if (fios.length) { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(fios, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(fios.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const m = new THREE.LineSegments(f, new THREE.MeshLambertMaterial({ color: '#8d8a80' })); /* com luz, senão brilha à noite */ m.name = 'arames'; por(m); } yield;

  // as roças de perto: panos riscados de carreiras, deitados no terreno; e os açudes, no que é quase plano
  const pano = document.createElement('canvas'); pano.width = pano.height = 128; { const k = pano.getContext('2d'); k.fillStyle = '#9a7450'; k.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = 0; x < 128; x += 3) { k.fillStyle = ['#5f8a3a', '#6f9a44', '#547c34'][Math.floor(r() * 3)]; k.beginPath(); k.arc(x, y * 16 + 8 + (r() - .5) * 2, 3.4 + r() * 2.4, 0, 7); k.fill(); } }
  const carreiras = new THREE.CanvasTexture(pano); carreiras.colorSpace = THREE.SRGBColorSpace; carreiras.wrapS = carreiras.wrapT = THREE.RepeatWrapping; carreiras.anisotropy = anisotropia;
  const rocas = [], acudes = []; for (let v = 0; v < 1500 && (rocas.length < 9 || acudes.length < 3); v++) { const a = r() * 6.283, q = 135 + r() * 190, x = centro.x + Math.cos(a) * q, z = centro.z + Math.sin(a) * q, i = inclina(x, z, 12), acude = rocas.length >= 9; if (fora(x, z) > -30 || mato(x, z) > MATO - .03 || i > (acude ? .06 : .3) || !livre(x, z, 20) || noSitio(x, z, 44) || [...rocas, ...acudes].some(c => Math.hypot(c[0] - x, c[1] - z) < 60)) continue; (acude ? acudes : rocas).push([x, z, r() * 3, 26 + r() * 14, 18 + r() * 10]); }
  { const p = [], u = [], P = 3; for (const [x, z, t, L, D] of rocas) { const c = Math.cos(t), s = Math.sin(t), ni = Math.round(L / P), nk = Math.round(D / P), no = (i, k) => { const a = (i / ni - .5) * L, b = (k / nk - .5) * D, wx = x + a * c - b * s, wz = z + a * s + b * c; return [[wx, chao(wx, wz) + .14, wz], [a / 8, b / 8]]; }; for (let i = 0; i < ni; i++) for (let k = 0; k < nk; k++) { const A = no(i, k), B = no(i + 1, k), C = no(i + 1, k + 1), E = no(i, k + 1); for (const w of [A, C, B, A, E, C]) { p.push(...w[0]); u.push(...w[1]); } } }
    if (p.length) { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); f.computeVertexNormals(); const m = new THREE.Mesh(f, new THREE.MeshLambertMaterial({ map: carreiras, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.name = 'roças'; por(m); } } yield;
  { // a água do rio, daqui até o horizonte
    const p = []; for (const q of d.rios) if (q.w > 10) p.push(...fita(q.p.filter(([x, z]) => ate(x, z) < HORIZONTE + 700), q.w / 2 + 8, (x, z) => RIO + 1.05 + 1.6 * suave(10, 90, fora(x, z)))); const t = []; for (let i = 0; i < p.length; i += 9) if (fora(p[i], p[i + 2]) > -20) t.push(...p.slice(i, i + 9));
    if (t.length) { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); f.computeVertexNormals(); const m = new THREE.Mesh(f, new THREE.MeshLambertMaterial({ color: '#878a72', side: THREE.DoubleSide })); m.name = 'rio de longe'; por(m); }
  }
  return { sitios, rocas, bois: bois[0].length + bois[1].length, tufos: tufos.length, arvores: arvores.length };
}
