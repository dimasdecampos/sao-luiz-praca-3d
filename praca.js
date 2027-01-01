// A Praça Dr. Oswaldo Cruz de perto: piso, calçadas com meio-fio, ruas de bloquete, faixas de pedestre, canteiros,
// árvores, bancos, postes e o busto. Feito a partir do Street View (jul. 2025 e ago. 2026) e da foto de satélite;
// caminhos, faixas e busto vêm do OpenStreetMap. Tudo é desenhado no navegador (sem imagens para baixar) e as peças
// repetidas são instanciadas: cada tipo de coisa é um desenho só por quadro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { telhado } from './casario.js';
import { materialDeTelha } from './telhados.js';
import { fundir } from './leve.js';
import { brilho, iluminar, rebater } from './noite.js';
import { recebeGente } from './sombras.js';
import { melhoria, aoMudar } from './melhorias.js';
import { assentar, planta } from './tempo.js';
import { bosque } from './arvores.js';
import { jerivas } from './jerivas.js';
import { porBancos } from './bancos.js';
import { porLuminarias } from './luminarias.js';
import { porFlores, porMoitas } from './flores.js';
import { monumento, LADO } from './monumento.js';
import { BRISA, vento } from './vento.js';
import { ruido } from './nuvens.js';
import { PLANTA as MEDIDA } from './praca-planta.js';
import { encolher, noQuadro, sinais, doQuadro } from './sinais.js';
import { arredondar, ateCurva, ateCalcada, comCurvas, pintarCurvas, pintarCalcadas } from './curvas.js';
import { fator } from './rebaixos.js'; // canteiros, árvores, bancos, postes, lixeiras e piso do miolo da praça: mudar em planta/planta.py

// recorte detalhado (metros): a praça, os quarteirões em volta e a frente da Matriz
const X0 = -78, X1 = 92, Z0 = -72, Z1 = 72, BORDA = 12; // na borda o desenho some aos poucos no chão da cidade
export const CENTRO = { x: 1.5, z: 5 }; // meio do coreto (caminhos em anel)
// A praça é simétrica em volta do coreto oitavado: 8 alamedas retas de 45 em 45 graus e dois anéis. O OpenStreetMap tem as
// 8 alamedas um pouco tortas; o ângulo que melhor encaixa nelas é 23° (x para z), e é a alameda que aponta para a Matriz.
export const EIXO = 23 * Math.PI / 180, ANEL = 17.2;
const VERMELHO = '#b07465', CALCAMENTO = '#c2b9a5'; // o bloquete da praça e a calçada em volta
const CALCADA = 2.1, DEGRAU = .15; // largura e altura das calçadas
const ESQUINA = [[-8, 5], [-1, 5], [-1, 11], [-8, 11]].map(p => doQuadro(...p)); // em frente à Loja Salles as duas ruas não se cobriam, e sobrava um triângulo de calçada no meio
// a boca do calçadão (calcadao.js), do canto do Encanto Bar à frente da Smidi: dali para dentro é tudo no nível da calçada, sem rua; a guia amarela fica só na beira da praça
const macio = p => p.flatMap((b, i) => { const c = p[i + 1]; if (!c) return [b]; const a = p[i - 1] || b, d = p[i + 2] || c; return [0, .2, .4, .6, .8].map(t => [0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }); // passa por todos os pontos, sem quina
const daQuadra = (s, t) => [-39 - .4594 * s + .8882 * t, 17 + .8882 * s + .4594 * t], GUIA_DA_BOCA = macio([[1.75, 56.4], [1.45, 58.6], [1.05, 60.4], [.5, 61.9], [-.6, 63], [-2.2, 63.45]]).map(p => daQuadra(...p)), BOCA = [...GUIA_DA_BOCA, daQuadra(-2.2, 66), daQuadra(20, 67), daQuadra(20, 56)];
const AO_LADO = [[45, 43.8], [86.3, 63.7], [89.6, 56.9], [48.3, 37.1]]; // a calçada da R. Cônego Costa Bueno vai até a parede da Matriz
export const DO_OUTRO_LADO = [[58, 18.6], [90, 31.7], [92.2, 28], [84.4, 24.9], [71.8, 16.5], [66.6, 9.2], [62.5, 11]]; // e do lado da pracinha também (drone de 2024): era um triângulo de terreno verde
const ATE_O_SOBRADO = [[2, 3], [20, 3], [20, 7], [2, 7]].map(p => daQuadra(...p)); // no começo da R. Barão, até a parede do sobrado vermelho

// árvores fora do miolo da praça (x, z, raio da copa, tipo): f folhagem, i ipê-rosa, p jerivá (o último número é a altura do tronco)
const ARVORES = [
  // Praça José Maria Domingos, à esquerda da Matriz (Street View jul. 2025): três jerivás altos juntos atrás do busto, árvores finas e o ipê junto da igreja
  // (lugares pelo cruzamento de dois pontos do Street View; o quarto fica na faixa mais alta, junto da rua)
  [46, 4.1, 0, 'p', 1, 9.4], [48.3, 5.5, 0, 'p', 1, 10], [46.4, 8.8, 0, 'p', 1, 10.8], [58.8, 10.4, 0, 'p', 1, 9.8], [54.2, 11.1, 2.2, 'i', 1, 4.4],
  // em volta da casa da Polícia Militar
  [89, 15.5, 6, 'f', 1], [80, -1, 0, 'p', 1, 4.3], [82.3, -2.2, 0, 'p', 1, 3.8],
  [16.8, 45.6, 0, 'p', 1, 5.6], // na calçada da Smidi Magazine
];
// as árvores finas e as moitas da pracinha (t, w, raio, tipo, altura; Street View jul. 2025). Entram por último, para não mexer com as outras
const MOITA = 2.5; // mais baixa que isto não é árvore, é moita: a copa desce até a grama
const DA_PRACINHA = () => [[48, -14.9, 1.7, 's', 5.6], [52.95, -16, 1.8, 's', 5.8], [55.5, -14.6, 1.1, 'f', 3.4], [45.6, -15.9, 1.25, 'f', 2.45], [45.5, -13.6, 1.05, 'f', 2.3], [58.2, -16.1, .75, 'f', 2.2], [53.1, -10.9, .75, 'f', 2.2]].map(([t, w, R, tipo, H]) => [...naPracinha(t, w), R, tipo, 1, H]);
// a pracinha à esquerda da Matriz (entre as ruas), com dois canteiros elevados de concreto
export const PRACINHA = [[34, -4.5], [60, 6.6], [62.5, 11], [59.5, 17], [46, 11.5], [36, 8]];
// o largo da Matriz, entre a rua e a escadaria: paralelepípedo cinza com peças brancas em fileiras (Street View)
export const LARGO = [[30.5, 6], [47, 10], [36, 34.5], [26.5, 33]];
// canteiros da pracinha, medidos no Street View de julho de 2025 (dois pontos cruzados; o de baixo também no vídeo de drone de Marcel Jurado):
// dois blocos de concreto paralelos à fachada da igreja, cada um com três degraus de grama; no meio, o recanto dos bancos, de piso nivelado,
// com um degrau para a calçada e um muro no fundo.
// Medidas da folha: t para a Matriz (ladeira acima), w ao longo da fachada
const naPracinha = (t, w) => [t * .907 - w * .421, t * .421 + w * .907], daPracinha = (x, z) => [x * .907 + z * .421, z * .907 - x * .421];
const FAIXAS_DE_GRAMA = [[42.6, 44.5, -.47], [44.5, 46.55, -.13], [46.55, 48.5, .25], [52.2, 54.4, .42], [54.4, 56.8, .8], [56.8, 59, 1.18]].map(([t0, t1, h], i) => ({ t0, t1, h, w0: i === 2 || i === 5 ? -16.3 : -17, w1: i < 3 ? -10.7 : -10 })); // h: altura da mureta, a partir do piso do recanto
const CANTEIROS = [0, 3].map(i => { const a = FAIXAS_DE_GRAMA[i], b = FAIXAS_DE_GRAMA[i + 2]; return [[a.t0, -17], [b.t1 - 1, -17], [b.t1, -16.3], [b.t1, a.w1], [a.t0, a.w1]].map(p => naPracinha(...p)); });
const RECANTO = { t0: 48.5, t1: 52.2, w0: -17, w1: -10.4 }, BUSTO_BRANCO = (([x, z]) => ({ x, z }))(naPracinha(43.45, -12.9));
const MURO_DO_RECANTO = [[48.2, -10.55], [52.5, -10.55], [52.5, -10.25], [48.2, -10.25]].map(p => naPracinha(...p));
const noRecanto = (x, z) => { const [t, w] = daPracinha(x, z); return t > RECANTO.t0 && t < RECANTO.t1 && w > RECANTO.w0 && w < RECANTO.w1; };
const noDegrau = (x, z) => { const [t] = daPracinha(x, z); return FAIXAS_DE_GRAMA.find((q, i) => t <= q.t1 + .01 && (i !== 3 || t > 50)) || FAIXAS_DE_GRAMA[5]; }; // a faixa em que o ponto está
const nosCanteiros = (x, z, folga = 0) => CANTEIROS.some(p => dentro(p, x, z) || (folga && aPoligono(p, x, z) < folga));
// a beirada da praça voltada para a Matriz: a pipoqueira se orienta por ela (bichos.js)
export const FRENTE_IGREJA = { a: [15.7, 29.6], c: [30.2, -.7], dentro: [-.9, -.43] }; // a: ponta sul, c: ponta norte, dentro: para o miolo da praça
// a planta, com o tamanho certo entre a fileira da Casa da Cultura e a do Santander (sinais.js)
const PLANTA = (() => {
  const p = l => l.map(([x, z, ...r]) => [...encolher(x, z).map(v => +v.toFixed(3)), ...r]), virar = l => l.map(([x, z, g]) => { const [a, b] = encolher(x, z), [c, e] = encolher(x + Math.cos(g) * .2, z - Math.sin(g) * .2); return [a, b, Math.atan2(b - e, c - a)]; }), M = MEDIDA;
  return { ...M, calcada: p(M.calcada), guia: p(M.guia), piso: p(M.piso), amarelo: p(M.amarelo), cinza: p(M.cinza), canteiros: M.canteiros.map(p), busto: encolher(...M.busto), arvores: p(M.arvores), bancos: virar(M.bancos), postes: virar(M.postes), altos: virar(M.altos), lixeiras: p(M.lixeiras) };
})();
const BUSTO = { x: PLANTA.busto[0], z: PLANTA.busto[1] }; // Dr. Oswaldo Cruz, no meio da entrada da Prefeitura (monumento.js)
// faixas de pedestre (OpenStreetMap)
const FAIXAS = [[61.1, 3.9]]; // a da subida; as outras, com as vagas e as setas, em sinais.js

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

// telha de detalhe (repetida no chão): R = juntas do bloquete, G = grama miúda, B = manchas (lidas em outras escalas, para o chão não se repetir). 1,6 m por repetição
function detalhe() {
  const T = 256, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const img = g.createImageData(T, T), px = img.data;
  const sujo = ruido();
  const bloco = Array.from({ length: 16 * 9 }, () => .8 + r() * .2);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const linha = y >> 4, xx = (x + (linha % 2) * 16) % T, junta = (y % 16) < 2 || (xx % 32) < 2;
    const k = (y * T + x) * 4, b = bloco[linha * 9 + (xx >> 5)] - r() * .06;
    px[k] = 255 * (junta ? .5 : b);
    px[k + 1] = 255 * (.7 + r() * .3 - (r() < .08 ? .25 : 0)); // grama
    px[k + 2] = 255 * sujo[y * T + x]; px[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

// folhas miúdas recortadas (em tons de cinza: a cor de cada copa vem da instância)
function ramagem() {
  const T = 256, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
  let s = 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgb(205,205,205)'; g.fillRect(0, 0, T, T);
  for (let i = 0; i < 900; i++) {
    const v = 188 + Math.floor(r() * 60); g.fillStyle = `rgb(${v},${v},${v})`;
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
  const t = new THREE.Mesh(telhado(L + 1, P + 1.2, 2.1), materialDeTelha('palha')); t.position.y = H; t.castShadow = true; g.add(t);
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

// Onde o chão é liso, um quadrado inteiro da grade (de 32 até 2 casas de lado) vira um leque a partir do meio. Na beira ficam só os pontos que algum vizinho também usa:
// os dois lados têm sempre os mesmos, e por isso não abre fresta. Só vale se nenhum ponto que sai dali estava a mais de 1,5 mm do leque, nem recebia a luz de outro jeito.
// Perto das guias fica tudo como era
function alisar(geo, idx, nx, nz, emCima) {
  const y = geo.attributes.position.array, nor = geo.attributes.normal.array, cor = geo.attributes.color.array, L = nx + 1, total = L * (nz + 1), feito = new Uint8Array(nx * nz), usado = new Uint8Array(y.length / 3), quadrados = [], novo = [], N = (i, j) => j * L + i;
  // junto da guia nada muda: ali o piso e a costa dela disputam quem fica na frente, e outros triângulos dariam outro resultado
  const GUIA = 1, naGuia = new Uint8Array(total); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const n = N(i, j); if ((i < nx && emCima[n] !== emCima[n + 1]) || (j < nz && emCima[n] !== emCima[n + L]) || (i < nx && j < nz && emCima[n + 1] !== emCima[n + L])) for (let b = Math.max(0, j - GUIA); b <= Math.min(nz, j + 1 + GUIA); b++) naGuia.fill(1, N(Math.max(0, i - GUIA), b), N(Math.min(nx, i + 1 + GUIA), b) + 1); }
  const cabe = (i0, j0, B) => {
    const H = B / 2, meio = N(i0 + H, j0 + H), alto = emCima[meio]; let ve = false;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const n = N(i0 + i, j0 + j); if (naGuia[n] || emCima[n] !== alto) return false; ve ||= cor[n * 4 + 3] > 0; }
    if (!ve) return true; // já sumiu: nem é desenhado
    for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) {
      const di = i - H, dj = j - H, m = Math.max(Math.abs(di), Math.abs(dj)); if (!m) continue;
      const deitado = Math.abs(di) >= Math.abs(dj), lado = (deitado ? di : dj) > 0 ? B : 0, f = ((deitado ? dj : di) * H / m + H) / B, k = m / H, n = N(i0 + i, j0 + j); // na direção do ponto: entre que dois cantos do quadrado, e a que altura do caminho
      const a = deitado ? N(i0 + lado, j0) : N(i0, j0 + lado), b = deitado ? N(i0 + lado, j0 + B) : N(i0 + B, j0 + lado), erro = (l, q, de = 3) => Math.abs(l[meio * de + q] * (1 - k) + (l[a * de + q] * (1 - f) + l[b * de + q] * f) * k - l[n * de + q]);
      if (erro(y, 1) > .0015 || erro(nor, 0) > .012 || erro(nor, 2) > .012 || erro(cor, 3, 4) > .008) return false;
    }
    return true;
  };
  for (const B of [32, 16, 8, 4, 2]) for (let j0 = 0; j0 + B <= nz; j0 += B) for (let i0 = 0; i0 + B <= nx; i0 += B) {
    if (feito[j0 * nx + i0] || !cabe(i0, j0, B)) continue;
    quadrados.push([i0, j0, B]); for (const n of [N(i0, j0), N(i0 + B, j0), N(i0, j0 + B), N(i0 + B, j0 + B)]) usado[n] = 1;
    for (let j = 0; j < B; j++) feito.fill(1, (j0 + j) * nx + i0, (j0 + j) * nx + i0 + B);
  }
  const por = (a, b, c) => { if (cor[a * 4 + 3] || cor[b * 4 + 3] || cor[c * 4 + 3]) novo.push(a, b, c); }; // o que já sumiu na beira do recorte não é desenhado
  // o que não entrou em nenhum quadrado: os triângulos de antes (os cortados na guia têm pontos fora da grade)
  for (let t = 0; t < idx.length; t += 3) {
    let i = nx, j = nz, solto = false; for (let k = 0; k < 3; k++) { const n = idx[t + k]; if (n >= total) solto = true; else { i = Math.min(i, n % L); j = Math.min(j, Math.floor(n / L)); } }
    if (solto || !feito[j * nx + i]) { por(idx[t], idx[t + 1], idx[t + 2]); for (let k = 0; k < 3; k++) usado[idx[t + k]] = 1; }
  }
  for (const [i0, j0, B] of quadrados) {
    const meio = N(i0 + B / 2, j0 + B / 2), volta = [], ver = n => { if (usado[n]) volta.push(n); };
    for (let k = 0; k < B; k++) ver(N(i0, j0 + k)); for (let k = 0; k < B; k++) ver(N(i0 + k, j0 + B)); for (let k = B; k > 0; k--) ver(N(i0 + B, j0 + k)); for (let k = B; k > 0; k--) ver(N(i0 + k, j0));
    volta.forEach((a, k) => por(meio, a, volta[(k + 1) % volta.length]));
  }
  return novo;
}

// o material do chão visto de perto: a pintura (mapa, de larg x fundo metros) com as juntas dos bloquetes, as manchas e o limo por cima. Usado também na ladeira do Rosário (ladeira.js)
let det = null;
export function pisoDePerto(mapa, larg, fundo) {
  det ||= detalhe();
  const material = new THREE.MeshLambertMaterial({ map: mapa, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  material.onBeforeCompile = sh => {
    iluminar(sh, false); recebeGente(sh);
    sh.uniforms.pisoRico = melhoria.piso; sh.uniforms.detalhe = { value: det }; sh.uniforms.repete = { value: new THREE.Vector2(larg / 1.6, fundo / 1.6) };
    sh.fragmentShader = 'uniform sampler2D detalhe;\nuniform vec2 repete;\nuniform float pisoRico;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec4 juntas = texture2D(detalhe, vMapUv * repete);
      float verde = smoothstep(.03, .12, (diffuseColor.g - diffuseColor.r) / max(diffuseColor.g, .001)); // proporção: vale também na sombra
      if (pisoRico < .5) diffuseColor.rgb *= mix(juntas.r, juntas.g, verde) * 1.13; else {
      // manchas largas, em dois tamanhos que nunca coincidem; e cada bloquete com o seu tom, que some ao longe para não cintilar
      float larga = texture2D(detalhe, vMundo.xz * .041).b, media = texture2D(detalhe, vec2(vMundo.z, -vMundo.x) * .163).b, sujeira = larga * .6 + media * .4 - .5;
      vec2 grade = vMapUv * repete * vec2(8., -16.), passa = fwidth(grade); float fila = floor(grade.y), perto = 1. - smoothstep(.2, .8, max(passa.x, passa.y));
      float sorte = fract(sin(dot(vec2(floor(grade.x + mod(fila, 2.) * .5), fila), vec2(12.9898, 78.233))) * 43758.5453);
      vec3 pedra = vec3(1. + (sorte - .5) * .2 * perto - step(.965, sorte) * .16 * perto - sujeira * .5);
      pedra *= mix(vec3(1.), vec3(.9, .87, .78), smoothstep(.54, .72, media)); // encardido
      float limo = smoothstep(.5, .66, larga) * (1. - smoothstep(.5, .66, juntas.r)) * perto;
      diffuseColor.rgb *= mix(juntas.r * pedra, vec3(juntas.g * (1. - sujeira * .7)), verde) * 1.13;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .09, .035), limo * .55 * (1. - verde));
      }`);
  };
  return material;
}

// cena, sup(x, z): altura da malha do terreno; d: data/vista.json
export function praca(cena, sup, d, { sol, rumoSol, celular, aniso, cede = () => 0 }) {
  const parque = PLANTA.calcada; // a praça inteira, até a guia
  const ruas = d.ruas.filter(r => r.w > 2 && r.p.some(([x, z]) => x > X0 - 30 && x < X1 + 30 && z > Z0 - 30 && z < Z1 + 30)).map(r => ({ ...r, p: arredondar(r.p) })); // as dobras do mapa viram curvas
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
  const beiraRua = (x, z) => ateCalcada(x, z) < 0 ? 1 : dentro(ESQUINA, x, z) || ateCurva(x, z) < 0 ? -1 : dentro(BOCA, x, z) ? 1 : (grade.get(chave(Math.floor(x / CEL), Math.floor(z / CEL))) || []).reduce((m, t) => Math.min(m, aLinha(t.p, x, z)[0] - t.w / 2), Infinity);
  // a praça tem a forma da planta: por dentro nada é rua, e uma faixa em volta dela é sempre rua, até a rua do mapa: 4,5 m, ou 3 m no lado norte, onde a
  // calçada das casas é mais perto
  const emVolta = (x, z) => { // na esquina da Prefeitura, 7,5 m: a rua do mapa passa mais longe
    const u = (x - CENTRO.x) * Math.cos(EIXO) + (z - CENTRO.z) * Math.sin(EIXO), v = (z - CENTRO.z) * Math.cos(EIXO) - (x - CENTRO.x) * Math.sin(EIXO); return v < -20 ? 3 : u < -22 && v > 8 && v < 29 ? 7.5 : 4.5; };
  const naRua = (x, z, folga = 0) => !dentro(parque, x, z) && (beiraRua(x, z) < -folga || (Math.hypot(x - CENTRO.x, z - CENTRO.z) < 45 && aPoligono(parque, x, z) < emVolta(x, z) - folga));
  // metros até a rua (menor que zero: nela), certo dos dois lados da beira: é daqui que filme/guias.py tira as guias
  const ateRua = (x, z) => {
    const ate = p => aPoligono(p, x, z) * (dentro(p, x, z) ? -1 : 1), q = ate(parque), linhas = (grade.get(chave(Math.floor(x / CEL), Math.floor(z / CEL))) || []).reduce((m, t) => Math.min(m, aLinha(t.p, x, z)[0] - t.w / 2), Infinity);
    return Math.max(Math.min(comCurvas(linhas, x, z), ate(ESQUINA), Math.hypot(x - CENTRO.x, z - CENTRO.z) < 45 ? q - emVolta(x, z) : Infinity), -ate(BOCA), -q);
  };
  const ATE_PARQUE = Math.max(...parque.map(([x, z]) => Math.hypot(x - CENTRO.x, z - CENTRO.z))); // a ponta mais longe da praça
  // altura a mais do piso: praça e calçadas sobem um degrau; some na borda do recorte
  const sumir = (x, z) => Math.min(1, Math.max(0, Math.min(x - X0, X1 - x, z - Z0, Z1 - z) / BORDA)) * Math.min(1, 4 * (1 - cede(x, z))); // cede: onde o chão é de outra rua (barao.js); este só some depois que o outro já cobriu tudo, senão o terreno aparece na emenda
  const degrauCheio = (x, z) => {
    if (x < X0 || x > X1 || z < Z0 || z > Z1) return 0;
    if (dentro(parque, x, z)) return DEGRAU * sumir(x, z);
    const b = beiraRua(x, z); if (b < 0) return 0; // na rua
    const c = Math.hypot(x - CENTRO.x, z - CENTRO.z), a = c > ATE_PARQUE + 7 ? Infinity : aPoligono(parque, x, z); if (c < 45 && a < emVolta(x, z)) return 0;
    return a < 7 || b < CALCADA + .6 || dentro(PRACINHA, x, z) || dentro(LARGO, x, z) || dentro(AO_LADO, x, z) || dentro(DO_OUTRO_LADO, x, z) || dentro(ATE_O_SOBRADO, x, z) ? DEGRAU * sumir(x, z) : 0;
  };
  const degrau = (x, z) => { const h = degrauCheio(x, z); return h && h * fator(x, z); }; // nas guias rebaixadas a calçada desce até a rua
  const alturaDoPiso = (x, z) => sup(x, z) + degrau(x, z);
  // o recanto dos bancos: quase nivelado (a rua desce para o lado da escadaria), rente à calçada na ponta de cima e um degrau acima dela na de baixo
  const nivel = alturaDoPiso(...naPracinha(RECANTO.t1, RECANTO.w0)) + .015, pisoDoRecanto = (x, z) => nivel - .04 * (daPracinha(x, z)[1] - RECANTO.w0);
  const altura = (x, z) => (noRecanto(x, z) ? pisoDoRecanto(x, z) : alturaDoPiso(x, z));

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
  for (const p of [AO_LADO, DO_OUTRO_LADO, ATE_O_SOBRADO]) { traco(g, p, true); g.fillStyle = '#b8b2a6'; g.fill(); }
  for (const r of ruas) linha(g, r.p, r.w + CALCADA * 2, '#b8b2a6');
  traco(g, parque, true); g.lineWidth = 14; g.strokeStyle = CALCAMENTO; g.stroke(); // a calçada da praça vai até a guia da rua
  for (const r of ruas) linha(g, r.p, r.w + .5, '#77736d');
  for (const r of ruas) linha(g, r.p, r.w - .3, '#8f8b84');
  traco(g, ESQUINA, true); g.fillStyle = '#8f8b84'; g.fill(); pintarCurvas(g); pintarCalcadas(g);
  traco(g, BOCA, true); g.fillStyle = '#9c968c'; g.fill();
  g.lineJoin = 'round'; g.strokeStyle = '#8f8b84'; traco(g, parque, true); g.lineWidth = 6; g.stroke();
  for (const [larg, ...area] of [[9, -60, -20, 120, 80], [15, -60, 8, 38, 21]]) { g.save(); g.translate(CENTRO.x, CENTRO.z); g.rotate(EIXO); g.beginPath(); g.rect(...area); g.clip(); metros(g); traco(g, parque, true); g.lineWidth = larg; g.stroke(); g.restore(); }
  // faixas de pedestre: listras ao longo da rua, de um meio-fio ao outro
  for (const [x, z] of FAIXAS) {
    let melhor = null;
    for (const r of ruas) { const [dist, ux, uz] = aLinha(r.p, x, z); if (!melhor || dist < melhor[0]) melhor = [dist, ux, uz, r.w]; }
    const [, ux, uz, w] = melhor;
    g.save(); g.translate(x, z); g.rotate(Math.atan2(uz, ux)); g.fillStyle = '#f1efe8';
    for (let k = -w / 2 + .35; k < w / 2 - .3; k += .9) g.fillRect(-1.5, k, 3, .45);
    g.restore();
  }
  sinais(g); // o resto da pintura da rua
  // a praça: calçada bege com a guia amarela para cegos em toda a volta; dentro, piso vermelho com a faixa curva amarela e a cinza
  for (const [p, cor] of [[parque, CALCAMENTO], [PLANTA.piso, VERMELHO]]) { traco(g, p, true); g.fillStyle = cor; g.fill(); }
  g.save(); traco(g, PLANTA.piso, true); g.clip();
  for (const [p, cor] of [[PLANTA.amarelo, '#cdb06a'], [PLANTA.cinza, '#aaa59b']]) { traco(g, p, true); g.fillStyle = cor; g.fill(); }
  g.restore();
  // por onde mais se passa, o piso é mais gasto e claro: as quatro entradas e a volta do coreto
  g.save(); traco(g, PLANTA.piso, true); g.clip(); g.lineCap = 'round'; g.strokeStyle = 'rgba(232,218,200,.045)';
  for (let k = 6; k > 0; k--) {
    g.lineWidth = .55 * k; g.beginPath(); g.arc(CENTRO.x, CENTRO.z, 9.6, 0, 7); g.stroke();
    for (let q = 0; q < 4; q++) { const a = EIXO + q * Math.PI / 2, c = Math.cos(a), s2 = Math.sin(a); g.beginPath(); g.moveTo(CENTRO.x + c * 9, CENTRO.z + s2 * 9); g.quadraticCurveTo(CENTRO.x + c * 19 - s2 * 1.2, CENTRO.z + s2 * 19 + c * 1.2, CENTRO.x + c * 36, CENTRO.z + s2 * 36); g.stroke(); }
  }
  g.restore();
  // pingos de óleo e remendos escuros nas ruas, sobretudo onde se estaciona
  { let o = 57; const r = () => (o = (o * 16807) % 2147483647) / 2147483647;
    for (const rua of ruas) if (rua.w > 4) for (let i = 1; i < rua.p.length; i++) { const [ax, az] = rua.p[i - 1], [bx, bz] = rua.p[i], l = Math.hypot(bx - ax, bz - az);
      for (let k = 0; k < l / 2.6; k++) { const t = r(), lado = (r() < .5 ? -1 : 1) * rua.w * (.2 + r() * .2), x = ax + (bx - ax) * t - (bz - az) / l * lado, z = az + (bz - az) * t + (bx - ax) / l * lado; if (aPoligono(parque, x, z) < 1) continue; g.fillStyle = `rgba(48,44,40,${(.07 + r() * .13).toFixed(3)})`; g.beginPath(); g.ellipse(x, z, .12 + r() * .4, .1 + r() * .25, r() * 3, 0, 7); g.fill(); } } }
  traco(g, PLANTA.guia, true); g.lineWidth = .4; g.strokeStyle = '#d3a83f'; g.stroke();
  const contornos = PLANTA.canteiros;
  const cant = document.createElement('canvas'); cant.width = tela.width; cant.height = tela.height;
  const k = cant.getContext('2d'); metros(k);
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
  for (let i = 0; i < 160; i++) {
    const x = -32 + r() * 66, z = -30 + r() * 64, cor = ['#e86a9a', '#f3c93f', '#f6f1e6', '#c5427b', '#e9542f', '#9b6ee0', '#ff7a3d', '#ffd23f'][Math.floor(r() * 8)];
    for (let j = 0; j < 14; j++) { k.fillStyle = j % 3 ? cor : '#3f6b2a'; k.beginPath(); k.arc(x + (r() - .5) * .9, z + (r() - .5) * .9, .05 + r() * .07, 0, 7); k.fill(); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cant, 0, 0);
  metros(g);
  const mascara = k.getImageData(0, 0, cant.width, cant.height).data;
  const canteiro = (x, z) => { const i = Math.round((z - Z0) * e) * cant.width + Math.round((x - X0) * e); return i >= 0 && i * 4 < mascara.length && mascara[i * 4 + 3] > 128; };

  const mapa = new THREE.CanvasTexture(tela);mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = aniso;
  const material = pisoDePerto(mapa, X1 - X0, Z1 - Z0);
  const ACIMA = .02; // nas dobras do terreno a malha dele passava uns milímetros por cima desta (uma faixa clara atravessada na rua, vista do alto)
  // a malha do chão: fina, para o degrau da calçada ficar no lugar
  const passo = celular ? .8 : .55, nx = Math.round((X1 - X0) / passo), nz = Math.round((Z1 - Z0) / passo), pos = [], uv = [], cor = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * j / nz;
    pos.push(x, alturaDoPiso(x, z) + ACIMA, z); uv.push(i / nx, 1 - j / nz); cor.push(1, 1, 1, sumir(x, z));
  }
  // onde a calçada acaba, o triângulo é cortado bem na linha da guia, com um degrau em pé (antes ele virava uma rampa em dentes de serra, que comia a guia)
  const cortes = new Map(), alto = n => degrau(pos[n * 3], pos[n * 3 + 2]) > .02, total = pos.length / 3, emCima = new Uint8Array(total); for (let n = 0; n < total; n++) emCima[n] = alto(n) ? 1 : 0;
  const ponto = (x, y, z) => { pos.push(x, y + ACIMA, z); uv.push((x - X0) / (X1 - X0), 1 - (z - Z0) / (Z1 - Z0)); cor.push(1, 1, 1, sumir(x, z)); return pos.length / 3 - 1; };
  const corte = (a, b) => { // a: o vértice na calçada; b: o de fora. Devolve [em cima, embaixo] e outra vez os dois, para o degrau em pé (a luz nele é outra)
    const k = a * total + b; let v = cortes.get(k); if (v) return v;
    let p = 0, q = 1; const em = t => [pos[a * 3] + (pos[b * 3] - pos[a * 3]) * t, pos[a * 3 + 2] + (pos[b * 3 + 2] - pos[a * 3 + 2]) * t];
    for (let n = 0; n < 7; n++) { const m = (p + q) / 2; if (degrau(...em(m)) > .02) p = m; else q = m; }
    const [x, z] = em((p + q) / 2), y = sup(x, z), h = degrau(...em(p)); v = [ponto(x, y + h, z), ponto(x, y, z), ponto(x, y + h, z), ponto(x, y, z)]; cortes.set(k, v); return v;
  };
  const triangulo = (a, b, c) => {
    const n = emCima[a] + emCima[b] + emCima[c]; if (!n || n === 3) { idx.push(a, b, c); return; }
    const so = n === 1; while (emCima[a] !== (so ? 1 : 0)) [a, b, c] = [b, c, a]; // a: o que está sozinho do seu lado
    const [p, q] = so ? [corte(a, b), corte(a, c)] : [corte(b, a), corte(c, a)], meu = so ? 0 : 1, deles = 1 - meu;
    idx.push(a, p[meu], q[meu], p[deles], b, c, p[deles], c, q[deles]);
    if (so) idx.push(p[2], p[3], q[3], p[2], q[3], q[2]); else idx.push(q[2], q[3], p[3], q[2], p[3], p[2]); // o degrau em pé
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; triangulo(a, c, b); triangulo(b, c, c + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cor, 4)); geo.setIndex(idx); geo.computeVertexNormals();
  geo.setIndex(alisar(geo, idx, nx, nz, emCima)); // as contas de luz são as da malha inteira; só depois ela é aliviada
  material.depthWrite = false; // as folhas das outras ruas são desenhadas por cima, na emenda
  const chao = new THREE.Mesh(geo, material); chao.receiveShadow = true; chao.renderOrder = 1; cena.add(chao);

  const FRENTE = { polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }; // o piso é puxado para a frente (-4): as guias, mais ainda, senão ele as cobre (as das ruas: guias.js)
  // canteiros da pracinha: cada faixa é uma caixa de concreto com a grama plana dentro, um degrau acima da outra
  const topo = (x, z) => pisoDoRecanto(x, z) + noDegrau(x, z).h;
  const daPracinha_ = new THREE.Group(); // as faixas todas num desenho só
  for (const [i, f] of FAIXAS_DE_GRAMA.entries()) {
    const quina = i % 3 === 2, contorno = d => { const a = f.t0 + d, b = f.t1 - d, p = f.w0 + d, q = f.w1 - d; return (quina ? [[a, -17 + d], [b - 1, -17 + d], [b, p], [b, q], [a, q]] : [[a, p], [b, p], [b, q], [a, q]]).map(c => naPracinha(...c)); };
    const chapa = (p, fundo, h, cor) => {
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: fundo, bevelEnabled: false }).rotateX(-Math.PI / 2), q = geo.attributes.position;
      for (let k = 0; k < q.count; k++) q.setY(k, pisoDoRecanto(q.getX(k), q.getZ(k)) + f.h + h - fundo + q.getY(k));
      geo.computeVertexNormals(); const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor })); o.castShadow = o.receiveShadow = true; daPracinha_.add(o);
    };
    chapa(contorno(0), 2.2, .06, '#a8a398'); chapa(contorno(.13), .3, .08, '#6d8a45');
  }
  cena.add(fundir(daPracinha_));
  { // o piso do recanto (com o mesmo bloquete pintado), a beira branca do degrau e o muro do fundo, com o guarda-corpo
    const { t0, t1, w0, w1 } = RECANTO, concreto = new THREE.MeshLambertMaterial({ color: '#a8a398' }), grupo = new THREE.Group();
    const prisma = (cantos, alto, fundo, mat) => { // alto: acima do piso do recanto
      const p = cantos.map(c => naPracinha(...c)), geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: fundo, bevelEnabled: false }).rotateX(-Math.PI / 2), q = geo.attributes.position, u = geo.attributes.uv;
      for (let k = 0; k < q.count; k++) { const x = q.getX(k), z = q.getZ(k); q.setY(k, pisoDoRecanto(x, z) + alto - fundo + q.getY(k)); u.setXY(k, (x - X0) / (X1 - X0), 1 - (z - Z0) / (Z1 - Z0)); }
      geo.computeVertexNormals(); const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; grupo.add(o); return o;
    };
    const piso = prisma([[t0, w0], [t1, w0], [t1, w1], [t0, w1]], 0, 1.4, chao.material); piso.castShadow = false; piso.renderOrder = 1; // o material do chão usa a cor dos vértices para sumir na borda: aqui é tudo inteiro
    piso.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(piso.geometry.attributes.position.count * 4).fill(1), 4));
    prisma([[t0, w0 - .02], [t1 - .9, w0 - .02], [t1 - .9, w0 + .2], [t0, w0 + .2]], .012, .4, new THREE.MeshLambertMaterial({ color: '#cfcabd' }));
    prisma([[48.2, -10.55], [52.5, -10.55], [52.5, -10.25], [48.2, -10.25]], 1.05, 2.4, concreto);
    const ferro = new THREE.MeshLambertMaterial({ color: '#8b8a84' }), y = pisoDoRecanto(...naPracinha(50, -10.4)) + 1.05;
    const vara = (w, h, d, t, alto) => { const [x, z] = naPracinha(t, -10.4), o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ferro); o.position.set(x, y + alto, z); o.rotation.y = -Math.atan2(.421, .907); o.castShadow = true; grupo.add(o); };
    for (const t of [48.35, 50.35, 52.35]) vara(.05, .9, .05, t, .45); for (const alto of [.45, .88]) vara(4.05, .05, .05, 50.35, alto);
    cena.add(fundir(grupo));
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

  // árvores; os bolos de folhas (folhas) são só dos arbustos
  let sa = 5; const sorte = () => (sa = (sa * 16807) % 2147483647) / 2147483647;
  const folhas = new THREE.IcosahedronGeometry(1, 1), p = folhas.attributes.position;
  for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i); const f = 1 + (Math.sin(v3.x * 7.1) * Math.cos(v3.y * 5.3 + v3.z * 3.7)) * .16; p.setXYZ(i, v3.x * f, v3.y * f * .8, v3.z * f); }
  folhas.setAttribute('normal', new THREE.BufferAttribute(p.array.slice(), 3)); folhas.normalizeNormals(); // luz arredondada: sem isso cada tufo parecia uma pedra lapidada
  const esferas = [], arvores = [], tufos = []; // arvores, tufos: onde vão as luzes de Natal (enfeites.js)
  // esferas: o volume de cada copa, para a câmera do passeio não entrar nela
  const altas = []; // os jerivás (jerivas.js)
  // as árvores de folhas recortadas (arvores.js); r: a redonda, novinha (na planta ela é p, de pequena; aqui p é jerivá)
  const mata = bosque(cena, { sol, rumoSol }), JEITO = { f: 'densa', s: 'rala', i: 'ipe', a: 'amarelo', b: 'branco', r: 'redonda' };
  const plantadas = [];
  for (const [x, z, R, tipo, , alturaCerta] of [...ARVORES, ...PLANTA.arvores.map(([x, z, R, h, t]) => [x, z, R, t === 'p' ? 'r' : t, 1, h]), ...DA_PRACINHA()]) {
    plantadas.push([x, z]);
    if (sumir(x, z) <= 0) continue;
    if (tipo === 'p') { obstaculos.push({ x, z, r: .5 }); altas.push({ x, y: nosCanteiros(x, z) ? topo(x, z) : altura(x, z), z, H: alturaCerta }); continue; } // jerivá
    const y = nosCanteiros(x, z) ? topo(x, z) - (alturaCerta < MOITA ? alturaCerta * .42 : 0) : altura(x, z), H = alturaCerta || Math.min(7.4, 3.6 + R * .7), { moitas, forquilha, grossura } = mata.plantar({ x, y, z, R, H, jeito: JEITO[tipo], semente: plantadas.length, chao: (px, pz) => (nosCanteiros(px, pz) ? topo(px, pz) + .08 : altura(px, pz)) });
    obstaculos.push({ x, z, r: grossura + .45 }); arvores.push({ x, y, z, alto: forquilha, grossura }); esferas.push({ x, y: y + (forquilha + H) / 2, z, r: R * .95 });
    for (const m of moitas) tufos.push({ x: m.x, y: m.y, z: m.z, r: m.r, alto: m.r * .7, arvore: arvores.length });
  }
  mata.pronto();
  jerivas(cena, altas, mata.luz);
  // folhas secas caídas debaixo das árvores (os ipês já têm as suas flores): mais juntas perto do tronco, algumas levadas para longe
  const secas = []; { let o = 91; const r = () => (o = (o * 16807) % 2147483647) / 2147483647;
    for (const { x, z, r: R } of esferas) { if (PLANTA.arvores.some(p => p[0] === x && p[1] === z && 'ia'.includes(p[4])) || ARVORES.some(p => p[0] === x && p[1] === z && p[3] === 'i')) continue;
      for (let k = 0; k < R * (celular ? 5 : 9); k++) { const a = r() * 6.283, d = .6 + R * 1.25 * r() ** .8, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (sumir(px, pz) < .9) continue;
        const t = .055 + r() * .05; secas.push([px, (nosCanteiros(px, pz) ? topo(px, pz) + .08 : altura(px, pz)) + .02, pz, r() * 6.283, [t, t, t], ['#8a6a3c', '#a07c42', '#6f5432', '#b0964e', '#7f7a3e'][Math.floor(r() * 5)]]); } } }
  const folhaSeca = new THREE.BufferGeometry(); folhaSeca.setAttribute('position', new THREE.Float32BufferAttribute([-1, .1, 0, -.35, .22, .42, .4, .2, .36, 1, .3, 0, .4, .2, -.36, -.35, .22, -.42, 0, 0, 0], 3)); folhaSeca.setIndex([6, 0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0]); folhaSeca.computeVertexNormals();
  instancias(folhaSeca, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), secas, false).name = 'folhas secas';

  const com = ([x, z, giro]) => [x, altura(x, z), z, giro], bancos = PLANTA.bancos.map(com), postes = PLANTA.postes.map(com);
  // a guia baixa de concreto e a cerquinha: hastes finas de ferro com dois arames
  const guia = [], hastes = [], arames = [], lixeiras = PLANTA.lixeiras.filter(l => l[2] === 'r').map(([x, z]) => com([x, z, 0])), telas = PLANTA.lixeiras.filter(l => l[2] === 't').map(([x, z]) => com([x, z, 0]));
  for (const c of contornos) {
    const n = c.length, N = c.map((_, i) => normal(c, i)), y = c.map(([x, z]) => altura(x, z));
    const em = (i, d, h) => [c[i][0] + N[i][0] * d, y[i] + h, c[i][1] + N[i][1] * d];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n;
      for (const [d0, h0, d1, h1] of [[-.02, 0, -.02, .15], [-.02, .15, .15, .15], [.15, .15, .15, -.1]]) guia.push(...em(i, d0, h0), ...em(i, d1, h1), ...em(j, d1, h1), ...em(i, d0, h0), ...em(j, d1, h1), ...em(j, d0, h0)); }
    const pe = []; aoLongo(c, 1.8, (x, z, nx2, nz2) => pe.push([x - nx2 * .3, z - nz2 * .3]));
    pe.forEach(([x, z], i) => { const [bx, bz] = pe[(i + 1) % pe.length], ya = altura(x, z), yb = altura(bx, bz); hastes.push([x, ya, z]); for (const h of [.45, .82]) arames.push(x, ya + h, z, bx, yb + h, bz); });
  }
  const geoGuia = new THREE.BufferGeometry(); geoGuia.setAttribute('position', new THREE.Float32BufferAttribute(guia, 3)); geoGuia.computeVertexNormals();
  const malhaGuia = new THREE.Mesh(geoGuia, new THREE.MeshLambertMaterial({ color: '#8f8d87', side: THREE.DoubleSide, ...FRENTE })); malhaGuia.castShadow = malhaGuia.receiveShadow = true; cena.add(malhaGuia);
  instancias(mergeGeometries([new THREE.CylinderGeometry(.018, .018, .92, 5).translate(0, .46, 0), new THREE.ConeGeometry(.035, .1, 5).translate(0, .96, 0)]), new THREE.MeshLambertMaterial({ color: '#26262a' }), hastes, false);
  const geoArame = new THREE.BufferGeometry(); geoArame.setAttribute('position', new THREE.Float32BufferAttribute(arames, 3)); cena.add(new THREE.LineSegments(geoArame, new THREE.LineBasicMaterial({ color: '#3a3a3e' })));
  // a pracinha: bancos encostados nas muretas, virados para a passagem, e o lampião no meio (Street View)
  for (const [t, w, vira] of [[52.15, -14.5, -1], [52.15, -11.9, -1], [59.05, -12.2, 1]]) { const [x, z] = naPracinha(t + vira * .35, w); bancos.push([x, altura(x, z), z, Math.atan2(vira * .907, vira * .421)]); }
  { const [x, z] = naPracinha(48.95, -16.55); postes.push([x, altura(x, z), z, .4]); }
  // lixeiras: as de ripas, nas pontas dos canteiros, e as pretas de tela, nos recantos
  instancias(mergeGeometries([...Array.from({ length: 10 }, (_, i) => new THREE.BoxGeometry(.11, .6, .03).translate(0, .72, .2).rotateY(i * Math.PI / 5))]), new THREE.MeshLambertMaterial({ color: '#8b3a2b' }), lixeiras);
  instancias(mergeGeometries([new THREE.CylinderGeometry(.03, .03, .5, 6).translate(0, .25, 0), new THREE.CylinderGeometry(.23, .23, .05, 10).translate(0, 1.04, 0), new THREE.CylinderGeometry(.18, .18, .5, 8).translate(0, .72, 0)]), new THREE.MeshLambertMaterial({ color: '#26262a' }), lixeiras);
  instancias(mergeGeometries([...Array.from({ length: 12 }, (_, i) => new THREE.BoxGeometry(.05, .85, .02).translate(0, .47, .24).rotateY(i * Math.PI / 6)), new THREE.CylinderGeometry(.26, .26, .05, 12, 1, true).translate(0, .88, 0), new THREE.CylinderGeometry(.21, .21, .78, 10).translate(0, .45, 0)]), new THREE.MeshLambertMaterial({ color: '#2b2c2e' }), telas);
  // tufos de grama na beira dos canteiros, por cima da linha reta da guia, e alguns soltos no meio. Cada um tem a cor da grama pintada embaixo dele.
  // Longe da câmera eles encolhem até sumir: de lá não se veem, e assim não cintilam nem pesam
  function tufinhos() {
    let q = 77; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, partes = [[], [], [], []], cor = new THREE.Color();
    const por = (x, z, y, alto) => {
      const i = (Math.round((z - Z0) * e) * cant.width + Math.round((x - X0) * e)) * 4, [vr, vg, vb, va] = mascara.subarray(i, i + 4);
      if (va > 250 && vg > vr && vg > vb * 1.3) cor.setRGB(vr / 255, vg / 255, vb / 255, THREE.SRGBColorSpace); else cor.set('#6f843f'); // em cima de uma flor pintada, o verde da grama
      cor.multiplyScalar(.9 + r() * .35); if (r() < .12) cor.lerp(PALHA, .35);
      const largo = alto * (.8 + r() * .5); partes[(x > CENTRO.x) + 2 * (z > CENTRO.z)].push([x, y - .01, z, r() * 6.283, [largo, alto, largo], cor.clone()]);
    };
    const PALHA = new THREE.Color('#93904a'), passo = celular ? .3 : .17;
    for (const c of contornos) aoLongo(c, passo, (x, z, nx2, nz2) => { if (r() < .12) return; const d = .05 + .25 * r() * r(), px = x - nx2 * d, pz = z - nz2 * d; por(px, pz, altura(px, pz), (d < .12 ? .19 : .13) + r() * .13); });
    for (let i = 0; i < (celular ? 1500 : 3500); i++) { const x = -32 + r() * 66, z = -30 + r() * 64; if (canteiro(x, z)) por(x, z, altura(x, z), .08 + r() * .1); }
    for (const c of CANTEIROS) aoLongo(c, passo, (x, z, nx2, nz2) => { const d = .34 + .25 * r() * r(), px = x - nx2 * d, pz = z - nz2 * d; if (dentro(c, px, pz)) por(px, pz, topo(px, pz) + .08, .13 + r() * .13); });
    // nove folhinhas, cada uma um triângulo deitado para fora, escuro no pé e claro na ponta; a luz é a do chão (a normal aponta para cima)
    const p2 = [], c2 = [], n2 = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, sai = .1 + (i % 3) * .24, alto = 1 - (i % 4) * .15, ca = Math.cos(a), sa2 = Math.sin(a), pe = .05 + (i % 3) * .1, w = .075;
      p2.push(ca * pe - sa2 * w, 0, sa2 * pe + ca * w, ca * pe + sa2 * w, 0, sa2 * pe - ca * w, ca * (pe + sai), alto, sa2 * (pe + sai)); c2.push(.72, .72, .72, .72, .72, .72, 1.5, 1.5, 1.3); for (let j = 0; j < 3; j++) n2.push(0, 1, 0);
    }
    const folhinhas = new THREE.BufferGeometry(); for (const [nome, l] of [['position', p2], ['color', c2], ['normal', n2]]) folhinhas.setAttribute(nome, new THREE.Float32BufferAttribute(l, 3));
    const grama = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    grama.onBeforeCompile = sh => {
      iluminar(sh, false); sh.uniforms.vento = vento;
      sh.vertexShader = BRISA + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed *= 1. - smoothstep(20., 30., distance(cameraPosition, instanceMatrix[3].xyz));
        transformed += brisa(instanceMatrix[3].xyz, .3 * position.y * position.y);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); // os dois lados com a mesma luz
    };
    const malhas = partes.filter(l => l.length).map(l => instancias(folhinhas, grama, l, false)); aoMudar(() => { for (const m of malhas) m.visible = !!melhoria.grama.value; }); // em quatro partes: a que está atrás da câmera não é desenhada
  }
  // canteiros do miolo da praça (Street View): arbustos redondos podados e touceiras de flores
  const arbustos = [], podados = [], flores = [], capins = []; // podados: os redondos, com as folhas por cima (flores.js)
  const vizinhos = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
  let sc = 33; const sorteC = () => (sc = (sc * 16807) % 2147483647) / 2147483647;
  const miolo = (x, z, d) => vizinhos.every(([dx, dz]) => canteiro(x + dx * d, z + dz * d));
  const VERDES = ['#62933f', '#74a848', '#558a38', '#8bbb55'], FLORES = ['#f6f1e6', '#e86a9a', '#f3c93f', '#c5427b', '#ff7a3d', '#9b6ee0', '#ff4d6d', '#ffd23f'];
  for (let z = Z0 + 2; z < Z1 - 2; z += 1.3) for (let x = X0 + 2; x < X1 - 2; x += 1.3) {
    const px = x + (sorteC() - .5) * .9, pz = z + (sorteC() - .5) * .9, t = sorteC();
    if (t > .82 || !canteiro(px, pz) || !miolo(px, pz, .32) || [...bancos].some(([bx, , bz]) => Math.hypot(bx - px, bz - pz) < 1.3)) continue;
    const y = altura(px, pz);
    if (t < .09) { // folhagem alta: capim palha ou dracena
      const f = .8 + sorteC() * .7; capins.push([px, y, pz, sorteC() * 6, [f, f, f], ['#b58a4e', '#a97b45', '#8d9a4a', '#a3a552'][Math.floor(sorteC() * 4)]]);
    } else if (t < .24) { // arbusto redondo
      const rr = .38 + sorteC() * .26;
      podados.push([px, y + rr * .45, pz, sorteC() * 6, [rr, rr * .72, rr], VERDES[Math.floor(sorteC() * 4)]]);
    } else { // touceira de flores com folhas
      const cor = FLORES[Math.floor(sorteC() * FLORES.length)];
      arbustos.push([px, y + .04, pz, sorteC() * 6, [.4, .15, .4], '#3d6a2a']); // o miolo escuro, por baixo das folhas (flores.js)
      flores.push([px, y, pz, cor]); for (let j = 0; j < 14; j++) { for (let k = 0; k < 4; k++) sorteC(); if (sorteC() >= .8) sorteC(); } // estes sorteios sem uso deixam as outras plantas onde sempre estiveram
    }
  }
  for (const [x, z, R, , , H] of DA_PRACINHA()) if (H < MOITA) arbustos.push([x, topo(x, z) + R * .5, z, x, [R * .85, R * .8, R * .85], '#35602a']); // o miolo das moitas, por baixo das folhas
  for (const [l, d] of [[lixeiras, .6], [telas, .6], [postes, .3]]) for (const [x, , z] of l) for (let i = podados.length - 1; i >= 0; i--) if (Math.hypot(podados[i][0] - x, podados[i][2] - z) < d) podados.splice(i, 1); // nenhuma nasce dentro da lixeira
  const miolos = podados.map(([x, y, z, g, e, cor]) => [x, y, z, g, e.map(v => v * .9), new THREE.Color(cor).multiplyScalar(.5)]); // o escuro por baixo das folhas dos redondos
  instancias(folhas, new THREE.MeshLambertMaterial({ map: ramagem() }), [...arbustos, ...miolos]);
  const capim = new THREE.MeshLambertMaterial(); capim.onBeforeCompile = sh => { iluminar(sh, false); sh.uniforms.vento = vento; sh.vertexShader = BRISA + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    transformed += brisa(instanceMatrix[3].xyz, .22 * position.y * position.y);`); };
  instancias(mergeGeometries(Array.from({ length: 16 }, (_, i) => new THREE.ConeGeometry(.045, 1, 3).translate(0, .5, 0).rotateX(.15 + (i % 4) * .22).rotateY(i * 2.4))), capim, capins);
  tufinhos();
  porFlores(flores, FLORES, instancias, celular); porMoitas(podados, instancias);
  porBancos(bancos, instancias); // de costas para os canteiros

  // as luminárias de duas lanternas, e os postes altos de refletores dos dois lados da entrada que dá para a Matriz
  porLuminarias(postes, instancias);
  const preto = new THREE.MeshLambertMaterial({ color: '#1f2022' }), aceso = brilho(new THREE.MeshLambertMaterial({ color: '#f7f3e8', emissive: '#ffe2ae' }), .35, 1);
  const altos = PLANTA.altos.map(com);
  instancias(mergeGeometries([new THREE.BoxGeometry(.5, .35, .5).translate(0, .17, 0), new THREE.CylinderGeometry(.06, .09, 6.4, 8).translate(0, 3.2, 0), new THREE.BoxGeometry(1.3, .06, .06).translate(0, 6.3, 0)].map(q => q.toNonIndexed())), preto, altos);
  instancias(mergeGeometries([-.6, .6].map(x => new THREE.CylinderGeometry(.29, .29, .1, 16).rotateX(Math.PI / 2).translate(x, 6.6, 0))), aceso, altos, false); // refletores redondos (foto da escadaria, jan. 2025)
  for (const [x, , z] of postes) if (!canteiro(x, z)) obstaculos.push({ x, z, r: .4 });
  for (const [x, , z] of altos) if (!canteiro(x, z)) obstaculos.push({ x, z, r: .5 });
  for (const [x, , z] of [...lixeiras, ...telas]) obstaculos.push({ x, z, r: .42 });
  for (const [x, , z, giro] of bancos) for (const k of [-.6, -.2, .2, .6]) obstaculos.push({ x: x + Math.cos(giro) * k - Math.sin(giro) * .09, z: z - Math.sin(giro) * k - Math.cos(giro) * .09, r: .6 }); // o banco inteiro, sem falha no meio; um pouco para trás, onde está o encosto

  cena.add(policia(sup(POLICIA.x, POLICIA.z)));

  const busto = monumento(); // o Dr. Oswaldo Cruz: olha para a rua, de costas para o coreto (foto do usuário, 28/12/2026)
  busto.position.set(BUSTO.x, altura(BUSTO.x, BUSTO.z), BUSTO.z); busto.rotation.y = Math.atan2(BUSTO.x - CENTRO.x, BUSTO.z - CENTRO.z); cena.add(busto);
  obstaculos.push({ x: BUSTO.x, z: BUSTO.z, r: LADO / 2 + .35 });
  for (const a of [1, 3, 5, 7]) { const q = busto.rotation.y + a * Math.PI / 4; obstaculos.push({ x: BUSTO.x + Math.sin(q) * 1.75, z: BUSTO.z + Math.cos(q) * 1.75, r: .65 }); } // os cantos dos degraus

  { // o busto branco da pracinha, sobre pedestal cinza-escuro, virado para a praça (Street View)
    const { x, z } = BUSTO_BRANCO, b = new THREE.Group(), branco = new THREE.MeshLambertMaterial({ color: '#f1efe9' }), escuro = new THREE.MeshLambertMaterial({ color: '#5d6163' });
    const p2 = (geo2, mat, y, zz = 0) => { const o = new THREE.Mesh(geo2, mat); o.position.set(0, y, zz); o.castShadow = o.receiveShadow = true; b.add(o); };
    p2(new THREE.CylinderGeometry(.5, .72, 1.15, 4, 1).rotateY(Math.PI / 4), escuro, .57); p2(new THREE.CylinderGeometry(.2, .26, .14, 10), branco, 1.21);
    // peito que se abre até os ombros, pescoço, cabeça e a barba
    p2(new THREE.LatheGeometry([[.16, 0], [.27, .16], [.36, .36], [.34, .46], [.2, .54], [.11, .58], [.1, .72]].map(([a, h]) => new THREE.Vector2(a, h)), 14).scale(1, 1, .62), branco, 1.27);
    p2(new THREE.SphereGeometry(.155, 12, 9).scale(.86, 1.2, 1), branco, 2.08, .02); p2(new THREE.ConeGeometry(.11, .3, 8).rotateX(Math.PI - .15).scale(1, 1, .75), branco, 1.9, .12);
    b.position.set(x, topo(x, z), z); b.rotation.y = Math.atan2(CENTRO.x - x, CENTRO.z - z); cena.add(fundir(b));
  }

  // sombra de contato no piso, em volta do que encosta nele (as construções entram depois: cidade.js)
  const escurecer = coisas => { metros(g); assentar(g, coisas); mapa.needsUpdate = true; };
  const giro2 = a => [Math.cos(a), -Math.sin(a)];
  escurecer([
    ...contornos.map(p => ({ p, vai: .5, f: .34 })), ...CANTEIROS.map(p => ({ p, vai: .8 })),
    ...plantadas.map(([x, z]) => ({ x, z, r: .4, vai: 1.3, f: .55 })), ...[...arbustos, ...podados].map(([x, , z, , [rr]]) => ({ x, z, r: rr * .8, vai: rr * .8, f: .42 })),
    ...bancos.map(([x, , z, a]) => ({ p: planta(x, z, ...giro2(a), 1.5, .2), vai: .5, f: .4 })), ...postes.map(([x, , z]) => ({ x, z, r: .17, vai: .5, f: .5 })), ...altos.map(([x, , z]) => ({ x, z, r: .3, vai: .6, f: .5 })), ...[...lixeiras, ...telas].map(([x, , z]) => ({ x, z, r: .2, vai: .4 })),
    { p: planta(BUSTO.x, BUSTO.z, ...giro2(busto.rotation.y), LADO, LADO), vai: .8, f: .5 }, { p: planta(POLICIA.x, POLICIA.z, POLICIA.fz, -POLICIA.fx, POLICIA.larg, POLICIA.fundo), vai: 1.1, f: .5 },
  ]);

  // onde o meio do boneco não entra: o canteiro com folga de meio corpo, para ele não atravessar o cercadinho
  const VOLTA = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * .25, Math.sin(k * Math.PI / 4) * .25]);
  const barra = (x, z) => canteiro(x, z) || VOLTA.some(([a, b]) => canteiro(x + a, z + b)) || nosCanteiros(x, z, .4) || dentro(MURO_DO_RECANTO, x, z) || aPoligono(MURO_DO_RECANTO, x, z) < .4;
  esferas.push({ x: 2.5, y: sup(2.5, 4.5) + 4, z: 4.5, r: 7 }); // o coreto também segura a câmera
  // onde dá para sentar (passeio.js): o meio do banco, o eixo ao longo dele e a frente; assento(u) leva até a frente do banco,
  // a u metros do meio, e dali um passo para trás até o assento (bancos.js: a madeira a 48 cm do chão)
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
  return { ateRua, sumir, rebater: piso => rebater(tela, X0, Z0, X1, Z1, piso), mata, cuidar: mata.cuidar, copasInteiras: mata.inteiras, escurecer, monumento: BUSTO, postes, altos, arvores, tufos, jerivas: altas, chao, altura, obstaculos, copas: esferas, naPraca: (x, z) => dentro(parque, x, z), bloqueio: (x, z) => canteiro(x, z) || nosCanteiros(x, z, .4) || dentro(MURO_DO_RECANTO, x, z) || aPoligono(MURO_DO_RECANTO, x, z) < .4, barra, bancos: sentaveis }; // bloqueio(x, z): dentro de um canteiro (o boneco não entra)
}
