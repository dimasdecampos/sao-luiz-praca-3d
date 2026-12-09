// "Passear": o visitante controla o próprio bonequinho na Praça Oswaldo Cruz. Toque no chão e ele vai até lá.
// Quem está passeando vê os bonecos uns dos outros (sala.js). Nada é gravado.
import * as THREE from 'three';
import { sala } from './sala.js';
import { PELES, CABELOS, limparPerfil } from './perfil.js';

// onde se pode andar (x, z em metros): o miolo da praça e as ruas em volta, até a frente dos casarões (casario.js)
// e o largo da Matriz com a pracinha à esquerda dela (a igreja e o coreto barram pela altura: escadas.js)
export const AREA = [[-22, -24], [-4, -29], [32, -13], [37, -8], [60, 3], [66, 11], [56, 30], [40, 42], [22, 36], [16, 40], [6, 40], [-31, 22], [-34, 3]];
// o que o boneco contorna (coreto, troncos, postes, bancos, busto): { x, z, r }, vem de praca.js
let OBSTACULOS = [], SUBIDAS = [], BLOQUEIO = () => false;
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
  // canteiros: quem está dentro de um é levado para o ponto livre mais perto
  if (BLOQUEIO(x, z)) {
    outro: for (let r = .15; r < 4; r += .15) for (let a = 0; a < 6.28; a += .39) {
      const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r;
      if (!BLOQUEIO(qx, qz) && dentro(qx, qz)) { x = qx; z = qz; break outro; }
    }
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
const FITA = new THREE.CylinderGeometry(.121, .121, .025, 14), ABA_COURO = new THREE.CylinderGeometry(.19, .19, .012, 16), COPA_COURO = new THREE.CylinderGeometry(.095, .11, .13, 14);
const BONE = new THREE.SphereGeometry(.127, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5).scale(1, .95, 1.05), BICO = new THREE.BoxGeometry(.17, .012, .1).translate(0, 0, .125);
const CARTOLA = new THREE.CylinderGeometry(.085, .09, .2, 14), ABA_CARTOLA = new THREE.CylinderGeometry(.15, .15, .012, 16), FITA_CARTOLA = new THREE.CylinderGeometry(.092, .092, .04, 14);
const GORRO = new THREE.ConeGeometry(.12, .26, 12), BOLA = new THREE.SphereGeometry(.03, 6, 5);
const CABELO_LONGO = new THREE.CapsuleGeometry(.1, .2, 3, 8).scale(1, 1, .62), SAIA = new THREE.CylinderGeometry(.13, .23, .34, 14);
const LENCO = new THREE.TorusGeometry(.068, .02, 6, 12).rotateX(Math.PI / 2), COLAR = new THREE.TorusGeometry(.17, .014, 6, 16).rotateX(Math.PI / 2).scale(1, 1, .72);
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

// um boneco que anda: o meu e o de cada pessoa na sala. chao(x, z): altura do piso; perfil: corpo, cores, chapéu e tema (perfil.js)
export function boneco(cena, chao, perfil) {
  const p = limparPerfil(perfil), mulher = p.sexo === 1;
  const g = new THREE.Group(); g.scale.setScalar(mulher ? 1.07 : 1.12); cena.add(g); // um tico maior, como os casarões
  const corpo = new THREE.Group(); g.add(corpo);
  const pele = PELES[p.pele], cabelo = CABELOS[p.cabelo], camisa = p.camisa, calca = p.calca, tema = p.tema;
  const blusa = tema === 1 ? tintaXadrez(camisa) : camisa; // caipira: xadrez
  const peca = (pai, geo, cor, x, y, z = 0) => { const o = new THREE.Mesh(geo, typeof cor === 'string' ? tinta(cor) : cor); o.position.set(x, y, z); o.castShadow = true; pai.add(o); return o; };
  const junta = (pai, x, y) => { const o = new THREE.Group(); o.position.set(x, y, 0); pai.add(o); return o; };
  const pernas = [-.09, .09].map(x => {
    const quadril = junta(corpo, x, .93); peca(quadril, COXA, calca, 0, 0);
    const joelho = junta(quadril, 0, -.44); peca(joelho, CANELA, calca, 0, 0); peca(joelho, PE, '#3a2c22', 0, -.43);
    return { quadril, joelho };
  });
  const bracos = [-1, 1].map(l => {
    const ombro = junta(corpo, l * (mulher ? .18 : .2), 1.42); ombro.rotation.z = l * .08; peca(ombro, BRACO, blusa, 0, 0);
    const cotovelo = junta(ombro, 0, -.3); peca(cotovelo, ANTEBRACO, pele, 0, 0); peca(cotovelo, MAO, pele, 0, -.27);
    return { ombro, cotovelo };
  });
  const quadril = peca(corpo, QUADRIL, calca, 0, .96), tronco = peca(corpo, TRONCO, blusa, 0, 1.22); peca(corpo, PESCOCO, pele, 0, 1.5);
  if (mulher) { tronco.scale.set(.88, 1, .95); quadril.scale.set(1.12, 1, 1.05); }
  if (p.saia) peca(corpo, SAIA, calca, 0, .8);
  const cabeca = junta(corpo, 0, 1.62); peca(cabeca, CABECA, pele, 0, 0);
  if (p.estilo !== 2) peca(cabeca, CABELO, cabelo, 0, .01, -.008);
  if (p.estilo === 1) peca(cabeca, CABELO_LONGO, cabelo, 0, -.1, -.065);
  for (const x of [-.04, .04]) peca(cabeca, OLHO, '#1d1b18', x, .015, .1);
  // chapéus: palha, boné (da cor da camisa), couro de tropeiro, cartola de folia e o gorro do saci
  if (p.chapeu === 1) { peca(cabeca, ABA, '#e2c27a', 0, .08); peca(cabeca, COPA, '#e2c27a', 0, .13); peca(cabeca, FITA, '#8b3a2b', 0, .1); }
  if (p.chapeu === 2) { peca(cabeca, BONE, camisa, 0, .05); peca(cabeca, BICO, camisa, 0, .075); }
  if (p.chapeu === 3) { peca(cabeca, ABA_COURO, '#7a4a2a', 0, .085); peca(cabeca, COPA_COURO, '#7a4a2a', 0, .15); peca(cabeca, FITA, '#3a2c22', 0, .105); }
  if (p.chapeu === 4) { peca(cabeca, ABA_CARTOLA, '#7b2cbf', 0, .085); peca(cabeca, CARTOLA, '#7b2cbf', 0, .18); peca(cabeca, FITA_CARTOLA, '#ffc21a', 0, .11); }
  if (p.chapeu === 5) { const gorro = junta(cabeca, 0, .17); gorro.rotation.x = -.35; peca(gorro, GORRO, '#d62828', 0, 0); peca(gorro, BOLA, '#d62828', 0, .14); }
  // temas da cultura local
  if (tema === 1) peca(corpo, LENCO, '#e5243b', 0, 1.47, .005); // caipira: lenço no pescoço
  if (tema === 2) { // carnaval: máscara com pena e colar de miçangas
    peca(cabeca, MASCARA, '#ffc21a', 0, .02, .106).scale.z = .4;
    const pena = peca(cabeca, PENA, '#22a45d', .12, .1, .06); pena.rotation.z = -.7;
    peca(corpo, COLAR, '#ffc21a', 0, 1.43, 0); peca(corpo, COLAR, '#2ec4b6', 0, 1.38, 0).scale.set(1.12, 1, 1.12);
  }
  if (tema === 3) { // Festa do Divino: capa e fita vermelhas
    const capa = peca(corpo, CAPA, '#c1121f', 0, 1.06, -.13); capa.rotation.x = .08;
    const fita = peca(corpo, FAIXA, '#e5243b', 0, 1.24, .11); fita.rotation.z = .6;
  }
  if (tema === 4) { peca(cabeca, CACHIMBO, '#5a3b22', .035, -.045, .14); peca(cabeca, FORNILHO, '#3a2c22', .035, -.025, .185); } // saci: cachimbo

  const altura = (x, z) => chao(x, z);
  let x = 0, z = 0, destino = null, fase = 0, rapido = false, virar = 0, rota = [], fim = null;
  // um passo de (x, z) para (nx, nz) só vale sem desnível maior que um degrau
  const pode = (nx, nz) => Math.abs(altura(nx, nz) - altura(x, z)) <= DEGRAU;
  const posicao = new THREE.Vector3();
  const por = () => { posicao.set(x, altura(x, z), z); g.position.copy(posicao); };

  return {
    posicao, grupo: g, altura, perfil: p,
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
// aoMudar(): a lista de pessoas na sala mudou (chegou, saiu ou trocou de visual)
// chao(x, z): altura do piso onde se pisa; obstaculos: círculos { x, z, r }; subidas: escadas (escadas.js)
// aoFalar(id, n, texto): alguém falou: n = número da frase pronta, ou texto livre (já conferido pela moderação) quando n é null
export function passeio(cena, { chao, obstaculos, subidas, bloqueio }, perfilInicial, aoMudar, aoFalar) {
  OBSTACULOS = obstaculos; SUBIDAS = subidas; BLOQUEIO = bloqueio || BLOQUEIO;
  let perfil = limparPerfil(perfilInicial), eu = boneco(cena, chao, perfil);
  // cada um começa num ponto do anel, para não nascerem um em cima do outro
  const a = Math.atan2(.42, .9) + 1.25 + (Math.random() - .5) * .5; // em volta do coreto, ao lado da escada (que dá para a Matriz)
  eu.colocar(1.5 + Math.cos(a) * 8.4, 5 + Math.sin(a) * 8.4);
  const sob = anel(cena, .45, .62, '#ffc21a'), alvo = anel(cena, .3, .45, '#ffffff');
  const gente = new Map(); // id → boneco
  // troca o boneco por outro com o visual novo, no mesmo lugar e virado para o mesmo lado
  const refazer = (velho, novo) => {
    const b = boneco(cena, chao, novo); b.colocar(velho.posicao.x, velho.posicao.z); b.grupo.rotation.y = velho.grupo.rotation.y; b.olhar(velho.grupo.rotation.y);
    b.grupo.visible = velho.grupo.visible; velho.remover(); return b;
  };
  const rede = sala({
    estado: () => ({ de: [eu.posicao.x, eu.posicao.z], para: eu.destino, perfil }),
    chegou(id, e) {
      const novo = limparPerfil(e.perfil);
      let p = gente.get(id), mudou = false;
      if (!p) { p = boneco(cena, chao, novo); gente.set(id, p); mudou = true; }
      else if (visual(p.perfil) !== visual(novo)) { p = refazer(p, novo); gente.set(id, p); mudou = true; }
      else if (p.perfil.nome !== novo.nome) { p.perfil.nome = novo.nome; mudou = true; }
      p.colocar(...e.de); p.ir(...e.para, Math.hypot(e.para[0] - e.de[0], e.para[1] - e.de[1]) > 12);
      if (mudou) aoMudar();
    },
    falou: aoFalar,
    saiu(id) { const p = gente.get(id); if (!p) return; p.remover(); gente.delete(id); aoMudar(); },
  });

  return {
    get posicao() { return eu.posicao; },
    onde: id => (id === null ? eu : gente.get(id))?.posicao,
    // quem está na sala: [{ id, nome }]
    pessoas: () => [...gente].map(([id, p]) => ({ id, nome: p.perfil.nome })),
    perto: () => [...gente.values()].some(p => p.posicao.distanceTo(eu.posicao) < ALCANCE),
    dizer: rede.dizer,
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
    get rumo() { return eu.grupo.rotation.y; }, // para onde o boneco está virado
    get grupo() { return eu.grupo; },
    olhar: a => eu.olhar(a),
    // aparece na praça (só para mim); entrar() é que põe na sala, depois de escolher o perfil
    mostrar(sim) {
      eu.grupo.visible = sob.visible = sim;
      if (!sim) { rede.sair(); eu.colocar(eu.posicao.x, eu.posicao.z); alvo.visible = false; }
    },
    entrar() { rede.entrar(); },
    // vai até perto de quem está na sala (um passo e meio antes, para não ficar em cima)
    irAte(id) {
      const p = gente.get(id); if (!p) return false;
      const dx = p.posicao.x - eu.posicao.x, dz = p.posicao.z - eu.posicao.z, d = Math.hypot(dx, dz) || 1, parar = Math.min(1.6, d);
      this.ir(p.posicao.x - dx / d * parar, p.posicao.z - dz / d * parar, { correr: d > 25 });
      return true;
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
