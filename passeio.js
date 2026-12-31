// "Passear": o visitante controla o próprio bonequinho na Praça Oswaldo Cruz. Toque no chão e ele vai até lá.
// Quem está passeando vê os bonecos uns dos outros (sala.js). Nada é gravado.
import * as THREE from 'three';
import { sala } from './sala.js';
import { fazSombra, semSombra } from './sombras.js';
import { limparPerfil } from './perfil.js';
import { comTraje } from './xerife.js';
import { carregar, corpoNovo, NO_AR, QUIQUE, VOO, DURA } from './corpo.js';
import { corpoAntigo } from './corpo-antigo.js';
import { melhoria, aoMudar as aoTrocarMelhoria } from './melhorias.js';

// as formas do boneco novo; sem elas (navegador antigo, rede ruim), fica o boneco simples
let temNovo = false, pedido = null;
// baixa as formas em segundo plano (cidade.js diz quando); chegando, todos trocam de corpo sem sair do lugar
export const baixarCorpos = () => (pedido ||= carregar().then(() => { temNovo = true; trocarCorpos(); }, e => { console.warn('sem o corpo novo:', e); pedido = null; }));
const trocarCorpos = () => { for (const b of PESSOAS) b.trocarCorpo?.(); };
const usaNovo = () => temNovo && !!melhoria.bonecos.value;

// onde se pode andar (x, z em metros): o miolo da praça e as ruas em volta, até a frente dos casarões (casario.js)
// e o largo da Matriz com a pracinha à esquerda dela (a igreja e o coreto barram pela altura: escadas.js)
export const AREA = [[-22, -24], [-4, -29], [32, -13], [37, -8], [60, 3], [66, 11], [56, 30], [40, 42], [22, 36], [16, 40], [6, 40], [-31, 22], [-40, 17.5], [-34, 3]];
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
export const ondeSeAnda = dentro;
export function ampliar(pol) { AREAS.push(pol); grade = null; }

const VOO_MAX = 9; // metros: o voo mais longo que se aceita da rede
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

// quanto o ponto está dentro de um obstáculo parado, em metros (num canteiro, 1; 0: livre)
function invade(x, z) {
  if (BLOQUEIO(x, z)) return 1;
  let mais = 0; for (const o of OBSTACULOS) { const dx = x - o.x, dz = z - o.z, d = dx * dx + dz * dz; if (d < o.r * o.r) mais = Math.max(mais, o.r - Math.sqrt(d)); } return mais;
}

// leva o ponto para onde dá para pisar. Sair de um obstáculo pode cair em outro (banco encostado no canteiro): repete até ficar livre
function ajustar(x, z, quem) {
  for (let k = 0; k < 4; k++) { [x, z] = empurrar(x, z, quem); if (invade(x, z) < .02) break; }
  return [x, z];
}
function empurrar(x, z, quem) {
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
// Cada célula só é olhada quando um caminho passa por ela: olhar todas de uma vez travava o celular no primeiro toque. O resto se adianta aos poucos (adiantarCaminhos)
let grade = null; // começa na primeira vez que precisa (e do zero se a área de andar mudar)
// dá para ficar em (x, z)? folga de um palmo dos obstáculos e dos canteiros. A conta barata, dos círculos, vem primeiro
const longeDeTudo = (x, z) => OBSTACULOS.every(o => { const dx = x - o.x, dz = z - o.z, r = o.r + .1; return dx * dx + dz * dz > r * r; }); // sem Math.hypot, que é lento: o caminho passa aqui milhares de vezes
export const livre = (x, z) => dentro(x, z) && longeDeTudo(x, z) && !BLOQUEIO(x, z) && !BLOQUEIO(x + .08, z) && !BLOQUEIO(x - .08, z) && !BLOQUEIO(x, z + .08) && !BLOQUEIO(x, z - .08); // o bloqueio já tem a folga do corpo
function montarGrade() {
  const todos = AREAS.flat();
  const x0 = Math.min(...todos.map(a => a[0])), z0 = Math.min(...todos.map(a => a[1])), nx = Math.ceil((Math.max(...todos.map(a => a[0])) - x0) / CEL) + 1, nz = Math.ceil((Math.max(...todos.map(a => a[1])) - z0) / CEL) + 1;
  const ok = new Uint8Array(nx * nz); // 0: não visto, 1: livre, 2: ocupado
  const pode = n => (ok[n] ||= livre(x0 + (n % nx) * CEL, z0 + ((n / nx) | 0) * CEL) ? 1 : 2) === 1;
  // altura de cada célula e se cada um dos 8 passos dela dá (0: não visto, 1: dá, 2: não dá); guardados entre um toque e outro
  return { x0, z0, nx, nz, ok, pode, alt: new Float32Array(nx * nz).fill(NaN), passo: new Uint8Array(nx * nz * 9) };
}
// olha de antemão as células que faltam, uma por passo, para o primeiro toque já achar tudo pronto (cidade.js chama nas folgas)
export function* adiantarCaminhos() {
  const g = grade ||= montarGrade();
  for (let n = 0; n < g.ok.length && g === grade; n++) if (!g.ok[n]) { g.pode(n); yield; }
}
// o chão ou os obstáculos mudaram perto de (x, z) (a porta da igreja, o telão do coreto): esquece a grade só ali
export function mudouChao(x, z, r) {
  if (!grade) return;
  const { x0, z0, nx, nz, ok, alt, passo } = grade, c = Math.ceil(r / CEL) + 1;
  const i0 = Math.round((x - x0) / CEL), k0 = Math.round((z - z0) / CEL);
  for (let k = Math.max(0, k0 - c); k <= Math.min(nz - 1, k0 + c); k++) for (let i = Math.max(0, i0 - c); i <= Math.min(nx - 1, i0 + c); i++) {
    const n = k * nx + i; ok[n] = 0; alt[n] = NaN; passo.fill(0, n * 9, n * 9 + 9);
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
  const { x0, z0, nx, nz, pode, alt, passo } = grade ||= montarGrade();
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
        if (i < 0 || k < 0 || i >= nx || k >= nz) continue;
        const cx = x0 + i * CEL, cz = z0 + k * CEL, d = Math.hypot(cx - x, cz - z);
        if (d < dm && pode(k * nx + i) && liga(x, z, h0, cx, cz)) { dm = d; melhor = k * nx + i; }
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
      const m = k * nx + i; if (fechado[m] || !pode(m)) continue;
      if (di && dk && !(pode(nk * nx + i) && pode(k * nx + ni))) continue; // não corta canto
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
  while (i < pts.length - 1) { let j = i + 1; while (j < pts.length - 1 && Math.hypot(pts[j + 1][0] - pts[i][0], pts[j + 1][1] - pts[i][1]) < 30 /* mais longe, a conta pesava */ && visivel(altura, pts[i], pts[j + 1], i ? 0 : .5)) j++; fora.push(pts[j]); i = j; }
  return fora;
}

// o visual sem o apelido: mudar só o apelido não pede um boneco novo
const visual = ({ nome, ...resto }) => JSON.stringify(resto);

const anel = (cena, r1, r2, cor) => {
  const o = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .95, depthWrite: false }));
  cena.add(o); o.visible = false; return o;
};

// um boneco que anda: o meu e o de cada pessoa na sala. chao(x, z): altura do piso; perfil: corpo, cores, chapéu e tema (perfil.js)
// alguém foi atingido em (x, z), a menos de r metros, com a velocidade (vx, vz): cai longe, levanta e volta para onde estava. Devolve quantos atingiu; o xerife conta, mas fica de pé
export function derrubar(x, z, r, vx, vz, menos) {
  let n = 0; for (const o of PESSOAS) { if (o.posicao === menos || o.voando || !o.grupo.visible || Math.hypot(o.posicao.x - x, o.posicao.z - z) > r) continue; const de = [o.posicao.x, o.posicao.z]; if (o.perfil.xerife !== 1 && o.tapa(vx, vz)) o.ir(...de); n++; }
  return n;
}
export function boneco(cena, chao, perfil) {
  const p = limparPerfil(perfil); let c, g, novo; // c: o corpo (o novo ou o simples); g: o grupo dele na praça
  const vestir = () => {
    const antes = c, de = g; novo = usaNovo(); c = (novo ? corpoNovo : corpoAntigo)(p); g = c.grupo;
    if (antes) { g.position.copy(de.position); g.rotation.copy(de.rotation); g.visible = de.visible; semSombra(de); antes.remover(); }
    cena.add(g); fazSombra(g);
  };
  vestir();

  const altura = (x, z) => chao(x, z);
  let vaiX = 0, vaiZ = 0, raspa = 0, ladoLivre = 1; // para onde vem andando, na média do último instante; raspa: por quanto tempo a média ainda vale; ladoLivre: para que lado escorregou por último
  let mirado = null, perto = 0, preso = 0; // preso: há quantos segundos anda sem chegar mais perto do destino
  let x = 0, z = 0, destino = null, fase = 0, mexe = 0, corre = 0, rapido = false, virar = 0, rota = [], fim = null, refez = true, toque = false;
  // banco: querSentar é o banco para onde está indo; assento, o banco em que está (modo: entrando, sentado ou saindo).
  // fila: pontos andados sem colisão, para entrar no banco ou sair dele; etapa: quantos pontos do trilho já passou; sente: 0 em pé, 1 sentado
  let gesto = null, tempoGesto = 0; // 0 acena, 1 dança, 2 bate palmas (gestos.js); andar interrompe
  let querSentar = null, assento = null, modo = '', fila = [], etapa = 0, sente = 0;
  // um passo de (x, z) para (nx, nz) só vale sem desnível maior que um degrau e sem entrar num obstáculo (quem já está dentro pode sair)
  const pode = (nx, nz) => { if (!(Math.abs(altura(nx, nz) - altura(x, z)) <= DEGRAU)) return false; const i = invade(nx, nz); return i < .03 || i <= invade(x, z); };
  const posicao = new THREE.Vector3();
  const por = () => { posicao.set(x, assento ? assento.chao : altura(x, z), z); g.position.copy(posicao); if (eu.oculto) g.position.y -= 60; }; // dentro de um bonecão, o corpo fica guardado embaixo do chão

  const aj = (px, pz) => ajustar(px, pz, posicao);
  const tapa = [0, 0];
  let voo = null, depois = null; // voo: { t, de, ate, h0, h1 }; depois: para onde mandaram ir enquanto voava
  // o voo: aqui, por onde ele vai; a pose de cada instante é do corpo.js
  function voar(dt) {
    voo.t += dt; const t = voo.t, { de, ate, h0, h1 } = voo, mix = (a, b, k) => a + (b - a) * k;
    const k = t < NO_AR ? t / NO_AR * .88 : .88 + .12 * (1 - (1 - Math.min(1, (t - NO_AR) / QUIQUE)) ** 2); // o quique ainda escorrega um pouco
    x = mix(de[0], ate[0], k); z = mix(de[1], ate[1], k); posicao.set(x, mix(h0, h1, k), z); g.position.copy(posicao);
    virar = Math.atan2(de[0] - ate[0], de[1] - ate[1]); // de frente para quem bateu: voa de costas
    const giro = Math.atan2(Math.sin(virar - g.rotation.y), Math.cos(virar - g.rotation.y)); g.rotation.y += giro * Math.min(1, dt * 14); c.poseVoo(t);
    if (t < VOO) return;
    voo = null; mexe = 0; if (depois) { const d = depois; depois = null; eu.ir(...d); }
  }
  // para onde olha, parado. Visitante (tem filme): quem estiver falando por perto, só enquanto fala; senão o telão, se estiver no coreto
  // com ele em pé; senão para a frente. Personagem da praça (pipoqueira, saci): quem estiver por perto
  const mira = new THREE.Vector3(); let procura = Math.random() * .5;
  const vira = v => { virar = Math.atan2(v.x - x, v.z - z); }, deLado = v => { const q = Math.atan2(v.x - x, v.z - z) - virar; return Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); };
  function olharVisitante(dt) {
    const agora = performance.now(), fala = o => o.falaAte > agora, parado = !destino && !fila.length && !eu.guiando;
    if ((procura -= dt) < 0) {
      procura = .25; let menor = ALCANCE, perto = null, quem = null;
      for (const o of PESSOAS) if (o !== eu && o.filme && o.grupo.visible) {
        const d = o.posicao.distanceTo(posicao); if (d >= ALCANCE) continue;
        if (d < menor) { menor = d; perto = o; } if (fala(o) && !(quem?.falaDe > o.falaDe)) quem = o; // dois falando: o último que começou
      }
      eu.amigo = quem || (fala(eu) ? perto : null); // quem fala olha para quem está mais perto
    }
    // sentado, quem fala bem atrás dele não conta: o pescoço não chega lá
    const papo = parado && eu.amigo && (fala(eu.amigo) || fala(eu)) && !(assento && deLado(eu.amigo.posicao) > 1.9), telao = parado && !papo ? eu.filme.olhado(posicao) : null;
    c.alvo = papo ? eu.amigo.topo(mira).setY(mira.y - .28) : telao; c.atento = !!assento; // sentado, não fica olhando para os lados à toa
    // em pé, o corpo também se vira: para quem fala de lado ou de trás, e para o telão (o meu boneco, só assistindo: fora disso, quem o vira sou eu)
    if (parado && !assento) { if (papo) { if (deLado(eu.amigo.posicao) > .9) vira(eu.amigo.posicao); } else if (telao && eu.filme.passando && (!eu.meu || eu.filme.vendo)) vira(telao); }
  }
  function olharGente(dt) {
    if (eu.filme) { olharVisitante(dt); return; }
    if ((procura -= dt) < 0) { procura = .4; eu.amigo = null; let menor = 4.5; for (const o of PESSOAS) if (o !== eu && o.grupo.visible) { const d = o.posicao.distanceTo(posicao); if (d < menor) { menor = d; eu.amigo = o; } } }
    c.alvo = eu.amigo && !destino && !fila.length ? eu.amigo.topo(mira).setY(mira.y - .28) : null;
  }
  const eu = {
    posicao, get grupo() { return g; }, altura, perfil: p, get corpo() { return c; }, trocarCorpo() { if (novo !== usaNovo()) { vestir(); eu.andar(0); } }, amigo: null, filme: null, meu: false, falaDe: 0, falaAte: 0, gigante: null, oculto: 0, guiando: false, pressa: 1, preso: 0, ia: null, // pressa, preso e ia (para onde o último aviso mandou): só nos bonecos dos outros
    topo(v) { if (eu.oculto) { v.copy(posicao); v.y += eu.oculto; return v; } v.setFromMatrixPosition(c.cabeca.matrixWorld); v.y += c.alto * g.scale.y + .04; return v; }, // logo acima da cabeça (ou do chapéu), em pé, sentado ou voando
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
      if (modo || voo || eu.gigante) return null;
      const de = [x, z], ate = queda(altura, x, z, vx, vz); if (ate) { this.voar(de, ate); return { de, ate }; }
      tapa[0] = vx; tapa[1] = vz; destino = fim = null; rota = []; return null;
    },
    colocar(px, pz) { voo = depois = null; [x, z] = aj(px, pz); destino = fim = querSentar = assento = null; rota = fila = []; modo = ''; sente = 0; por(); },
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
      if (voo) { voar(dt); return; }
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
            if (modo === 'entrando' && fila.length === 1 && d <= .8) virar = assento.giro; // o último passo é de costas para o assento
            else if (d > .01) virar = Math.atan2(dx, dz);
            if (d <= resta) { x = tx; z = tz; resta -= d; fila.shift(); etapa++; } else { x += dx / d * resta; z += dz / d * resta; resta = 0; }
          }
          if (!fila.length) { if (modo === 'entrando') modo = 'sentado'; else { modo = ''; assento = null; } }
          fase += dt * PASSO * .7 * c.passo[0]; // entrando ou saindo do banco, mais devagar
        }
      } else if (destino) {
        // o quadro pode ser longo (celular lento): anda em passos de no máximo 8 cm, para a colisão ser igual em qualquer aparelho
        const total = vel * dt, n = Math.max(1, Math.ceil(total / .08)), p = total / n;
        const proximo = () => { destino = rota.shift() || null; if (!destino) fim = null; };
        const x0 = x, z0 = z; let raspou = false;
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
          // na beira do canteiro ou da praça, o ajuste joga para trás ou longe demais, e ele ficava tremendo e andando torto: escorrega pela beirada ou para
          else if (Math.hypot(nx - x, nz - z) > p * 1.5 || (nx - x) * dx + (nz - z) * dz < 0) {
            const [ax, az] = aj(x, z);
            if (Math.hypot(ax - x, az - z) < .02) { // quem já está dentro de alguma coisa (alguém chegou em cima dele) é que precisa do empurrão
              let q = null; for (const g of [.4, .8, 1.2, 1.45]) { for (const l of [ladoLivre, -ladoLivre]) { const r = passo(g * l); if (r && Math.hypot(r[0] - x, r[1] - z) < p * 1.3) { q = r; ladoLivre = l; break; } } if (q) break; }
              [nx, nz] = q || [x, z];
            }
          }
          // bateu em algo (obstáculo, canteiro, parede ou desnível): no toque refaz o caminho dali uma vez;
          // senão para onde está, em vez de ficar tentando e quicando
          if (Math.hypot(nx - x, nz - z) < p * .3 || !pode(nx, nz)) {
            if (!refez && fim) { refez = true; rota = caminho(altura, [x, z], fim) || []; proximo(); } else { destino = fim = null; rota = []; }
          } else { raspou ||= (nx - x) * dx + (nz - z) * dz < .97 * d * Math.hypot(nx - x, nz - z); x = nx; z = nz; }
        }
        // olha para onde vai. Raspando em alguma coisa, cada passinho é empurrado para um lado: aí vale a média, senão ele anda de lado
        const mx = x - x0, mz = z - z0, k = (raspa = raspou ? .4 : raspa - dt) > 0 ? Math.exp(-dt * 7) : 0; vaiX = vaiX * k + mx; vaiZ = vaiZ * k + mz;
        if (Math.hypot(vaiX, vaiZ) > (k ? .02 : .002)) virar = Math.atan2(vaiX, vaiZ);
        // raspando num obstáculo sem sair do lugar: no toque tenta outro caminho uma vez; senão desiste e para
        if (destino) {
          const d = Math.hypot(destino[0] - x, destino[1] - z); if (destino !== mirado) { mirado = destino; perto = Infinity; preso = 0; }
          if (d < perto - .05) { perto = d; preso = 0; }
          else if ((preso += dt) > .7) { if (!refez && fim) { refez = true; rota = caminho(altura, [x, z], fim) || []; proximo(); } else { destino = fim = null; rota = []; } }
        }
        fase += dt * vel * c.passo[rapido ? 1 : 0]; // passos do tamanho certo para a velocidade: o pé não escorrega no chão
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
      corre += ((andando && rapido ? 1 : 0) - corre) * Math.min(1, dt * 6); // passa de andar para correr aos poucos
      if (gesto !== null) { tempoGesto += dt; if (tempoGesto >= DURA[gesto] || destino || fila.length || (gesto === 1 && assento)) gesto = null; }
      olharGente(dt); por();
      c.quadro(dt, { fase, mexe, corre, sente: eu.guiando ? 1 : assento ? sente : 0, noChao: !eu.guiando && !!assento && assento.y - assento.chao < .3, assento: eu.guiando ? .42 : assento ? assento.y - assento.chao : 0, gesto, tg: tempoGesto }); // noChao: sentado no piso (o cinema do coreto)
    },
    remover() { semSombra(g); c.remover(); PESSOAS.delete(eu); },
  };
  PESSOAS.add(eu);
  return eu;
}

// a chave "Bonecos novos" (melhorias.js): troca o corpo de todos, sem ninguém sair do lugar
aoTrocarMelhoria(trocarCorpos);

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
// filme: { estado(), receber(f), olhado(p), passando, vendo } do cinema do coreto (projetor.js)
// aoFalar(id, n, texto, privado): alguém falou: n = número da frase pronta, ou texto livre (já conferido pela moderação) quando n é null
export function passeio(cena, { chao, obstaculos, bloqueio }, perfilInicial, aoMudar, aoFalar, filme) {
  OBSTACULOS = obstaculos; BLOQUEIO = bloqueio || BLOQUEIO; grade = null;
  const visitante = p => { const b = boneco(cena, chao, p); b.filme = filme; return b; };
  let perfil = comTraje(limparPerfil(perfilInicial)), eu = visitante(perfil); eu.meu = true;
  // cada um começa num ponto do anel, para não nascerem um em cima do outro
  const a = Math.atan2(.42, .9) + 1.25 + (Math.random() - .5) * .5; // em volta do coreto, ao lado da escada (que dá para a Matriz)
  eu.colocar(1.5 + Math.cos(a) * 8.4, 5 + Math.sin(a) * 8.4);
  const sob = anel(cena, .45, .62, '#ffc21a'), alvo = anel(cena, .3, .45, '#ffffff');
  const gente = new Map(); // id → boneco
  // troca o boneco por outro com o visual novo, no mesmo lugar e virado para o mesmo lado
  const refazer = (velho, novo) => {
    const b = visitante(novo); b.meu = velho.meu; b.falaDe = velho.falaDe; b.falaAte = velho.falaAte; b.gigante = velho.gigante; b.oculto = velho.oculto; velho.remover(); // o velho sai antes, para o novo não ser empurrado por ele
    b.colocar(velho.posicao.x, velho.posicao.z); b.grupo.rotation.y = velho.grupo.rotation.y; b.olhar(velho.grupo.rotation.y);
    b.grupo.visible = velho.grupo.visible; return b;
  };
  // quem já está na praça não pula para o ponto do aviso: vai andando de onde está (mais ligeiro, se ficou para trás).
  // Só pula se estiver longe demais, ou se parou preso no caminho por dois avisos seguidos
  const LONGE = 22, daqui = (p, [x, z]) => Math.hypot(p.posicao.x - x, p.posicao.z - z);
  const chegar = (p, de, novo) => { const d = daqui(p, de); p.preso = d > 1.2 && !p.movendo && p.ia && daqui(p, p.ia) > 1.2 ? p.preso + 1 : 0; if (novo || d > LONGE || p.preso > 1) { p.colocar(...de); p.preso = 0; } };
  const mesmoBanco = (a, b) => !!a && a.trilho.at(-1).every((n, i) => Math.abs(n - b.trilho.at(-1)[i]) < .05);
  let espera = null; // montando um vídeo: id → último aviso (null: saiu), para ninguém pular no meio da cena
  let aoCorrer = null; const recebe = {
    estado: () => ({ de: eu.origem, para: eu.destino, perfil, banco: eu.banco, sentado: eu.sentado, filme: filme.estado(), ...(eu.gigante && { gigante: eu.gigante }) }),
    filme: f => filme.receber(f),
    chegou(id, e) {
      filme.receber(e.filme); if (espera) { espera.set(id, e); return; }
      const novo = limparPerfil(e.perfil);
      let p = gente.get(id), mudou = false;
      if (!p) { p = visitante(novo); gente.set(id, p); mudou = true; }
      else if (visual(p.perfil) !== visual(novo)) { p = refazer(p, novo); gente.set(id, p); mudou = true; }
      else if (p.perfil.nome !== novo.nome) { p.perfil.nome = novo.nome; mudou = true; }
      p.gigante = e.gigante === 'joao' || e.gigante === 'maria' ? e.gigante : null;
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
    falou: aoFalar, correu: (id, p) => { if (!espera) aoCorrer?.(id, p); },
    saiu(id) { if (espera) { espera.set(id, null); return; } const p = gente.get(id); if (!p) return; p.remover(); gente.delete(id); aoMudar(); },
  };
  const rede = sala(recebe);

  // ---------- um lugar por pessoa: VAGA é a distância entre dois sentados lado a lado ----------
  const VAGA = .58, ondeSenta = a => a.trilho.at(-1), entre = (a, b) => Math.hypot(ondeSenta(a)[0] - ondeSenta(b)[0], ondeSenta(a)[1] - ondeSenta(b)[1]);
  const vazio = a => [...gente.values()].every(p => !p.banco || entre(p.banco, a) > VAGA - .02); // conta também quem ainda está indo sentar
  // o lugar livre mais perto de u no banco b, ou null se está cheio; b.lugares(): os lugares marcados, em ordem (o chão do coreto)
  function vaga(b, u) {
    if (b.lugares) return b.lugares().find(vazio) || null;
    const quer = Math.max(-b.uso, Math.min(b.uso, u)), opcoes = [quer]; // colado em cada vizinho, de um lado e do outro
    for (const p of gente.values()) if (p.banco) { const [x, z] = ondeSenta(p.banco), v = (x - b.c[0]) * b.eixo[0] + (z - b.c[1]) * b.eixo[1]; opcoes.push(v - VAGA, v + VAGA); }
    return opcoes.filter(v => Math.abs(v) <= b.uso + .001).sort((v, w) => Math.abs(v - quer) - Math.abs(w - quer)).map(v => b.assento(v)).find(vazio) || null;
  }
  let meuBanco = null, confere = 0; // meuBanco: [banco, u] onde pedi para sentar
  function sentarEm(b, u) {
    const a = vaga(b, u), frente = a || (b.lugares ? b.lugares()[0] : b.assento(Math.max(-b.uso, Math.min(b.uso, u)))); if (!frente) return;
    meuBanco = [b, u]; const [cx, cz] = a ? eu.sentar(a) : eu.ir(...frente.trilho[0]); // cheio: fica em pé, na frente dele
    alvo.position.set(cx, frente.chao + .05, cz); alvo.visible = true; rede.avisar();
  }
  // dois foram para o mesmo lugar ao mesmo tempo: quem já sentou fica; empatados, sai o de id maior (a mesma conta nos dois aparelhos)
  function semColo(dt) {
    if ((confere -= dt) > 0) return; confere = .5; if (!eu.banco || !meuBanco || espera) return;
    for (const [id, p] of gente) if (p.banco && entre(p.banco, eu.banco) < VAGA * .7 && (p.sentado === eu.sentado ? rede.id > id : p.sentado)) { sentarEm(...meuBanco); return; }
  }

  // quem está dentro do bonecão, na mesma conta em todos os aparelhos: [id, boneco] ou null
  const noGigante = qual => { let quem = eu.gigante === qual ? [rede.id, eu] : null; for (const g of gente) if (g[1].gigante === qual && (!quem || g[0] < quem[0])) quem = g; return quem; };
  return {
    get gigante() { return eu.gigante; }, set gigante(qual) { eu.gigante = qual; alvo.visible = false; rede.avisar(); },
    donoDe(qual) { const q = noGigante(qual); return q && q[1] !== eu ? q[0] : null; }, // outra pessoa, se houver
    // quem carrega cada bonecão: { joao, maria }, cada um { id, posicao, rumo } ou null. altos: a altura deles ({ joao, maria }), ou null se não estão na praça (aí se vê o boneco mesmo)
    donos(altos) {
      eu.oculto = 0; for (const p of gente.values()) p.oculto = 0; const r = {};
      for (const qual of ['joao', 'maria']) { const q = altos && noGigante(qual); if (q) q[1].oculto = altos[qual]; r[qual] = q ? { id: q[0], posicao: q[1].posicao, rumo: q[1].grupo.rotation.y } : null; }
      return r;
    },
    // o vídeo (video.js): os bonecos das outras pessoas; congelar(true) segura os avisos da rede até congelar(false)
    outros: () => [...gente.values()].map(p => ({ grupo: p.grupo, depois() { p.posicao.copy(p.grupo.position); p.corpo.acompanhar?.(); } })),
    congelar(sim) { if (sim) { espera ||= new Map(); return; } const avisos = espera || []; espera = null; for (const [id, e] of avisos) if (e) recebe.chegou(id, e); else recebe.saiu(id); },
    get posicao() { return eu.posicao; },
    tapa(vx, vz) { const v = eu.tapa(vx, vz); if (v) { alvo.visible = false; rede.voar(v.de, v.ate); } }, // os outros também veem o voo
    onde: id => (id === null ? eu : gente.get(id))?.posicao,
    topo: (id, v) => (id === null ? eu : gente.get(id))?.topo(v), // onde ficam o balão e o apelido
    // quem está na sala: [{ id, nome }]
    pessoas: () => [...gente].map(([id, p]) => ({ id, nome: p.perfil.nome })),
    perto: (alcance = ALCANCE) => [...gente.values()].some(p => p.posicao.distanceTo(eu.posicao) < alcance),
    id: rede.id, dizer: rede.dizer, segredo: rede.segredo, denunciar: rede.denunciar, async xerife() { this.vestir(perfil); if (!await rede.xerife()) this.vestir(perfil); },
    falando(id, ms) { const p = id === null ? eu : gente.get(id); if (p) { p.falaDe = performance.now(); p.falaAte = p.falaDe + ms; } }, // o balão dele apareceu, e fica ms: os outros olham para ele
    gesto: (id, n) => (id === null ? eu : gente.get(id))?.gesto(n), // id null: o meu
    passarFilme: rede.passarFilme, correr: rede.correr, set aoCorrer(f) { aoCorrer = f; }, boneco: id => gente.get(id), // a corrida (corrida.js)
    get perfil() { return perfil; },
    // muda o meu visual (e avisa os outros, se já estiver na sala)
    vestir(novo) {
      const limpo = comTraje(limparPerfil({ ...novo, xerife: 0 }));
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
    set guiando(sim) { eu.guiando = sim; }, // sentado num brinquedo (brinquedos.js)
    acompanhar() { eu.posicao.copy(eu.grupo.position); eu.corpo.acompanhar?.(); }, // o vídeo (video.js) pôs o boneco numa pose: o resto vai junto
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
    // tocou num banco (praça ou igreja): vai até a frente dele, a u metros do meio (ou na vaga mais perto dali), e senta
    sentar(b, u) {
      sentarEm(b, u);
    },
    soltarTecla() { if (eu.soltarTecla()) rede.avisar(); },
    // teclado: sem o anel do destino (ele muda a cada passo)
    ir(px, pz, { teclado = false, correr = false } = {}) {
      const [x, z] = eu.ir(px, pz, correr || (!teclado && Math.hypot(px - eu.posicao.x, pz - eu.posicao.z) > 25), teclado);
      if (!teclado) { alvo.position.set(x, eu.altura(x, z) + .05, z); alvo.visible = true; }
      rede.avisar();
    },
    andar(dt) {
      semColo(dt); eu.andar(dt); for (const p of gente.values()) p.andar(dt);
      sob.position.set(eu.posicao.x, eu.posicao.y + .08, eu.posicao.z);
      if (alvo.visible && Math.hypot(alvo.position.x - eu.posicao.x, alvo.position.z - eu.posicao.z) < .3) alvo.visible = false;
    },
  };
}
