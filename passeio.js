// "Passear": o visitante controla o próprio bonequinho na Praça Oswaldo Cruz. Toque no chão e ele vai até lá.
// Quem está passeando vê os bonecos uns dos outros (sala.js). Nada é gravado.
import * as THREE from 'three';
import { sala } from './sala.js';

// onde se pode andar (x, z em metros): o miolo da praça e as ruas em volta, até a frente dos casarões (casario.js)
const AREA = [[-22, -24], [-4, -29], [32, -13], [34, -6], [22, 33], [16, 40], [6, 40], [-31, 22], [-34, 3]];
const CORETO = { x: 2.5, z: 4.5, raio: 7.3 }; // Coreto Elpídio dos Santos: o boneco contorna
const PASSO = 7; // metros por segundo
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
  const d = Math.hypot(x - CORETO.x, z - CORETO.z);
  if (d < CORETO.raio) {
    const ux = d ? (x - CORETO.x) / d : 1, uz = d ? (z - CORETO.z) / d : 0;
    x = CORETO.x + ux * CORETO.raio; z = CORETO.z + uz * CORETO.raio;
  }
  return [x, z];
}

// peças iguais para todos os bonecos
const PERNA = new THREE.BoxGeometry(.22, .7, .22).translate(0, -.35, 0), BRACO = new THREE.BoxGeometry(.14, .65, .14).translate(0, -.325, 0); // giram pela ponta de cima
const TRONCO = new THREE.CylinderGeometry(.24, .38, .8, 10), CABECA = new THREE.SphereGeometry(.28, 12, 8), CHAPEU = new THREE.ConeGeometry(.24, .5, 10);
const tintas = {}, tinta = cor => (tintas[cor] ||= new THREE.MeshLambertMaterial({ color: cor }));
export const ROUPAS = ['#e5243b', '#1d4fb8', '#22a45d', '#ff5d8f', '#7b2cbf', '#f77f00', '#2ec4b6', '#ffffff'];

const anel = (cena, r1, r2, cor) => {
  const o = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .95, depthWrite: false }));
  cena.add(o); o.visible = false; return o;
};

// um boneco que anda: o meu e o de cada pessoa na sala. chao(x, z): altura do terreno
export function boneco(cena, chao, roupa) {
  const g = new THREE.Group(); g.scale.setScalar(1.4); cena.add(g);
  const corpo = new THREE.Group(); g.add(corpo);
  const peca = (geo, cor, x, y) => { const o = new THREE.Mesh(geo, tinta(cor)); o.position.set(x, y, 0); corpo.add(o); return o; };
  const pernas = [-.17, .17].map(x => peca(PERNA, '#33302c', x, .7)), bracos = [-.34, .34].map(x => peca(BRACO, '#d9a066', x, 1.45));
  peca(TRONCO, roupa, 0, 1.1); peca(CABECA, '#d9a066', 0, 1.76); peca(CHAPEU, '#ffc21a', 0, 2.2);

  const altura = (x, z) => chao(x, z) + .3;
  let x = 0, z = 0, destino = null, fase = 0;
  const posicao = new THREE.Vector3();
  const por = () => { posicao.set(x, altura(x, z), z); g.position.copy(posicao); };

  return {
    posicao, grupo: g, altura,
    get destino() { return destino || [x, z]; },
    colocar(px, pz) { [x, z] = ajustar(px, pz); destino = null; por(); },
    ir(px, pz) { destino = ajustar(px, pz); return destino; },
    // dt em segundos
    andar(dt) {
      if (destino) {
        const dx = destino[0] - x, dz = destino[1] - z, d = Math.hypot(dx, dz), p = PASSO * dt;
        if (d <= p) { [x, z] = destino; destino = null; } else {
          let [nx, nz] = ajustar(x + dx / d * p, z + dz / d * p);
          // de frente para o coreto o passo volta para o mesmo lugar: desvia pelo lado
          if (Math.hypot(nx - x, nz - z) < p * .3) [nx, nz] = ajustar(x - dz / d * p, z + dx / d * p);
          if (Math.hypot(nx - x, nz - z) < p * .05) destino = null;
          else { g.rotation.y = Math.atan2(nx - x, nz - z); x = nx; z = nz; }
        }
        fase += dt * 11;
      } else fase = 0;
      const balanco = Math.sin(fase) * .7;
      pernas[0].rotation.x = balanco; pernas[1].rotation.x = -balanco;
      bracos[0].rotation.x = -balanco; bracos[1].rotation.x = balanco;
      corpo.position.y = Math.abs(Math.sin(fase)) * .1;
      por();
    },
    remover() { cena.remove(g); },
  };
}

// o passeio: o meu boneco (com o anel amarelo) e os das outras pessoas que estão passeando (sala.js)
// aoMudar(n): quantas outras pessoas estão na sala
export function passeio(cena, chao, aoMudar, aoFalar) {
  const roupa = Math.floor(Math.random() * ROUPAS.length);
  const eu = boneco(cena, chao, ROUPAS[roupa]); eu.grupo.visible = false;
  // cada um começa num canto, para não nascerem um em cima do outro
  eu.colocar(-16 + Math.random() * 12, 9 + Math.random() * 10);
  const sob = anel(cena, .8, 1.15, '#ffc21a'), alvo = anel(cena, .5, .8, '#ffffff');
  const gente = new Map(); // id → boneco
  const rede = sala({
    estado: () => ({ de: [eu.posicao.x, eu.posicao.z], para: eu.destino, roupa }),
    chegou(id, e) {
      let p = gente.get(id);
      if (!p) { p = boneco(cena, chao, ROUPAS[e.roupa] || ROUPAS[0]); gente.set(id, p); aoMudar(gente.size); }
      p.colocar(...e.de); p.ir(...e.para);
    },
    falou: aoFalar,
    saiu(id) { const p = gente.get(id); if (!p) return; p.remover(); gente.delete(id); aoMudar(gente.size); },
  });

  return {
    posicao: eu.posicao,
    onde: id => (id === null ? eu : gente.get(id))?.posicao,
    perto: () => [...gente.values()].some(p => p.posicao.distanceTo(eu.posicao) < ALCANCE),
    dizer: rede.dizer,
    mostrar(sim) {
      eu.grupo.visible = sob.visible = sim;
      if (sim) rede.entrar(); else { rede.sair(); eu.colocar(eu.posicao.x, eu.posicao.z); alvo.visible = false; }
    },
    ir(px, pz) {
      const [x, z] = eu.ir(px, pz);
      alvo.position.set(x, eu.altura(x, z) + .1, z); alvo.visible = true;
      rede.avisar();
    },
    andar(dt) {
      eu.andar(dt); for (const p of gente.values()) p.andar(dt);
      sob.position.set(eu.posicao.x, eu.posicao.y + .08, eu.posicao.z);
      if (alvo.visible && Math.hypot(alvo.position.x - eu.posicao.x, alvo.position.z - eu.posicao.z) < .3) alvo.visible = false;
    },
  };
}
