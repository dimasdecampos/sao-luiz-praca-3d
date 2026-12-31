// As guias de todas as ruas, de uma rede só (guias-dados.js, tirada do jogo por filme/guias.py): sem emenda entre uma rua e outra, com as quinas fechadas.
// Antes cada rua desenhava a sua, com largura, altura e cor diferentes, e elas se desencontravam. Um desenho por grupo: 0 praça, 1 Rosário, 2 centro.
import * as THREE from 'three';
import { GUIAS } from './guias-dados.js';
import { sorteio } from './tempo.js';
import { comRebaixos, mergulho } from './rebaixos.js';

const CORES = ['#ebe8df', '#d2cdc2', '#dfae3d'].map(c => new THREE.Color(c)), MEIA = .1, QUINA = .025, PEDRA = 1; // branca, de pedra e amarela; meia largura, a quina gasta e o comprimento de cada peça
let material = null;
// quatro peças de um metro, com a junta, o encardido e a tinta falhada; em cinza: a cor vem do vértice. Em cima, o topo; embaixo, a face da rua, mais suja no pé
function pintura(aniso) {
  const L = 512, A = 128, c = document.createElement('canvas'), r = sorteio(31); c.width = L; c.height = A; const g = c.getContext('2d'); g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, L, A);
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(70,64,54,${(r() * .09).toFixed(3)})`; g.fillRect(i * L / 4, 0, L / 4, A); }
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < .7 ? `rgba(82,76,64,${(.03 + r() * .09).toFixed(3)})` : 'rgba(255,255,255,.2)'; const x = r() * L, y = r() * A, a = 1 + r() * 9, b = 1 + r() * 4; for (const d of [-L, 0, L]) { g.beginPath(); g.ellipse(x + d, y, a, b, 0, 0, 7); g.fill(); } }
  const pe = g.createLinearGradient(0, A * .6, 0, A); pe.addColorStop(0, 'rgba(66,60,50,0)'); pe.addColorStop(1, 'rgba(66,60,50,.5)'); g.fillStyle = pe; g.fillRect(0, A * .6, L, A * .4);
  g.fillStyle = 'rgba(58,53,45,.5)'; for (let i = 0; i < 4; i++) g.fillRect(i * L / 4, 0, 2, A);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}

// quem: o grupo; plano: a altura da praça
export function guias(quem, plano, aniso = 4) {
  const pos = [], nor = [], uv = [], cor = [];
  for (const [volta, ...crua] of GUIAS) { const v = comRebaixos(crua);
    const n = v.length / 5, P = i => ({ x: v[i * 5] / 100, z: v[i * 5 + 1] / 100, rua: plano + v[i * 5 + 2] / 100, cal: plano + v[i * 5 + 3] / 100, marca: v[i * 5 + 4] }), p = Array.from({ length: n }, (_, i) => P(i));
    const lado = p.slice(1).map((b, i) => { const a = p[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l, l]; }); // o rumo da rua em cada trecho
    p.forEach((q, i) => { // nas quinas, a esquadria: os dois trechos acabam na mesma linha
      const a = lado[i - 1] || (volta ? lado[n - 2] : lado[0]), b = lado[i] || (volta ? lado[0] : lado[n - 2]), mx = a[0] + b[0], mz = a[1] + b[1], k = Math.min(2.2, 2 / Math.max(.01, mx * mx + mz * mz)); q.mx = mx * k; q.mz = mz * k;
      q.topo = Math.max(q.rua + .15, q.cal + .03); q.topo = q.rua + .02 + (q.topo - q.rua - .02) * mergulho(q.x, q.z); }); // na guia rebaixada, rente à rua
    if (volta) p[n - 1].topo = p[0].topo = Math.max(p[0].topo, p[n - 1].topo);
    let andou = 0;
    for (let i = 0; i < n - 1; i++) {
      const a = p[i], b = p[i + 1], [nx, nz, l] = lado[i], u0 = andou / (4 * PEDRA), u1 = (andou + l) / (4 * PEDRA); andou += l; if (Math.floor(a.marca / 3) !== quem) continue;
      const c = CORES[a.marca % 3], em = (q, d, y) => [q.x + q.mx * d, y, q.z + q.mz * d];
      const faixa = (d0, y0, d1, y1, normal, v0, v1) => { const A = em(a, d0, y0(a)), B = em(b, d0, y0(b)), C = em(b, d1, y1(b)), D = em(a, d1, y1(a)); pos.push(...A, ...C, ...B, ...A, ...D, ...C); uv.push(u0, v0, u1, v1, u1, v0, u0, v0, u0, v1, u1, v1); for (let k = 0; k < 6; k++) { nor.push(...normal); cor.push(c.r, c.g, c.b); } };
      const topo = q => q.topo, quina = q => q.topo - QUINA, pe = q => q.rua - .1, s = Math.SQRT1_2;
      faixa(-MEIA, topo, MEIA - QUINA, topo, [0, 1, 0], 1, .55); faixa(MEIA - QUINA, topo, MEIA, quina, [nx * s, s, nz * s], .55, .45); faixa(MEIA, quina, MEIA, pe, [nx, 0, nz], .45, 0); faixa(-MEIA, q => Math.min(q.cal, q.rua) - .1, -MEIA, topo, [-nx, 0, -nz], 0, .45);
    }
  }
  const geo = new THREE.BufferGeometry(); for (const [k, l, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', cor, 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(l, t));
  material ||= new THREE.MeshLambertMaterial({ map: pintura(aniso), vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }); // o piso é puxado para a frente (-4): as guias, mais ainda, senão ele as cobre
  const o = new THREE.Mesh(geo, material); o.receiveShadow = true; o.name = 'guias ' + quem; return o;
}
