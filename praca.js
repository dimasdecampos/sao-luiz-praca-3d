// A Praça Dr. Oswaldo Cruz de perto: piso, calçadas com meio-fio, ruas de bloquete, faixas de pedestre, canteiros,
// árvores, bancos, postes e o busto. Feito a partir do Street View (jul. 2025 e ago. 2026) e da foto de satélite;
// caminhos, faixas e busto vêm do OpenStreetMap. Tudo é desenhado no navegador (sem imagens para baixar) e as peças
// repetidas são instanciadas: cada tipo de coisa é um desenho só por quadro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { telhado, pintarTelhas } from './casario.js';
import { fundir } from './leve.js';
import { brilho, iluminar } from './noite.js';
import { assentar, planta } from './tempo.js';

// recorte detalhado (metros): a praça, os quarteirões em volta e a frente da Matriz
const X0 = -78, X1 = 92, Z0 = -72, Z1 = 72, BORDA = 12; // na borda o desenho some aos poucos no chão da cidade
export const CENTRO = { x: 1.5, z: 5 }; // meio do coreto (caminhos em anel)
// A praça é simétrica em volta do coreto oitavado: 8 alamedas retas de 45 em 45 graus e dois anéis. O OpenStreetMap tem as
// 8 alamedas um pouco tortas; o ângulo que melhor encaixa nelas é 23° (x para z), e é a alameda que aponta para a Matriz.
export const EIXO = 23 * Math.PI / 180, ANEL = 17.2;
const VERMELHO = '#b07465', CALCAMENTO = '#c2b9a5'; // o bloquete da praça e a calçada em volta
const CALCADA = 2.1, DEGRAU = .15; // largura e altura das calçadas

// árvores, medidas na foto de satélite (x, z, raio da copa, tipo): f folhagem, i ipê-rosa, s semidesfolhada (inverno)
const ARVORES = [
  [-8.6, -19, 9.5, 'f'], [-22.5, 1.7, 4.5, 'f'], [-25, 11.4, 6.5, 'f'], [-12.8, 16.2, 3, 'f'], [-12.8, 20.5, 4.2, 'i'],
  [2.3, 18.6, 3.6, 'f'], [7.2, 18.6, 2.6, 's'], [2.3, 27, 5, 'f'], [15.6, 24.7, 3.6, 'f'], [12, 27, 3.5, 'i'],
  [21, -11.7, 4.2, 'f'], [26.5, 2.3, 4, 'f'], [15, .5, 3.6, 'f'], [9.6, -6.2, 2.7, 's'], [-20, -14, 3.4, 'f'],
  // Praça José Maria Domingos, à esquerda da Matriz (Street View jul. 2025): três palmeiras juntas atrás do busto, árvores finas e o ipê junto da igreja
  [46.9, 5.6, 0, 'p', 1], [49.4, 8.6, 0, 'p', 1], [51.3, 6.9, 0, 'p', 1], [56, 9.9, 3, 'f', 1], [57.3, 13.3, 2.7, 'i', 1],
  // em volta da casa da Polícia Militar
  [89, 15.5, 6, 'f', 1], [80, -1, 0, 'p', 1], [82.3, -2.2, 0, 'p', 1],
  [16.8, 45.6, 0, 'p', 1], // na calçada da Smidi Magazine
  // no canteiro de frente para a Matriz, junto do meio-fio (Street View): árvores entre os bancos; o 5º valor dispensa a folga de 1,7 m (a faixa é estreita)
  [17.6, 21.5, 3.2, 'f', 1], [25.1, 5.8, 3.2, 's', 1],
  // Largo do Coretinho (OpenStreetMap)
  [13.2, 68.9, 3.5, 'f'], [18.3, 69.7, 3.5, 'f'], [22.4, 72.9, 3.2, 'i'], [6.6, 81.8, 3.5, 'f'], [11.2, 86.4, 3.5, 'f'], [15.8, 86.5, 3.2, 'f'],
];
// a pracinha à esquerda da Matriz (entre as ruas), com dois canteiros elevados de concreto
export const PRACINHA = [[34, -4.5], [60, 6.6], [62.5, 11], [59.5, 17], [46, 11.5], [36, 8]];
// o largo da Matriz, entre a rua e a escadaria: paralelepípedo cinza com peças brancas em fileiras (Street View)
export const LARGO = [[30.5, 6], [47, 10], [36, 34.5], [26.5, 33]];
// canteiros gramados da pracinha, com mureta de concreto (contornos medidos pelo Street View de jul. 2025 e pelo satélite): o do busto e das palmeiras,
// na ponta, e o de trás, junto da igreja; entre os dois fica a passagem com os bancos e o lampião
const CANTEIROS = [
  [[44.3, 4.5], [46, 3.9], [50.6, 5.5], [53, 7.7], [52, 11.2], [49.7, 10.2], [43.7, 7.2]],
  [[55, 8.3], [58.3, 9.6], [59.1, 12], [57.8, 15.6], [53.6, 13.8], [54.1, 11]],
];
const MURETA = .5, BUSTO_BRANCO = { x: 45.5, z: 5.7 };
const nosCanteiros = (x, z, folga = 0) => CANTEIROS.some(p => dentro(p, x, z) || (folga && aPoligono(p, x, z) < folga));
// a beirada da praça voltada para a Matriz (Street View): faixa de canteiro com sebe junto da rua, 4 bancos virados para a praça
export const FRENTE_IGREJA = { a: [15.7, 29.6], c: [30.2, -.7], dentro: [-.9, -.43] }; // a: ponta sul, c: ponta norte, dentro: para o miolo da praça
const BUSTO = { x: -17.8, z: -3.9 }; // Dr. Oswaldo Cruz (OpenStreetMap), de frente para o coreto
// faixas de pedestre (OpenStreetMap)
const FAIXAS = [[61.7, 2.8], [15.7, 43], [36.6, -4.6], [-35.4, 10.5], [-17.2, -25.4], [20.7, -15.1], [-9.7, -29.5]];

// ---------- geometria ----------
function dentro(pol, x, z) {
  let d = false;
  for (let i = 0, n = pol.length, b = pol[0]; i < n; i++) { const a = b; b = pol[i + 1 < n ? i + 1 : 0]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) d = !d; }
  return d;
}
// distância de (x, z) a uma linha quebrada; devolve [distância, direção do trecho mais perto]
function aLinha(p, x, z) {
  let menor = Infinity, ux = 1, uz = 0;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az, l2 = dx * dx + dz * dz || 1;
    const f = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)), ex = x - ax - dx * f, ez = z - az - dz * f, d = ex * ex + ez * ez;
    if (d < menor) { menor = d; const l = Math.sqrt(l2); ux = dx / l; uz = dz / l; }
  }
  return [Math.sqrt(menor), ux, uz];
}
const fechados = new Map(), fechar = pol => fechados.get(pol) || fechados.set(pol, [...pol, pol[0]]).get(pol);
const aPoligono = (pol, x, z) => aLinha(fechar(pol), x, z)[0];

// o contorno liso das manchas de um desenho (canteiros): reduz para uma grade de 25 cm, desfoca e segue a linha do meio (marching squares).
// Devolve voltas fechadas [[x, z], ...]; as pontinhas e sobras com menos de 5 m² ficam de fora
function contornar(desenho) {
  const Q = .25, w = Math.round((X1 - X0) / Q), h = Math.round((Z1 - Z0) / Q), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(desenho, 0, 0, w, h);
  let f = new Float32Array(w * h); { const d = g.getImageData(0, 0, w, h).data; for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] / 255; }
  for (let v = 0; v < 4; v++) { const n = new Float32Array(w * h), p = v % 2 ? 1 : w; for (let i = 2 * w; i < w * (h - 2); i++) n[i] = (f[i - 2 * p] + f[i - p] + f[i] + f[i + p] + f[i + 2 * p]) / 5; f = n; }
  const segue = new Map(), ponto = new Map();
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const n0 = j * w + i, cheio = f[n0] >= .5; if (cheio === f[n0 + 1] >= .5 && cheio === f[n0 + w] >= .5 && cheio === f[n0 + w + 1] >= .5) continue; // longe da beira
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = q.map(([a, b]) => f[b * w + a]);
    const entra = [], sai = [];
    for (let l = 0; l < 4; l++) {
      const m = (l + 1) % 4, A = v[l] >= .5, B = v[m] >= .5; if (A === B) continue;
      const id = l % 2 ? `v${Math.max(q[l][0], q[m][0])},${j}` : `h${i},${q[l][1]}`, t = (.5 - v[l]) / (v[m] - v[l]);
      ponto.set(id, [X0 + (q[l][0] + (q[m][0] - q[l][0]) * t + .5) * Q, Z0 + (q[l][1] + (q[m][1] - q[l][1]) * t + .5) * Q]); (B ? entra : sai).push([l, id]);
    }
    for (const [l, id] of entra) segue.set(id, sai.reduce((m, s) => ((s[0] - l + 4) % 4 < (m[0] - l + 4) % 4 ? s : m))[1]);
  }
  const voltas = [];
  while (segue.size) {
    const ini = segue.keys().next().value; let id = ini, p = [];
    while (segue.has(id)) { p.push(ponto.get(id)); const n = segue.get(id); segue.delete(id); id = n; }
    for (let v = 0; v < 3; v++) p = p.map((a, i) => { const b = p[(i + 1) % p.length], c2 = p[(i + p.length - 1) % p.length]; return [(a[0] * 2 + b[0] + c2[0]) / 4, (a[1] * 2 + b[1] + c2[1]) / 4]; });
    p = p.filter((_, i) => i % 2 === 0);
    const area = p.reduce((s, [x, z], i) => { const [bx, bz] = p[(i + 1) % p.length]; return s + x * bz - bx * z; }, 0) / 2;
    if (Math.abs(area) > 5) voltas.push(area > 0 ? p : p.reverse());
  }
  return voltas;
}
// para fora da volta no ponto i
const normal = (p, i) => { const [ax, az] = p[(i + p.length - 1) % p.length], [bx, bz] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, bz - az) || 1; return [(bz - az) / l, -(bx - ax) / l]; };
// chama f(x, z, nx, nz) a cada `passo` metros da volta, com passos iguais até fechar
function aoLongo(p, passo, f) {
  const lados = p.map(([x, z], i) => { const [bx, bz] = p[(i + 1) % p.length]; return Math.hypot(bx - x, bz - z); }), total = lados.reduce((a, b) => a + b, 0), n = Math.max(3, Math.round(total / passo));
  let i = 0, antes = 0;
  for (let k = 0; k < n; k++) {
    const s = k * total / n; while (antes + lados[i] < s && i < p.length - 1) antes += lados[i++];
    const t = lados[i] ? (s - antes) / lados[i] : 0, [bx, bz] = p[(i + 1) % p.length]; f(p[i][0] + (bx - p[i][0]) * t, p[i][1] + (bz - p[i][1]) * t, ...normal(p, i));
  }
}

// telha de detalhe (repetida no chão): R = juntas do bloquete, G = grama miúda. 1,6 m por repetição
function detalhe() {
  const T = 256, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const img = g.createImageData(T, T), px = img.data;
  const bloco = Array.from({ length: 16 * 9 }, () => .8 + r() * .2);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const linha = y >> 4, xx = (x + (linha % 2) * 16) % T, junta = (y % 16) < 2 || (xx % 32) < 2;
    const k = (y * T + x) * 4, b = bloco[linha * 9 + (xx >> 5)] - r() * .06;
    px[k] = 255 * (junta ? .5 : b);
    px[k + 1] = 255 * (.7 + r() * .3 - (r() < .08 ? .25 : 0)); // grama
    px[k + 2] = 0; px[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

// folhas miúdas recortadas (em tons de cinza: a cor de cada copa vem da instância)
function ramagem() {
  const T = 256, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
  let s = 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgb(190,190,190)'; g.fillRect(0, 0, T, T);
  for (let i = 0; i < 900; i++) {
    const v = 175 + Math.floor(r() * 60); g.fillStyle = `rgb(${v},${v},${v})`;
    g.save(); g.translate(r() * T, r() * T); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, 5 + r() * 5, 2.5 + r() * 2, 0, 0, 7); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return t;
}

// Casa da Polícia Militar, à esquerda da Matriz: planta do OpenStreetMap (12,4 × 7,2 m), aparência do Street View
// (jul. 2025): térrea, telhado de barro, faixa escura com o letreiro, bandeiras, mureta com gradil e o totem.
export const POLICIA = { x: 81.9, z: 7.75, fx: -.81, fz: -.58, larg: 12.4, fundo: 7.2 };
function policia(y) {
  const g = new THREE.Group(), L = POLICIA.larg, P = POLICIA.fundo, H = 3.4, F = P / 2, mats = {};
  const mat = cor => (mats[cor] ||= new THREE.MeshLambertMaterial({ color: cor }));
  const caixa = (w, h, d, cor, x, yy, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof cor === 'string' ? mat(cor) : cor); o.position.set(x, yy, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  caixa(L, 2, P, '#8d877c', 0, -.9, 0); caixa(L, H, P, '#f2eee4', 0, H / 2, 0);
  const telhas = new THREE.CanvasTexture(pintarTelhas()); telhas.colorSpace = THREE.SRGBColorSpace; telhas.wrapS = telhas.wrapT = THREE.RepeatWrapping;
  const t = new THREE.Mesh(telhado(L + 1, P + 1.2, 2.1), new THREE.MeshLambertMaterial({ map: telhas, side: THREE.DoubleSide })); t.position.y = H; t.castShadow = true; g.add(t);
  // faixa com o letreiro
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const k = c.getContext('2d');
  k.fillStyle = '#3b3f45'; k.fillRect(0, 0, 1024, 64); k.fillStyle = '#c8202c'; k.fillRect(0, 54, 1024, 10);
  k.fillStyle = '#ffffff'; k.font = '700 34px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('POLÍCIA MILITAR', 512, 28);
  const faixa = new THREE.CanvasTexture(c); faixa.colorSpace = THREE.SRGBColorSpace;
  caixa(L + .2, .8, .12, new THREE.MeshLambertMaterial({ map: faixa }), 0, H - .45, F + .06);
  caixa(1.4, 2.3, .1, '#3d4a55', 0, 1.15, F + .05); // porta de vidro
  for (const x of [-4, -2.2, 2.2, 4]) caixa(1.2, 1.2, .1, '#33414c', x, 1.6, F + .05);
  // mureta com gradil, a 2,8 m da frente, aberta no portão
  const z = F + 2.8;
  for (const [x0, x1] of [[-L / 2 - .5, -1.1], [1.1, L / 2 + .5]]) {
    caixa(x1 - x0, .6, .25, '#e6e1d6', (x0 + x1) / 2, .3, z);
    caixa(x1 - x0, .05, .05, '#2a2c2e', (x0 + x1) / 2, 1.75, z);
    for (let x = x0 + .07; x < x1; x += .14) caixa(.03, 1.15, .03, '#2a2c2e', x, 1.18, z);
  }
  for (const lado of [-1, 1]) caixa(.12, 4.4, .12, '#2a2c2e', lado * L / 2 + .6, 2.2, F + .3); // as laterais do pátio
  // bandeiras: Brasil, São Paulo e a da PM
  [['#1f9a46', '#f2cf1e'], ['#f4f4f0', '#111111'], ['#f4f4f0', '#c8202c']].forEach(([a, b], i) => {
    const x = -2.6 + i * 1.1;
    caixa(.06, 4.2, .06, '#d8d6d0', x, 2.1, F + 1.6); caixa(.04, .9, 1.3, a, x, 3.6, F + 2.25); caixa(.05, .45, .6, b, x, 3.6, F + 2.25);
  });
  // totem cinza com a faixa vermelha
  caixa(.9, 5, .35, '#4a4e54', -L / 2 - .2, 2.5, z + .6); caixa(.92, 1.1, .37, '#c8202c', -L / 2 - .2, 4.3, z + .6);
  g.position.set(POLICIA.x, y, POLICIA.z); g.rotation.y = Math.atan2(POLICIA.fx, POLICIA.fz);
  return fundir(g);
}

// cena, sup(x, z): altura da malha do terreno; d: data/vista.json
export function praca(cena, sup, d, { celular, aniso }) {
  const parque = d.verdes.filter(v => v.t === 'park').map(v => v.p).find(p => dentro(p, 0, 0));
  const ruas = d.ruas.filter(r => r.w > 2 && r.p.some(([x, z]) => x > X0 - 30 && x < X1 + 30 && z > Z0 - 30 && z < Z1 + 30));
  // as alamedas (do anel do coreto até passar da beira) e o anel de fora, regulares
  const raio = (a, r) => [CENTRO.x + Math.cos(a) * r, CENTRO.z + Math.sin(a) * r];
  const caminhos = [
    ...Array.from({ length: 8 }, (_, k) => ({ p: [raio(EIXO + k * Math.PI / 4, 9.5), raio(EIXO + k * Math.PI / 4, 70)] })),
    { p: Array.from({ length: 33 }, (_, i) => raio(EIXO + i / 32 * Math.PI * 2, ANEL)) },
  ];
  // trechos de rua numa grade de 8 m, para achar depressa a rua mais perto de um ponto
  const CEL = 8, grade = new Map(), chave = (i, j) => i * 10007 + j;
  for (const r of ruas) for (let i = 1; i < r.p.length; i++) {
    const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], folga = r.w / 2 + CALCADA + 1, t = { p: [r.p[i - 1], r.p[i]], w: r.w };
    for (let a = Math.floor((Math.min(ax, bx) - folga) / CEL); a <= Math.floor((Math.max(ax, bx) + folga) / CEL); a++)
      for (let b = Math.floor((Math.min(az, bz) - folga) / CEL); b <= Math.floor((Math.max(az, bz) + folga) / CEL); b++) {
        const k = chave(a, b); if (!grade.has(k)) grade.set(k, []); grade.get(k).push(t);
      }
  }
  // quanto o ponto está fora da rua mais perto (negativo: dentro dela)
  const beiraRua = (x, z) => (grade.get(chave(Math.floor(x / CEL), Math.floor(z / CEL))) || []).reduce((m, t) => Math.min(m, aLinha(t.p, x, z)[0] - t.w / 2), Infinity);
  const naRua = (x, z, folga = 0) => beiraRua(x, z) < -folga;
  // altura a mais do piso: praça e calçadas sobem um degrau; some na borda do recorte
  const sumir = (x, z) => Math.min(1, Math.max(0, Math.min(x - X0, X1 - x, z - Z0, Z1 - z) / BORDA));
  const degrau = (x, z) => {
    if (x < X0 || x > X1 || z < Z0 || z > Z1) return 0;
    if (dentro(parque, x, z) || (!naRua(x, z) && aPoligono(parque, x, z) < 7) || ((dentro(PRACINHA, x, z) || dentro(LARGO, x, z)) && !naRua(x, z))) return DEGRAU * sumir(x, z);
    const b = beiraRua(x, z);
    return b >= 0 && b < CALCADA + .6 ? DEGRAU * sumir(x, z) : 0;
  };
  const altura = (x, z) => sup(x, z) + degrau(x, z);

  // ---------- desenho do chão ----------
  const T = celular ? 1024 : 2048, e = T / (X1 - X0), tela = document.createElement('canvas');
  tela.width = T; tela.height = Math.round((Z1 - Z0) * e);
  const g = tela.getContext('2d'), metros = ctx => ctx.setTransform(e, 0, 0, e, -X0 * e, -Z0 * e);
  metros(g);
  const traco = (ctx, p, fechar) => { ctx.beginPath(); p.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); if (fechar) ctx.closePath(); };
  const linha = (ctx, p, w, cor) => { traco(ctx, p); ctx.lineWidth = w; ctx.strokeStyle = cor; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(); };
  // o largo em frente à Matriz vem antes das ruas: onde os dois se cruzam, vale a rua
  traco(g, LARGO, true); g.fillStyle = '#9a968e'; g.fill();
  g.save(); traco(g, LARGO, true); g.clip(); g.translate(41.2, 18.4); g.rotate(Math.atan2(-.907, .42)); g.fillStyle = '#e4e1da';
  for (let a = -20; a < 20; a += 2.4) for (let b = -14; b < 10; b += 1.8) if ((Math.floor(a / 2.4) + Math.floor(b / 1.8)) % 3 === 0) g.fillRect(a, b, .9, .45);
  g.restore();
  // a pracinha: bloquete cinza; o meio-fio dela é pintado de amarelo (como o largo, fica por baixo das ruas)
  traco(g, PRACINHA, true); g.fillStyle = '#a19c93'; g.fill();
  // calçadas de concreto (cinza claro) e ruas de bloquete (cinza), com a sarjeta mais escura
  for (const r of ruas) linha(g, r.p, r.w + CALCADA * 2, '#b8b2a6');
  traco(g, parque, true); g.lineWidth = 14; g.strokeStyle = CALCAMENTO; g.stroke(); // a calçada da praça vai até a guia da rua
  for (const r of ruas) linha(g, r.p, r.w + .5, '#77736d');
  for (const r of ruas) linha(g, r.p, r.w - .3, '#8f8b84');
  // faixas de pedestre: listras ao longo da rua, de um meio-fio ao outro
  for (const [x, z] of FAIXAS) {
    let melhor = null;
    for (const r of ruas) { const [dist, ux, uz] = aLinha(r.p, x, z); if (!melhor || dist < melhor[0]) melhor = [dist, ux, uz, r.w]; }
    const [, ux, uz, w] = melhor;
    g.save(); g.translate(x, z); g.rotate(Math.atan2(uz, ux)); g.fillStyle = '#f1efe8';
    for (let k = -w / 2 + .35; k < w / 2 - .3; k += .9) g.fillRect(-1.5, k, 3, .45);
    g.restore();
  }
  // a praça (Street View e satélite): bloquete avermelhado em volta do coreto, nas alamedas e junto dos canteiros de fora; ocre no caminho em anel
  // e no lado da prefeitura; na beira, a calçada bege com a linha amarela
  traco(g, parque, true); g.fillStyle = VERMELHO; g.fill();
  g.save(); traco(g, parque, true); g.clip();
  g.strokeStyle = g.fillStyle = '#cdb583'; g.lineWidth = 2.6; g.beginPath(); g.arc(CENTRO.x, CENTRO.z, ANEL, 0, 7); g.stroke();
  g.beginPath(); g.arc(CENTRO.x, CENTRO.z, ANEL + 1, 2.97, 4.97); g.arc(CENTRO.x, CENTRO.z, 8.8, 4.97, 2.97, true); g.fill();
  linha(g, [raio(EIXO, 8), raio(EIXO, 40)], 6.6, VERMELHO); // a entrada larga, da escada do coreto até a rua da Matriz
  for (const [w, cor] of [[4.6, CALCAMENTO], [2.4, '#d3b061'], [1.8, CALCAMENTO]]) { traco(g, parque, true); g.lineWidth = w; g.strokeStyle = cor; g.stroke(); }
  g.restore();
  for (const c of CANTEIROS) { g.save(); g.translate(c.x, c.z); g.rotate(EIXO); g.fillStyle = '#6d6a64'; g.fillRect(-c.r - .3, -c.r - .3, 2 * c.r + .6, 2 * c.r + .6); g.restore(); }
  // canteiros: o miolo da praça menos o anel do coreto, o caminho em volta e as alamedas
  const cant = document.createElement('canvas'); cant.width = tela.width; cant.height = tela.height;
  const k = cant.getContext('2d'); metros(k);
  traco(k, parque, true); k.fillStyle = '#5f8f3c'; k.fill();
  k.globalCompositeOperation = 'destination-out';
  traco(k, parque, true); k.lineWidth = 6.4; k.stroke();
  k.beginPath(); k.arc(CENTRO.x, CENTRO.z, 10.4, 0, 7); k.fill();
  k.beginPath(); k.arc(CENTRO.x, CENTRO.z, ANEL, 0, 7); k.lineWidth = 2.4; k.stroke();
  { // faixa do canteiro de frente para a igreja, a 1,8 m da beira (devolve o que o recorte da borda tirou)
    const { a, c, dentro: [ix, iz] } = FRENTE_IGREJA, ponta = (t, d = 1.8) => [a[0] + (c[0] - a[0]) * t + ix * d, a[1] + (c[1] - a[1]) * t + iz * d];
    linha(k, [ponta(-.03, 5.9), ponta(1.03, 5.9)], 6.4, '#000'); // o gramado do miolo termina antes: entre a faixa e o coreto é piso, para os bancos
    k.globalCompositeOperation = 'source-over'; linha(k, [ponta(.03), ponta(.97)], 1.7, '#5f8f3c'); k.globalCompositeOperation = 'destination-out';
  }
  for (const c of caminhos) linha(k, c.p, 3.6, '#000');
  linha(k, [raio(EIXO, 21), raio(EIXO, 60)], 6.6, '#000'); // a entrada do lado da Matriz é mais larga (Street View)
  k.beginPath(); k.arc(BUSTO.x, BUSTO.z, 3.6, 0, 7); k.fill();
  const contornos = contornar(cant); // os canteiros com a beira lisa e os cantos arredondados, como a guia de concreto da praça
  k.globalCompositeOperation = 'source-over'; k.clearRect(X0, Z0, X1 - X0, Z1 - Z0);
  for (const c of contornos) { traco(k, c, true); k.fillStyle = '#6f843f'; k.fill(); }
  // grama rala, com manchas secas, e flores
  k.globalCompositeOperation = 'source-atop';
  let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1300; i++) {
    const x = -32 + r() * 66, z = -30 + r() * 64;
    k.fillStyle = r() < .5 ? 'rgba(78,102,46,.45)' : 'rgba(158,168,92,.4)';
    k.beginPath(); k.ellipse(x, z, .2 + r() * .9, .2 + r() * .6, r() * 3, 0, 7); k.fill();
  }
  // touceiras de flores: pontinhos juntos
  for (let i = 0; i < 60; i++) {
    const x = -32 + r() * 66, z = -30 + r() * 64, cor = ['#e86a9a', '#f3c93f', '#f6f1e6', '#c5427b', '#e9542f'][Math.floor(r() * 5)];
    for (let j = 0; j < 14; j++) { k.fillStyle = j % 3 ? cor : '#3f6b2a'; k.beginPath(); k.arc(x + (r() - .5) * .9, z + (r() - .5) * .9, .05 + r() * .07, 0, 7); k.fill(); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cant, 0, 0);
  metros(g);
  const mascara = k.getImageData(0, 0, cant.width, cant.height).data;
  const canteiro = (x, z) => { const i = Math.round((z - Z0) * e) * cant.width + Math.round((x - X0) * e); return i >= 0 && i * 4 < mascara.length && mascara[i * 4 + 3] > 128; };

  const mapa = new THREE.CanvasTexture(tela);mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso;
  const det = detalhe();
  const material = new THREE.MeshLambertMaterial({ map: mapa, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  material.onBeforeCompile = sh => {
    iluminar(sh);
    sh.uniforms.detalhe = { value: det }; sh.uniforms.repete = { value: new THREE.Vector2((X1 - X0) / 1.6, (Z1 - Z0) / 1.6) };
    sh.fragmentShader = 'uniform sampler2D detalhe;\nuniform vec2 repete;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec4 juntas = texture2D(detalhe, vMapUv * repete);
      float verde = smoothstep(.03, .12, (diffuseColor.g - diffuseColor.r) / max(diffuseColor.g, .001)); // proporção: vale também na sombra
      diffuseColor.rgb *= mix(juntas.r, juntas.g, verde) * 1.13;`);
  };
  // a malha do chão: fina, para o degrau da calçada ficar no lugar
  const passo = celular ? .8 : .55, nx = Math.round((X1 - X0) / passo), nz = Math.round((Z1 - Z0) / passo), pos = [], uv = [], cor = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * j / nz;
    pos.push(x, altura(x, z), z); uv.push(i / nx, 1 - j / nz); cor.push(1, 1, 1, sumir(x, z));
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; idx.push(a, c, b, b, c, c + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 4)); geo.setIndex(idx); geo.computeVertexNormals();
  const chao = new THREE.Mesh(geo, material); chao.receiveShadow = true; chao.renderOrder = 1; cena.add(chao);

  // ---------- meio-fio pintado de branco ----------
  const FRENTE = { polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }; // o piso é puxado para a frente (-4): as guias, mais ainda, senão ele as cobre
  let fio = { p: [] };
  const quad = (a, b, c, e2) => { for (const v of [a, b, c, a, c, e2]) fio.p.push(...v); };
  // um pedaço de meio-fio de (ax, az) a (bx, bz); o lado da rua fica à direita de quem anda de a para b
  function pedaco(ax, az, bx, bz) {
    const l = Math.hypot(bx - ax, bz - az); if (l < .05) return;
    const nx2 = (bz - az) / l * .1, nz2 = -(bx - ax) / l * .1; // metade da espessura, para o lado da rua
    const ya = sup(ax, az), yb = sup(bx, bz), t = DEGRAU + .04, b2 = -.08;
    const A = [ax - nx2, ya + t, az - nz2], B = [bx - nx2, yb + t, bz - nz2], C = [bx + nx2, yb + t, bz + nz2], E = [ax + nx2, ya + t, az + nz2];
    quad(A, B, C, E); // topo
    quad(E, C, [bx + nx2, yb + b2, bz + nz2], [ax + nx2, ya + b2, az + nz2]); // face da rua
    quad([ax - nx2, ya + b2, az - nz2], [bx - nx2, yb + b2, bz - nz2], B, A); // face da calçada (onde não há degrau)
  }
  const fora = (x, z) => sumir(x, z) < .6;
  // em volta da praça
  const fioAmarelo = { p: [] }, fioBranco = fio;
  for (const ilha of [parque, PRACINHA]) { // o largo não tem meio-fio próprio: o das ruas já o contorna
    if (ilha === PRACINHA) fio = fioAmarelo; // o pedaco() escreve em fio
    for (let i = 0; i < ilha.length; i++) {
      const [ax, az] = ilha[i], [bx, bz] = ilha[(i + 1) % ilha.length], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.5));
      for (let q = 0; q < n; q++) {
        const f0 = q / n, f1 = (q + 1) / n, mx = ax + (bx - ax) * (f0 + f1) / 2, mz = az + (bz - az) * (f0 + f1) / 2;
        if (beiraRua(mx, mz) > 1.2 || naRua(mx, mz, .08) || [parque, PRACINHA].some(o => o !== ilha && (dentro(o, mx, mz) || aPoligono(o, mx, mz) < 2))) continue; // meio-fio só na beira da rua
        pedaco(ax + (bx - ax) * f0, az + (bz - az) * f0, ax + (bx - ax) * f1, az + (bz - az) * f1);
      }
    }
    fio = fioBranco;
  }
  // dos dois lados de cada rua, menos onde cruza outra rua ou encosta na praça
  for (const rua of ruas) for (const lado of [1, -1]) {
    let antes = null;
    for (let i = 1; i < rua.p.length; i++) {
      const [ax, az] = rua.p[i - 1], [bx, bz] = rua.p[i], l = Math.hypot(bx - ax, bz - az); if (!l) continue;
      const ux = (bx - ax) / l, uz = (bz - az) / l, ox = -uz * lado * rua.w / 2, oz = ux * lado * rua.w / 2;
      for (let t = 0; t <= l; t += .9) {
        const x = ax + ux * t + ox, z = az + uz * t + oz;
        const vale = !fora(x, z) && !naRua(x, z, .08) && ![parque, PRACINHA].some(p => dentro(p, x, z) || aPoligono(p, x, z) < .5);
        if (vale && antes) lado > 0 ? pedaco(antes[0], antes[1], x, z) : pedaco(x, z, antes[0], antes[1]);
        antes = vale ? [x, z] : null;
      }
    }
  }
  const geoFio = new THREE.BufferGeometry(); geoFio.setAttribute('position', new THREE.Float32BufferAttribute(fio.p, 3)); geoFio.computeVertexNormals();
  const meioFio = new THREE.Mesh(geoFio, new THREE.MeshLambertMaterial({ color: '#e9e6de', side: THREE.DoubleSide, ...FRENTE })); meioFio.receiveShadow = true; cena.add(meioFio);
  const geoAmarelo = new THREE.BufferGeometry(); geoAmarelo.setAttribute('position', new THREE.Float32BufferAttribute(fioAmarelo.p, 3)); geoAmarelo.computeVertexNormals();
  cena.add(Object.assign(new THREE.Mesh(geoAmarelo, new THREE.MeshLambertMaterial({ color: '#e3b23c', side: THREE.DoubleSide, ...FRENTE })), { receiveShadow: true }));
  // canteiros elevados de concreto da pracinha, com terra e folhagem em cima
  for (const c of CANTEIROS) {
    // chapa(contorno, espessura): o polígono deitado, com o topo na altura de cada canto mais h (o terreno é inclinado)
    const chapa = (p, fundo, h, cor) => {
      const f = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), geo = new THREE.ExtrudeGeometry(f, { depth: fundo, bevelEnabled: false }).rotateX(-Math.PI / 2), q = geo.attributes.position;
      for (let i = 0; i < q.count; i++) q.setY(i, altura(q.getX(i), q.getZ(i)) + h - fundo + q.getY(i));
      geo.computeVertexNormals(); const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor })); o.castShadow = o.receiveShadow = true; cena.add(o);
    };
    const mx = c.reduce((s2, [x]) => s2 + x, 0) / c.length, mz = c.reduce((s2, [, z]) => s2 + z, 0) / c.length, menor = c.map(([x, z]) => { const l = Math.hypot(x - mx, z - mz), k = (l - .28) / l; return [mx + (x - mx) * k, mz + (z - mz) * k]; });
    chapa(c, 1.2, MURETA, '#a8a398'); chapa(menor, .3, MURETA + .04, '#6d8a45');
  }

  // ---------- peças repetidas ----------
  const obstaculos = []; // o coreto e a Matriz ficam com escadas.js; os canteiros da pracinha são quadrados (bloqueio)
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), e3 = new THREE.Vector3();
  const instancias = (geo2, mat, lista, sombra = true) => {
    const m = new THREE.InstancedMesh(geo2, mat, lista.length);
    lista.forEach(([x, y, z, giro, esc, cor], i) => {
      m.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4.setFromAxisAngle(e3.set(0, 1, 0), giro || 0), new THREE.Vector3(...(Array.isArray(esc) ? esc : [esc || 1, esc || 1, esc || 1]))));
      if (cor) m.setColorAt(i, new THREE.Color(cor));
    });
    m.castShadow = sombra; m.receiveShadow = true; cena.add(m); return m;
  };

  // árvores: tronco e galhos num desenho, as copas (bolos de folhas) em outro
  let sa = 5; const sorte = () => (sa = (sa * 16807) % 2147483647) / 2147483647;
  const folhas = new THREE.IcosahedronGeometry(1, 1), p = folhas.attributes.position;
  for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i); const f = 1 + (Math.sin(v3.x * 7.1) * Math.cos(v3.y * 5.3 + v3.z * 3.7)) * .16; p.setXYZ(i, v3.x * f, v3.y * f * .8, v3.z * f); }
  folhas.setAttribute('normal', new THREE.BufferAttribute(p.array.slice(), 3)); folhas.normalizeNormals(); // luz arredondada: sem isso cada tufo parecia uma pedra lapidada
  const madeira = new THREE.CylinderGeometry(.6, 1, 1, 7).translate(0, .5, 0);
  const galhos = [], copas = [], esferas = [], arvores = [], tufos = []; // arvores, tufos: onde vão as luzes de Natal (enfeites.js)
  //  // esferas: o volume de cada copa, para a câmera do passeio não entrar nela
  // cores discretas, puxadas para o cinza-verde das fotos de inverno
  const CORES = { f: ['#5b7343', '#647b48', '#566c40', '#6c8150', '#4f6639'], i: ['#c98aa3', '#d39ab1', '#bd8199'], s: ['#8f8f62', '#868a5c', '#9a9670'] };
  const palmas = [], folhaPalma = new THREE.ConeGeometry(.35, 3.2, 4, 1).scale(1, 1, .18).translate(0, 1.6, 0).rotateX(Math.PI / 2); // folha comprida, para +z
  // toda árvore fica dentro de um canteiro: a que cairia no piso (alameda, anel do coreto) vai para o gramado mais perto; as de fora da praça saem
  // (os canteiros são só os gramados retos entre as alamedas e os anéis, como no Street View: nada de canteiro redondo em volta de árvore)
  const noCanteiro = (x, z) => nosCanteiros(x, z) ||
    [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * 1.7, Math.sin(i * Math.PI / 4) * 1.7])].every(([dx, dz]) => canteiro(x + dx, z + dz));
  const plantadas = [];
  for (const [x0, z0, R, tipo, naFaixa] of ARVORES) {
    let x = x0, z = z0;
    if (!naFaixa && !noCanteiro(x, z)) {
      if (!dentro(parque, x0, z0)) continue;
      let achou = false;
      for (let r = .5; r < 9 && !achou; r += .5) for (let a = 0; a < 6.28 && !achou; a += .3) {
        const qx = x0 + Math.cos(a) * r, qz = z0 + Math.sin(a) * r;
        if (noCanteiro(qx, qz) && plantadas.every(([px, pz]) => Math.hypot(px - qx, pz - qz) > 3)) { x = qx; z = qz; achou = true; }
      }
      if (!achou) continue;
    }
    plantadas.push([x, z]);
    if (sumir(x, z) <= 0) continue;
    if (tipo === 'p') { // palmeira: tronco fino e alto, folhas em leque caídas
      const y = altura(x, z), H = 6.2 + sorte() * 1.6; // abaixo do beiral dos sobrados (≈ 8,6 m)
      obstaculos.push({ x, z, r: .5 });
      const tronco = new THREE.Object3D(); tronco.position.set(x, y - .1, z); tronco.scale.set(.2, H, .2); tronco.updateMatrix(); galhos.push(tronco.matrix.clone());
      for (let k = 0; k < 11; k++) {
        const o = new THREE.Object3D(); o.position.set(x, y + H - .1, z); o.rotation.set(0, k / 11 * 6.28 + sorte() * .3, 0, 'YXZ'); o.rotateX(.2 + sorte() * .5); o.updateMatrix();
        palmas.push(o.matrix.clone());
      }
      continue;
    }
    // altura: o alto da copa fica abaixo das fachadas (térreas ≈ 5,5 m, sobrados ≈ 8,6 m); copa larga e achatada, como as
    // sibipirunas e oitis de praça, em vez de crescer para cima; cada árvore um pouco diferente
    const y = altura(x, z), H = Math.min(7.4, 3.6 + R * .7) * (.9 + sorte() * .15), base = H * (.3 + sorte() * .08), grossura = .12 + R * .03;
    obstaculos.push({ x, z, r: grossura + .45 });
    const tronco = new THREE.Object3D(); tronco.position.set(x, y - .1, z); tronco.scale.set(grossura, base + .6, grossura); tronco.rotation.set((sorte() - .5) * .12, 0, (sorte() - .5) * .12); tronco.updateMatrix();
    galhos.push(tronco.matrix.clone());
    const topo = new THREE.Vector3(0, base + .5, 0).applyEuler(tronco.rotation).add(tronco.position); // de onde saem os galhos: a ponta do tronco (inclinado)
    const baixo = base + .4, faixa = H - baixo; // a copa vai da ponta do tronco até H
    esferas.push({ x, y: y + baixo + faixa * .5, z, r: R * .95 }); arvores.push({ x, y, z, alto: base + .4, grossura });
    // copa aberta: tufos afastados uns dos outros, deixando ver o céu e os galhos
    const volta = tipo === 's' ? 5 : R > 5 ? Math.floor(R * 2.4) : 6 + Math.floor(R * .8), blocos = volta + (tipo === 's' ? 2 : R > 5 ? Math.floor(R) : 4), grande = R > 5 ? .62 : 1; // as duas árvores grandes: mais tufos e menores, senão viram blocos enormes
    // volta: os tufos em volta e, por cima, os do meio, que arredondam a copa
    for (let b = 0; b < blocos; b++) {
      const a = b / blocos * 6.28 + sorte() * .8, meio = b >= volta, rr = R * (meio ? .08 + sorte() * (R > 5 ? .45 : .3) : .4 + sorte() * .42);
      // os de fora pendem um pouco (mais baixos quanto mais longe do tronco); os do meio fazem o alto da copa
      const alto = baixo + faixa * (meio ? .55 + sorte() * .25 : .2 + sorte() * .45 - (rr / R - .4) * .25);
      const tam = R * (meio ? .36 : .24 + sorte() * .14) * (tipo === 's' ? .75 : grande);
      // tufo achatado, e nunca passando do topo H nem descendo à altura da cabeça de quem passa
      const deitado = Math.max(.5, Math.min(tam * (.62 + sorte() * .14), (H - alto) / .93, (alto - 2.1) / .93));
      // um galho da ponta do tronco até dentro de cada tufo: nenhuma folha solta no ar
      const o = new THREE.Object3D(), rumo = new THREE.Vector3(x + Math.cos(a) * rr, y + alto, z + Math.sin(a) * rr).sub(topo), comprido = rumo.length();
      o.position.copy(topo); o.quaternion.setFromUnitVectors(o.up, rumo.divideScalar(comprido)); o.scale.set(grossura * .42, comprido, grossura * .42); o.updateMatrix(); galhos.push(o.matrix);
      tufos.push({ x: x + Math.cos(a) * rr, y: y + alto, z: z + Math.sin(a) * rr, r: tam, alto: deitado, arvore: arvores.length });
      copas.push([x + Math.cos(a) * rr, y + alto, z + Math.sin(a) * rr, sorte() * 6, [tam, deitado, tam * (.88 + sorte() * .2)], CORES[tipo][Math.floor(sorte() * CORES[tipo].length)]]);
    }
  }
  const troncos = new THREE.InstancedMesh(madeira, new THREE.MeshLambertMaterial({ color: '#5e5145' }), galhos.length);
  galhos.forEach((m, i) => troncos.setMatrixAt(i, m)); troncos.castShadow = troncos.receiveShadow = true; cena.add(troncos);
  instancias(folhas, new THREE.MeshLambertMaterial({ map: ramagem() }), copas);
  const palmeiras = new THREE.InstancedMesh(folhaPalma, new THREE.MeshLambertMaterial({ color: '#5f7a3e', side: THREE.DoubleSide }), palmas.length);
  palmas.forEach((m, i) => palmeiras.setMatrixAt(i, m)); palmeiras.castShadow = true; cena.add(palmeiras);

  // bancos de ripas vermelhas com pés de ferro, de costas para os canteiros
  // banco de praça de São Luiz (Street View): 4 ripas no assento, encosto inclinado de 3 ripas, laterais de ferro com braço
  const ripas = mergeGeometries([-.18, -.06, .06, .18].map(z => new THREE.BoxGeometry(1.8, .04, .1).translate(0, .46, z))
    .concat([.62, .75, .88].map(h => new THREE.BoxGeometry(1.8, .1, .03).translate(0, h, 0).rotateX(-.2).translate(0, 0, -.27))));
  const pes = mergeGeometries([-.82, .82].flatMap(x => [
    new THREE.BoxGeometry(.05, .44, .05).translate(x, .22, .2), new THREE.BoxGeometry(.05, .98, .05).translate(x, .49, 0).rotateX(-.2).translate(0, 0, -.27),
    new THREE.BoxGeometry(.05, .05, .55).translate(x, .43, -.04), new THREE.BoxGeometry(.05, .05, .5).translate(x, .68, .02), new THREE.BoxGeometry(.05, .26, .05).translate(x, .56, .22),
  ]).concat([new THREE.BoxGeometry(1.6, .04, .04).translate(0, .38, -.02)]));
  const bancos = [], postes = [];
  // a frente da escada do coreto (virada para a Matriz) fica sem banco nem poste
  const escada = (x, z) => Math.hypot(x - 2.5 - 7 * Math.cos(EIXO), z - 4.5 - 7 * Math.sin(EIXO)) < 5.5;
  const livre = (x, z, dist) => !escada(x, z) && [...bancos, ...postes].every(([bx, , bz]) => Math.hypot(bx - x, bz - z) > dist);
  // encosta o banco na beira do canteiro, paralelo a ela: mede a distância até a grama no meio e nas duas pontas,
  // seguindo (nx, nz), e gira até ficarem iguais; null onde a beira faz canto
  const encostar = (x, z, nx2, nz2) => {
    const ate = u => { for (let v = 0; v < 3; v += .04) if (canteiro(x - nz2 * u + nx2 * v, z + nx2 * u + nz2 * v)) return v; return null; };
    for (let volta = 0; volta < 5; volta++) {
      const a = ate(-.8), b = ate(.8); if (a === null || b === null) return null;
      const s2 = (b - a) / 1.6, mx = nx2 + nz2 * s2, mz = nz2 - nx2 * s2, m = Math.hypot(mx, mz);
      nx2 = mx / m; nz2 = mz / m;
    }
    const a = ate(-.8), b = ate(0), c = ate(.8);
    if (a === null || b === null || c === null || Math.abs(a - c) > .2 || Math.abs(b - (a + c) / 2) > .2) return null;
    const v = (a + b + c) / 3 - .8; // o encosto (inclinado) fica um palmo longe do meio-fio
    return [x + nx2 * v, z + nz2 * v, Math.atan2(-nx2, -nz2)];
  };
  const sentar = (x, z, nx2, nz2, dist) => {
    const b = encostar(x, z, nx2, nz2);
    if (b && dentro(parque, b[0], b[1]) && livre(b[0], b[1], dist)) bancos.push([b[0], altura(b[0], b[1]), b[1], b[2]]);
  };
  for (const c of caminhos) for (let i = 1; i < c.p.length; i++) {
    const [ax, az] = c.p[i - 1], [bx, bz] = c.p[i], l = Math.hypot(bx - ax, bz - az); if (l < 3) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let t = 1.5; t < l - 1; t += .5) for (const lado of [1, -1]) {
      const nx2 = -uz * lado, nz2 = ux * lado, x = ax + ux * t + nx2 * 2.1, z = az + uz * t + nz2 * 2.1;
      // o banco fica no piso, com o canteiro logo atrás
      if (canteiro(x, z) || !canteiro(x + nx2 * 1.1, z + nz2 * 1.1)) continue;
      sentar(x, z, nx2, nz2, 4.5);
    }
  }
  // os 4 bancos de frente para a igreja, de costas para a sebe, virados para a praça
  { const { a, c, dentro: [ix, iz] } = FRENTE_IGREJA;
    for (const t of [.14, .34, .66, .86]) sentar(a[0] + (c[0] - a[0]) * t + ix * 3.8, a[1] + (c[1] - a[1]) * t + iz * 3.8, -ix, -iz, 3); }
  // em volta do coreto, olhando para ele
  for (let a = 0; a < 6.28; a += .26) {
    const x = CENTRO.x + Math.cos(a) * 10.9, z = CENTRO.z + Math.sin(a) * 10.9;
    if (canteiro(x, z) || !canteiro(x + Math.cos(a) * 1.3, z + Math.sin(a) * 1.3)) continue;
    sentar(x, z, Math.cos(a), Math.sin(a), 4);
  }
  // de costas para os canteiros, virados para a calçada de fora
  for (const c of contornos) aoLongo(c, .7, (x, z, nx2, nz2) => {
    if (Math.hypot(x - CENTRO.x, z - CENTRO.z) > 19 && (nx2 * (x - CENTRO.x) + nz2 * (z - CENTRO.z)) / Math.hypot(x - CENTRO.x, z - CENTRO.z) > .55) sentar(x + nx2 * 1.2, z + nz2 * 1.2, -nx2, -nz2, 3.6);
  });
  // a guia baixa de concreto e a cerquinha: hastes finas de ferro com dois arames
  const guia = [], hastes = [], arames = [], lixeiras = [];
  for (const c of contornos) {
    const n = c.length, N = c.map((_, i) => normal(c, i)), y = c.map(([x, z]) => altura(x, z));
    const em = (i, d, h) => [c[i][0] + N[i][0] * d, y[i] + h, c[i][1] + N[i][1] * d];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n;
      for (const [d0, h0, d1, h1] of [[-.02, 0, -.02, .15], [-.02, .15, .15, .15], [.15, .15, .15, -.1]]) guia.push(...em(i, d0, h0), ...em(i, d1, h1), ...em(j, d1, h1), ...em(i, d0, h0), ...em(j, d1, h1), ...em(j, d0, h0)); }
    const pe = []; aoLongo(c, 1.8, (x, z, nx2, nz2) => pe.push([x - nx2 * .3, z - nz2 * .3]));
    pe.forEach(([x, z], i) => { const [bx, bz] = pe[(i + 1) % pe.length], ya = altura(x, z), yb = altura(bx, bz); hastes.push([x, ya, z]); for (const h of [.45, .82]) arames.push(x, ya + h, z, bx, yb + h, bz); });
    // lampiões dentro dos canteiros, junto da guia
    aoLongo(c, 1, (x, z, nx2, nz2) => { const px = x - nx2 * .6, pz = z - nz2 * .6; if (canteiro(px, pz) && !escada(px, pz) && postes.every(([bx, , bz]) => Math.hypot(bx - px, bz - pz) > 8.5)) postes.push([px, altura(px, pz), pz, Math.atan2(nx2, nz2)]); });
  }
  const geoGuia = new THREE.BufferGeometry(); geoGuia.setAttribute('position', new THREE.Float32BufferAttribute(guia, 3)); geoGuia.computeVertexNormals();
  const malhaGuia = new THREE.Mesh(geoGuia, new THREE.MeshLambertMaterial({ color: '#8f8d87', side: THREE.DoubleSide, ...FRENTE })); malhaGuia.castShadow = malhaGuia.receiveShadow = true; cena.add(malhaGuia);
  instancias(mergeGeometries([new THREE.CylinderGeometry(.018, .018, .92, 5).translate(0, .46, 0), new THREE.ConeGeometry(.035, .1, 5).translate(0, .96, 0)]), new THREE.MeshLambertMaterial({ color: '#26262a' }), hastes, false);
  const geoArame = new THREE.BufferGeometry(); geoArame.setAttribute('position', new THREE.Float32BufferAttribute(arames, 3)); cena.add(new THREE.LineSegments(geoArame, new THREE.LineBasicMaterial({ color: '#3a3a3e' })));
  // a pracinha: bancos encostados nas muretas, virados para a passagem, e o lampião no meio (Street View)
  for (const [x, z, fx, fz] of [[53.35, 9.6, .96, .27], [54.0, 10.2, -.97, -.24], [56.3, 8.1, .36, -.93]].filter((_, i) => i !== 1)) bancos.push([x + fx * .35, altura(x, z), z + fz * .35, Math.atan2(fx, fz)]);
  postes.push([53.6, altura(53.6, 7.1), 7.1, .4]);
  // lixeiras de ripas ao lado de alguns bancos
  bancos.forEach(([x, , z, giro], i) => {
    if (i % 3) return; const px = x + Math.cos(giro) * 1.5, pz = z - Math.sin(giro) * 1.5;
    if (!canteiro(px, pz) && dentro(parque, px, pz) && bancos.every(([bx, , bz]) => Math.hypot(bx - px, bz - pz) > 1.3)) lixeiras.push([px, altura(px, pz), pz, giro]);
  });
  instancias(mergeGeometries([...Array.from({ length: 10 }, (_, i) => new THREE.BoxGeometry(.11, .6, .03).translate(0, .72, .2).rotateY(i * Math.PI / 5))]), new THREE.MeshLambertMaterial({ color: '#8b3a2b' }), lixeiras);
  instancias(mergeGeometries([new THREE.CylinderGeometry(.03, .03, .5, 6).translate(0, .25, 0), new THREE.CylinderGeometry(.23, .23, .05, 10).translate(0, 1.04, 0), new THREE.CylinderGeometry(.18, .18, .5, 8).translate(0, .72, 0)]), new THREE.MeshLambertMaterial({ color: '#26262a' }), lixeiras);
  // canteiros do miolo da praça (Street View): arbustos redondos podados e touceiras de flores
  const arbustos = [], flores = [], capins = [];
  const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
  let sc = 33; const sorteC = () => (sc = (sc * 16807) % 2147483647) / 2147483647;
  const miolo = (x, z, d) => vizinhos.every(([dx, dz]) => canteiro(x + dx * d, z + dz * d));
  const VERDES = ['#4f7a35', '#5f8f3c', '#3f6b2a', '#78a047'], FLORES = ['#f6f1e6', '#f6f1e6', '#e86a9a', '#f3c93f', '#c5427b'];
  for (let z = Z0 + 2; z < Z1 - 2; z += 1.3) for (let x = X0 + 2; x < X1 - 2; x += 1.3) {
    const px = x + (sorteC() - .5) * .9, pz = z + (sorteC() - .5) * .9, t = sorteC();
    if (t > .5 || !canteiro(px, pz) || !miolo(px, pz, .6) || [...bancos].some(([bx, , bz]) => Math.hypot(bx - px, bz - pz) < 1.3)) continue;
    const y = altura(px, pz);
    if (t < .09) { // folhagem alta: capim palha ou dracena
      const f = .8 + sorteC() * .7; capins.push([px, y, pz, sorteC() * 6, [f, f, f], ['#b58a4e', '#a97b45', '#8d9a4a', '#a3a552'][Math.floor(sorteC() * 4)]]);
    } else if (t < .3) { // arbusto redondo
      const rr = .38 + sorteC() * .26;
      arbustos.push([px, y + rr * .45, pz, sorteC() * 6, [rr, rr * .72, rr], VERDES[Math.floor(sorteC() * 4)]]);
    } else { // touceira de flores com folhas
      const cor = FLORES[Math.floor(sorteC() * FLORES.length)];
      arbustos.push([px, y + .1, pz, sorteC() * 6, [.5, .2, .5], '#3f6b2a']);
      for (let j = 0; j < 9; j++) flores.push([px + (sorteC() - .5) * .8, y + .24 + sorteC() * .06, pz + (sorteC() - .5) * .8, 0, .06 + sorteC() * .02, cor]);
    }
  }
  { // sebe baixa e podada ao longo da faixa de frente para a igreja
    const { a, c, dentro: [ix, iz] } = FRENTE_IGREJA, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (let u = 1; u < l - 1; u += .6) {
      const px = a[0] + (c[0] - a[0]) * u / l + ix * 1.8, pz = a[1] + (c[1] - a[1]) * u / l + iz * 1.8, rr = .46 + sorteC() * .1;
      if (!canteiro(px, pz)) continue;
      arbustos.push([px, altura(px, pz) + rr * .4, pz, sorteC() * 6, [rr, rr * .6, rr * 1.1], VERDES[Math.floor(sorteC() * 4)]]);
    }
  }
  // os arbustos grandes da pracinha (x, z, raio)
  for (const [x, z, rr] of [[48.7, 6.1, 1.05], [50.6, 9.4, .8], [47.4, 7.7, .7], [55.6, 12.6, .8], [57.9, 11.2, .75], [55.3, 8.9, .5]]) arbustos.push([x, altura(x, z) + MURETA + rr * .6, z, x, [rr, rr * .95, rr], VERDES[Math.round(x) % 3]]);
  instancias(folhas, new THREE.MeshLambertMaterial({ map: ramagem() }), arbustos);
  instancias(mergeGeometries(Array.from({ length: 16 }, (_, i) => new THREE.ConeGeometry(.045, 1, 3).translate(0, .5, 0).rotateX(.15 + (i % 4) * .22).rotateY(i * 2.4))), new THREE.MeshLambertMaterial(), capins);
  instancias(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), flores, false);
  instancias(ripas, new THREE.MeshLambertMaterial({ color: '#9c4333' }), bancos);
  instancias(pes, new THREE.MeshLambertMaterial({ color: '#2f2d2b' }), bancos);

  // lampiões coloniais pretos, de dois braços, e os postes altos de globo dos dois lados da entrada que dá para a Matriz
  const ferro = mergeGeometries([
    new THREE.CylinderGeometry(.13, .17, .4, 8).translate(0, .2, 0), new THREE.CylinderGeometry(.045, .06, 3, 6).translate(0, 1.7, 0), new THREE.BoxGeometry(.9, .05, .05).translate(0, 3.1, 0),
    ...[-.42, .42].flatMap(x => [new THREE.CylinderGeometry(.1, .05, .1, 6).translate(x, 3.17, 0), new THREE.ConeGeometry(.23, .2, 6).translate(x, 3.68, 0), new THREE.ConeGeometry(.03, .14, 5).translate(x, 3.83, 0)]),
  ]);
  const vidros = mergeGeometries([-.42, .42].map(x => new THREE.CylinderGeometry(.19, .1, .36, 6).translate(x, 3.4, 0)));
  const preto = new THREE.MeshLambertMaterial({ color: '#1f2022' }), aceso = brilho(new THREE.MeshLambertMaterial({ color: '#f7f3e8', emissive: '#ffe2ae' }), .35, 1);
  instancias(ferro, preto, postes); instancias(vidros, aceso, postes, false);
  const altos = [];
  { const { a, c, dentro: [ix, iz] } = FRENTE_IGREJA; for (const t of [.3, .74]) { const x = a[0] + (c[0] - a[0]) * t + ix * 1.8, z = a[1] + (c[1] - a[1]) * t + iz * 1.8; altos.push([x, altura(x, z), z, Math.atan2(ix, iz)]); } }
  instancias(mergeGeometries([new THREE.BoxGeometry(.5, .35, .5).translate(0, .17, 0), new THREE.CylinderGeometry(.06, .09, 6.4, 8).translate(0, 3.2, 0), new THREE.BoxGeometry(1.3, .06, .06).translate(0, 6.3, 0)].map(q => q.toNonIndexed())), preto, altos);
  instancias(mergeGeometries([-.6, .6].map(x => new THREE.SphereGeometry(.27, 12, 8).translate(x, 6.6, 0))), aceso, altos, false);
  for (const [x, , z] of postes) if (!canteiro(x, z)) obstaculos.push({ x, z, r: .35 });
  for (const [x, , z] of lixeiras) obstaculos.push({ x, z, r: .35 });
  for (const [x, , z, giro] of bancos) for (const k of [-.55, .55]) obstaculos.push({ x: x + Math.cos(giro) * k, z: z - Math.sin(giro) * k, r: .55 }); // as duas pontas do banco

  cena.add(policia(sup(POLICIA.x, POLICIA.z)));

  // busto do Dr. Oswaldo Cruz: pedestal de granito e o busto de bronze
  const busto = new THREE.Group(), granito = new THREE.MeshLambertMaterial({ color: '#9c968c' }), bronze = new THREE.MeshLambertMaterial({ color: '#4d4a3c' });
  const bloco = (geo2, mat, y) => { const o = new THREE.Mesh(geo2, mat); o.position.y = y; o.castShadow = o.receiveShadow = true; busto.add(o); };
  bloco(new THREE.BoxGeometry(2.4, .3, 2.4), granito, .15); bloco(new THREE.BoxGeometry(1.5, 1.8, 1.5), granito, 1.2); bloco(new THREE.BoxGeometry(1.8, .25, 1.8), granito, 2.2);
  bloco(new THREE.CylinderGeometry(.42, .55, .7, 10), bronze, 2.65); bloco(new THREE.SphereGeometry(.3, 10, 8), bronze, 3.25);
  busto.position.set(BUSTO.x, altura(BUSTO.x, BUSTO.z), BUSTO.z); busto.rotation.y = Math.atan2(CENTRO.x - BUSTO.x, CENTRO.z - BUSTO.z); cena.add(busto);
  obstaculos.push({ x: BUSTO.x, z: BUSTO.z, r: 1.6 });

  { // o busto branco da pracinha, sobre pedestal cinza-escuro, virado para a praça (Street View)
    const { x, z } = BUSTO_BRANCO, b = new THREE.Group(), branco = new THREE.MeshLambertMaterial({ color: '#f1efe9' }), escuro = new THREE.MeshLambertMaterial({ color: '#5d6163' });
    const p2 = (geo2, mat, y, zz = 0) => { const o = new THREE.Mesh(geo2, mat); o.position.set(0, y, zz); o.castShadow = o.receiveShadow = true; b.add(o); };
    p2(new THREE.CylinderGeometry(.5, .72, 1.15, 4, 1).rotateY(Math.PI / 4), escuro, .57); p2(new THREE.CylinderGeometry(.2, .26, .14, 10), branco, 1.21);
    // peito que se abre até os ombros, pescoço, cabeça e a barba
    p2(new THREE.LatheGeometry([[.16, 0], [.27, .16], [.36, .36], [.34, .46], [.2, .54], [.11, .58], [.1, .72]].map(([a, h]) => new THREE.Vector2(a, h)), 14).scale(1, 1, .62), branco, 1.27);
    p2(new THREE.SphereGeometry(.155, 12, 9).scale(.86, 1.2, 1), branco, 2.08, .02); p2(new THREE.ConeGeometry(.11, .3, 8).rotateX(Math.PI - .15).scale(1, 1, .75), branco, 1.9, .12);
    b.position.set(x, altura(x, z) + MURETA, z); b.rotation.y = Math.atan2(CENTRO.x - x, CENTRO.z - z); cena.add(fundir(b));
  }

  // sombra de contato no piso, em volta do que encosta nele (as construções entram depois: cidade.js)
  const escurecer = coisas => { metros(g); assentar(g, coisas); mapa.needsUpdate = true; };
  const giro2 = a => [Math.cos(a), -Math.sin(a)];
  escurecer([
    ...contornos.map(p => ({ p, vai: .5, f: .34 })), ...CANTEIROS.map(p => ({ p, vai: .8 })),
    ...plantadas.map(([x, z]) => ({ x, z, r: .4, vai: 1.3, f: .55 })), ...arbustos.map(([x, , z, , [rr]]) => ({ x, z, r: rr * .8, vai: rr * .8, f: .42 })),
    ...bancos.map(([x, , z, a]) => ({ p: planta(x, z, ...giro2(a), 1.5, .2), vai: .5, f: .4 })), ...postes.map(([x, , z]) => ({ x, z, r: .17, vai: .5, f: .5 })), ...altos.map(([x, , z]) => ({ x, z, r: .3, vai: .6, f: .5 })), ...lixeiras.map(([x, , z]) => ({ x, z, r: .2, vai: .4 })),
    { p: planta(BUSTO.x, BUSTO.z, ...giro2(busto.rotation.y), 2.4, 2.4), vai: .8, f: .5 }, { p: planta(POLICIA.x, POLICIA.z, POLICIA.fz, -POLICIA.fx, POLICIA.larg, POLICIA.fundo), vai: 1.1, f: .5 },
  ]);

  esferas.push({ x: 2.5, y: sup(2.5, 4.5) + 4, z: 4.5, r: 7 }); // o coreto também segura a câmera
  // onde dá para sentar (passeio.js): o meio do banco, o eixo ao longo dele e a frente; assento(u) leva até a frente do banco,
  // a u metros do meio, e dali um passo para trás até o assento (4 ripas a 46 cm do chão)
  const sentaveis = bancos.map(([x, y, z, giro]) => {
    const frente = [Math.sin(giro), Math.cos(giro)], eixo = [Math.cos(giro), -Math.sin(giro)];
    return {
      c: [x, z], eixo, frente, y: y + .48, meia: .9, uso: .6,
      assento(u) {
        const sx = x + eixo[0] * u - frente[0] * .04, sz = z + eixo[1] * u - frente[1] * .04, cx = sx + frente[0] * .8, cz = sz + frente[1] * .8;
        return { trilho: [[cx, cz], [sx, sz]], y: y + .48, giro, chao: altura(cx, cz) };
      },
    };
  });
  return { escurecer, postes, altos, arvores, tufos, chao, altura, obstaculos, copas: esferas, naPraca: (x, z) => dentro(parque, x, z), bloqueio: (x, z) => canteiro(x, z) || nosCanteiros(x, z, .4), bancos: sentaveis }; // bloqueio(x, z): dentro de um canteiro (o boneco não entra)
}
