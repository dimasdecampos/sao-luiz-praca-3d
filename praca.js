// A Praça Dr. Oswaldo Cruz de perto: piso, calçadas com meio-fio, ruas de bloquete, faixas de pedestre, canteiros,
// árvores, bancos, postes e o busto. Feito a partir do Street View (jul. 2025 e ago. 2026) e da foto de satélite;
// caminhos, faixas e busto vêm do OpenStreetMap. Tudo é desenhado no navegador (sem imagens para baixar) e as peças
// repetidas são instanciadas: cada tipo de coisa é um desenho só por quadro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { telhado, pintarTelhas } from './casario.js';

// recorte detalhado (metros): a praça, os quarteirões em volta e a frente da Matriz
const X0 = -78, X1 = 92, Z0 = -72, Z1 = 72, BORDA = 12; // na borda o desenho some aos poucos no chão da cidade
export const CENTRO = { x: 1.5, z: 5 }; // meio do coreto (caminhos em anel)
// A praça é simétrica em volta do coreto oitavado: 8 alamedas retas de 45 em 45 graus e dois anéis. O OpenStreetMap tem as
// 8 alamedas um pouco tortas; o ângulo que melhor encaixa nelas é 23° (x para z), e é a alameda que aponta para a Matriz.
export const EIXO = 23 * Math.PI / 180, ANEL = 17.2;
const noQuadrado = (c, x, z, f = 0) => { const dx = x - c.x, dz = z - c.z, co = Math.cos(EIXO), si = Math.sin(EIXO); return Math.abs(dx * co + dz * si) < c.r + f && Math.abs(-dx * si + dz * co) < c.r + f; };
const CALCADA = 2.1, DEGRAU = .15; // largura e altura das calçadas

// árvores, medidas na foto de satélite (x, z, raio da copa, tipo): f folhagem, i ipê-rosa, s semidesfolhada (inverno)
const ARVORES = [
  [-8.6, -19, 9.5, 'f'], [-22.5, 1.7, 4.5, 'f'], [-25, 11.4, 6.5, 'f'], [-12.8, 16.2, 3, 'f'], [-12.8, 20.5, 4.2, 'i'],
  [2.3, 18.6, 3.6, 'f'], [7.2, 18.6, 2.6, 's'], [2.3, 27, 5, 'f'], [15.6, 24.7, 3.6, 'f'], [12, 27, 3.5, 'i'],
  [21, -11.7, 4.2, 'f'], [26.5, 2.3, 4, 'f'], [15, .5, 3.6, 'f'], [9.6, -6.2, 2.7, 's'], [-20, -14, 3.4, 'f'],
  // Praça José Maria Domingos, à esquerda da Matriz (Street View jul. 2025): ipê, árvore grande e palmeiras
  [45, 6, 3, 'i'], [53.5, 8, 4.5, 'f'], [58.5, 9.5, 0, 'p'], [39.5, 3.5, 0, 'p'], [42, 7.5, 0, 'p'],
  // em volta da casa da Polícia Militar
  [88, 15, 5, 'f'], [74, 2, 0, 'p'], [77.5, -1.5, 0, 'p'],
  [16.8, 45.6, 0, 'p'], // na calçada da Smidi Magazine
  // no canteiro de frente para a Matriz, junto do meio-fio (Street View): árvores entre os bancos; o 5º valor dispensa a folga de 1,7 m (a faixa é estreita)
  [17.6, 21.5, 3.2, 'f', 1], [25.1, 5.8, 3.2, 's', 1],
  // Largo do Coretinho (OpenStreetMap)
  [13.2, 68.9, 3.5, 'f'], [18.3, 69.7, 3.5, 'f'], [22.4, 72.9, 3.2, 'i'], [6.6, 81.8, 3.5, 'f'], [11.2, 86.4, 3.5, 'f'], [15.8, 86.5, 3.2, 'f'],
];
// a pracinha à esquerda da Matriz (entre as ruas), com dois canteiros elevados de concreto
export const PRACINHA = [[34, -4.5], [60, 6.6], [62.5, 11], [60, 13], [46, 10.5], [36, 8]];
// o largo da Matriz, entre a rua e a escadaria: paralelepípedo cinza com peças brancas em fileiras (Street View)
export const LARGO = [[30.5, 6], [47, 10], [36, 34.5], [26.5, 33]];
// canteiros elevados de concreto da pracinha: quadrados, alinhados com a alameda (EIXO), cada um com a sua árvore; r é a meia-lateral
const CANTEIROS = [{ x: 45, z: 6, r: 2 }, { x: 53.5, z: 8.3, r: 2.4 }, { x: 39.5, z: 3.5, r: 1.2 }, { x: 42, z: 7.5, r: 1.2 }, { x: 58.5, z: 9.5, r: 1.2 }];
// a beirada da praça voltada para a Matriz (Street View): faixa de canteiro com sebe junto da rua, 4 bancos virados para a praça
const FRENTE_IGREJA = { a: [15.7, 29.6], c: [30.2, -.7], dentro: [-.9, -.43] }; // a: ponta sul, c: ponta norte, dentro: para o miolo da praça
const BUSTO = { x: -17.8, z: -3.9 }; // Dr. Oswaldo Cruz (OpenStreetMap), de frente para o coreto
// faixas de pedestre (OpenStreetMap)
const FAIXAS = [[61.7, 2.8], [15.7, 43], [36.6, -4.6], [-35.4, 10.5], [-17.2, -25.4], [20.7, -15.1], [-9.7, -29.5]];

// ---------- geometria ----------
const dentro = (pol, x, z) => pol.reduce((d, [ax, az], i) => {
  const [bx, bz] = pol[(i + 1) % pol.length];
  return (az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax) ? !d : d;
}, false);
// distância de (x, z) a uma linha quebrada; devolve [distância, direção do trecho mais perto]
function aLinha(p, x, z) {
  let menor = Infinity, ux = 1, uz = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const f = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(x - ax - dx * f, z - az - dz * f);
    if (d < menor) { menor = d; const l = Math.sqrt(l2); ux = dx / l; uz = dz / l; }
  }
  return [menor, ux, uz];
}
const aPoligono = (pol, x, z) => aLinha([...pol, pol[0]], x, z)[0];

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
  return g;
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
    if (dentro(parque, x, z) || ((dentro(PRACINHA, x, z) || dentro(LARGO, x, z)) && !naRua(x, z))) return DEGRAU * sumir(x, z);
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
  // a praça: bloquete avermelhado, com a faixa cinza na beira
  traco(g, parque, true); g.fillStyle = '#b07d6a'; g.fill();
  g.save(); traco(g, parque, true); g.clip(); traco(g, parque, true); g.lineWidth = 3.6; g.strokeStyle = '#a7a196'; g.stroke(); g.restore();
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
  k.beginPath(); k.arc(BUSTO.x, BUSTO.z, 3.6, 0, 7); k.fill();
  // grama com manchas, folhas caídas e flores
  k.globalCompositeOperation = 'source-atop';
  let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1300; i++) {
    const x = -32 + r() * 66, z = -30 + r() * 64;
    k.fillStyle = r() < .5 ? 'rgba(60,95,35,.45)' : 'rgba(150,175,80,.35)';
    k.beginPath(); k.ellipse(x, z, .2 + r() * .9, .2 + r() * .6, r() * 3, 0, 7); k.fill();
  }
  // touceiras de flores: pontinhos juntos
  for (let i = 0; i < 160; i++) {
    const x = -32 + r() * 66, z = -30 + r() * 64, cor = ['#e86a9a', '#f3c93f', '#f6f1e6', '#c5427b', '#e9542f'][Math.floor(r() * 5)];
    for (let j = 0; j < 14; j++) { k.fillStyle = j % 3 ? cor : '#3f6b2a'; k.beginPath(); k.arc(x + (r() - .5) * .9, z + (r() - .5) * .9, .05 + r() * .07, 0, 7); k.fill(); }
  }
  // a mureta baixa dos canteiros (contorno escuro) e o canteiro por cima do piso
  g.setTransform(1, 0, 0, 1, 0, 0);
  // piso ocre em volta dos canteiros (no Street View o bloquete amarelado encosta neles): a máscara espalhada em círculo, pintada de ocre
  const faixa = document.createElement('canvas'); faixa.width = cant.width; faixa.height = cant.height;
  const fx = faixa.getContext('2d');
  for (let a = 0; a < 6.28; a += .52) fx.drawImage(cant, Math.cos(a) * e * 1.1, Math.sin(a) * e * 1.1);
  fx.globalCompositeOperation = 'source-in'; fx.fillStyle = '#d3b57c'; fx.fillRect(0, 0, faixa.width, faixa.height);
  g.drawImage(faixa, 0, 0);
  g.filter = `drop-shadow(0 0 ${Math.max(1, e * .12)}px #4a443d)`; g.drawImage(cant, 0, 0); g.filter = 'none';
  metros(g);
  const mascara = k.getImageData(0, 0, cant.width, cant.height).data;
  const canteiro = (x, z) => { const i = Math.round((z - Z0) * e) * cant.width + Math.round((x - X0) * e); return i >= 0 && i * 4 < mascara.length && mascara[i * 4 + 3] > 128; };

  const mapa = new THREE.CanvasTexture(tela);mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso;
  const det = detalhe();
  const material = new THREE.MeshLambertMaterial({ map: mapa, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  material.onBeforeCompile = sh => {
    sh.uniforms.detalhe = { value: det }; sh.uniforms.repete = { value: new THREE.Vector2((X1 - X0) / 1.6, (Z1 - Z0) / 1.6) };
    sh.fragmentShader = 'uniform sampler2D detalhe;\nuniform vec2 repete;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec4 juntas = texture2D(detalhe, vMapUv * repete);
      float verde = smoothstep(.02, .07, diffuseColor.g - diffuseColor.r);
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
  const meioFio = new THREE.Mesh(geoFio, new THREE.MeshLambertMaterial({ color: '#e9e6de', side: THREE.DoubleSide })); meioFio.receiveShadow = true; cena.add(meioFio);
  const geoAmarelo = new THREE.BufferGeometry(); geoAmarelo.setAttribute('position', new THREE.Float32BufferAttribute(fioAmarelo.p, 3)); geoAmarelo.computeVertexNormals();
  cena.add(Object.assign(new THREE.Mesh(geoAmarelo, new THREE.MeshLambertMaterial({ color: '#e3b23c', side: THREE.DoubleSide })), { receiveShadow: true }));
  // canteiros elevados de concreto da pracinha, com terra e folhagem em cima
  for (const c of CANTEIROS) {
    const cinza = new THREE.MeshLambertMaterial({ color: '#b9b5ad' }), verde = new THREE.MeshLambertMaterial({ color: '#4e6b33' });
    const o = new THREE.Mesh(new THREE.BoxGeometry(2 * c.r, .9, 2 * c.r), [cinza, cinza, verde, cinza, cinza, cinza]);
    o.position.set(c.x, altura(c.x, c.z) + .05, c.z); o.rotation.y = -EIXO; o.castShadow = o.receiveShadow = true; cena.add(o);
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
  folhas.computeVertexNormals();
  const madeira = new THREE.CylinderGeometry(.6, 1, 1, 7).translate(0, .5, 0);
  const galhos = [], copas = [], esferas = []; // esferas: o volume de cada copa, para a câmera do passeio não entrar nela
  // cores discretas, puxadas para o cinza-verde das fotos de inverno
  const CORES = { f: ['#5b7343', '#647b48', '#566c40', '#6c8150', '#4f6639'], i: ['#c98aa3', '#d39ab1', '#bd8199'], s: ['#8f8f62', '#868a5c', '#9a9670'] };
  const palmas = [], folhaPalma = new THREE.ConeGeometry(.35, 3.2, 4, 1).scale(1, 1, .18).translate(0, 1.6, 0).rotateX(Math.PI / 2); // folha comprida, para +z
  // toda árvore fica dentro de um canteiro: a que cairia no piso (alameda, anel do coreto) vai para o gramado mais perto; as de fora da praça saem
  // (os canteiros são só os gramados retos entre as alamedas e os anéis, como no Street View: nada de canteiro redondo em volta de árvore)
  const noCanteiro = (x, z) => CANTEIROS.some(c => noQuadrado(c, x, z)) ||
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
      const y = altura(x, z), H = 8 + sorte() * 3;
      obstaculos.push({ x, z, r: .5 });
      const tronco = new THREE.Object3D(); tronco.position.set(x, y - .1, z); tronco.scale.set(.2, H, .2); tronco.updateMatrix(); galhos.push(tronco.matrix.clone());
      for (let k = 0; k < 11; k++) {
        const o = new THREE.Object3D(); o.position.set(x, y + H - .1, z); o.rotation.set(0, k / 11 * 6.28 + sorte() * .3, 0, 'YXZ'); o.rotateX(.2 + sorte() * .5); o.updateMatrix();
        palmas.push(o.matrix.clone());
      }
      continue;
    }
    const y = altura(x, z), H = Math.min(17, 4.5 + R * 1.15), base = H * .38, grossura = .12 + R * .035;
    obstaculos.push({ x, z, r: grossura + .45 });
    const tronco = new THREE.Object3D(); tronco.position.set(x, y - .1, z); tronco.scale.set(grossura, base + .6, grossura); tronco.rotation.set((sorte() - .5) * .12, 0, (sorte() - .5) * .12); tronco.updateMatrix();
    galhos.push(tronco.matrix.clone());
    const topo = new THREE.Vector3(0, base + .5, 0).applyEuler(tronco.rotation).add(tronco.position); // de onde saem os galhos: a ponta do tronco (inclinado)
    esferas.push({ x, y: y + base + (H - base) * .55, z, r: R * .95 });
    // copa aberta: poucos tufos, afastados uns dos outros, deixando ver o céu e os galhos
    const blocos = tipo === 's' ? 4 : 5 + Math.floor(R * .8);
    for (let b = 0; b < blocos; b++) {
      const a = b / blocos * 6.28 + sorte() * .8, rr = R * (.35 + sorte() * .4), alto = base + R * .35 + sorte() * (H - base - R * .6);
      const tam = R * (.26 + sorte() * .14) * (tipo === 's' ? .75 : 1);
      // um galho da ponta do tronco até dentro de cada tufo: nenhuma folha solta no ar
      const o = new THREE.Object3D(), rumo = new THREE.Vector3(x + Math.cos(a) * rr, y + alto, z + Math.sin(a) * rr).sub(topo), comprido = rumo.length();
      o.position.copy(topo); o.quaternion.setFromUnitVectors(o.up, rumo.divideScalar(comprido)); o.scale.set(grossura * .42, comprido, grossura * .42); o.updateMatrix(); galhos.push(o.matrix);
      copas.push([x + Math.cos(a) * rr, y + alto, z + Math.sin(a) * rr, sorte() * 6, [tam, tam * .8, tam], CORES[tipo][Math.floor(sorte() * CORES[tipo].length)]]);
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
  // canteiros do miolo da praça (Street View): meio-fio baixo de pedra, arbustos redondos podados e touceiras de flores
  const beira = [], arbustos = [], flores = [], PASSO_C = .22;
  const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
  for (let z = Z0 + 1; z < Z1 - 1; z += PASSO_C) for (let x = X0 + 1; x < X1 - 1; x += PASSO_C) {
    if (!canteiro(x, z)) continue;
    let nx2 = 0, nz2 = 0;
    for (const [dx, dz] of vizinhos) if (!canteiro(x + dx * PASSO_C * 1.2, z + dz * PASSO_C * 1.2)) { nx2 += dx; nz2 += dz; }
    if (Math.hypot(nx2, nz2) < .3) continue; // dentro do canteiro (ou ponta isolada)
    beira.push([x, altura(x, z) + .08, z, Math.atan2(-nx2, -nz2), [.34, .22, .15], '#aaa79f']);
  }
  let sc = 33; const sorteC = () => (sc = (sc * 16807) % 2147483647) / 2147483647;
  const miolo = (x, z, d) => vizinhos.every(([dx, dz]) => canteiro(x + dx * d, z + dz * d));
  const VERDES = ['#4f7a35', '#5f8f3c', '#3f6b2a', '#78a047'], FLORES = ['#f6f1e6', '#f6f1e6', '#e86a9a', '#f3c93f', '#c5427b'];
  for (let z = Z0 + 2; z < Z1 - 2; z += 1.3) for (let x = X0 + 2; x < X1 - 2; x += 1.3) {
    const px = x + (sorteC() - .5) * .9, pz = z + (sorteC() - .5) * .9, t = sorteC();
    if (t > .62 || !canteiro(px, pz) || !miolo(px, pz, .6) || [...bancos].some(([bx, , bz]) => Math.hypot(bx - px, bz - pz) < 1.3)) continue;
    const y = altura(px, pz);
    if (t < .34) { // arbusto redondo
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
  instancias(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), beira);
  instancias(folhas, new THREE.MeshLambertMaterial({ map: ramagem() }), arbustos);
  instancias(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), flores, false);
  instancias(ripas, new THREE.MeshLambertMaterial({ color: '#8b3a2b' }), bancos);
  instancias(pes, new THREE.MeshLambertMaterial({ color: '#2f2d2b' }), bancos);

  // postes coloniais pretos com dois globos, na beira da praça
  for (let i = 0; i < parque.length; i++) {
    const [ax, az] = parque[i], [bx, bz] = parque[(i + 1) % parque.length], l = Math.hypot(bx - ax, bz - az);
    for (let t = 0; t < l; t += 2) {
      // um pouco para dentro da praça
      const x0 = ax + (bx - ax) * t / l, z0 = az + (bz - az) * t / l, vx = CENTRO.x - x0, vz = CENTRO.z - z0, vl = Math.hypot(vx, vz);
      const x = x0 + vx / vl * 1.3, z = z0 + vz / vl * 1.3;
      if (!canteiro(x, z) && livre(x, z, 13)) postes.push([x, altura(x, z), z, Math.atan2(vx, vz)]);
    }
  }
  const ferro = mergeGeometries([
    new THREE.CylinderGeometry(.16, .2, .5, 8).translate(0, .25, 0), new THREE.CylinderGeometry(.06, .08, 3.6, 6).translate(0, 2.1, 0),
    new THREE.BoxGeometry(1.1, .06, .06).translate(0, 3.6, 0), ...[-.55, .55].map(x => new THREE.ConeGeometry(.16, .14, 8).translate(x, 4.2, 0)),
    new THREE.SphereGeometry(.1, 6, 4).translate(0, 4.1, 0),
  ].map(g2 => g2.index ? g2.toNonIndexed() : g2));
  const globos = mergeGeometries([-.55, .55].map(x => new THREE.SphereGeometry(.2, 10, 8).translate(x, 3.93, 0)));
  instancias(ferro, new THREE.MeshLambertMaterial({ color: '#1f2022' }), postes);
  instancias(globos, new THREE.MeshLambertMaterial({ color: '#f7f3e8', emissive: '#fff3d0', emissiveIntensity: .35 }), postes, false);
  for (const [x, , z] of postes) obstaculos.push({ x, z, r: .35 });
  for (const [x, , z, giro] of bancos) for (const k of [-.55, .55]) obstaculos.push({ x: x + Math.cos(giro) * k, z: z - Math.sin(giro) * k, r: .55 }); // as duas pontas do banco

  cena.add(policia(sup(POLICIA.x, POLICIA.z)));

  // busto do Dr. Oswaldo Cruz: pedestal de granito e o busto de bronze
  const busto = new THREE.Group(), granito = new THREE.MeshLambertMaterial({ color: '#9c968c' }), bronze = new THREE.MeshLambertMaterial({ color: '#4d4a3c' });
  const bloco = (geo2, mat, y) => { const o = new THREE.Mesh(geo2, mat); o.position.y = y; o.castShadow = o.receiveShadow = true; busto.add(o); };
  bloco(new THREE.BoxGeometry(2.4, .3, 2.4), granito, .15); bloco(new THREE.BoxGeometry(1.5, 1.8, 1.5), granito, 1.2); bloco(new THREE.BoxGeometry(1.8, .25, 1.8), granito, 2.2);
  bloco(new THREE.CylinderGeometry(.42, .55, .7, 10), bronze, 2.65); bloco(new THREE.SphereGeometry(.3, 10, 8), bronze, 3.25);
  busto.position.set(BUSTO.x, altura(BUSTO.x, BUSTO.z), BUSTO.z); busto.rotation.y = Math.atan2(CENTRO.x - BUSTO.x, CENTRO.z - BUSTO.z); cena.add(busto);
  obstaculos.push({ x: BUSTO.x, z: BUSTO.z, r: 1.6 });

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
  return { chao, altura, obstaculos, copas: esferas, bloqueio: (x, z) => canteiro(x, z) || CANTEIROS.some(c => noQuadrado(c, x, z, .4)), bancos: sentaveis }; // bloqueio(x, z): dentro de um canteiro (o boneco não entra)
}
