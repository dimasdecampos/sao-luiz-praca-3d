// "Passear": o visitante controla o próprio bonequinho na Praça Oswaldo Cruz. Toque no chão e ele vai até lá.
// Quem está passeando vê os bonecos uns dos outros (sala.js). Nada é gravado.
import * as THREE from 'three';
import { sala } from './sala.js';

// onde se pode andar (x, z em metros): o miolo da praça e as ruas em volta, até a frente dos casarões (casario.js)
// e o largo da Matriz com a pracinha à esquerda dela (a igreja e o coreto barram pela altura: escadas.js)
export const AREA = [[-22, -24], [-4, -29], [32, -13], [37, -8], [60, 3], [66, 11], [56, 30], [40, 42], [22, 36], [16, 40], [6, 40], [-31, 22], [-34, 3]];
// o que o boneco contorna (coreto, troncos, postes, bancos, busto): { x, z, r }, vem de praca.js
let OBSTACULOS = [], SUBIDAS = [];
const DEGRAU = .45; // o passo sobe ou desce no máximo isso: degrau sim, parede não
const PASSO = 3.2, CORRIDA = 7; // metros por segundo
const ALCANCE = 8; // metros: até aqui dá para falar

const dentro = (x, z) => AREA.reduce((d, [ax, az], i) => {
  const [bx, bz] = AREA[(i + 1) % AREA.length];
  return (az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax) ? !d : d;
}, false);

// leva o ponto para onde dá para pisar
function ajustar(x, z) {
  if (!dentro(x, z)) {
    let menor = Infinity, px = x, pz = z;
    AREA.forEach(([ax, az], i) => {
      const [bx, bz] = AREA[(i + 1) % AREA.length], dx = bx - ax, dz = bz - az;
      const f = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const qx = ax + dx * f, qz = az + dz * f, d = Math.hypot(x - qx, z - qz);
      if (d < menor) { menor = d; px = qx; pz = qz; }
    });
    x = px; z = pz;
  }
  for (const o of OBSTACULOS) {
    const d = Math.hypot(x - o.x, z - o.z);
    if (d >= o.r) continue;
    const ux = d ? (x - o.x) / d : 1, uz = d ? (z - o.z) / d : 0;
    x = o.x + ux * o.r; z = o.z + uz * o.r;
  }
  return [x, z];
}

// peças iguais para todos os bonecos (uma pessoa de 1,75 m; as juntas giram pela ponta de cima)
const capsula = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
const COXA = capsula(.075, .34).translate(0, -.22, 0), CANELA = capsula(.06, .34).translate(0, -.22, 0), PE = new THREE.BoxGeometry(.11, .08, .26).translate(0, -.04, .05);
const BRACO = capsula(.05, .24).translate(0, -.16, 0), ANTEBRACO = capsula(.045, .22).translate(0, -.15, 0), MAO = new THREE.SphereGeometry(.05, 6, 5).translate(0, -.04, 0);
const TRONCO = capsula(.15, .3).scale(1, 1, .68), QUADRIL = capsula(.14, .06).scale(1, 1, .7), PESCOCO = new THREE.CylinderGeometry(.05, .055, .1, 8);
const CABECA = new THREE.SphereGeometry(.115, 14, 10).scale(.92, 1.08, 1), CABELO = new THREE.SphereGeometry(.122, 14, 8, 0, Math.PI * 2, 0, Math.PI * .55).scale(.93, 1.08, 1.02);
const OLHO = new THREE.SphereGeometry(.016, 6, 4), ABA = new THREE.CylinderGeometry(.22, .22, .015, 16), COPA = new THREE.CylinderGeometry(.11, .12, .1, 14);
const tintas = {}, tinta = cor => (tintas[cor] ||= new THREE.MeshLambertMaterial({ color: cor }));
export const ROUPAS = ['#e5243b', '#1d4fb8', '#22a45d', '#ff5d8f', '#7b2cbf', '#f77f00', '#2ec4b6', '#ffffff'];
const PELES = ['#f1c7a3', '#d9a066', '#a86b43', '#6f4327'], CABELOS = ['#2a1d15', '#4a3020', '#7a5230', '#111111', '#c9a25c'], CALCAS = ['#2f3d5c', '#3b3b3b', '#5a4a3a', '#24406b', '#e8e2d2'];

const anel = (cena, r1, r2, cor) => {
  const o = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .95, depthWrite: false }));
  cena.add(o); o.visible = false; return o;
};

// um boneco que anda: o meu e o de cada pessoa na sala. chao(x, z): altura do piso; jeito: número que escolhe pele, cabelo,
// calça e chapéu de palha (o mesmo em todas as telas)
export function boneco(cena, chao, roupa, jeito = 0) {
  const g = new THREE.Group(); g.scale.setScalar(1.12); cena.add(g); // um tico maior, como os casarões
  const corpo = new THREE.Group(); g.add(corpo);
  const pele = PELES[jeito % 4], calca = CALCAS[Math.floor(jeito / 4) % 5], cabelo = CABELOS[Math.floor(jeito / 20) % 5], chapeu = Math.floor(jeito / 100) % 3 === 0;
  const peca = (pai, geo, cor, x, y, z = 0) => { const o = new THREE.Mesh(geo, tinta(cor)); o.position.set(x, y, z); o.castShadow = true; pai.add(o); return o; };
  const junta = (pai, x, y) => { const o = new THREE.Group(); o.position.set(x, y, 0); pai.add(o); return o; };
  const pernas = [-.09, .09].map(x => {
    const quadril = junta(corpo, x, .93); peca(quadril, COXA, calca, 0, 0);
    const joelho = junta(quadril, 0, -.44); peca(joelho, CANELA, calca, 0, 0); peca(joelho, PE, '#3a2c22', 0, -.43);
    return { quadril, joelho };
  });
  const bracos = [-1, 1].map(l => {
    const ombro = junta(corpo, l * .2, 1.42); ombro.rotation.z = l * .08; peca(ombro, BRACO, roupa, 0, 0);
    const cotovelo = junta(ombro, 0, -.3); peca(cotovelo, ANTEBRACO, pele, 0, 0); peca(cotovelo, MAO, pele, 0, -.27);
    return { ombro, cotovelo };
  });
  peca(corpo, QUADRIL, calca, 0, .96); peca(corpo, TRONCO, roupa, 0, 1.22); peca(corpo, PESCOCO, pele, 0, 1.5);
  const cabeca = junta(corpo, 0, 1.62); peca(cabeca, CABECA, pele, 0, 0); peca(cabeca, CABELO, cabelo, 0, .01, -.008);
  for (const x of [-.04, .04]) peca(cabeca, OLHO, '#1d1b18', x, .015, .1);
  if (chapeu) { peca(cabeca, ABA, '#e2c27a', 0, .08); peca(cabeca, COPA, '#e2c27a', 0, .13); peca(cabeca, new THREE.CylinderGeometry(.121, .121, .025, 14), '#8b3a2b', 0, .1); }

  const altura = (x, z) => chao(x, z);
  let x = 0, z = 0, destino = null, fase = 0, rapido = false, virar = 0, rota = [], fim = null;
  // um passo de (x, z) para (nx, nz) só vale sem desnível maior que um degrau
  const pode = (nx, nz) => Math.abs(altura(nx, nz) - altura(x, z)) <= DEGRAU;
  const posicao = new THREE.Vector3();
  const por = () => { posicao.set(x, altura(x, z), z); g.position.copy(posicao); };

  return {
    posicao, grupo: g, altura,
    get destino() { return fim || destino || [x, z]; },
    get movendo() { return !!destino; },
    olhar(a) { virar = a; }, // vira parado (teclado)
    colocar(px, pz) { [x, z] = ajustar(px, pz); destino = fim = null; rota = []; por(); },
    // para subir no coreto ou no adro (ou descer deles) passa antes pelo pé e pelo alto da escada
    ir(px, pz, correr = false, direto = false) {
      fim = ajustar(px, pz); rapido = correr; rota = [];
      if (!direto) for (const s of SUBIDAS) {
        const aqui = s.sobre(x, z), la = s.sobre(...fim);
        if (!aqui && la && !s.sobre(...s.pe)) rota = [s.pe, s.topo];
        if (aqui && !la) rota = [s.topo, s.pe];
      }
      rota.push(fim); destino = rota.shift();
      return fim;
    },
    // dt em segundos
    andar(dt) {
      const vel = rapido ? CORRIDA : PASSO;
      if (destino) {
        const dx = destino[0] - x, dz = destino[1] - z, d = Math.hypot(dx, dz), p = vel * dt;
        const proximo = () => { destino = rota.shift() || null; if (!destino) fim = null; };
        if (d <= p) { if (pode(...destino)) [x, z] = destino; proximo(); } else {
          let [nx, nz] = ajustar(x + dx / d * p, z + dz / d * p);
          // de frente para um obstáculo (ou um desnível) o passo não anda: desvia pelo lado
          if (Math.hypot(nx - x, nz - z) < p * .3 || !pode(nx, nz)) {
            const lados = [[x - dz / d * p, z + dx / d * p], [x + dz / d * p, z - dx / d * p]].map(([a, b]) => ajustar(a, b)).filter(([a, b]) => pode(a, b));
            [nx, nz] = lados.sort(([a, b], [c, e]) => Math.hypot(destino[0] - a, destino[1] - b) - Math.hypot(destino[0] - c, destino[1] - e))[0] || [x, z];
          }
          if (Math.hypot(nx - x, nz - z) < p * .05) proximo();
          else { virar = Math.atan2(nx - x, nz - z); x = nx; z = nz; }
        }
        fase += dt * vel * 2.6;
      } else fase = 0;
      // vira devagar, pelo caminho mais curto
      const giro = Math.atan2(Math.sin(virar - g.rotation.y), Math.cos(virar - g.rotation.y));
      g.rotation.y += giro * Math.min(1, dt * 12);
      const amplo = rapido ? 1 : .6, b = Math.sin(fase) * amplo;
      pernas.forEach(({ quadril, joelho }, i) => {
        const s = i ? -b : b; quadril.rotation.x = s * .75;
        joelho.rotation.x = Math.max(0, -Math.sin(fase + (i ? Math.PI : 0) - .9)) * amplo * 1.1; // dobra o joelho ao levantar o pé
      });
      bracos.forEach(({ ombro, cotovelo }, i) => { ombro.rotation.x = (i ? b : -b) * .7; cotovelo.rotation.x = -.25 - (rapido ? .9 : .1); });
      corpo.rotation.x = rapido && destino ? .15 : 0;
      corpo.position.y = destino ? Math.abs(Math.cos(fase)) * .05 * amplo - .02 : 0;
      por();
    },
    remover() { cena.remove(g); },
  };
}

// o passeio: o meu boneco (com o anel amarelo) e os das outras pessoas que estão passeando (sala.js)
// aoMudar(n): quantas outras pessoas estão na sala
// chao(x, z): altura do piso onde se pisa; obstaculos: círculos { x, z, r }; subidas: escadas (escadas.js)
export function passeio(cena, { chao, obstaculos, subidas }, aoMudar, aoFalar) {
  OBSTACULOS = obstaculos; SUBIDAS = subidas;
  const roupa = Math.floor(Math.random() * ROUPAS.length);
  const jeito = Math.floor(Math.random() * 300);
  const eu = boneco(cena, chao, ROUPAS[roupa], jeito); eu.grupo.visible = false;
  // cada um começa num ponto do anel, para não nascerem um em cima do outro
  const a = Math.atan2(.42, .9) + 1.25 + (Math.random() - .5) * .5; // em volta do coreto, ao lado da escada (que dá para a Matriz)
  eu.colocar(1.5 + Math.cos(a) * 8.4, 5 + Math.sin(a) * 8.4);
  const sob = anel(cena, .45, .62, '#ffc21a'), alvo = anel(cena, .3, .45, '#ffffff');
  const gente = new Map(); // id → boneco
  const rede = sala({
    estado: () => ({ de: [eu.posicao.x, eu.posicao.z], para: eu.destino, roupa, jeito }),
    chegou(id, e) {
      let p = gente.get(id);
      if (!p) { p = boneco(cena, chao, ROUPAS[e.roupa] || ROUPAS[0], Number.isInteger(e.jeito) && e.jeito >= 0 ? e.jeito % 300 : 0); gente.set(id, p); aoMudar(gente.size); }
      p.colocar(...e.de); p.ir(...e.para, Math.hypot(e.para[0] - e.de[0], e.para[1] - e.de[1]) > 12);
    },
    falou: aoFalar,
    saiu(id) { const p = gente.get(id); if (!p) return; p.remover(); gente.delete(id); aoMudar(gente.size); },
  });

  return {
    posicao: eu.posicao,
    onde: id => (id === null ? eu : gente.get(id))?.posicao,
    perto: () => [...gente.values()].some(p => p.posicao.distanceTo(eu.posicao) < ALCANCE),
    dizer: rede.dizer,
    get movendo() { return eu.movendo; },
    get rumo() { return eu.grupo.rotation.y; }, // para onde o boneco está virado
    grupo: eu.grupo,
    olhar: eu.olhar,
    mostrar(sim) {
      eu.grupo.visible = sob.visible = sim;
      if (sim) rede.entrar(); else { rede.sair(); eu.colocar(eu.posicao.x, eu.posicao.z); alvo.visible = false; }
    },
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
