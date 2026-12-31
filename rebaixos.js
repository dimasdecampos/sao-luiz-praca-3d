// As guias rebaixadas (rampas de cadeirante), nas faixas de pedestres em volta da praça, e a guia como barreira para as rodas do carrinho (brinquedos.js).
// Daqui saem: quanto a calçada desce em cada ponto (praca.js), a guia que mergulha junto (guias.js), o desenho da rampa e a conta da batida.
import * as THREE from 'three';
import { GUIAS } from './guias-dados.js';
import { doQuadro } from './sinais.js';

const MEIO = 1.05, ABA = .55, FUNDO = 1.35, ENTRA = .15; // meia largura do trecho plano, a aba inclinada de cada lado, quanto a rampa entra na calçada e a folga de quem passa
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
// nos dois lados das faixas (sinais.js), em metros do quadro da praça: sete na praça, duas do lado da Matriz e uma em cada ponta do calçadão
const LUGARES = [[-1.2, 10.8], [-5.2, 15.4], [-5.2, 50], [-2.4, 54.6], [45.6, 53.6], [45.9, 14.6], [28.9, 9.5], [50.6, 14.6], [56, 45]].map(p => doQuadro(...p)).concat([[1.05, 60.4], [96.2, 65.55]].map(([s, t]) => [-39 - .4594 * s + .8882 * t, 17 + .8882 * s + .4594 * t])); // s e t da R. Barão (barao.js)

// os trechos das guias: a, b, o rumo da rua (n) e, em cada ponta, o rumo do meio entre os dois trechos, para o lado certo nas quinas
const TRECHOS = [];
for (const [volta, ...v] of GUIAS) {
  const n = v.length / 5, l = []; for (let i = 0; i < n - 1; i++) { const ax = v[i * 5] / 100, az = v[i * 5 + 1] / 100, bx = v[i * 5 + 5] / 100, bz = v[i * 5 + 6] / 100, c = Math.hypot(bx - ax, bz - az); if (c > .001) l.push({ ax, az, bx, bz, c, nx: -(bz - az) / c, nz: (bx - ax) / c, dono: Math.floor(v[i * 5 + 4] / 3) }); }
  l.forEach((t, i) => { t.antes = l[i - 1] || (volta ? l[l.length - 1] : null); t.depois = l[i + 1] || (volta ? l[0] : null); }); TRECHOS.push(...l);
}
const noTrecho = (t, x, z) => { const dx = t.bx - t.ax, dz = t.bz - t.az, k = lim(((x - t.ax) * dx + (z - t.az) * dz) / (t.c * t.c), 0, 1), px = t.ax + dx * k, pz = t.az + dz * k; return { t, k, px, pz, d: Math.hypot(x - px, z - pz) }; };

// cada rampa: o ponto da guia mais perto do lugar, com n para a rua
export const REBAIXOS = LUGARES.map(([x, z]) => { const { t, px, pz } = TRECHOS.reduce((m, q) => { const r = noTrecho(q, x, z); return !m || r.d < m.d ? r : m; }, null); return { x: px, z: pz, nx: t.nx, nz: t.nz, dono: t.dono }; });
export const LINHAS_DA_RAMPA = { v: [0, .25, .5, .75, 1].map(k => .04 + (FUNDO - .04) * k), u: [-MEIO - ABA, -MEIO, 0, MEIO, MEIO + ABA] }; // onde a malha da calçada precisa de pontos
const doRebaixo = (r, x, z) => [(x - r.x) * r.nz - (z - r.z) * r.nx, -(x - r.x) * r.nx - (z - r.z) * r.nz]; // u, ao longo da guia; v, calçada adentro

// de 0 (no nível da rua) a 1 (a altura normal da calçada)
export function fator(x, z) {
  for (const r of REBAIXOS) { if (Math.abs(x - r.x) > 2.4 || Math.abs(z - r.z) > 2.4) continue; const [u, v] = doRebaixo(r, x, z); if (v > -.6 && v < FUNDO && Math.abs(u) < MEIO + ABA) return lim(Math.max(v / FUNDO, (Math.abs(u) - MEIO) / ABA), 0, 1); }
  return 1;
}
const naBoca = (x, z, folga) => REBAIXOS.some(r => { const [u, v] = doRebaixo(r, x, z); return Math.abs(v) < .7 && Math.abs(u) < MEIO + folga; });
export const mergulho = (x, z) => { for (const r of REBAIXOS) { const [u, v] = doRebaixo(r, x, z); if (Math.abs(v) < .7 && Math.abs(u) < MEIO + ABA) return lim((Math.abs(u) - MEIO) / ABA, 0, 1); } return 1; }; // o mesmo, na linha da guia

// a linha de uma guia (guias-dados.js, de 5 em 5) com mais pontos onde ela começa e acaba de descer
export function comRebaixos(v) {
  const s = []; for (let i = 0; i < v.length; i += 5) {
    if (i) { const a = v.slice(i - 5, i), b = v.slice(i, i + 5), ks = [];
      for (const r of REBAIXOS) { const [ua, va] = doRebaixo(r, a[0] / 100, a[1] / 100), [ub, vb] = doRebaixo(r, b[0] / 100, b[1] / 100); if (Math.abs(ub - ua) < .001) continue; for (const u of [-MEIO - ABA, -MEIO, MEIO, MEIO + ABA]) { const k = (u - ua) / (ub - ua); if (k > .001 && k < .999 && Math.abs(va + (vb - va) * k) < .7) ks.push(k); } }
      for (const k of ks.sort((p, q) => p - q)) s.push(...[0, 1, 2, 3].map(j => a[j] + (b[j] - a[j]) * k), a[4]); }
    s.push(...v.slice(i, i + 5));
  }
  return s;
}

// o piso das rampas: concreto claro, a faixa tátil e o símbolo do cadeirante. dono: 0 praça, 2 centro (a ponta de baixo do calçadão). Uma malha só para todas
export function pisoDosRebaixos(dono, altura, aniso = 4) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), L = 2 * (MEIO + ABA), X = u => (u / L + .5) * W, Y = v => (1 - v / FUNDO) * H;
  g.fillStyle = '#c9c4b8'; g.beginPath(); g.moveTo(X(-MEIO - ABA), Y(0)); g.lineTo(X(-MEIO), Y(FUNDO)); g.lineTo(X(MEIO), Y(FUNDO)); g.lineTo(X(MEIO + ABA), Y(0)); g.fill(); g.fillStyle = '#d6d2c8'; g.fillRect(X(-MEIO), 0, X(MEIO) - X(-MEIO), H);
  g.strokeStyle = 'rgba(80,74,64,.35)'; g.lineWidth = 2; for (let v = .15; v < 1.3; v += .15) { g.beginPath(); g.moveTo(X(-MEIO), Y(v)); g.lineTo(X(MEIO), Y(v)); g.stroke(); } // ranhuras, para não escorregar
  g.fillStyle = '#d3a83f'; g.fillRect(X(-MEIO), Y(FUNDO), X(MEIO) - X(-MEIO), H * .17); g.fillStyle = '#b98f2f'; for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(X(-MEIO) + 7 + i * 13, 8 + j * 14, 3.4, 0, 7); g.fill(); }
  g.save(); g.translate(W / 2, H * .6); g.fillStyle = '#2f6fb3'; g.fillRect(-52, -62, 104, 124); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(-8, -42, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(-8, -26); g.lineTo(-5, 4); g.lineTo(20, 5); g.lineTo(30, 32); g.moveTo(-6, -10); g.lineTo(15, -9); g.stroke(); g.beginPath(); g.arc(-4, 18, 24, .5, 4.1); g.stroke(); g.restore();
  const mapa = new THREE.CanvasTexture(c); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso;
  const pos = [], uv = [], nor = [], idx = [], nu = 16, nv = 6;
  for (const r of REBAIXOS) { if (r.dono !== dono) continue; const base = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = (i / nu - .5) * L, v = .1 + (FUNDO - .1) * j / nv, x = r.x + r.nz * u - r.nx * v, z = r.z - r.nx * u - r.nz * v; pos.push(x, altura(x, z) + .035, z); nor.push(0, 1, 0); uv.push(i / nu, v / FUNDO); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const geo = new THREE.BufferGeometry(); for (const [k, l, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(l, t)); geo.setIndex(idx);
  const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: mapa, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); o.renderOrder = 1.4; o.receiveShadow = true; o.name = 'rebaixos'; return o;
}

// a guia como barreira. pronta(dono): se as guias daquela rua (0 praça, 1 Rosário, 2 centro) já estão montadas
export function bordas(pronta = () => true) {
  const CEL = 3, grade = new Map(), ch = (i, k) => (i + 500) * 4096 + k + 500;
  for (const t of TRECHOS) for (let i = Math.floor((Math.min(t.ax, t.bx) - 1) / CEL); i <= Math.floor((Math.max(t.ax, t.bx) + 1) / CEL); i++) for (let k = Math.floor((Math.min(t.az, t.bz) - 1) / CEL); k <= Math.floor((Math.max(t.az, t.bz) + 1) / CEL); k++) { const c = ch(i, k); if (!grade.has(c)) grade.set(c, []); grade.get(c).push(t); }
  // a guia a menos de 1 m: { d: metros até ela (menor que zero: na calçada), nx, nz: para a rua, px, pz }
  function perto(x, z) {
    let m = null; for (const t of grade.get(ch(Math.floor(x / CEL), Math.floor(z / CEL))) || []) { if (!pronta(t.dono)) continue; const r = noTrecho(t, x, z); if (r.d < 1 && (!m || r.d < m.d)) m = r; }
    if (!m) return null; const { t, k, px, pz } = m, viz = k === 0 ? t.antes : k === 1 ? t.depois : t; if (!viz) return null; // passou da ponta de uma guia aberta
    let nx = t.nx + viz.nx, nz = t.nz + viz.nz; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const lado = (x - px) * nx + (z - pz) * nz < 0 ? -1 : 1; return { d: m.d * lado, nx, nz, px, pz };
  }
  return {
    perto, aberta: q => naBoca(q.px, q.pz, ENTRA),
    // o passo de (x, z) para (x2, z2) encosta na guia, vindo da rua? cabe(nx, nz): do meio do carro até a ponta dele, naquele rumo
    barra(x, z, x2, z2, cabe) {
      const q = perto(x2, z2); if (!q) return null; const de = perto(x, z), d0 = de ? de.d : 9; if (d0 < 0 || q.d < -.5 || (x2 - x) * q.nx + (z2 - z) * q.nz > 0) return null; // na calçada, chegando pelo lado de dentro (a guia só se enxerga a 1 m), ou indo para a rua: descer é livre
      q.falta = cabe(q.nx, q.nz) - q.d; return q.falta <= 0 || q.d > d0 - 1e-6 || naBoca(q.px, q.pz, ENTRA) ? null : q;
    },
  };
}
