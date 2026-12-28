// "Passear": o visitante controla o próprio bonequinho na Praça Oswaldo Cruz. Toque no chão e ele vai até lá.
// Quem está passeando vê os bonecos uns dos outros (sala.js). Nada é gravado.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fundir } from './leve.js';
import { sala } from './sala.js';
import { sombraMole } from './tempo.js';
import { fazSombra, semSombra } from './sombras.js';
import { PELES, CABELOS, limparPerfil } from './perfil.js';

// onde se pode andar (x, z em metros): o miolo da praça e as ruas em volta, até a frente dos casarões (casario.js)
// e o largo da Matriz com a pracinha à esquerda dela (a igreja e o coreto barram pela altura: escadas.js)
export const AREA = [[-22, -24], [-4, -29], [32, -13], [37, -8], [60, 3], [66, 11], [56, 30], [40, 42], [22, 36], [16, 40], [6, 40], [-31, 22], [-34, 3]];
// o que o boneco contorna (coreto, troncos, postes, bancos, busto): { x, z, r }, vem de praca.js
let OBSTACULOS = [], BLOQUEIO = () => false;
export const MOVEIS = []; // obstáculos que andam (os bonecões, bonecoes.js): { x, z, r }, mudados a cada quadro; fora da grade do caminho
const PESSOAS = new Set(), PESSOA = .6; // quem está em cena: ninguém entra dentro de ninguém (metros entre os centros)
const DEGRAU = .45; // o passo sobe ou desce no máximo isso: degrau sim, parede não
const PASSO = 3.2, CORRIDA = 7; // metros por segundo
const ALCANCE = 8; // metros: até aqui dá para falar

// as áreas por onde se anda: a praça e, depois que a porta abre, o interior da Matriz (ampliar)
const AREAS = [AREA];
const noPoligono = (pol, x, z) => pol.reduce((d, [ax, az], i) => {
  const [bx, bz] = pol[(i + 1) % pol.length];
  return (az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax) ? !d : d;
}, false);
const dentro = (x, z) => AREAS.some(p => noPoligono(p, x, z));
// mais uma área para andar (o interior da igreja): o caminho é refeito com ela
export function ampliar(pol) { AREAS.push(pol); grade = null; }

// o voo da mãozada dos bonecões (segundos): no ar, o quique, estirado no chão e levantando
const NO_AR = 1.25, QUIQUE = .4, ESTIRADO = 1.4, LEVANTA = 1.5, VOO = NO_AR + QUIQUE + ESTIRADO + LEVANTA, VOO_MAX = 9;
// onde cai quem sai voando de (x, z) na direção de (vx, vz): o mais longe que der, num lugar livre, na mesma altura e de onde se sai andando; null se não há
function queda(altura, x, z, vx, vz) {
  const h0 = altura(x, z), rumo = Math.atan2(vz, vx);
  for (const d of [8, 7, 6, 5, 4, 3]) for (const a of [0, .3, -.3, .6, -.6, .9, -.9]) {
    const c = Math.cos(rumo + a), s = Math.sin(rumo + a), px = x + c * d, pz = z + s * d;
    if (!livre(px, pz) || !(Math.abs(altura(px, pz) - h0) < .6) || MOVEIS.some(o => Math.hypot(px - o.x, pz - o.z) < o.r + .5)) continue;
    let limpo = true; for (let k = .5; k < d && limpo; k += .5) limpo = altura(x + c * k, z + s * k) < h0 + .8; // não atravessa o coreto nem parede
    if (!limpo) continue;
    const fim = caminho(altura, [px, pz], [x, z])?.at(-1); if (fim && Math.hypot(fim[0] - x, fim[1] - z) < 1.5) return [px, pz];
  }
  return null;
}

// leva o ponto para onde dá para pisar
function ajustar(x, z, quem) {
  if (!dentro(x, z)) {
    let menor = Infinity, px = x, pz = z;
    for (const pol of AREAS) pol.forEach(([ax, az], i) => {
      const [bx, bz] = pol[(i + 1) % pol.length], dx = bx - ax, dz = bz - az;
      const f = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const qx = ax + dx * f, qz = az + dz * f, d = Math.hypot(x - qx, z - qz);
      if (d < menor) { menor = d; px = qx; pz = qz; }
    });
    x = px; z = pz;
  }
  // canteiros: quem está dentro de um é levado para o ponto livre mais perto
  if (BLOQUEIO(x, z)) {
    outro: for (let r = .15; r < 4; r += .15) for (let a = 0; a < 6.28; a += .39) {
      const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r;
      if (!BLOQUEIO(qx, qz) && dentro(qx, qz)) { x = qx; z = qz; break outro; }
    }
  }
  // os outros bonecos (menos os sentados, que já estão no banco): empurra para fora, como um tronco
  for (const o of PESSOAS) {
    if (o.posicao === quem || o.banco || o.voando || !o.grupo.visible) continue;
    const d = Math.hypot(x - o.posicao.x, z - o.posicao.z);
    if (d >= PESSOA) continue;
    const ux = d ? (x - o.posicao.x) / d : 1, uz = d ? (z - o.posicao.z) / d : 0;
    x = o.posicao.x + ux * PESSOA; z = o.posicao.z + uz * PESSOA;
  }
  for (const o of [...OBSTACULOS, ...MOVEIS]) {
    const d = Math.hypot(x - o.x, z - o.z);
    if (d >= o.r) continue;
    const ux = d ? (x - o.x) / d : 1, uz = d ? (z - o.z) / d : 0;
    x = o.x + ux * o.r; z = o.z + uz * o.r;
  }
  return [x, z];
}

// ---------- caminho até o ponto tocado: em volta de canteiros, árvores, bancos e postes (A* numa grade de 0,5 m) ----------
const CEL = .5;
let grade = null; // montada na primeira vez que precisa (e refeita se os obstáculos mudarem)
// dá para ficar em (x, z)? folga de um palmo dos obstáculos e dos canteiros
export const livre = (x, z) => dentro(x, z) && !BLOQUEIO(x, z) && !BLOQUEIO(x + .3, z) && !BLOQUEIO(x - .3, z) && !BLOQUEIO(x, z + .3) && !BLOQUEIO(x, z - .3) &&
  OBSTACULOS.every(o => Math.hypot(x - o.x, z - o.z) > o.r + .1);
function montarGrade() {
  const todos = AREAS.flat();
  const x0 = Math.min(...todos.map(a => a[0])), z0 = Math.min(...todos.map(a => a[1])), nx = Math.ceil((Math.max(...todos.map(a => a[0])) - x0) / CEL) + 1, nz = Math.ceil((Math.max(...todos.map(a => a[1])) - z0) / CEL) + 1;
  const ok = new Uint8Array(nx * nz);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) ok[k * nx + i] = livre(x0 + i * CEL, z0 + k * CEL) ? 1 : 0;
  // altura de cada célula e se cada um dos 8 passos dela dá (0: não visto, 1: dá, 2: não dá); guardados entre um toque e outro
  return { x0, z0, nx, nz, ok, alt: new Float32Array(nx * nz).fill(NaN), passo: new Uint8Array(nx * nz * 9) };
}
// o chão ou os obstáculos mudaram perto de (x, z) (a porta da igreja, o telão do coreto): refaz a grade só ali
export function mudouChao(x, z, r) {
  if (!grade) return;
  const { x0, z0, nx, nz, ok, alt, passo } = grade, c = Math.ceil(r / CEL) + 1;
  const i0 = Math.round((x - x0) / CEL), k0 = Math.round((z - z0) / CEL);
  for (let k = Math.max(0, k0 - c); k <= Math.min(nz - 1, k0 + c); k++) for (let i = Math.max(0, i0 - c); i <= Math.min(nx - 1, i0 + c); i++) {
    const n = k * nx + i; ok[n] = livre(x0 + i * CEL, z0 + k * CEL) ? 1 : 0; alt[n] = NaN; passo.fill(0, n * 9, n * 9 + 9);
  }
}
// a linha reta de a até b está livre (e sem degrau alto)? largada: os primeiros centímetros não precisam de folga
// (quem já está encostado num banco sai dali em linha reta, sem dar um passo para trás)
function visivel(altura, [ax, az], [bx, bz], largada = 0) {
  // altura a cada 8 cm, como o passo (uma quina de muro é fina); a folga dos obstáculos a cada 24 cm
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .08);
  let antes = altura(ax, az);
  for (let s = 1; s <= n; s++) {
    const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n, h = altura(x, z);
    if (!(Math.abs(h - antes) <= DEGRAU)) return false;
    if ((s % 3 === 0 || s === n) && s * d / n > largada && !livre(x, z)) return false;
    antes = h;
  }
  return true;
}
// pontos pelos quais passar de a até b (sem incluir a); [b] se a linha reta serve; sem caminho, vai até o mais perto que der
function caminho(altura, a, b) {
  if (visivel(altura, a, b)) return [b];
  const { x0, z0, nx, nz, ok, alt, passo } = grade ||= montarGrade();
  // dá para ir reto de (x, z) até a célula sem pular muro? (não começa nem termina numa parede, num banco,
  // nem na rua embaixo do muro do adro); se (x, z) é parede (tocou nela), basta a célula ser chão
  const liga = (x, z, h0, cx, cz) => {
    let antes = altura(cx, cz); if (!Number.isFinite(antes)) return false;
    if (!Number.isFinite(h0)) return true;
    for (let f = .75; f >= 0; f -= .25) { const h = altura(x + (cx - x) * f, z + (cz - z) * f); if (!(Math.abs(h - antes) <= DEGRAU)) return false; antes = h; }
    return true;
  };
  // célula livre mais perto de (x, z) que se alcança em linha reta
  const cel = ([x, z], longe) => {
    const h0 = longe ? Infinity : altura(x, z);
    const i0 = Math.round((x - x0) / CEL), k0 = Math.round((z - z0) / CEL);
    for (let r = 0; r <= (longe ? 30 : 6); r++) {
      let melhor = -1, dm = Infinity;
      for (let k = k0 - r; k <= k0 + r; k++) for (let i = i0 - r; i <= i0 + r; i++) {
        if (i < 0 || k < 0 || i >= nx || k >= nz || !ok[k * nx + i]) continue;
        const cx = x0 + i * CEL, cz = z0 + k * CEL, d = Math.hypot(cx - x, cz - z);
        if (d < dm && liga(x, z, h0, cx, cz)) { dm = d; melhor = k * nx + i; }
      }
      if (melhor >= 0) return melhor;
    }
    return -1;
  };
  const s = cel(a); let t = cel(b); if (t < 0) t = cel(b, true); // tocou no meio da igreja: o chão mais perto dela
  if (s < 0 || t < 0) return null;
  const tx = t % nx, tz = (t / nx) | 0, N = nx * nz, custo = new Float32Array(N).fill(Infinity), pai = new Int32Array(N).fill(-1), fechado = new Uint8Array(N);
  const H = n => (alt[n] !== alt[n] ? (alt[n] = altura(x0 + (n % nx) * CEL, z0 + ((n / nx) | 0) * CEL)) : alt[n]);
  const h = n => { const dx = Math.abs(n % nx - tx), dz = Math.abs(((n / nx) | 0) - tz); return dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz); };
  const fila = [[h(s), s]]; custo[s] = 0;
  const pegar = () => { // menor da fila (heap binário)
    const topo = fila[0], ultimo = fila.pop();
    if (fila.length) { fila[0] = ultimo; let i = 0; for (;;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < fila.length && fila[l][0] < fila[m][0]) m = l; if (r < fila.length && fila[r][0] < fila[m][0]) m = r; if (m === i) break; [fila[i], fila[m]] = [fila[m], fila[i]]; i = m; } }
    return topo[1];
  };
  const por = (f, n) => { fila.push([f, n]); let i = fila.length - 1; while (i > 0) { const pa = (i - 1) >> 1; if (fila[pa][0] <= fila[i][0]) break; [fila[pa], fila[i]] = [fila[i], fila[pa]]; i = pa; } };
  let achou = false, perto = s, vistos = 0;
  while (fila.length && vistos < 12000) { // sem achar até aí (o ponto fica num canto fechado): vai até o mais perto já visto
    const n = pegar(); if (fechado[n]) continue; fechado[n] = 1; vistos++;
    if (n === t) { achou = true; break; }
    if (h(n) < h(perto)) perto = n;
    const ni = n % nx, nk = (n / nx) | 0;
    for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
      if (!di && !dk) continue;
      const i = ni + di, k = nk + dk; if (i < 0 || k < 0 || i >= nx || k >= nz) continue;
      const m = k * nx + i; if (!ok[m] || fechado[m]) continue;
      if (di && dk && !(ok[nk * nx + i] && ok[k * nx + ni])) continue; // não corta canto
      // degrau alto ou parede? olha o passo de 12 em 12 cm (quina de muro ou lado de escada entre as duas células);
      // vale para a volta também
      const q = n * 9 + (dk + 1) * 3 + di + 1;
      if (!passo[q]) {
        let antes = H(n), da = Math.abs(H(m) - antes) <= DEGRAU;
        for (let f = .25; f < 1 && da; f += .25) { const hq = altura(x0 + (ni + di * f) * CEL, z0 + (nk + dk * f) * CEL); da = Math.abs(hq - antes) <= DEGRAU; antes = hq; }
        passo[q] = passo[m * 9 + (1 - dk) * 3 + 1 - di] = da && Math.abs(H(m) - antes) <= DEGRAU && livre(x0 + (ni + di / 2) * CEL, z0 + (nk + dk / 2) * CEL) ? 1 : 2; // e no meio, longe de canteiro e poste
      }
      if (passo[q] !== 1) continue;
      const c = custo[n] + (di && dk ? Math.SQRT2 : 1);
      if (c < custo[m]) { custo[m] = c; pai[m] = n; por(c + h(m), m); }
    }
  }
  // não tem como chegar (ou tocou numa parede, num banco): termina na célula mais perto do ponto
  const u = achou ? t : perto, hb = altura(...b);
  const ponta = achou && Number.isFinite(hb) && Math.abs(hb - H(t)) <= DEGRAU ? b : [x0 + (u % nx) * CEL, z0 + ((u / nx) | 0) * CEL];
  if (u === s) return [ponta];
  const pts = [ponta]; for (let n = u; n !== -1 && n !== s; n = pai[n]) pts.push([x0 + (n % nx) * CEL, z0 + ((n / nx) | 0) * CEL]);
  pts.push(a); pts.reverse();
  // puxa o fio: só ficam os cantos onde a linha reta não passa
  const fora = []; let i = 0;
  while (i < pts.length - 1) { let j = i + 1; while (j < pts.length - 1 && visivel(altura, pts[i], pts[j + 1], i ? 0 : .5)) j++; fora.push(pts[j]); i = j; }
  return fora;
}

// peças iguais para todos os bonecos (uma pessoa de 1,75 m; as juntas giram pela ponta de cima)
const capsula = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
const COXA = capsula(.075, .34).translate(0, -.22, 0), CANELA = capsula(.06, .34).translate(0, -.22, 0), PE = new THREE.CapsuleGeometry(.055, .15, 4, 10).rotateX(Math.PI / 2).scale(1, .8, 1).translate(0, -.036, .05);
const BRACO = capsula(.05, .24).translate(0, -.16, 0), ANTEBRACO = capsula(.045, .22).translate(0, -.15, 0), MAO = new THREE.SphereGeometry(.05, 6, 5).translate(0, -.04, 0);
const TRONCO = capsula(.15, .3).scale(1, 1, .68), QUADRIL = capsula(.14, .06).scale(1, 1, .7), PESCOCO = new THREE.CylinderGeometry(.05, .055, .1, 8);
// cabeça com nariz e orelhas
const CABECA = mergeGeometries([new THREE.SphereGeometry(.115, 16, 12).scale(.92, 1.08, 1), new THREE.SphereGeometry(.017, 8, 6).scale(.9, 1.15, 1).translate(0, -.012, .115),
  ...[-1, 1].map(l => new THREE.SphereGeometry(.026, 8, 6).scale(.45, 1, .75).translate(l * .107, 0, -.004))]), CABELO = new THREE.SphereGeometry(.122, 14, 8, 0, Math.PI * 2, 0, Math.PI * .55).scale(.93, 1.08, 1.02);
// o rosto em duas cores: o branco dos olhos; pupilas, sobrancelhas e a boca sorrindo
const BRANCO_OLHOS = mergeGeometries([-.04, .04].map(x => new THREE.SphereGeometry(.0185, 10, 8).scale(1, 1.05, .5).translate(x, .018, .1)));
const TRACOS = mergeGeometries([...[-.04, .04].flatMap(x => [new THREE.SphereGeometry(.0105, 8, 6).scale(1, 1.1, .5).translate(x * .97, .017, .1085), new THREE.CapsuleGeometry(.0042, .026, 2, 5).rotateZ(Math.PI / 2 - x * 3).translate(x, .05, .1)]),
  new THREE.TorusGeometry(.032, .0042, 5, 12, Math.PI * .7).rotateZ(Math.PI * 1.15).translate(0, -.03, .103)].map(q => (q.deleteAttribute('uv'), q)));
const ABA = new THREE.CylinderGeometry(.22, .22, .015, 16), COPA = new THREE.CylinderGeometry(.11, .12, .1, 14);
const FITA = new THREE.CylinderGeometry(.121, .121, .025, 14), ABA_COURO = new THREE.CylinderGeometry(.19, .19, .012, 16), COPA_COURO = new THREE.CylinderGeometry(.095, .11, .13, 14);
const BONE = new THREE.SphereGeometry(.127, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5).scale(1, .95, 1.05), BICO = new THREE.BoxGeometry(.17, .012, .1).translate(0, 0, .125);
const CARTOLA = new THREE.CylinderGeometry(.085, .09, .2, 14), ABA_CARTOLA = new THREE.CylinderGeometry(.15, .15, .012, 16), FITA_CARTOLA = new THREE.CylinderGeometry(.092, .092, .04, 14);
// a carapuça do saci: um tubo mole que veste a cabeça e cai para trás, com a barra dobrada. [altura, para trás, raio, inclinação de cada anel]
const GORRO = (() => {
  const aneis = [[0, 0, .127, 0], [.05, 0, .125, 0], [.1, -.006, .108, -.1], [.145, -.022, .084, -.35], [.18, -.052, .06, -.75], [.193, -.092, .041, -1.2], [.183, -.13, .026, -1.7], [.158, -.156, .012, -2.2], [.146, -.162, .001, -2.4]];
  const n = 16, pos = [], idx = [];
  for (const [y, z, r, t] of aneis) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, u = Math.sin(a) * r; pos.push(Math.cos(a) * r * .96, y - u * Math.sin(t), z + u * Math.cos(t)); }
  for (let j = 0; j < aneis.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const tubo = new THREE.BufferGeometry(); tubo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tubo.setIndex(idx); tubo.computeVertexNormals();
  const barra = new THREE.TorusGeometry(.122, .017, 7, 20).rotateX(Math.PI / 2).scale(.97, 1.15, 1); barra.deleteAttribute('uv');
  return mergeGeometries([tubo, barra]);
})();
const CINTO = new THREE.CylinderGeometry(.146, .146, .036, 14).scale(1, 1, .72), TOCO = capsula(.078, .06).translate(0, -.05, 0);
const CABELO_LONGO = new THREE.CapsuleGeometry(.1, .2, 3, 8).scale(1, 1, .62);
// a saia: um pano até o joelho. Cada anel: [abaixo do quadril, meia largura, meia fundura, quanto acompanha as coxas]
const SAIA = [[-.12, .15, .108, 0], [-.04, .182, .14, .5], [.05, .2, .155, 1], [.19, .212, .165, 1], [.33, .226, .175, 1], [.48, .24, .185, 1]], GOMOS = 20, panos = {};
const pano = cor => (panos[cor] ||= new THREE.MeshLambertMaterial({ color: cor, side: THREE.DoubleSide }));
function fazerSaia(cor) {
  const n = GOMOS + 1, pos = new THREE.BufferAttribute(new Float32Array(SAIA.length * n * 3), 3), geo = new THREE.BufferGeometry(), idx = []; let antes = null;
  for (let j = 0; j < SAIA.length - 1; j++) for (let i = 0; i < GOMOS; i++) { const a = j * n + i, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setAttribute('position', pos); geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -.1, 0), .8);
  const malha = new THREE.Mesh(geo, pano(cor)); malha.position.y = .93;
  // a frente do pano vai com a coxa que está mais à frente, e as costas com a que está mais atrás: a perna nunca sai pelo lado
  malha.dobrar = (e, d) => {
    if (antes && Math.abs(antes[0] - e) + Math.abs(antes[1] - d) < .002) return; antes = [e, d];
    const frente = Math.min(e, d), tras = Math.max(e, d), k = 1 - .4 * Math.min(1, Math.max(0, -(e + d) / Math.PI)); // sentada, o pano assenta nas coxas
    SAIA.forEach(([y, rx, rz, w], j) => { for (let i = 0; i < n; i++) {
      const g = i / GOMOS * Math.PI * 2, s = Math.sin(g), f = Math.min(1, Math.max(0, .5 + .8 * s)), a = (tras + (frente - tras) * f) * w, z = s * rz * (1 + (k - 1) * w), c = Math.cos(a), q = Math.sin(a);
      pos.setXYZ(j * n + i, Math.cos(g) * rx, -y * c - z * q, -y * q + z * c);
    } });
    pos.needsUpdate = true; geo.computeVertexNormals();
    const m = geo.attributes.normal; for (let j = 0; j < SAIA.length; j++) { const a = j * n, b = a + GOMOS, v = [0, 1, 2].map(c => (m.getComponent(a, c) + m.getComponent(b, c)) / 2); m.setXYZ(a, ...v); m.setXYZ(b, ...v); } // sem emenda
  };
  malha.dobrar(0, 0); return malha;
}
const LENCO = new THREE.TorusGeometry(.068, .02, 6, 12).rotateX(Math.PI / 2), COLAR = new THREE.TorusGeometry(.112, .012, 6, 18).rotateX(Math.PI / 2).scale(1, 1, .86);
const MASCARA = new THREE.BoxGeometry(.2, .05, .03), PENA = new THREE.ConeGeometry(.015, .1, 5), CAPA = new THREE.BoxGeometry(.36, .78, .025), FAIXA = new THREE.BoxGeometry(.055, .56, .02);
const CACHIMBO = new THREE.CylinderGeometry(.008, .008, .09, 5).rotateX(Math.PI / 2), FORNILHO = new THREE.CylinderGeometry(.018, .014, .04, 6);
const tintas = {}, tinta = cor => (tintas[cor] ||= new THREE.MeshLambertMaterial({ color: cor }));
// camisa xadrez do caipira: a cor da pessoa com listras claras e escuras cruzadas
const xadrez = {};
function tintaXadrez(cor) {
  if (xadrez[cor]) return xadrez[cor];
  const t = document.createElement('canvas'); t.width = t.height = 32;
  const g = t.getContext('2d');
  g.fillStyle = cor; g.fillRect(0, 0, 32, 32);
  g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(0, 4, 32, 8); g.fillRect(4, 0, 8, 32);
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(20, 0, 3, 32); g.fillRect(0, 20, 32, 3);
  const mapa = new THREE.CanvasTexture(t); mapa.colorSpace = THREE.SRGBColorSpace; mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping; mapa.repeat.set(2, 2);
  return (xadrez[cor] = new THREE.MeshLambertMaterial({ map: mapa }));
}

// o visual sem o apelido: mudar só o apelido não pede um boneco novo
const visual = ({ nome, ...resto }) => JSON.stringify(resto);

const anel = (cena, r1, r2, cor) => {
  const o = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .95, depthWrite: false }));
  cena.add(o); o.visible = false; return o;
};

const ALTO_CABECA = [.135, .18, .17, .215, .28, .25]; // do meio da cabeça até o topo de cada chapéu (0: sem chapéu)
// um boneco que anda: o meu e o de cada pessoa na sala. chao(x, z): altura do piso; perfil: corpo, cores, chapéu e tema (perfil.js)
export function boneco(cena, chao, perfil) {
  const p = limparPerfil(perfil), mulher = p.sexo === 1;
  const g = new THREE.Group(); g.scale.setScalar(mulher ? 1.07 : 1.12); cena.add(g); // um tico maior, como os casarões
  const corpo = new THREE.Group(), juntas = []; g.add(corpo);
  const pele = PELES[p.pele], cabelo = CABELOS[p.cabelo], camisa = p.camisa, calca = p.calca, tema = p.tema;
  const blusa = tema === 1 ? tintaXadrez(camisa) : camisa; // caipira: xadrez
  const peca = (pai, geo, cor, x, y, z = 0) => { const o = new THREE.Mesh(geo, typeof cor === 'string' ? tinta(cor) : cor); o.position.set(x, y, z); pai.add(o); return o; }; // sem sombra de verdade: ela ficaria parada onde o boneco nasceu
  const junta = (pai, x, y) => { const o = new THREE.Group(); o.position.set(x, y, 0); pai.add(o); return o; };
  const saci = tema === 4; // de uma perna só, calção e pé no chão: anda aos pulos
  const pernas = (saci ? [.035] : [-.09, .09]).map(x => {
    const quadril = junta(corpo, x, .93); peca(quadril, COXA, p.saia && !saci ? pele : calca, 0, 0); // de saia, a perna é cor da pele
    const joelho = junta(quadril, 0, -.44); peca(joelho, CANELA, saci || p.saia ? pele : calca, 0, 0); peca(joelho, PE, saci ? pele : '#3a2c22', 0, -.43);
    return { quadril, joelho };
  });
  const bracos = [-1, 1].map(l => {
    const ombro = junta(corpo, l * (mulher ? .158 : .18), 1.41); ombro.rotation.z = l * .1; peca(ombro, BRACO, blusa, 0, 0);
    const cotovelo = junta(ombro, 0, -.3); peca(cotovelo, ANTEBRACO, pele, 0, 0); peca(cotovelo, MAO, pele, 0, -.27);
    return { ombro, cotovelo };
  });
  const quadril = peca(corpo, QUADRIL, calca, 0, .96), tronco = peca(corpo, TRONCO, blusa, 0, 1.22); peca(corpo, PESCOCO, pele, 0, 1.5);
  if (mulher) { tronco.scale.set(.88, 1, .95); quadril.scale.set(1.12, 1, 1.05); }
  if (saci) peca(corpo, TOCO, calca, -.085, .93);
  if (!p.saia && !saci && tema !== 3) peca(corpo, CINTO, '#3a2c22', 0, 1.03).scale.set(mulher ? .98 : 1.02, 1, 1);
  const cabeca = junta(corpo, 0, 1.62); peca(cabeca, CABECA, pele, 0, 0);
  if (p.estilo !== 2) peca(cabeca, CABELO, cabelo, 0, .01, -.008).rotation.x = -.5; // inclinado para trás: a testa e os olhos aparecem
  if (p.estilo === 1) peca(cabeca, CABELO_LONGO, cabelo, 0, -.1, -.065);
  peca(cabeca, BRANCO_OLHOS, '#f7f4ee', 0, 0); peca(cabeca, TRACOS, p.pele > 3 ? '#120d0a' : '#33211a', 0, 0);
  // chapéus: palha, boné (da cor da camisa), couro de tropeiro, cartola de folia e o gorro do saci
  if (p.chapeu === 1) { peca(cabeca, ABA, '#e2c27a', 0, .08); peca(cabeca, COPA, '#e2c27a', 0, .13); peca(cabeca, FITA, '#8b3a2b', 0, .1); }
  if (p.chapeu === 2) { peca(cabeca, BONE, camisa, 0, .05); peca(cabeca, BICO, camisa, 0, .075); }
  if (p.chapeu === 3) { peca(cabeca, ABA_COURO, '#7a4a2a', 0, .085); peca(cabeca, COPA_COURO, '#7a4a2a', 0, .15); peca(cabeca, FITA, '#3a2c22', 0, .105); }
  if (p.chapeu === 4) { peca(cabeca, ABA_CARTOLA, '#7b2cbf', 0, .085); peca(cabeca, CARTOLA, '#7b2cbf', 0, .18); peca(cabeca, FITA_CARTOLA, '#ffc21a', 0, .11); }
  if (p.chapeu === 5) { peca(cabeca, GORRO, '#d62828', 0, .06, -.004).rotation.x = -.2; }
  // temas da cultura local
  if (tema === 1) peca(corpo, LENCO, '#e5243b', 0, 1.47, .005); // caipira: lenço no pescoço
  if (tema === 2) { // carnaval: máscara com pena e colar de miçangas
    peca(cabeca, MASCARA, '#ffc21a', 0, .02, .106).scale.z = .4;
    const pena = peca(cabeca, PENA, '#22a45d', .12, .1, .06); pena.rotation.z = -.7;
    peca(corpo, COLAR, '#ffc21a', 0, 1.45, .012).rotation.x = .3; const colar = peca(corpo, COLAR, '#2ec4b6', 0, 1.41, .016); colar.rotation.x = .3; colar.scale.set(1.22, 1, 1.08);
  }
  if (tema === 3) { // Festa do Divino: capa e fita vermelhas
    const capa = peca(corpo, CAPA, '#c1121f', 0, 1.06, -.13); capa.rotation.x = .08;
    const fita = peca(corpo, FAIXA, '#e5243b', 0, 1.24, .11); fita.rotation.z = .6;
  }
  if (tema === 4) { peca(cabeca, CACHIMBO, '#5a3b22', .035, -.045, .14); peca(cabeca, FORNILHO, '#3a2c22', .035, -.025, .185); } // saci: cachimbo

  g.traverse(o => { if (o.isGroup) juntas.push(o); }); for (const o of juntas) fundir(o, true); // cada parte que se mexe vira uma ou duas malhas
  const saia = p.saia ? fazerSaia(calca) : null; if (saia) corpo.add(saia); // depois de juntar as peças: ela muda de forma com as pernas
  const ajeitarSaia = () => saia?.dobrar(pernas[0].quadril.rotation.x, pernas[pernas.length - 1].quadril.rotation.x);
  g.add(sombraMole(.95, .95)); fazSombra(g);

  const altura = (x, z) => chao(x, z);
  let mirado = null, perto = 0, preso = 0; // preso: há quantos segundos anda sem chegar mais perto do destino
  let x = 0, z = 0, destino = null, fase = 0, mexe = 0, corre = 0, rapido = false, virar = 0, rota = [], fim = null, refez = true, toque = false;
  // banco: querSentar é o banco para onde está indo; assento, o banco em que está (modo: entrando, sentado ou saindo).
  // fila: pontos andados sem colisão, para entrar no banco ou sair dele; etapa: quantos pontos do trilho já passou; sente: 0 em pé, 1 sentado
  let gesto = null, tempoGesto = 0; // 0 acena, 1 dança, 2 bate palmas (gestos.js); andar interrompe
  let querSentar = null, assento = null, modo = '', fila = [], etapa = 0, sente = 0;
  // um passo de (x, z) para (nx, nz) só vale sem desnível maior que um degrau
  const pode = (nx, nz) => Math.abs(altura(nx, nz) - altura(x, z)) <= DEGRAU;
  const posicao = new THREE.Vector3();
  const por = () => { posicao.set(x, assento ? assento.chao : altura(x, z), z); g.position.copy(posicao); };

  const aj = (px, pz) => ajustar(px, pz, posicao);
  const tapa = [0, 0];
  let voo = null, depois = null; // voo: { t, de, ate, h0, h1 }; depois: para onde mandaram ir enquanto voava
  const suave = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  // o corpo do voo: rodopia de costas pelo ar, cai estirado, quica, fica um pouco no chão, senta e se levanta
  function voar(dt) {
    voo.t += dt; const t = voo.t, { de, ate, h0, h1 } = voo, cai = NO_AR + QUIQUE, ergue = cai + ESTIRADO, mix = (a, b, k) => a + (b - a) * k;
    const k = t < NO_AR ? t / NO_AR * .88 : .88 + .12 * (1 - (1 - Math.min(1, (t - NO_AR) / QUIQUE)) ** 2); // o quique ainda escorrega um pouco
    x = mix(de[0], ate[0], k); z = mix(de[1], ate[1], k); posicao.set(x, mix(h0, h1, k), z); g.position.copy(posicao);
    virar = Math.atan2(de[0] - ate[0], de[1] - ate[1]); // de frente para quem bateu: voa de costas
    const giro = Math.atan2(Math.sin(virar - g.rotation.y), Math.cos(virar - g.rotation.y)); g.rotation.y += giro * Math.min(1, dt * 14);
    const u = Math.min(1, t / NO_AR), q = Math.min(1, Math.max(0, (t - NO_AR) / QUIQUE)), CHAO = .14, s = Math.max(0, Math.min(1, (t - ergue) / LEVANTA));
    const senta = suave(s, 0, .4), junta_ = suave(s, .35, .6), pe = suave(s, .55, 1); // três tempos para levantar
    let inclina = t < NO_AR ? -Math.PI * 2.5 * (1 - (1 - u) ** 1.3) : -Math.PI / 2; // uma volta e um quarto para trás
    let quadril_ = t < NO_AR ? mix(.93, CHAO, u) + 4 * 2.6 * u * (1 - u) : CHAO + 4 * .28 * q * (1 - q);
    if (s) { inclina = mix(-Math.PI / 2, -.1, senta) + junta_ * (1 - pe) * .6 + .1 * pe; quadril_ = mix(CHAO, .93, pe); }
    corpo.rotation.set(inclina, 0, t < NO_AR ? Math.sin(u * Math.PI) * .35 : 0);
    corpo.position.set(0, quadril_, 0).sub(eixo.set(0, .93, 0).applyEuler(corpo.rotation)); // gira pelo quadril, não pelos pés
    const mole = t < NO_AR ? Math.min(1, u * 6) : (1 - q) * .5, dobra = pe < 1 ? Math.acos(Math.min(1, quadril_ / .93)) : 0; // mole: braços e pernas à solta
    pernas.forEach(({ quadril, joelho }, i) => {
      const l = i ? 1 : -1, b = Math.sin(t * 13 + i * 2.4) * mole;
      quadril.rotation.x = s ? mix(mix(0, -1.45, senta), -dobra - inclina, junta_) : -.35 * mole + b * .7;
      joelho.rotation.x = s ? mix(senta * .15, dobra * 2, junta_) : .15 + .6 * mole + b * .4; quadril.rotation.z = l * .22 * (1 - junta_);
    });
    bracos.forEach(({ ombro, cotovelo }, i) => {
      const l = i ? 1 : -1, b = Math.sin(t * 15 + i * 1.9) * mole;
      ombro.rotation.set(s ? mix(senta * .5, 0, pe) : -.4 * mole + b, 0, l * mix(mix(1.35, .35, senta), .1, pe) + b * .5); // no chão, de braços abertos
      cotovelo.rotation.set(mix(-.25 - .4 * mole, -.2, pe), 0, 0);
    });
    if (t < VOO) return;
    voo = null; pernas.forEach(({ quadril }) => { quadril.rotation.z = 0; }); mexe = 0;
    if (depois) { const d = depois; depois = null; eu.ir(...d); }
  }
  const eixo = new THREE.Vector3();
  const eu = {
    posicao, grupo: g, altura, perfil: p, ajeitarSaia, pressa: 1, preso: 0, ia: null, // pressa, preso e ia (para onde o último aviso mandou): só nos bonecos dos outros
    topo(v) { v.setFromMatrixPosition(cabeca.matrixWorld); v.y += (ALTO_CABECA[p.chapeu] ?? .28) * g.scale.y + .04; return v; }, // logo acima da cabeça (ou do chapéu), em pé, sentado ou voando
    get destino() { return voo ? depois?.slice(0, 2) || voo.ate : fim || destino || [x, z]; },
    get voando() { return !!voo; },
    get movendo() { return !!destino || fila.length > 0; },
    get banco() { return modo === 'saindo' ? null : assento || querSentar; }, // para os outros verem
    get sentado() { return modo === 'entrando' || modo === 'sentado'; },
    get origem() { return voo ? voo.ate : modo === 'saindo' ? assento.trilho[0] : [x, z]; }, // de onde sai andando (levantando: da frente do banco)
    gesto(n) { if (voo) return; if (n === 0 || n === 1 || n === 2) { gesto = n; tempoGesto = 0; } },
    olhar(a) { virar = a; }, // vira parado (teclado)
    // sai voando de um ponto e cai no outro
    voar(de, ate) {
      destino = fim = querSentar = assento = gesto = depois = null; rota = fila = []; modo = ''; sente = 0; tapa[0] = tapa[1] = 0;
      voo = { t: 0, de, ate, h0: altura(...de), h1: altura(...ate) };
    },
    // levou uma mãozada de bonecão: sai voando e cai longe (devolve { de, ate }); sem lugar livre para cair, só é empurrado (vx, vz em m/s)
    // e escorrega até parar. Quem está sentado não sai do banco
    tapa(vx, vz) {
      if (modo || voo) return null;
      const de = [x, z], ate = queda(altura, x, z, vx, vz); if (ate) { this.voar(de, ate); return { de, ate }; }
      tapa[0] = vx; tapa[1] = vz; destino = fim = null; rota = []; return null;
    },
    colocar(px, pz) { if (voo) corpo.rotation.set(0, 0, 0); voo = depois = null; [x, z] = aj(px, pz); destino = fim = querSentar = assento = null; rota = fila = []; modo = ''; sente = 0; por(); },
    // vai até a frente do banco e senta; devolve onde vai parar antes de sentar
    sentar(a) { if (voo) return this.ir(...a.trilho[0]); this.ir(...a.trilho[0]); querSentar = a; return a.trilho[0]; },
    // já sentado (quem chega na sala e vê alguém sentado)
    sentarJa(a) {
      voo = depois = null; destino = fim = querSentar = null; rota = fila = []; assento = a; modo = 'sentado'; sente = 1; etapa = a.trilho.length;
      [x, z] = a.trilho[a.trilho.length - 1]; virar = g.rotation.y = a.giro; por();
    },
    // toque: vai pelo caminho mais curto, contornando o que estiver no meio e subindo ou descendo as escadas por onde der
    // (o teclado anda reto e para ao bater)
    ir(px, pz, correr = false, direto = false) {
      if (voo) { if (!direto) depois = [px, pz, correr]; return [px, pz]; } // no ar ou no chão: vai depois de se levantar
      querSentar = null;
      // sentado: levanta e sai do banco pelo mesmo caminho por onde entrou; o resto do caminho começa na frente do banco
      if (assento && modo !== 'saindo') { fila = assento.trilho.slice(0, etapa).reverse(); modo = 'saindo'; }
      const de = assento ? assento.trilho[0] : [x, z];
      fim = aj(px, pz); rapido = correr; refez = direto; toque = !direto;
      rota = direto ? [fim] : caminho(altura, de, fim) || [fim];
      fim = rota[rota.length - 1]; // tocou numa parede: o anel fica onde ele vai parar
      destino = rota.shift();
      return fim;
    },
    // soltou a tecla: para onde está (quem vai por toque segue até o destino)
    soltarTecla() { if (toque || !destino || modo) return false; destino = fim = null; rota = []; return true; },
    // dt em segundos
    andar(dt) {
      if (voo) { voar(dt); ajeitarSaia(); return; }
      if (Math.hypot(tapa[0], tapa[1]) > .05) {
        const [nx, nz] = aj(x + tapa[0] * dt, z + tapa[1] * dt); if (pode(nx, nz)) { x = nx; z = nz; } else tapa[0] = tapa[1] = 0;
        const k = Math.exp(-dt * 3.5); tapa[0] *= k; tapa[1] *= k; mexe = Math.max(mexe, .6); fase += dt * 9; // tropeça para trás
      }
      const vel = (rapido ? CORRIDA : PASSO) * eu.pressa;
      const meta = modo === 'sentado' ? 1 : 0;
      if (sente !== meta) sente = meta > sente ? Math.min(1, sente + dt * 2.2) : Math.max(0, sente - dt * 2.2);
      if (fila.length) {
        // entrando no banco ou saindo dele (sem colisão: passa rente ao banco); para sair, antes levanta
        if (modo === 'entrando' || sente === 0) {
          let resta = PASSO * .7 * dt;
          while (resta > 0 && fila.length) {
            const [tx, tz] = fila[0], dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz);
            if (modo === 'entrando' && d <= .8) virar = assento.giro; // o último passo é de costas para o assento
            else if (d > .01) virar = Math.atan2(dx, dz);
            if (d <= resta) { x = tx; z = tz; resta -= d; fila.shift(); etapa++; } else { x += dx / d * resta; z += dz / d * resta; resta = 0; }
          }
          if (!fila.length) { if (modo === 'entrando') modo = 'sentado'; else { modo = ''; assento = null; } }
          fase += dt * PASSO * .7 * 3.5; // entrando ou saindo do banco, mais devagar
        }
      } else if (destino) {
        // o quadro pode ser longo (celular lento): anda em passos de no máximo 8 cm, para a colisão ser igual em qualquer aparelho
        const total = vel * dt, n = Math.max(1, Math.ceil(total / .08)), p = total / n;
        const proximo = () => { destino = rota.shift() || null; if (!destino) fim = null; };
        for (let s = 0; s < n && destino; s++) {
          const dx = destino[0] - x, dz = destino[1] - z, d = Math.hypot(dx, dz);
          if (d <= p) { if (pode(...destino)) [x, z] = destino; proximo(); continue; }
          // um passo virado de ang (radianos) da direção do destino; null se bate
          const passo = ang => {
            const c = Math.cos(ang), sn = Math.sin(ang), [qx, qz] = aj(x + (dx * c - dz * sn) / d * p, z + (dx * sn + dz * c) / d * p);
            return Math.hypot(qx - x, qz - z) >= p * .3 && pode(qx, qz) && Math.hypot(destino[0] - qx, destino[1] - qz) < d ? [qx, qz] : null;
          };
          // no toque, raspando numa quina (banco, parede): escorrega de lado em vez de parar
          let [nx, nz] = aj(x + dx / d * p, z + dz / d * p);
          if (toque && (Math.hypot(nx - x, nz - z) < p * .3 || !pode(nx, nz))) { const q = passo(.5) || passo(-.5) || passo(1) || passo(-1); if (q) [nx, nz] = q; }
          // bateu em algo (obstáculo, canteiro, parede ou desnível): no toque refaz o caminho dali uma vez;
          // senão para onde está, em vez de ficar tentando e quicando
          if (Math.hypot(nx - x, nz - z) < p * .3 || !pode(nx, nz)) {
            if (!refez && fim) { refez = true; rota = caminho(altura, [x, z], fim) || []; proximo(); } else { destino = fim = null; rota = []; }
          } else { virar = Math.atan2(nx - x, nz - z); x = nx; z = nz; }
        }
        // raspando num obstáculo sem sair do lugar: no toque tenta outro caminho uma vez; senão desiste e para
        if (destino) {
          const d = Math.hypot(destino[0] - x, destino[1] - z); if (destino !== mirado) { mirado = destino; perto = Infinity; preso = 0; }
          if (d < perto - .05) { perto = d; preso = 0; }
          else if ((preso += dt) > .7) { if (!refez && fim) { refez = true; rota = caminho(altura, [x, z], fim) || []; proximo(); } else { destino = fim = null; rota = []; } }
        }
        fase += dt * vel * (rapido ? 2.1 : 3.5); // passos do tamanho certo para a velocidade: o pé não escorrega no chão
      }
      // chegou na frente do banco: entra
      if (querSentar && !destino && !fila.length) {
        const [cx, cz] = querSentar.trilho[0];
        if (Math.hypot(cx - x, cz - z) < .6) { assento = querSentar; modo = 'entrando'; fila = assento.trilho.slice(1); etapa = 1; }
        querSentar = null;
      }
      if (modo === 'sentado') virar = assento.giro;
      // vira devagar, pelo caminho mais curto
      const giro = Math.atan2(Math.sin(virar - g.rotation.y), Math.cos(virar - g.rotation.y));
      g.rotation.y += giro * Math.min(1, dt * 12);
      // o balanço entra e sai aos poucos: ao parar, as pernas voltam juntas devagar, sem estalo
      const andando = !!(destino || fila.length); mexe += ((andando ? 1 : 0) - mexe) * Math.min(1, dt * (andando ? 10 : 6));
      corre += ((andando && rapido ? 1 : 0) - corre) * Math.min(1, dt * 6); const anda = 1 - corre; // passa de andar para correr aos poucos
      const amplo = (.7 + .3 * corre) * mexe, b = Math.sin(fase) * amplo;
      pernas.forEach(({ quadril, joelho }, i) => {
        // positivo: a perna vai para trás. Correndo, a coxa sobe mais à frente do que vai para trás
        const p = fase + (i ? Math.PI : 0); quadril.rotation.x = (Math.sin(p) * (.525 * anda + .62 * corre) - .22 * corre) * mexe;
        if (saci) { quadril.rotation.x = -.25 * mexe - Math.cos(fase) * .3 * amplo; joelho.rotation.x = .35 * mexe + Math.cos(fase) * .45 * amplo; return; }
        // andando, o joelho dobra quando o pé sai do chão e vem para a frente, e só um pouco quando pisa;
        // correndo, o calcanhar sobe quase até o quadril e a perna de apoio amortece a pisada
        const andar = (Math.max(0, -Math.cos(p + .2)) ** 1.5 * 1.1 + .08) * .7, correr = Math.max(0, -Math.cos(p + .5)) ** 1.2 * 1.9 + Math.max(0, Math.cos(p)) * .3 + .1;
        joelho.rotation.x = (andar * anda + correr * corre) * mexe;
      });
      corpo.rotation.y = -b * (.09 + .05 * corre); corpo.rotation.z = 0; // os ombros giram contra o quadril
      bracos.forEach(({ ombro, cotovelo }, i) => {
        const a = (i ? b : -b) * (.62 + .18 * corre); ombro.rotation.z = (i ? .1 : -.1) * (1 - .4 * corre); cotovelo.rotation.z = 0; ombro.rotation.x = a;
        // andando, o braço que vai à frente dobra mais o cotovelo; correndo, cotovelo em ângulo reto, bombeando
        cotovelo.rotation.x = -.2 - ((.12 + Math.max(0, -a) * .5) * anda + (1.25 + Math.max(0, -a) * .3) * corre) * mexe;
      });
      corpo.rotation.x = (.04 * anda + .2 * corre) * mexe; // inclina para a frente (bem mais correndo)
      // andando, sobe no meio do passo e desce quando o pé pisa; correndo é o contrário: no alto entre uma passada e outra (os dois pés no ar)
      corpo.position.y = ((Math.abs(Math.cos(fase)) * .045 - .022) * anda + (Math.abs(Math.sin(fase)) * .085 - .035) * corre) * mexe;
      corpo.position.x = -Math.cos(fase) * (.018 * anda + .006 * corre) * mexe; // o peso passa de um pé para o outro
      if (saci && (destino || fila.length)) corpo.position.y = Math.max(0, Math.sin(fase)) * (rapido ? .3 : .2) - .03;
      // sentado: coxas para a frente, canelas para baixo, mãos nas coxas e o quadril na altura do assento
      if (sente > 0 && assento) {
        const e = sente * sente * (3 - 2 * sente), quadril = (assento.y - assento.chao) / g.scale.y + .075 - .93;
        const ir = (o, alvo) => { o.rotation.x += (alvo - o.rotation.x) * e; };
        const noChao = assento.y - assento.chao < .3; // sentado no chão (o cinema do coreto): joelhos dobrados para cima e as mãos neles
        pernas.forEach(({ quadril: q, joelho }) => { ir(q, noChao ? -2.2 : -Math.PI / 2); ir(joelho, noChao ? 1.5 : Math.PI / 2); });
        bracos.forEach(({ ombro, cotovelo }) => { ir(ombro, noChao ? -1 : -.45); ir(cotovelo, noChao ? -.35 : -.75); });
        corpo.position.y += (quadril - corpo.position.y) * e;
      }
      if (gesto !== null) {
        tempoGesto += dt; const t = tempoGesto, dura = [3, 9, 4][gesto], f = Math.min(1, t * 4, (dura - t) * 4); // entra e sai aos poucos
        if (t >= dura || destino || fila.length || (gesto === 1 && assento)) gesto = null;
        else {
          const ir = (o, eixo, alvo) => { o.rotation[eixo] += (alvo - o.rotation[eixo]) * f; };
          if (gesto === 0) { const { ombro, cotovelo } = bracos[1]; ir(ombro, 'x', 0); ir(ombro, 'z', 2.55); ir(cotovelo, 'x', 0); ir(cotovelo, 'z', .25 + Math.sin(t * 10) * .45); }
          if (gesto === 2) bracos.forEach(({ ombro, cotovelo }, i) => { const l = i ? 1 : -1; ir(ombro, 'x', -1.05); ir(ombro, 'z', -l * (.33 - .26 * Math.abs(Math.sin(t * 8)))); ir(cotovelo, 'x', -.7); });
          if (gesto === 1) {
            const b = Math.sin(t * 6.2);
            corpo.position.y += Math.abs(b) * .06 * f; corpo.rotation.y = Math.sin(t * 3.1) * .55 * f; corpo.rotation.z = b * .07 * f;
            bracos.forEach(({ ombro, cotovelo }, i) => { const l = i ? 1 : -1; ir(ombro, 'x', -1.5 + b * l * .9); ir(ombro, 'z', l * .45); ir(cotovelo, 'x', -1.1); });
            pernas.forEach(({ quadril, joelho }, i) => { const p = Math.max(0, i ? b : -b); ir(quadril, 'x', -p * .75); ir(joelho, 'x', p * 1.15); });
          }
        }
      }
      ajeitarSaia(); por();
    },
    remover() { cena.remove(g); semSombra(g); g.traverse(o => o.geometry?.dispose()); PESSOAS.delete(eu); },
  };
  PESSOAS.add(eu);
  return eu;
}

// o banco que veio de outra pessoa: confere antes de usar (trilho curto, números de verdade)
const numero = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e4;
function bancoValido(b) {
  if (!b || !Array.isArray(b.trilho) || b.trilho.length < 2 || b.trilho.length > 4 || ![b.y, b.giro, b.chao].every(numero)) return null;
  if (!b.trilho.every(q => Array.isArray(q) && q.length === 2 && q.every(numero))) return null;
  if (b.trilho.some((q, i) => i && Math.hypot(q[0] - b.trilho[i - 1][0], q[1] - b.trilho[i - 1][1]) > 12) || Math.abs(b.y - b.chao) > 2) return null;
  return { trilho: b.trilho.map(([x, z]) => [x, z]), y: b.y, giro: b.giro, chao: b.chao };
}

// o passeio: o meu boneco (com o anel amarelo) e os das outras pessoas que estão passeando (sala.js)
// aoMudar(): a lista de pessoas na sala mudou (chegou, saiu ou trocou de visual)
// chao(x, z): altura do piso onde se pisa; obstaculos: círculos { x, z, r }
// filme: { estado(), receber(f) } do cinema do coreto (projetor.js)
// aoFalar(id, n, texto): alguém falou: n = número da frase pronta, ou texto livre (já conferido pela moderação) quando n é null
export function passeio(cena, { chao, obstaculos, bloqueio }, perfilInicial, aoMudar, aoFalar, filme) {
  OBSTACULOS = obstaculos; BLOQUEIO = bloqueio || BLOQUEIO; grade = null;
  let perfil = limparPerfil(perfilInicial), eu = boneco(cena, chao, perfil);
  // cada um começa num ponto do anel, para não nascerem um em cima do outro
  const a = Math.atan2(.42, .9) + 1.25 + (Math.random() - .5) * .5; // em volta do coreto, ao lado da escada (que dá para a Matriz)
  eu.colocar(1.5 + Math.cos(a) * 8.4, 5 + Math.sin(a) * 8.4);
  const sob = anel(cena, .45, .62, '#ffc21a'), alvo = anel(cena, .3, .45, '#ffffff');
  const gente = new Map(); // id → boneco
  // troca o boneco por outro com o visual novo, no mesmo lugar e virado para o mesmo lado
  const refazer = (velho, novo) => {
    const b = boneco(cena, chao, novo); velho.remover(); // o velho sai antes, para o novo não ser empurrado por ele
    b.colocar(velho.posicao.x, velho.posicao.z); b.grupo.rotation.y = velho.grupo.rotation.y; b.olhar(velho.grupo.rotation.y);
    b.grupo.visible = velho.grupo.visible; return b;
  };
  // quem já está na praça não pula para o ponto do aviso: vai andando de onde está (mais ligeiro, se ficou para trás).
  // Só pula se estiver longe demais, ou se parou preso no caminho por dois avisos seguidos
  const LONGE = 22, daqui = (p, [x, z]) => Math.hypot(p.posicao.x - x, p.posicao.z - z);
  const chegar = (p, de, novo) => { const d = daqui(p, de); p.preso = d > 1.2 && !p.movendo && p.ia && daqui(p, p.ia) > 1.2 ? p.preso + 1 : 0; if (novo || d > LONGE || p.preso > 1) { p.colocar(...de); p.preso = 0; } };
  const mesmoBanco = (a, b) => !!a && a.trilho.at(-1).every((n, i) => Math.abs(n - b.trilho.at(-1)[i]) < .05);
  let espera = null; // montando um vídeo: id → último aviso (null: saiu), para ninguém pular no meio da cena
  const recebe = {
    estado: () => ({ de: eu.origem, para: eu.destino, perfil, banco: eu.banco, sentado: eu.sentado, filme: filme.estado() }),
    filme: f => filme.receber(f),
    chegou(id, e) {
      filme.receber(e.filme); if (espera) { espera.set(id, e); return; }
      const novo = limparPerfil(e.perfil);
      let p = gente.get(id), mudou = false;
      if (!p) { p = boneco(cena, chao, novo); gente.set(id, p); mudou = true; }
      else if (visual(p.perfil) !== visual(novo)) { p = refazer(p, novo); gente.set(id, p); mudou = true; }
      else if (p.perfil.nome !== novo.nome) { p.perfil.nome = novo.nome; mudou = true; }
      const banco = bancoValido(e.banco);
      if (banco && mesmoBanco(p.banco, banco)) { /* já está nele, ou indo */ }
      else if (banco && e.sentado === true) p.sentarJa(banco);
      else if (banco) { if (!p.banco) chegar(p, e.de, mudou); p.sentar(banco); }
      else { // sentado: levanta e sai
        if (!p.banco && !p.voando) chegar(p, e.de, mudou);
        const falta = Math.hypot(e.para[0] - e.de[0], e.para[1] - e.de[1]), atras = daqui(p, e.para) - falta;
        p.ir(...e.para, falta > 12 || atras > .8); p.pressa = Math.min(2, Math.max(1, 1 + (atras - .8) * .15)); p.ia = e.para;
      }
      if (mudou) aoMudar();
    },
    voou(id, de, ate) { if (!espera && Math.hypot(ate[0] - de[0], ate[1] - de[1]) < VOO_MAX && dentro(...de) && dentro(...ate)) gente.get(id)?.voar(de, ate); },
    falou: aoFalar,
    saiu(id) { if (espera) { espera.set(id, null); return; } const p = gente.get(id); if (!p) return; p.remover(); gente.delete(id); aoMudar(); },
  };
  const rede = sala(recebe);

  return {
    // o vídeo (video.js): os bonecos das outras pessoas; congelar(true) segura os avisos da rede até congelar(false)
    outros: () => [...gente.values()].map(p => ({ grupo: p.grupo, depois() { p.posicao.copy(p.grupo.position); p.ajeitarSaia(); } })),
    congelar(sim) { if (sim) { espera ||= new Map(); return; } const avisos = espera || []; espera = null; for (const [id, e] of avisos) if (e) recebe.chegou(id, e); else recebe.saiu(id); },
    get posicao() { return eu.posicao; },
    tapa(vx, vz) { const v = eu.tapa(vx, vz); if (v) { alvo.visible = false; rede.voar(v.de, v.ate); } }, // os outros também veem o voo
    onde: id => (id === null ? eu : gente.get(id))?.posicao,
    topo: (id, v) => (id === null ? eu : gente.get(id))?.topo(v), // onde ficam o balão e o apelido
    // quem está na sala: [{ id, nome }]
    pessoas: () => [...gente].map(([id, p]) => ({ id, nome: p.perfil.nome })),
    perto: (alcance = ALCANCE) => [...gente.values()].some(p => p.posicao.distanceTo(eu.posicao) < alcance),
    dizer: rede.dizer,
    gesto: (id, n) => (id === null ? eu : gente.get(id))?.gesto(n), // id null: o meu
    passarFilme: rede.passarFilme,
    get perfil() { return perfil; },
    // muda o meu visual (e avisa os outros, se já estiver na sala)
    vestir(novo) {
      const limpo = limparPerfil(novo);
      if (JSON.stringify(limpo) === JSON.stringify(perfil)) return;
      const refaz = visual(limpo) !== visual(perfil);
      perfil = limpo; if (refaz) eu = refazer(eu, perfil); else eu.perfil.nome = perfil.nome;
      rede.avisar();
    },
    get movendo() { return eu.movendo; },
    get voando() { return eu.voando; },
    get sentado() { return !!eu.banco; }, // no banco ou no chão (ou indo sentar)
    get rumo() { return eu.grupo.rotation.y; }, // para onde o boneco está virado
    get grupo() { return eu.grupo; },
    acompanhar() { eu.posicao.copy(eu.grupo.position); eu.ajeitarSaia(); }, // o vídeo (video.js) pôs o boneco numa pose: o resto vai junto
    olhar: a => eu.olhar(a),
    // aparece na praça (só para mim); entrar() é que põe na sala, depois de escolher o perfil
    mostrar(sim) {
      eu.grupo.visible = sob.visible = sim;
      if (!sim) { rede.sair(); eu.colocar(eu.posicao.x, eu.posicao.z); alvo.visible = false; }
    },
    entrar() { rede.entrar(); },
    // aparece direto em (px, pz), virado para rumo
    pular(px, pz, rumo) { eu.colocar(px, pz); eu.olhar(rumo); eu.grupo.rotation.y = rumo; alvo.visible = false; rede.avisar(); },
    // os anéis do chão (embaixo do boneco e no destino): sem eles enquanto se grava uma cena
    marcas(sim) { sob.material.visible = alvo.material.visible = sim; },
    // vai até perto de quem está na sala (um passo e meio antes, para não ficar em cima)
    irAte(id) {
      const p = gente.get(id); if (!p) return false;
      const dx = p.posicao.x - eu.posicao.x, dz = p.posicao.z - eu.posicao.z, d = Math.hypot(dx, dz) || 1, parar = Math.min(1.6, d);
      this.ir(p.posicao.x - dx / d * parar, p.posicao.z - dz / d * parar, { correr: d > 25 });
      return true;
    },
    // tocou num banco (praça ou igreja): vai até a frente dele, a u metros do meio, e senta
    sentar(b, u) {
      const a = b.assento(Math.max(-b.uso, Math.min(b.uso, u))), [cx, cz] = eu.sentar(a);
      alvo.position.set(cx, a.chao + .05, cz); alvo.visible = true;
      rede.avisar();
    },
    soltarTecla() { if (eu.soltarTecla()) rede.avisar(); },
    // teclado: sem o anel do destino (ele muda a cada passo)
    ir(px, pz, { teclado = false, correr = false } = {}) {
      const [x, z] = eu.ir(px, pz, correr || (!teclado && Math.hypot(px - eu.posicao.x, pz - eu.posicao.z) > 25), teclado);
      if (!teclado) { alvo.position.set(x, eu.altura(x, z) + .05, z); alvo.visible = true; }
      rede.avisar();
    },
    andar(dt) {
      eu.andar(dt); for (const p of gente.values()) p.andar(dt);
      sob.position.set(eu.posicao.x, eu.posicao.y + .08, eu.posicao.z);
      if (alvo.visible && Math.hypot(alvo.position.x - eu.posicao.x, alvo.position.z - eu.posicao.z) < .3) alvo.visible = false;
    },
  };
}
