// As casas em volta da praça e ao lado da Matriz que não têm desenho próprio: cada planta real (Microsoft Building Footprints, em
// data/vista.json) vira uma casa colonial de um ou dois pavimentos, com fachada de portas e janelas e telhado de barro.
// Assim, de dentro da praça, a vista fecha em todas as direções. Tudo junto em três desenhos (térreas, sobrados, telhados).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { telhado } from './casario.js';
import { materialDeTelha } from './telhados.js';
import { acender } from './noite.js';
import { desgastar, marcarVao, sorteio } from './tempo.js';

const PERTO_DE_ONDE_SE_ANDA = 24; // além disso é casa solta atrás das fileiras (ou na beira do rio)
const RAIO = 135; // metros em volta do coreto: as casas que se veem da praça e as do lado da Matriz
const ALTURA = 1.2; // como os casarões da praça
const BAIA = 6; // uma porta e uma janela a cada 6 m de parede
// casas que ficavam soltas nas pontas das fileiras (pedido em dez. 2026): um ponto dentro de cada uma, (x, z)
export const TIRADAS = [[-42.7, 30], [4.1, -48.4], [-21.5, -42]]; // a última: ao lado da Loja Salles não há casa, é a subida da ponte (Street View ago. 2026)
// casas soltas longe da praça, que só apareciam vistas do alto (pedido em 23/12/2026): a do fundo da R. do Carvalho e os dois grupos distantes
TIRADAS.push([57.4, -35.6], [0.2, 98.5], [16.4, 103.8], [1.3, 109.3], [13.9, 110.2], [10, 118.9], [78, -57], [85.3, -53.7], [93.6, -49.1], [105.9, -67.8]);
// ruas que se veem da praça até o fim (R. do Carvalho e atrás da polícia; o calçadão do Coretinho): aqui a distância não esconde a casa, para a
// fileira não acabar no vazio (pedido em dez. 2026). As plantas são as reais
const RUA_AFORA = (x, z) => (x > 56 && z < 45) || (x > -6 && x < 48 && z > 44);
// o que o Street View (jul. 2025) mostra de cada uma: um ponto dentro da casa, pavimentos e cor da parede
const VISTAS_NA_RUA = [[87, -8, 2, '#a9dcd2'], [92, -5, 2, '#a9dcd2'], [93, -14, 2, '#a9dcd2'], [57, -27, 1, '#ecd08a'], [59, -35, 1, '#efece4'], [69, -47, 1, '#e58fb0'], [100, -25, 1, '#f0b48c'], [105, -24, 1, '#f0b48c'], [18, 64, 2, '#e9d6b4']];
// as cores das casas do centro (Street View): caiadas, amarelas, verdes, azuis, rosadas
const CORES = ['#f7f4ec', '#f7f4ec', '#fbfaf5', '#f3d481', '#f1da94', '#cfe4c1', '#d5e6f4', '#f3dacd', '#eedbca', '#e8ac78', '#f6f5f1', '#e9eef0', '#f3ce66', '#bfd9e8'];
const MOLDURAS = ['#2d4f9c', '#8e2a28', '#2f7d46', '#94673d', '#3768b2', '#86282b', '#5b3a26'];

// uma baia de fachada, em tons claros (a cor da parede vem de cada casa): sobrado = dois pavimentos
function baia(sobrado, moldura) {
  const PX = 40, H = sobrado ? 8 : 4.6, c = document.createElement('canvas'); c.width = BAIA * PX; c.height = H * PX;
  const g = c.getContext('2d'); g.scale(PX, PX);
  const ret = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
  ret(0, 0, BAIA, H, '#ffffff');
  let s = sobrado ? 3 : 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) ret(r() * BAIA, r() * H, .1 + r() * .2, .05 + r() * .1, r() < .5 ? 'rgba(0,0,0,.04)' : 'rgba(255,255,255,.3)');
  ret(0, H - 1, BAIA, 1, '#9b968c'); ret(0, H - 1.06, BAIA, .08, 'rgba(0,0,0,.25)'); // barrado
  const gasto = sorteio(sobrado ? 41 : 23); desgastar(g, BAIA, H, { pe: 1, topo: .36, forca: .9, r: gasto });
  ret(0, 0, BAIA, .16, moldura); ret(0, .16, BAIA, .14, '#e6e2da'); ret(0, .3, BAIA, .06, moldura); // cimalha
  ret(0, .36, .32, H - 1.36, '#ebe7df'); // cunhal (separa as casas vizinhas)
  const janela = (x, y, w, h) => {
    ret(x - .14, y - .14, w + .28, h + .2, moldura);
    ret(x, y, w, h, '#2c3946'); ret(x + w / 2 - .03, y, .06, h, '#e9e6dd'); ret(x, y + h * .45, w, .05, '#e9e6dd');
    ret(x - .22, y + h, w + .44, .1, moldura);
    acender(g, x, y, w, h);
    ret(x - .02, y + h * .52, w / 2 - .02, h * .48, moldura); // folha de madeira fechada embaixo
    marcarVao(g, x, y, w, y + h, true, gasto);
  };
  const porta = (x, y, w, h) => {
    ret(x - .14, y - .14, w + .28, h + .14, moldura); ret(x, y, w, h, '#5b3a26');
    for (const k of [.06, .55]) ret(x + w * .1, y + h * k, w * .35, h * .38, 'rgba(255,255,255,.12)'), ret(x + w * .55, y + h * k, w * .35, h * .38, 'rgba(255,255,255,.12)');
    ret(x + w / 2 - .02, y, .04, h, 'rgba(0,0,0,.5)'); marcarVao(g, x, y, w, y + h, true, gasto);
  };
  porta(1.3, H - 3.35, 1.25, 3.3); janela(3.9, H - 3.05, 1.2, 1.75);
  if (sobrado) {
    const piso = H - 4; ret(0, piso - .1, BAIA, .18, moldura);
    for (const x of [1.3, 3.9]) {
      janela(x, piso - 2.55, 1.2, 2.3); ret(x - .35, piso - .35, 1.9, .14, '#8d877c'); // sacada
      g.strokeStyle = '#2a2a2a'; g.lineWidth = .04; g.strokeRect(x - .3, piso - 1.2, 1.8, .85);
      for (let k = x - .3; k < x + 1.5; k += .15) { g.beginPath(); g.moveTo(k, piso - 1.2); g.lineTo(k, piso - .35); g.stroke(); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// menor retângulo que cobre a planta (testando a direção de cada lado): centro, direção do lado comprido e medidas
export function retangulo(p) {
  let melhor = null;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], l = Math.hypot(dx, dz); if (l < .5) continue;
    const ux = dx / l, uz = dz / l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let k = 0; k < p.length; k += 2) { const a = p[k] * ux + p[k + 1] * uz, b = -p[k] * uz + p[k + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const area = (a1 - a0) * (b1 - b0);
    if (!melhor || area < melhor.area) {
      const ma = (a0 + a1) / 2, mb = (b0 + b1) / 2;
      melhor = { area, x: ma * ux - mb * uz, z: ma * uz + mb * ux, ux, uz, L: a1 - a0, D: b1 - b0 };
    }
  }
  if (melhor && melhor.L < melhor.D) Object.assign(melhor, { ux: -melhor.uz, uz: melhor.ux, L: melhor.D, D: melhor.L }); // o lado comprido em u
  return melhor;
}

// ponto dentro do polígono (x, z alternados)
export function dentro(p, x, z) {
  let d = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d = !d;
  }
  return d;
}
// distância de (x, z) andando na direção (nx, nz) até sair do polígono
function fundura(p, x, z, nx, nz) {
  let t = Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, ex = p[j] - p[i], ez = p[j + 1] - p[i + 1], den = nx * ez - nz * ex; if (Math.abs(den) < 1e-9) continue;
    const ax = p[i] - x, az = p[i + 1] - z, k = (ax * ez - az * ex) / den, s = (ax * nz - az * nx) / den;
    if (k > .05 && s >= 0 && s <= 1) t = Math.min(t, k);
  }
  return t;
}
const areaDe = p => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; };

// dois retângulos girados se cruzam (com folga: encostar não conta)? teste dos eixos separadores
function cruzam(a, b, folga = .3) {
  const eixos = [[a.ux, a.uz], [-a.uz, a.ux], [b.ux, b.uz], [-b.uz, b.ux]];
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const [ex, ez] of eixos) {
    const ra = Math.abs(a.ux * ex + a.uz * ez) * a.L / 2 + Math.abs(-a.uz * ex + a.ux * ez) * a.D / 2;
    const rb = Math.abs(b.ux * ex + b.uz * ez) * b.L / 2 + Math.abs(-b.uz * ex + b.ux * ez) * b.D / 2;
    if (Math.abs(dx * ex + dz * ez) >= ra + rb - folga) return false; // há um eixo que separa
  }
  return true;
}

// os lotes de uma planta: casa sozinha (planta quase retangular e pequena) ou fileira de casas de frente para cada rua da quadra
export function lotes(p, sorte) {
  const r = retangulo(p); if (!r) return [];
  const area = Math.abs(areaDe(p));
  if (area > r.L * r.D * .82 && r.L <= 18 && r.D <= 14) return [r];
  const sentido = areaDe(p) > 0 ? 1 : -1, saida = [];
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, ex = p[j] - p[i], ez = p[j + 1] - p[i + 1], len = Math.hypot(ex, ez); if (len < 4) continue;
    const ux = ex / len, uz = ez / len, nx = -uz * sentido, nz = ux * sentido; // n aponta para dentro da quadra
    // fundo do lote: até 11 m, sem passar da metade da quadra
    let fundo = Infinity;
    for (const f of [.15, .5, .85]) fundo = Math.min(fundo, fundura(p, p[i] + ex * f + nx * .05, p[i + 1] + ez * f + nz * .05, nx, nz));
    if (!isFinite(fundo) || fundo < 3) continue;
    const D = fundo > 22 ? 11 : fundo > 14 ? fundo / 2 : Math.min(fundo, 12);
    let a = 0;
    while (len - a >= 3.5) {
      let w = 6 + sorte() * 5; if (len - a - w < 4) w = len - a; // a sobra vai para a última casa
      saida.push({ x: p[i] + ux * (a + w / 2) + nx * D / 2, z: p[i + 1] + uz * (a + w / 2) + nz * D / 2, ux, uz, L: w, D, rua: true });
      a += w;
    }
  }
  return saida;
}

// segmento (ax, az)-(bx, bz) atravessa o retângulo r?
function corta(r, ax, az, bx, bz) {
  const lx = (x, z) => (x - r.x) * r.ux + (z - r.z) * r.uz, lz = (x, z) => -(x - r.x) * r.uz + (z - r.z) * r.ux;
  const x0 = lx(ax, az), z0 = lz(ax, az), dx = lx(bx, bz) - x0, dz = lz(bx, bz) - z0;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, x0 + r.L / 2], [dx, r.L / 2 - x0], [-dz, z0 + r.D / 2], [dz, r.D / 2 - z0]]) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
    const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t0 < t1;
}
// só as casas que aparecem de algum ponto por onde se anda: as de trás da fachada não entram
function* primeiraFileira(postos, vistas, bloqueios, ocupado) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of vistas) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const olhos = [], flat = vistas.flat();
  for (let x = x0; x <= x1; x += 6) for (let z = z0; z <= z1; z += 6) if (dentro(flat, x, z)) olhos.push([x, z]);
  for (let i = 0; i < vistas.length; i++) olhos.push(vistas[i]); // os cantos, de onde se vê rua abaixo
  const muros = [...postos, ...bloqueios].map(r => ({ ...r, raio: Math.hypot(r.L, r.D) / 2 }));
  let tapou = null; // o último muro que tapou a vista: em geral tapa a seguinte também
  const livre = (ax, az, bx, bz, eu) => {
    if (tapou && tapou !== eu && corta(tapou, ax, az, bx, bz)) return false;
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    for (const m of muros) {
      if (m === eu) continue;
      const t = Math.max(0, Math.min(1, ((m.x - ax) * dx + (m.z - az) * dz) / l2)), px = ax + dx * t - m.x, pz = az + dz * t - m.z;
      if (px * px + pz * pz > m.raio * m.raio) continue;
      if (corta(m, ax, az, bx, bz)) { tapou = m; return false; }
    }
    return true;
  };
  const aVista = (r, k) => {
    const eu = muros[k], vx = -r.uz, vz = r.ux;
    // o meio de cada parede e os pontos a um quarto dela, um palmo para fora
    for (const [a, b, ox, oz] of [[0, -1, vx, vz], [0, 1, -vx, -vz], [-1, 0, r.ux, r.uz], [1, 0, -r.ux, -r.uz]].map(([a, b, ox, oz]) => [a, b, -ox, -oz])) {
      for (const f of [-.3, 0, .3]) {
        const px = r.x + r.ux * (a * r.L / 2 + (b ? f * r.L : 0)) + vx * (b * r.D / 2 + (a ? f * r.D : 0)) + ox * .3;
        const pz = r.z + r.uz * (a * r.L / 2 + (b ? f * r.L : 0)) + vz * (b * r.D / 2 + (a ? f * r.D : 0)) + oz * .3;
        for (const [qx, qz] of olhos) if (livre(qx, qz, px, pz, eu)) return true;
      }
    }
    return false;
  }, ficam = [];
  for (let k = 0; k < postos.length; k++) { yield; if (aVista(postos[k], k)) ficam.push(postos[k]); }
  return ficam;
}

// Vai aos poucos: cada yield é um ponto onde dá para parar e desenhar um quadro (cidade.js)
// sup(x, z): altura do chão; ocupado(x, z): já há construção desenhada ali (casarões, igrejas…) ou é praça
// vistas: polígono por onde se anda (só fica a casa que aparece de lá: a primeira fileira); bloqueios: casarões e igrejas
export function* entorno(cena, sup, casas, ocupado, centro, vistas = null, bloqueios = [], reservado = () => false) {
  let s = 13; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const paredes = {}, telhados = {};
  // todos os lotes perto da praça, os mais próximos primeiro: onde dois se cruzam, fica o que se vê melhor
  const todos = [];
  for (const p of casas) {
    let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } cx /= p.length / 2; cz /= p.length / 2;
    if (Math.hypot(cx - centro.x, cz - centro.z) > RAIO + 20) continue;
    for (const l of lotes(p, sorte)) { l.longe = Math.hypot(l.x - centro.x, l.z - centro.z); if (l.longe <= RAIO) todos.push(l); }
  }
  todos.sort((a, b) => a.longe - b.longe);
  const postos = [];
  const cantosDe = r => { const vx = -r.uz, vz = r.ux; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [r.x + r.ux * a * r.L / 2 + vx * b * r.D / 2, r.z + r.uz * a * r.L / 2 + vz * b * r.D / 2]); };
  for (const l of todos) {
    yield;
    if (l.D < 2.2 || l.L < 3) continue;
    // na esquina o lote da outra rua já está lá: tenta encurtar pela ponta que cruza
    let r = null;
    for (const [t0, t1] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const c0 = t0 * l.D, c1 = t1 * l.D, L = l.L - c0 - c1; if (L < 3.5) continue;
      const k = (c0 - c1) / 2, cand = { ...l, x: l.x + l.ux * k, z: l.z + l.uz * k, L };
      if (!postos.some(o => cruzam(o, cand))) { r = cand; break; }
    }
    if (!r) continue;
    const cantos = cantosDe(r);
    if (ocupado(r.x, r.z) || cantos.filter(([x, z]) => ocupado(x, z)).length > 1) continue;
    postos.push(r);
  }
  // distância até a área de andar (zero dentro dela)
  const ateAndar = r => dentro(vistas.flat(), r.x, r.z) ? 0 : Math.min(...vistas.map(([ax, az], i) => {
    const [bx, bz] = vistas[(i + 1) % vistas.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((r.x - ax) * dx + (r.z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(r.x - ax - dx * t, r.z - az - dz * t);
  }));
  const tirada = r => TIRADAS.some(([x, z]) => { const dx = x - r.x, dz = z - r.z; return Math.abs(dx * r.ux + dz * r.uz) < r.L / 2 && Math.abs(-dx * r.uz + dz * r.ux) < r.D / 2; });
  const visiveis = (vistas ? (yield* primeiraFileira(postos, vistas, bloqueios, ocupado)).filter(r => ateAndar(r) <= PERTO_DE_ONDE_SE_ANDA || RUA_AFORA(r.x, r.z)) : postos).filter(r => !tirada(r));
  const contem = (r, x, z, f = 0) => { const dx = x - r.x, dz = z - r.z; return Math.abs(dx * r.ux + dz * r.uz) < r.L / 2 + f && Math.abs(-dx * r.uz + dz * r.ux) < r.D / 2 + f; };
  for (const r of visiveis) {
    yield;
    const cantos = cantosDe(r), longe = r.longe, vista = VISTAS_NA_RUA.find(([x, z]) => contem(r, x, z));
    const andares = vista ? vista[2] : longe < 80 && r.D > 7 && r.L > 8 && sorte() < .35 ? 2 : 1, H = (andares === 2 ? 8 : 4.6) * ALTURA;
    const chao = cantos.map(([x, z]) => sup(x, z)), alto = Math.max(...chao), baixo = Math.min(...chao) - .6;
    const cor = new THREE.Color(vista ? vista[3] : CORES[Math.floor(sorte() * CORES.length)]);
    const pos = [], uv = [], col = [];
    const salto = visiveis.indexOf(r) * 5; // a textura se repete: começar noutra repetição muda só quais janelas acendem
    for (let i = 0; i < 4; i++) {
      const [ax, az] = cantos[i], [bx, bz] = cantos[(i + 1) % 4], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / BAIA));
      // v: 1 no beiral, 0 no chão mais alto; abaixo disso repete o barrado (alicerce no morro)
      const v = y => (y - alto) / H;
      const A = [ax, baixo, az, 0, v(baixo)], B = [bx, baixo, bz, n, v(baixo)], C = [bx, alto + H, bz, n, 1], E = [ax, alto + H, az, 0, 1];
      for (const q of [A, B, C, A, C, E]) { pos.push(q[0], q[1], q[2]); uv.push(q[3] + salto + i * 2, q[4]); col.push(cor.r, cor.g, cor.b); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals(); const qual = Math.floor(sorte() * 3); if (reservado(r.x, r.z)) continue; // ali vem casa desenhada (ladeira.js); os sorteios continuam iguais
    (paredes[`${andares} ${qual}`] ||= []).push(geo);
    const t = telhado(r.L + .7, r.D + .7, Math.min(3.4, Math.max(1.4, r.D * .32)));
    t.rotateY(Math.atan2(-r.uz, r.ux)); t.translate(r.x, alto + H - .02, r.z);
    const q = Math.abs(Math.round(r.x * 7 + r.z * 13)) % 10; (telhados[q < 5 ? 'laranja' : q < 8 ? 'palha' : 'velha'] ||= []).push(t); // a mistura que se vê do alto, sem gastar sorteio
  }
  const malha = (geos, mat) => {
    if (!geos.length) return;
    const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; cena.add(m);
  };
  // as paredes viram para fora: a ordem dos cantos muda conforme o retângulo; os dois lados evitam buracos
  for (const [chave, geos] of Object.entries(paredes)) {
    const [n, k] = chave.split(' ').map(Number), map = baia(n === 2, MOLDURAS[(k * 2 + n) % MOLDURAS.length]);
    malha(geos, Object.assign(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide }), { defines: { JANELAS: 2 } }));
  }
  for (const [tipo, geos] of Object.entries(telhados)) malha(geos, materialDeTelha(tipo));
  return visiveis.filter(r => !reservado(r.x, r.z));
}
