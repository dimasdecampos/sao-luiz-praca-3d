// Os bancos da praça, pelo Street View (jul. 2025): ripas finas que descem numa curva só, do alto do encosto até a beira do assento, e pés de
// ferro preto um pouco para dentro das pontas, ligados por uma travessa baixa. A madeira é pintada, com veios, lascas e tinta gasta: um desenho
// só para todos, que cada banco lê em outra ordem. No meio do assento a madeira fica a 48 cm do chão (praca.js conta com isso para sentar).
import * as THREE from 'three';
import { soOsVistos } from './vistos.js';
import { iluminar } from './noite.js';
import { melhoria, aoMudar } from './melhorias.js';

const MEIO = .9, RIPAS = 12, PE = .64; // meio comprimento, quantas ripas, onde ficam os pés (metros)
// o perfil do banco visto de lado, da beira do assento ao alto do encosto: [z para a frente, altura]
const PERFIL = new THREE.CatmullRomCurve3([[.29, .405], [.235, .467], [.11, .488], [-.04, .478], [-.17, .468], [-.27, .5], [-.325, .6], [-.365, .74], [-.42, .87], [-.475, .935]].map(([z, y]) => new THREE.Vector3(0, y, z)));
const em = t => { const p = PERFIL.getPointAt(t), d = PERFIL.getTangentAt(t); return { z: p.z, y: p.y, tz: d.z, ty: d.y, nz: d.y, ny: -d.z }; }; // t: ao longo; n: para o lado de quem senta

// guarda faces retas: quadras de quatro cantos [x, y, z], com a cor (claridade) e o lugar no desenho
function faces() {
  const pos = [], nor = [], cor = [], uv = [], a = new THREE.Vector3(), b = new THREE.Vector3(), fora = new THREE.Vector3();
  return {
    quadra(q, n, claro, m = [[0, 0], [0, 0], [0, 0], [0, 0]]) {
      a.set(...q[1]).sub(b.set(...q[0])); b.set(...q[2]).sub(fora.set(...q[0])); fora.set(...n).normalize();
      const certo = a.cross(b).dot(fora) > 0;
      for (const i of certo ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...q[i]); nor.push(fora.x, fora.y, fora.z); cor.push(claro, claro, claro); uv.push(...m[i]); }
    },
    pronta() {
      const g = new THREE.BufferGeometry();
      for (const [nome, l, k] of [['position', pos, 3], ['normal', nor, 3], ['color', cor, 3], ['uv', uv, 2]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(l, k));
      return g;
    },
  };
}

function madeira(detalhe) {
  const f = faces(), passo = PERFIL.getLength() / RIPAS, w = passo / 2 - .0065, d = .026, c = .007;
  // o corte da ripa: [ao longo do perfil, para fora]; de perto tem as quinas quebradas
  const corte = detalhe ? [[-w, -d], [-w, -c], [-w + c, 0], [w - c, 0], [w, -c], [w, -d]] : [[-w, -d], [-w, 0], [w, 0], [w, -d]];
  for (let r = 0; r < RIPAS; r++) {
    const e = em((r + .5) / RIPAS), ponta = MEIO + Math.sin(r * 5.3) * .006, lugar = ([s, n]) => [e.y + e.ty * s + e.ny * n, e.z + e.tz * s + e.nz * n];
    const v = s => (r + .5 + s / w * .46) / RIPAS;
    corte.forEach((p, i) => {
      const q = corte[(i + 1) % corte.length], [py, pz] = lugar(p), [qy, qz] = lugar(q), ds = q[0] - p[0], dn = q[1] - p[1], alto = p[1] === 0 && q[1] === 0, baixo = p[1] === -d && q[1] === -d;
      f.quadra([[-ponta, py, pz], [ponta, py, pz], [ponta, qy, qz], [-ponta, qy, qz]], [0, e.ty * -dn + e.ny * ds, e.tz * -dn + e.nz * ds],
        alto ? 1 : baixo ? .6 : ds ? .92 : .5, [[0, v(p[0])], [1, v(p[0])], [1, v(q[0])], [0, v(q[0])]]);
    });
    const [ay, az] = lugar([-w, -d]), [by, bz] = lugar([-w, 0]), [cy, cz] = lugar([w, 0]), [dy, dz] = lugar([w, -d]);
    for (const s of [-1, 1]) f.quadra([[s * ponta, ay, az], [s * ponta, by, bz], [s * ponta, cy, cz], [s * ponta, dy, dz]], [s, 0, 0], .72, [[.01, v(-w)], [.02, v(-w)], [.02, v(w)], [.01, v(w)]]);
  }
  return f.pronta();
}

function ferragem(detalhe) {
  const f = faces();
  // uma barra chata que segue os pontos [z, altura], com larg de largura (x) e esp de grossura
  const barra = (x, pontos, larg, esp) => {
    const n = pontos.length, lado = pontos.map((_, i) => { const a = pontos[Math.max(0, i - 1)], b = pontos[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * esp / 2, (b[0] - a[0]) / l * esp / 2]; });
    const c = (i, s, k) => [x + k * larg / 2, pontos[i][1] + s * lado[i][1], pontos[i][0] + s * lado[i][0]];
    for (let i = 0; i < n - 1; i++) {
      const nz = lado[i][0] + lado[i + 1][0], ny = lado[i][1] + lado[i + 1][1];
      for (const s of [-1, 1]) f.quadra([c(i, s, -1), c(i, s, 1), c(i + 1, s, 1), c(i + 1, s, -1)], [0, s * ny, s * nz], 1);
      for (const k of [-1, 1]) f.quadra([c(i, -1, k), c(i, 1, k), c(i + 1, 1, k), c(i + 1, -1, k)], [k, 0, 0], .85);
    }
  };
  const curva = (pontos, n) => new THREE.CatmullRomCurve3(pontos.map(([z, y]) => new THREE.Vector3(0, y, z))).getPoints(detalhe ? n : 2).map(p => [p.z, p.y]);
  const N = detalhe ? 11 : 6, berco = Array.from({ length: N + 1 }, (_, i) => { const e = em(.05 + .91 * i / N); return [e.z - e.nz * .037, e.y - e.ny * .037]; });
  for (const x of [-PE, PE]) {
    barra(x, berco, .045, .024); // onde as ripas são parafusadas
    barra(x, curva([[.17, .44], [.2, .34], [.17, .2], [.21, .07], [.29, .012]], 7), .042, .032); // o pé da frente
    barra(x, curva([[-.25, .45], [-.25, .34], [-.21, .2], [-.24, .07], [-.31, .012]], 7), .042, .032); // o de trás
    barra(x, curva([[.18, .19], [.08, .275], [-.06, .295], [-.21, .19]], 6), .032, .02); // o arco entre os dois
    if (detalhe) for (const z of [.29, -.31]) barra(x, [[z - .05, .009], [z + .05, .009]], .075, .018); // as sapatas
  }
  for (const [z, y] of [[-.02, .285], [-.225, .15]]) for (const [n, a] of [[[0, 1, 0], [[z - .014, y + .014], [z + .014, y + .014]]], [[0, 0, 1], [[z + .014, y + .014], [z + .014, y - .014]]], [[0, -1, 0], [[z + .014, y - .014], [z - .014, y - .014]]], [[0, 0, -1], [[z - .014, y - .014], [z - .014, y + .014]]]])
    f.quadra([[-PE, a[0][1], a[0][0]], [PE, a[0][1], a[0][0]], [PE, a[1][1], a[1][0]], [-PE, a[1][1], a[1][0]]], n, .9); // as travessas, de um pé ao outro
  return f.pronta();
}

// a tinta das ripas: uma faixa do desenho para cada uma
function tinta() {
  const L = 1024, F = 32, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = L; c.height = F * RIPAS;
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, px = x => (x + MEIO) / (2 * MEIO) * L;
  const mancha = (x, y, rx, ry) => { g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, k = .6 + r() * .5; g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } g.fill(); };
  for (let k = 0; k < RIPAS; k++) {
    const y = k * F, claro = 50 + (r() - .5) * 7; g.save(); g.beginPath(); g.rect(0, y, L, F); g.clip();
    g.fillStyle = `hsl(${9 + r() * 4}, ${43 + r() * 8}%, ${claro}%)`; g.fillRect(0, y, L, F);
    for (let i = 0; i < 9; i++) { const x = r() * L, larg = 120 + r() * 260, m = g.createLinearGradient(x - larg, 0, x + larg, 0), t = r() < .5 ? '70,20,14' : '238,170,140'; m.addColorStop(0, `rgba(${t},0)`); m.addColorStop(.5, `rgba(${t},.16)`); m.addColorStop(1, `rgba(${t},0)`); g.fillStyle = m; g.fillRect(0, y, L, F); } // o sol desbotou aqui e ali
    // os veios, que aparecem por baixo da tinta
    const onda = r() * 6, torto = 1 + r() * 2.5;
    for (let i = 0; i < 15; i++) { const y0 = y + r() * F; g.strokeStyle = r() < .65 ? `rgba(58,18,12,${.1 + r() * .2})` : `rgba(255,190,160,${.06 + r() * .12})`; g.lineWidth = .6 + r() * 1.1; g.beginPath(); for (let x = 0; x <= L; x += 32) g.lineTo(x, y0 + Math.sin(x / 210 + onda) * torto); g.stroke(); }
    // lascas compridas: a madeira cinzenta, com um fio escuro embaixo, mais nas beiras
    for (let i = 0, n = 5 + r() * 9; i < n; i++) { const x = r() * L, beira = r() < .7, yy = y + (beira ? (r() < .5 ? 2 : F - 2) : r() * F), rx = 5 + r() * r() * 46, ry = 1 + r() * 2.4; g.fillStyle = 'rgba(64,26,18,.55)'; mancha(x, yy + .8, rx * 1.05, ry * 1.25); g.fillStyle = ['#a08a74', '#8f7a66', '#b29c84'][Math.floor(r() * 3)]; mancha(x, yy, rx, ry); }
    // rachaduras nas pontas e sujeira na emenda com a vizinha
    for (const p of [0, L]) for (let i = 0; i < 2; i++) { const yy = y + 5 + r() * (F - 10); g.strokeStyle = 'rgba(40,14,10,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p, yy); g.lineTo(Math.abs(p - 14 - r() * 50), yy + r() * 3 - 1.5); g.stroke(); }
    for (const [a, b] of [[0, 4], [F, F - 4]]) { const m = g.createLinearGradient(0, y + a, 0, y + b); m.addColorStop(0, 'rgba(45,18,12,.45)'); m.addColorStop(1, 'rgba(45,18,12,0)'); g.fillStyle = m; g.fillRect(0, y, L, F); }
    // os parafusos, em cima dos pés, com um pouco de ferrugem escorrida
    for (const x of [-PE, PE]) { g.fillStyle = 'rgba(92,44,22,.35)'; g.fillRect(px(x) - 4, y + F / 2 - 6, 8, 12); g.fillStyle = '#2b2422'; g.beginPath(); g.arc(px(x), y + F / 2, 3.2, 0, 7); g.fill(); g.fillStyle = '#8d8078'; g.fillRect(px(x) - 1.5, y + F / 2 - 2, 2, 1.4); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// lista: [x, y, z, giro] de cada banco; instancias: a de praca.js
export function porBancos(lista, instancias) {
  const pau = new THREE.MeshLambertMaterial({ map: tinta(), vertexColors: true });
  // cada banco começa o desenho numa ripa diferente, e metade lê de trás para a frente (os parafusos caem no mesmo lugar)
  pau.onBeforeCompile = sh => { iluminar(sh); sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
    float qual = floor(fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 437.585) * 24.);
    if (qual >= 12.) vMapUv.x = 1. - vMapUv.x;
    vMapUv.y += qual / 12.;`); };
  const tom = new THREE.Color(), cores = lista.map(([x, , z]) => { const k = Math.abs(Math.sin(x * 7.1 + z * 3.7)), l = .9 + .14 * k; return tom.setRGB(l, l * (.97 + .05 * k), l * (.95 + .07 * k)).getHex(THREE.LinearSRGBColorSpace); });
  const ripas = instancias(madeira(true), pau, lista.map((b, i) => [...b.slice(0, 4), 1, cores[i]])); ripas.name = 'ripas dos bancos';
  const pes = instancias(ferragem(true), new THREE.MeshLambertMaterial({ color: '#2b2c2d', vertexColors: true }), lista); pes.name = 'pés dos bancos';
  const jogos = [[madeira(false), ferragem(false)], [ripas.geometry, pes.geometry]];
  soOsVistos(ripas, jogos[0][0], 45); soOsVistos(pes, jogos[0][1], 45); aoMudar(() => { [ripas.geometry, pes.geometry] = jogos[melhoria.bancos.value]; });
}
