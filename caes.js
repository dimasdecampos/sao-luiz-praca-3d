// Os vira-latas da praça: o caramelo que cochila perto do coreto e o malhado que passeia sem rumo. Cada um é uma malha só, com
// "ossos" (tronco, pescoço, cabeça, pernas, rabo) que mudam de pose: em pé, sentado e deitado.
import * as THREE from 'three';

const elipse = (a, b, c) => new THREE.SphereGeometry(1, 12, 9).scale(a, b, c);
// tubo liso que passa pelos pontos [x, y, z, meia largura, meia altura], fechado nas pontas
function tubo(pontos, L = 12) {
  const pos = [], idx = [], P = pontos.map(p => new THREE.Vector3(p[0], p[1], p[2])), t = new THREE.Vector3(), lado = new THREE.Vector3(), alto = new THREE.Vector3(), v = new THREE.Vector3();
  P.forEach((c, i) => {
    t.subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]).normalize(); lado.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); alto.crossVectors(t, lado);
    for (let k = 0; k < L; k++) { const a = k / L * Math.PI * 2; v.copy(c).addScaledVector(lado, Math.cos(a) * pontos[i][3]).addScaledVector(alto, Math.sin(a) * pontos[i][4]); pos.push(v.x, v.y, v.z); }
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < L; k++) { const a = i * L + k, b = i * L + (k + 1) % L; idx.push(a, b, a + L, b, b + L, a + L); }
  const n = pos.length / 3, u = (P.length - 1) * L; pos.push(...P[0].toArray(), ...P[P.length - 1].toArray());
  for (let k = 0; k < L; k++) { idx.push(n, (k + 1) % L, k, n + 1, u + k, u + (k + 1) % L); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

let sombraMapa = null;
function sombra() { // as sombras de verdade são calculadas uma vez só; quem se mexe leva uma mancha suave embaixo
  if (!sombraMapa) { const c = document.createElement('canvas'); c.width = c.height = 64; const p = c.getContext('2d'), d = p.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, 'rgba(20,14,10,.5)'); d.addColorStop(.55, 'rgba(20,14,10,.26)'); d.addColorStop(1, 'rgba(20,14,10,0)'); p.fillStyle = d; p.fillRect(0, 0, 64, 64); sombraMapa = new THREE.CanvasTexture(c); }
  const s = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.05).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sombraMapa, transparent: true, depthWrite: false })); s.position.set(0, .025, .03); s.renderOrder = 2; return s; // depois do piso, que é transparente na borda
}

// poses: altura do quadril, inclinação do tronco, giro das pernas (coxa e canela) da frente e de trás e do pescoço
const POSES = {
  pe: { y: .41, tronco: 0, frente: 0, punho: 0, coxa: 0, canela: 0, pescoco: .85, cabeca: .05, abre: 0 },
  sentado: { y: .15, tronco: .64, frente: .64, punho: 0, coxa: -1.4, canela: 2.05, pescoco: 1.0, cabeca: .02, abre: .1 },
  deitado: { y: .115, tronco: 0, frente: -1.34, punho: -.12, coxa: -1.42, canela: 2.72, pescoco: .75, cabeca: 0, abre: .16 },
};
const CHAVES = Object.keys(POSES.pe);

// cores: pelo, claro (focinho, peito, patas), orelha, mancha (ou nada), coleira; emPe: orelhas meio em pé
function cao({ pelo, claro, orelha, mancha, coleira, emPe }) {
  const raiz = new THREE.Group(), ossos = [], PRETO = '#1d1614';
  const osso = (pai, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); pai.add(o); ossos.push(o); return o; };
  const por = (o, geo, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo); m.userData.cor = new THREE.Color(cor); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); o.add(m); };
  const tronco = osso(raiz, 0, .41, -.22);
  por(tronco, tubo([[0, .015, -.105, .02, .025], [0, .012, -.09, .055, .06], [0, .005, -.04, .082, .095], [0, .012, .06, .085, .092], [0, .018, .17, .09, .098], [0, .006, .3, .1, .122], [0, .01, .39, .095, .12], [0, .035, .455, .07, .085], [0, .05, .49, .03, .04]]), pelo);
  por(tronco, elipse(.07, .085, .07), claro, 0, -.022, .438); // peito
  por(tronco, elipse(.066, .03, .17), claro, 0, -.082, .24); // barriga
  if (mancha) { por(tronco, elipse(.088, .07, .11), mancha, .008, .052, .14); por(tronco, elipse(.07, .06, .07), mancha, -.02, .045, -.035); }
  const pescoco = osso(tronco, 0, .055, .43);
  por(pescoco, tubo([[0, -.01, -.06, .05, .06], [0, -.005, 0, .072, .085], [0, 0, .09, .058, .064], [0, 0, .17, .052, .056], [0, 0, .21, .03, .03]]), pelo);
  por(pescoco, tubo([[0, 0, .095, .061, .067], [0, 0, .101, .065, .071], [0, 0, .117, .063, .069], [0, 0, .123, .058, .063]]), coleira); por(pescoco, elipse(.014, .014, .006), '#e0b445', 0, -.076, .112);
  const cabeca = osso(pescoco, 0, .005, .165);
  por(cabeca, elipse(.067, .062, .078), pelo, 0, .012, .045); por(cabeca, elipse(.05, .036, .05), pelo, 0, -.012, .075);
  por(cabeca, tubo([[0, -.006, .075, .044, .04], [0, -.01, .12, .037, .034], [0, -.013, .165, .031, .028], [0, -.013, .2, .025, .023], [0, -.011, .214, .012, .012]]), claro);
  por(cabeca, elipse(.0165, .0125, .012), PRETO, 0, .003, .212); por(cabeca, elipse(.0285, .0028, .038), PRETO, 0, -.027, .17); // nariz e boca
  if (mancha) por(cabeca, elipse(.034, .036, .034), mancha, .036, .03, .066);
  for (const l of [-1, 1]) {
    if (emPe) { por(cabeca, new THREE.ConeGeometry(.032, .075, 9).scale(1, 1, .45), orelha, l * .046, .082, .022, -.1, 0, -l * .3); por(cabeca, elipse(.017, .009, .024), orelha, l * .06, .112, .036, .5); }
    else { por(cabeca, elipse(.03, .014, .03), orelha, l * .052, .058, .025, 0, 0, -l * .5); por(cabeca, elipse(.011, .05, .034), orelha, l * .078, .018, .032, -.12, 0, l * .22); }
  }
  const lingua = osso(cabeca, 0, -.03, .185); por(lingua, elipse(.013, .004, .026), '#e58a8f', 0, -.012, .012, .75);
  const olhos = osso(cabeca, 0, .024, .1); for (const l of [-1, 1]) { por(olhos, elipse(.0115, .0125, .009), PRETO, l * .036, 0, .006); por(olhos, elipse(.0034, .0034, .003), '#ffffff', l * .034, .005, .0145); }
  const rabo = osso(tronco, 0, .045, -.085); por(rabo, tubo([[0, 0, .02, .022, .022], [0, .03, -.045, .024, .024], [0, .1, -.095, .022, .023], [0, .18, -.105, .018, .02], [0, .24, -.07, .011, .013], [0, .262, -.04, .004, .005]], 8), pelo); por(rabo, elipse(.015, .032, .022), claro, 0, .238, -.074, .55);
  const pernas = [];
  for (const l of [-1, 1]) {
    const f = osso(tronco, l * .066, -.01, .41); por(f, tubo([[0, .055, -.01, .022, .035], [0, .02, 0, .042, .06], [0, -.09, -.008, .031, .037], [0, -.2, 0, .023, .025]], 9), pelo);
    const p = osso(f, 0, -.195, 0); por(p, tubo([[0, .012, 0, .022, .024], [0, -.08, 0, .0195, .021], [0, -.175, 0, .02, .022]], 9), claro); por(p, elipse(.027, .021, .04), claro, 0, -.182, .014);
    const c = osso(raiz, l * .068, .41, -.22); por(c, tubo([[0, .06, -.01, .02, .04], [0, .02, 0, .046, .08], [0, -.08, .015, .042, .062], [0, -.19, .04, .023, .027]], 9), pelo);
    const j = osso(c, 0, -.185, .038); por(j, tubo([[0, .012, .003, .022, .026], [0, -.075, -.06, .017, .02], [0, -.1, -.066, .0175, .019], [0, -.19, -.055, .018, .02]], 9), claro); por(j, elipse(.026, .02, .04), claro, 0, -.205, -.038);
    pernas.push({ f, p, c, j, l });
  }
  // tudo numa malha só: cada ponto segue o osso onde foi desenhado
  raiz.updateMatrixWorld(true);
  const d = { pos: [], nor: [], cor: [], qual: [], peso: [] }, v = new THREE.Vector3(), nm = new THREE.Matrix3();
  ossos.forEach((o, b) => { for (const m of o.children.filter(x => x.isMesh)) {
    const g = m.geometry, n = g.index.count, c = m.userData.cor; nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < n; i++) { const k = g.index.getX(i); v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(m.matrixWorld); d.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, k).applyMatrix3(nm).normalize(); d.nor.push(v.x, v.y, v.z); d.cor.push(c.r, c.g, c.b); d.qual.push(b, 0, 0, 0); d.peso.push(1, 0, 0, 0); }
    o.remove(m);
  } });
  const geo = new THREE.BufferGeometry(); for (const [nome, l, t] of [['position', d.pos, 3], ['normal', d.nor, 3], ['color', d.cor, 3], ['skinWeight', d.peso, 4]]) geo.setAttribute(nome, new THREE.Float32BufferAttribute(l, t));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(d.qual, 4));
  const malha = new THREE.SkinnedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); raiz.add(malha); malha.bind(new THREE.Skeleton(ossos), new THREE.Matrix4());
  malha.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .35, 0), .9); malha.receiveShadow = true;
  const mancheta = sombra(); raiz.add(mancheta);

  const agora = { ...POSES.pe }; let t = Math.random() * 9, passo = 0, vira = 0, baixa = 0, sono = 0, abana = 0;
  return {
    raiz,
    // pose: nome em POSES; vel: m/s; olhar: giro da cabeça; cheira, dorme, alegre: 0 a 1
    quadro(dt, { pose = 'pe', vel = 0, olhar = 0, cheira = 0, dorme = 0, alegre = 0 }) {
      t += dt; passo += vel * 9 * dt; const k = 1 - Math.exp(-dt * 5), a = agora, anda = Math.min(1, vel / .7);
      for (const c of CHAVES) a[c] += (POSES[pose][c] - a[c]) * k;
      vira += (olhar - vira) * k; baixa += (cheira - baixa) * k; sono += (dorme - sono) * k * .6; abana += (alegre - abana) * k;
      const pula = anda * Math.abs(Math.sin(passo)) * .014;
      tronco.position.y = a.y + pula; tronco.rotation.x = -a.tronco + baixa * .1; tronco.scale.setScalar(1 + Math.sin(t * (sono > .5 ? 1.6 : 3)) * .012);
      pescoco.rotation.set(-(a.pescoco * (1 - baixa * 1.55) * (1 - sono) - sono * .32) + a.tronco - Math.sin(passo * 2) * .03 * anda, vira * .55, 0);
      cabeca.rotation.set(a.pescoco * (1 - baixa * 1.3) * (1 - sono) - sono * .3 + a.cabeca + baixa * .25 + (cheira ? Math.sin(t * 11) * .05 * baixa : 0), vira * .55, sono * .1);
      olhos.scale.y = Math.max(.14, (1 - sono) * (t % 4.3 < .13 ? .14 : 1)); lingua.scale.setScalar(Math.max(.01, (1 - sono) * (1 - baixa) * (.75 + .25 * Math.sin(t * 9))));
      const cai = a.tronco * 1.2 + (a.y < .16 ? .9 : 0) * (1 - abana * .4); rabo.rotation.set(-cai, 0, 0); rabo.rotation.z = Math.sin(t * 14) * .55 * abana + Math.sin(passo) * .12 * anda;
      for (const { f, p, c, j, l } of pernas) {
        const fa = passo + (l > 0 ? 0 : Math.PI), fb = fa + Math.PI; // trote: as pernas em diagonal andam juntas
        f.rotation.set(a.frente + Math.cos(fa) * .4 * anda, 0, 0); p.rotation.x = a.punho + Math.max(0, Math.sin(fa)) * .8 * anda;
        c.position.y = a.y + pula; c.rotation.set(a.coxa + Math.cos(fb) * .38 * anda, l * a.abre * 2, l * a.abre); j.rotation.x = a.canela + Math.max(0, Math.sin(fb)) * .6 * anda;
      }
    },
  };
}

const girar = (de, para, k) => de + Math.atan2(Math.sin(para - de), Math.cos(para - de)) * k;

// caramelo: { x, z } do cochilo; largo, centro, chao(x, z), gente(): posições das pessoas. Devolve o quadro e onde anda o malhado
export function caes(cena, largo, centro, caramelo, { chao, gente }) {
  const quadros = [], solto = { x: 0, y: -99, z: 0 };
  const maisPerto = (x, z, y) => gente().reduce((m, p) => { const d = Math.hypot(p.x - x, p.z - z); return d < m.d && Math.abs(p.y - y) < 1.2 ? { d, p } : m; }, { d: 99, p: null });

  if (caramelo) { // dorme; com alguém perto acorda, senta, olha para a pessoa e abana o rabo
    const c = cao({ pelo: '#c98f4e', claro: '#ecd2a4', orelha: '#94602f', coleira: '#2468bd' }), { x, z } = caramelo, y = chao(x, z); c.raiz.position.set(x, y, z); c.raiz.rotation.y = 1.1; c.raiz.scale.setScalar(1.12); cena.add(c.raiz);
    let acordado = 0;
    quadros.push(dt => {
      const { d, p } = maisPerto(x, z, y); acordado = d < 3.4 ? Math.min(9, Math.max(acordado, 6) + dt) : acordado - dt; // demora um pouco para voltar a deitar
      const olha = p && d < 6 ? Math.max(-1.1, Math.min(1.1, girar(0, Math.atan2(p.x - x, p.z - z) - c.raiz.rotation.y, 1))) : 0;
      c.quadro(dt, { pose: acordado > 1.5 ? 'sentado' : 'deitado', dorme: acordado > 0 ? 0 : 1, olhar: acordado > 0 ? olha : .5, alegre: d < 3.4 ? 1 : 0 });
    });
  }

  // o malhado: escolhe um ponto livre da praça, vai em linha reta, cheira, senta, olha em volta; às vezes segue quem passa
  const livre = (x, z) => largo.naPraca(x, z) && Math.hypot(x - centro.x, z - centro.z) > 9.3 && !largo.bloqueio(x, z) && ![[.4, 0], [-.4, 0], [0, .4], [0, -.4]].some(([a, b]) => largo.bloqueio(x + a, z + b)) && largo.obstaculos.every(o => Math.hypot(o.x - x, o.z - z) > o.r + .35) && isFinite(chao(x, z));
  const reto = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .35); for (let i = 1; i <= n; i++) if (!livre(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; };
  const sorte = Math.random; let inicio = null;
  for (let i = 0; i < 300 && !inicio; i++) { const a = sorte() * 6.28, r = 10 + sorte() * 8, x = centro.x + Math.cos(a) * r, z = centro.z + Math.sin(a) * r; if (livre(x, z)) inicio = { x, z }; }
  if (inicio) {
    const c = cao({ pelo: '#efe8da', claro: '#fbf8f0', orelha: '#6b4630', mancha: '#7d5236', coleira: '#c8262c', emPe: true }); cena.add(c.raiz);
    let { x, z } = inicio, y = chao(x, z), giro = sorte() * 6, vel = 0, alvo = null, faz = 'para', tempo = 1, segue = 0, descanso = 5, olhar = 0;
    const procurar = () => { for (let i = 0; i < 8; i++) { const a = giro + (sorte() - .5) * (i < 5 ? 2.6 : 6.28), d = 3 + sorte() * 10, nx = x + Math.sin(a) * d, nz = z + Math.cos(a) * d; if (reto(x, z, nx, nz)) return { x: nx, z: nz, v: sorte() < .25 ? 1.9 : .75 + sorte() * .35 }; } return null; };
    const parar = () => { const s = sorte(); faz = s < .45 ? 'cheira' : s < .7 ? 'senta' : 'para'; tempo = faz === 'senta' ? 5 + sorte() * 6 : 1.2 + sorte() * 3; alvo = null; olhar = (sorte() - .5) * 1.6; };
    quadros.push(dt => {
      const { d, p } = maisPerto(x, z, y); let quer = 0, rumo = giro; descanso -= dt; segue -= dt;
      if (p && d < 2.6 && descanso < 0) { descanso = 22 + sorte() * 15; if (sorte() < .5) segue = 9 + sorte() * 8; else { faz = 'senta'; tempo = 4 + sorte() * 3; alvo = null; } }
      if (segue > 0 && p && d < 9) { rumo = Math.atan2(p.x - x, p.z - z); quer = d > 1.7 ? Math.min(2.6, .8 + (d - 1.7) * .8) : 0; faz = 'para'; tempo = .5; alvo = null; }
      else if (alvo) { const r = Math.hypot(alvo.x - x, alvo.z - z); rumo = Math.atan2(alvo.x - x, alvo.z - z); quer = Math.min(alvo.v, .3 + r); if (r < .25) parar(); }
      else if ((tempo -= dt) < 0) { alvo = procurar(); if (!alvo) { tempo = .4; giro += .8; } }
      const falta = Math.abs(girar(0, rumo - giro, 1)); giro = girar(giro, rumo, Math.min(1, dt * 4)); if (falta > .5) quer = Math.min(quer, .25); // vira antes de ir
      if (p && d < .75 && Math.cos(Math.atan2(p.x - x, p.z - z) - giro) > .3) quer = 0; // não passa por dentro de ninguém
      vel += (quer - vel) * Math.min(1, dt * 5); if (vel < .03) vel = 0;
      if (vel) { const nx = x + Math.sin(giro) * vel * dt, nz = z + Math.cos(giro) * vel * dt; if (livre(nx, nz)) { x = nx; z = nz; } else { vel = 0; segue = 0; if (alvo && falta < .1) alvo = null, tempo = .3; } }
      y += (chao(x, z) - y) * Math.min(1, dt * 12); c.raiz.position.set(x, y, z); c.raiz.rotation.y = giro; solto.x = x; solto.y = y; solto.z = z;
      const nele = p && d < 4 && !(vel > .1 && segue < 0), olha = nele ? Math.max(-1.1, Math.min(1.1, girar(0, Math.atan2(p.x - x, p.z - z) - giro, 1))) : vel ? 0 : olhar;
      c.quadro(dt, { pose: !alvo && segue < 0 && faz === 'senta' ? 'sentado' : 'pe', vel, olhar: olha, cheira: !vel && !alvo && segue < 0 && faz === 'cheira' && !nele ? 1 : 0, alegre: p && d < 3.5 ? 1 : segue > 0 ? .7 : .15 });
    });
  }
  return { solto, quadro(dt) { for (const f of quadros) f(dt); } };
}
