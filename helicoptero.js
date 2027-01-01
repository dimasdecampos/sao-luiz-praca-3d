// O Beija-Flor: o helicóptero de lata da praça, de corda, com desenho próprio. Voa como brinquedo: fica parado no ar, balança como pêndulo, quica
// nas molas e, quando bate, sai rodopiando em vez de cair. Embaixo dele desce um ímã numa cordinha, que carrega o carrinho e as latas das entregas.
// Quem põe a pessoa dentro e guarda as vagas é brinquedos.js. O nariz para +z.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { rotular } from './icones.js';
import { CORES, esmalte, tintas, pintura, deLado, chave as fazChave, pa, peca } from './lata.js';
import { apontar } from './manche.js';

export const PATIM = .575; // do meio do corpo até embaixo dos patins, sem a escala
const lim = THREE.MathUtils.clamp, UM = new THREE.Vector3(1, 1, 1);

// ---------- o modelo ----------
const FLORES = [[.17, .43, 21], [.28, .3, 28], [.38, .44, 19], [.76, .47, 24], [.86, .45, 14]];

export function helicoptero(mola) {
  const g = new THREE.Group(), corpo = new THREE.Group(), fixo = new THREE.Group(), trem = new THREE.Group(), { IPE, CREME, LATAO, CROMO, AGUA, COURO, VIDRO } = tintas();
  const PINTADA = esmalte('#ffffff', .1, { map: pintura(CORES.heli, FLORES) }), VERMELHO = esmalte(CORES.heli), ESCURO = new THREE.MeshLambertMaterial({ color: '#4a1420', side: THREE.BackSide });
  // a bolha: uma esfera sem uma tampa, que é a boca do posto, inclinada para a frente e esticada
  const [LX, LY, LZ] = [.35, .37, .5], TAMPA = .84, INCLINA = .86, casca = (geo, k) => { geo.rotateX(INCLINA).scale(LX * k, LY * k, LZ * k); geo.computeVertexNormals(); return geo; };
  const bolha = casca(new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, TAMPA, Math.PI - TAMPA), 1);
  peca(fixo, deLado(bolha, -LZ, LZ, -LY, LY), PINTADA); peca(fixo, casca(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, TAMPA, Math.PI - TAMPA), .96), ESCURO);
  peca(fixo, casca(new THREE.TorusGeometry(Math.sin(TAMPA), .045, 8, 36).rotateX(Math.PI / 2).translate(0, Math.cos(TAMPA), 0), 1), CREME); // a boca, forrada
  peca(fixo, new THREE.BoxGeometry(.32, .3, .06), COURO, 0, 0, -.22);
  peca(fixo, new THREE.SphereGeometry(.13, 16, 8, 0, 7, 0, Math.PI / 2).scale(1, .62, 1), IPE, 0, .34, -.1); peca(fixo, new THREE.CylinderGeometry(.024, .024, .24, 10), LATAO, 0, .5, -.1);
  // o farol, que parece um nariz
  peca(fixo, new THREE.TorusGeometry(.12, .04, 8, 24), IPE, 0, -.06, .46); peca(fixo, new THREE.TorusGeometry(.092, .022, 8, 24), LATAO, 0, -.06, .5); peca(fixo, new THREE.SphereGeometry(.088, 16, 10).scale(1, 1, .4), VIDRO, 0, -.06, .5);
  // a cauda
  peca(fixo, new THREE.CylinderGeometry(.155, .055, .64, 18).rotateX(Math.PI / 2), VERMELHO, 0, .09, -.74); peca(fixo, new THREE.TorusGeometry(.15, .02, 6, 24), IPE, 0, .09, -.47); peca(fixo, new THREE.SphereGeometry(.055, 12, 8), VERMELHO, 0, .09, -1.06);
  const asa = new THREE.Shape(); asa.moveTo(.1, 0); asa.quadraticCurveTo(-.02, .06, -.06, .24); asa.quadraticCurveTo(-.09, .3, -.15, .27); asa.lineTo(-.12, 0); asa.closePath(); peca(fixo, new THREE.ExtrudeGeometry(asa, { depth: .025, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }).translate(0, 0, -.0125).rotateY(-Math.PI / 2), VERMELHO, 0, .1, -.95);
  for (const l of [-1, 1]) for (const z of [.2, -.2]) peca(fixo, new THREE.SphereGeometry(.04, 10, 8), VERMELHO, l * .17, -.3, z); // onde as molas prendem
  fundir(fixo); corpo.add(fixo); g.add(corpo, trem);
  // patins, com a ponta virada para cima, e as quatro molas
  for (const l of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[-.46, 0], [-.2, 0], [.2, 0], [.4, .005], [.5, .05], [.54, .13]].map(([z, y]) => new THREE.Vector3(l * .27, y - .53, z))); peca(trem, new THREE.TubeGeometry(c, 24, .045, 10), AGUA); for (const q of [0, 1]) peca(trem, new THREE.SphereGeometry(.045, 10, 8), AGUA, ...c.getPoint(q).toArray()); }
  fundir(trem); const molas = [-1, 1].flatMap(l => [.2, -.2].map(z => peca(g, mola(.036, 4, .014), CROMO, l * .22, 0, z)));
  // a hélice: duas pás largas e redondas, que dobram com o peso paradas e erguem as pontas na subida; girando depressa, vira um disco
  const helice = new THREE.Group(), pas = [0, 1].map(k => {
    const braco = new THREE.Group(), folha = new THREE.Group(); pa(folha, .035, .115, .97, .014, CREME, VERMELHO);
    fundir(folha); braco.rotation.y = k * Math.PI; braco.add(folha); helice.add(braco); return folha;
  });
  peca(helice, new THREE.CylinderGeometry(.07, .07, .04, 16), LATAO); peca(helice, new THREE.SphereGeometry(.035, 10, 8), LATAO, 0, .045); helice.position.set(0, .62, -.1); corpo.add(helice);
  const disco = peca(corpo, new THREE.RingGeometry(.1, .96, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff1cf', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), 0, .62, -.1);
  const rabo = new THREE.Group(); for (const a of [0, Math.PI]) peca(rabo, new THREE.SphereGeometry(1, 10, 6).scale(.012, .1, .036).translate(0, .11, 0).rotateX(a), IPE); peca(rabo, new THREE.SphereGeometry(.026, 8, 6), LATAO); fundir(rabo); rabo.position.set(.085, .1, -1.02); corpo.add(rabo);
  // a chave de corda, do lado: gira enquanto ele voa
  const chave = fazChave(); fundir(chave); chave.position.set(.31, .02, -.12); corpo.add(chave);
  // a cordinha e o ímã, em medidas do mundo: quem os põe no lugar é o voo
  const fio = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1, 5).translate(0, -.5, 0), COURO), ima = new THREE.Group(); peca(ima, new THREE.TorusGeometry(.075, .028, 8, 16, Math.PI), VERMELHO); for (const l of [-1, 1]) { peca(ima, new THREE.CylinderGeometry(.028, .028, .05, 10), VERMELHO, l * .075, -.025); peca(ima, new THREE.CylinderGeometry(.029, .029, .04, 10), CROMO, l * .075, -.07); } fundir(ima); fio.visible = ima.visible = false;
  g.traverse(o => { if (o.isMesh && o !== disco) o.castShadow = true; }); ima.traverse(o => { o.castShadow = true; }); return { g, corpo, trem, molas, helice, pas, disco, rabo, chave, fio, ima };
}

// ---------- o voo ----------
const SOBE = 4.4, CAI = 4, INCLINADO = .44, FORCA = 17, ARRASTO = .95, GIRA = 2.3, MOLA_T = 70, FREIO_T = 6.5, // inclinação que o manche pede; aceleração por inclinação; a mola do balanço, com pouco freio: ele passa do ponto e volta
  CORDA = 1.5, PESO = 9.8, PEGA = .75, TONTO = 1.5, ENTREGAS = 3, RAIO = 1.5, CHAVE = 'praca-entregas-recorde';
const tempo = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
const ler = () => { try { return Number(localStorage.getItem(CHAVE)) || 0; } catch { return 0; } }, gravar = n => { try { localStorage.setItem(CHAVE, n); } catch { /* sem guardar, o jogo segue */ } };

// m: o que brinquedos.js empresta: { escala, teto, apoio, serve, ladeira, vao, bate, casas, longeDemais, paraDentro, pista, coreto, forro, centro, limites, dizer, ronco, fumo(), guia, carro(), praVaga, altura, casca, caixa, area }
export function vooDoHelicoptero(m) {
  const PE = PATIM * m.escala, v = new THREE.Vector3(), w = new THREE.Vector3(), q4 = new THREE.Quaternion(); let q = null, cena = null, t = 0;
  const e = { vx: 0, vy: 0, vz: 0, gira: 0, a: 0, va: 0, b: 0, vb: 0, forca: 0, tonto: 0, batidas: 0, calmo: 0, sob: false, bom: null, foge: 0, recua: 0, folga: 0 }; // bom: o último lugar livre por onde passou; foge: está voltando para lá; recua: acabou de bater e não obedece para a frente; folga: até poder ficar tonto de novo. a: bico para baixo; b: tombo; forca: a rotação da hélice, de 0 a 1
  const ima = { fora: false, L: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), leva: null }, soltos = []; // leva e soltos: { pos, alto, vel, tipo, q ou malha }
  const botao = (nome, icone, texto) => { const b = document.createElement('button'); b.type = 'button'; b.className = `chip ${nome}`; b.hidden = true; rotular(b, icone, texto); m.caixa.append(b); return b; }, bIma = botao('voo-ima', 'ima', 'Ímã'), bEntregas = botao('voo-entregas', 'tempo', 'Entregas'); bIma.title = 'Ímã (E)';
  const placar = document.createElement('p'); placar.className = 'jogo-placar argolas-placar'; placar.hidden = true; m.casca.aqui.before(placar);

  // ---------- o ímã ----------
  const chaoDaCarga = (x, z, y) => { const h = m.casas.altura(x, z), a = m.apoio(x, z, y, e.sob).h; return h > a && y > h - .6 ? h : a; };
  function largar() { const c = ima.leva; if (!c) return; ima.leva = null; ima.larguei = c; c.vel = ima.v.clone(); c.parado = 0; soltos.push(c); }
  function mexerIma() { if (!q || !cena) return; if (ima.leva) { largar(); m.dizer('Soltou!', 1.5); return; } ima.fora = !ima.fora; ima.larguei = null; if (ima.fora) { ima.L = .1; barriga(ima.p); ima.v.set(e.vx, e.vy, e.vz); m.dizer(entregas ? 'Encoste o ímã na lata.' : 'Encoste o ímã no carrinho para carregar.', 4); } }
  bIma.addEventListener('click', () => { bIma.blur(); mexerIma(); });
  addEventListener('keydown', ev => { if (ev.code !== 'KeyE' || !q || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || m.area.classList.contains('camera-solta') || ev.target.closest?.('input, textarea, select')) return; mexerIma(); });
  const barriga = o => o.set(q.pos.x, q.pos.y - .3 * m.escala, q.pos.z);
  const cargas = () => { const l = entregas ? entregas.latas.filter(o => !o.feita && o !== ima.leva) : []; for (const c of m.carros()) if (c.m && ima.leva?.q !== c && !soltos.some(s => s.q === c)) l.push({ q: c, pos: c.pos, alto: .5 * m.escala, tipo: 'carro' }); return l; };
  function pendulo(dt) {
    ima.L += ((ima.fora ? CORDA : 0) - ima.L) * Math.min(1, dt * 3.5); if (!ima.fora && ima.L < .06) { ima.L = 0; return; }
    const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n, pe = .1 + (ima.leva ? ima.leva.alto : 0); barriga(w);
    for (let i = 0; i < n; i++) {
      ima.v.y -= PESO * h; ima.v.multiplyScalar(1 - .5 * h); ima.p.addScaledVector(ima.v, h); v.subVectors(ima.p, w); const d = v.length();
      if (d > ima.L) { v.divideScalar(d); ima.p.copy(w).addScaledVector(v, ima.L); const rel = (ima.v.x - e.vx) * v.x + (ima.v.y - e.vy) * v.y + (ima.v.z - e.vz) * v.z; if (rel > 0) ima.v.addScaledVector(v, -rel); } // a corda só puxa
    }
    const chao = chaoDaCarga(ima.p.x, ima.p.z, ima.p.y) + pe; if (ima.p.y < chao) { ima.p.y = chao; ima.v.y = Math.max(0, ima.v.y); const f = 1 - Math.min(1, dt * 5); ima.v.x *= f; ima.v.z *= f; }
    if (ima.fora && !ima.leva && ima.L > CORDA * .5) for (const c of cargas()) { v.copy(c.pos).y += c.alto; const perto = v.distanceTo(ima.p), mesma = ima.larguei && (c === ima.larguei || (c.q && c.q === ima.larguei.q)); if (mesma) { if (perto > PEGA * 1.7) ima.larguei = null; continue; } /* o que acabou de soltar só gruda de novo depois de se afastar */ if (perto < PEGA) { const i = soltos.indexOf(c); if (i >= 0) soltos.splice(i, 1); ima.leva = c; if (c.q) c.q.ar = { vy: 0 }; m.ronco.tocar('ima'); e.vb += 1.2; m.dizer(c.q ? `Pegou o ${c.q.nome}! Toque em Soltar onde quiser.` : 'Pegou! Leve até o círculo.', 4); break; } }
    const c = ima.leva; if (c) { c.pos.copy(ima.p); c.pos.y -= c.alto + .07; if (c.q) c.q.rumo += dt * .5; else c.malha.rotation.y += dt * .7; }
  }
  function cairSoltos(dt) {
    for (let i = soltos.length; i--;) {
      const c = soltos[i]; if (c.q?.emUso) { soltos.splice(i, 1); continue; } c.vel.y -= PESO * dt; c.pos.addScaledVector(c.vel, dt); const chao = chaoDaCarga(c.pos.x, c.pos.z, c.pos.y + .3);
      const r = m.rampa(c.pos); if (c.pos.y <= chao && r && c.vel.y > -4 && (Math.abs(r.s) > .15 || (!r.plana && Math.hypot(c.vel.x, c.vel.z) > 1))) { // na descida da megarrampa, a carga desliza até saltar da ponta
        const v_ = Math.min(13, Math.max(0, c.vel.x * r.ux + c.vel.z * r.uz) - PESO * r.s / (1 + r.s * r.s) * dt); c.pos.y = chao; c.vel.set(r.ux * v_, Math.max(-3.9, v_ * r.s), r.uz * v_); if (c.q) { c.q.rumo = Math.atan2(r.ux, r.uz); c.q.incl = Math.atan(r.s); } if (v_ > .3) continue;
      } else if (c.q && !r) c.q.incl = 0;
      if (c.pos.y > chao) continue; const forte = -c.vel.y; c.pos.y = chao; c.vel.x *= .55; c.vel.z *= .55;
      if (forte > 1.2) { c.vel.y = forte * .38; m.ronco.bateu(forte * .8); if (c.q) c.q.vsolta = -forte; if (forte > 3) m.fumo().soltar(v.copy(c.pos), .6); continue; }
      c.vel.set(0, 0, 0); soltos.splice(i, 1); if (c.q) { // o carrinho fica onde caiu, se der para andar com ele; num telhado ou canteiro, volta para a vaga
        c.q.ar = null; c.q.s = null; if (r?.plana) { c.q.incl = 0; c.q.largado = Infinity; m.dizer(`O ${c.q.nome} ficou na megarrampa! Toque em Saltar.`, 5); } else if ((m.apoio(c.pos.x, c.pos.z, c.pos.y + .3, false).q === 'praca' && m.pista(c.pos.x, c.pos.z)) || (Math.abs(m.altura(c.pos.x, c.pos.z) - c.pos.y) < .2 && m.estrada?.(c.pos.x, c.pos.z))) { c.q.largado = 300; m.dizer(`O ${c.q.nome} ficou aqui: dá para dirigir!`, 4); } else { m.fumo().soltar(v.copy(c.pos), 1); m.praVaga(c.q); m.dizer(`O ${c.q.nome} voltou para a vaga.`, 3); }
      } else if (entregas) chegou(c);
    }
  }

  // ---------- as entregas: três latas de festa para levar até o círculo ----------
  let entregas = null, moldes = null; const confetes = { malha: null, t: 9, v: [] };
  function lugar() { // pontos livres e de céu aberto: o destino é o mais perto do meio; as latas, longe dele e umas das outras
    const xs = m.limites.map(p => p[0]), zs = m.limites.map(p => p[1]), l = [];
    for (let x = Math.min(...xs) + 2; x < Math.max(...xs); x += 2) for (let z = Math.min(...zs) + 2; z < Math.max(...zs); z += 2) { if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => m.pista(x + a, z + b))) continue; const y = m.altura(x, z); if ([1, 2, 3, 4, 5.5, 7].every(h => [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]].every(([a, b]) => m.bate(x + a, y + h, z + b, y, false, false) === null)) && m.casas.altura(x, z) < y + .3) l.push(new THREE.Vector3(x, y, z)); }
    if (l.length < ENTREGAS + 1) return null; const meio = p => Math.hypot(p.x - m.centro.x, p.z - m.centro.z), fica = [l.reduce((a, b) => (meio(b) < meio(a) ? b : a))];
    while (fica.length <= ENTREGAS) fica.push(l.reduce((a, b) => { const d = p => Math.min(...fica.map(f => f.distanceTo(p))); return d(b) > d(a) ? b : a; })); return fica;
  }
  function comecar() {
    m.casas.montar(); const pontos = lugar(); if (!pontos) { m.dizer('Não achei lugar para as entregas.'); return; }
    if (!moldes) { moldes = ['#12a5a0', '#7b3fa0', '#e8641b'].map(cor => { const g = new THREE.Group(), L = c => esmalte(c, .15), p = (geo, c, y = 0) => { const o = new THREE.Mesh(geo, L(c)); o.position.y = y; o.castShadow = true; g.add(o); }; p(new THREE.CylinderGeometry(.17, .17, .26, 20), cor, .13); p(new THREE.CylinderGeometry(.18, .18, .04, 20), '#f7c21a', .27); p(new THREE.CylinderGeometry(.175, .175, .05, 20), '#fff1cf', .13); for (const l of [-1, 1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(.05, .017, 6, 14), L('#c4142f')); o.position.set(l * .05, .32, 0); g.add(o); } const s = new THREE.Mesh(new THREE.ConeGeometry(.13, .28, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffc21a' })); s.position.y = 1; g.add(s); g.seta = s; return g; }); }
    const alvo = new THREE.Group(), anel = new THREE.Mesh(new THREE.RingGeometry(RAIO * .86, RAIO, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc21a', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), luz = new THREE.Mesh(new THREE.CylinderGeometry(RAIO, RAIO, 5, 32, 1, true).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ color: '#ffd95e', transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false })); anel.position.y = .05; alvo.add(anel, luz); alvo.position.copy(pontos[0]); cena.add(alvo);
    entregas = { t: 0, conta: 0, alvo, luz, latas: pontos.slice(1).map((p, i) => { const malha = moldes[i % moldes.length]; malha.visible = malha.seta.visible = true; malha.position.copy(p); cena.add(malha); return { pos: malha.position, alto: .3, tipo: 'lata', malha, feita: false }; }) };
    if (!ima.fora) mexerIma(); m.dizer('Pegue as três latas com o ímã e solte no círculo amarelo.', 7);
  }
  function parar() { if (!entregas) return; if (ima.leva?.malha) ima.leva = null; for (let i = soltos.length; i--;) if (soltos[i].malha) soltos.splice(i, 1); for (const l of entregas.latas) cena.remove(l.malha); cena.remove(entregas.alvo); entregas.alvo.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); entregas = null; placar.hidden = true; }
  function chegou(c) {
    if (Math.hypot(c.pos.x - entregas.alvo.position.x, c.pos.z - entregas.alvo.position.z) > RAIO) { if (!m.pista(c.pos.x, c.pos.z)) m.dizer('Caiu num lugar difícil, mas o ímã alcança.', 3); return; }
    c.feita = true; c.malha.seta.visible = false; entregas.conta++; festejar(c.pos); m.ronco.tocar('corda'); if (entregas.conta < ENTREGAS) { m.dizer(`Entrega ${entregas.conta} de ${ENTREGAS}!`, 3); return; }
    const s = Math.round(entregas.t * 10) / 10, velho = ler(), melhor = !velho || s < velho; if (melhor) gravar(s); parar(); m.dizer(`Tudo entregue em ${tempo(s)}! ${melhor ? 'É o seu recorde.' : `Seu recorde é ${tempo(velho)}.`}`, 9);
  }
  function festejar(p) {
    const N = 60; if (!confetes.malha) { const o = confetes.malha = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .06), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), c = new THREE.Color(); for (let i = 0; i < N; i++) o.setColorAt(i, c.set(['#f7c21a', '#c4142f', '#12a5a0', '#7b3fa0', '#ffffff'][i % 5])); o.frustumCulled = false; cena.add(o); }
    confetes.t = 0; confetes.malha.visible = true; confetes.v = Array.from({ length: N }, () => { const a = Math.random() * 6.283, r = .6 + Math.random() * 1.6; return { p: p.clone().setY(p.y + .3), v: new THREE.Vector3(Math.cos(a) * r, 3 + Math.random() * 3, Math.sin(a) * r), g: Math.random() * 9 }; });
  }
  const m4 = new THREE.Matrix4(), eul = new THREE.Euler();
  function chover(dt) { if (!confetes.malha?.visible) return; confetes.t += dt; if (confetes.t > 3) { confetes.malha.visible = false; return; } confetes.v.forEach((c, i) => { c.v.y = Math.max(-1.1, c.v.y - 7 * dt); c.p.addScaledVector(c.v, dt); c.g += dt * 7; confetes.malha.setMatrixAt(i, m4.compose(c.p, q4.setFromEuler(eul.set(c.g, c.g * .7, 0)), UM)); }); confetes.malha.instanceMatrix.needsUpdate = true; }
  bEntregas.addEventListener('click', () => { bEntregas.blur(); if (entregas) parar(); else comecar(); });

  // ---------- as batidas ----------
  function bateu(x, y, z) { // o nome da coisa em que o corpo encosta com o meio em (x, y, z), ou null
    for (const [a, b] of [[0, 0], [.42, 0], [-.42, 0], [0, .42], [0, -.42]]) {
      const X = x + a, Z = z + b; if (m.casas.altura(X, Z) > y + .12) return m.casas.nome(X, Z) || 'na parede';
      const s = m.vao(X, Z, e.sob); if (s && (e.sob ? y > s[1] + .02 || y < s[0] - 1 : y < s[0] - .75)) return 'no coreto';
      const o = m.bate(X, y, Z, -Infinity, e.sob, false); if (o !== null) return o;
    }
    return null;
  }
  // debaixo do telhado do coreto o teto só segura, sem quicar; com Subir apertado, ele escorrega para fora pelo vão entre as colunas e segue subindo
  function sobTelhado(sobe, dt) {
    const { pos } = q, { coreto } = m; if (!e.sob) return; let topo = Infinity; for (const [a, b] of [[0, 0], [.42, 0], [-.42, 0], [0, .42], [0, -.42], [e.vx * .3, e.vz * .3], [.9, 0], [-.9, 0], [0, .9], [0, -.9]]) { const l = m.vao(pos.x + a, pos.z + b, true); if (l) topo = Math.min(topo, l[1]); }
    if (pos.y + Math.max(0, e.vy) * dt < topo - .06) return; if (pos.y > topo - .06) pos.y = Math.max(topo - .06, pos.y - dt * 4); e.vy = Math.min(e.vy, 0); if (!sobe) return;
    const passo = Math.PI / 4, ang = Math.atan2(pos.z - coreto.z, pos.x - coreto.x), a = coreto.eixo + Math.round((ang - coreto.eixo) / passo) * passo, r = Math.max(Math.hypot(pos.x - coreto.x, pos.z - coreto.z), coreto.raio * .5) + 1, dx = coreto.x + Math.cos(a) * r - pos.x, dz = coreto.z + Math.sin(a) * r - pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, dt * 6);
    e.vx += (dx / d * 4 - e.vx) * k; e.vz += (dz / d * 4 - e.vz) * k;
  }
  // preso ou batendo sem parar: desliza até o último lugar livre, sem bater em nada no caminho. Sempre termina num lugar de onde dá para voar
  const fugir = () => {
    e.foge = .01; e.vx = e.vy = e.vz = 0; e.fugas = e.tregua > 0 ? (e.fugas || 0) + 1 : 1; e.tregua = 8; if (e.fugas < 2) return;
    const { pos } = q, s = Math.sin(q.rumo), c = Math.cos(q.rumo), teto = m.tetoEm(pos.x, pos.z); let y = pos.y + .5; for (; y < teto; y += .5) if (e.sob = y < m.coreto.piso + m.forro + .3, [0, 1.5, 3, 4.5].every(d => livreEmVolta(pos.x + s * d, y, pos.z + c * d) && livreEmVolta(pos.x + s * d, y + .8, pos.z + c * d))) break; // de novo no mesmo aperto: sobe até ter céu livre em cima e na frente
    if (y < teto) { (e.bom ||= new THREE.Vector3()).set(pos.x, y, pos.z); }
  };
  const livreEmVolta = (x, y, z) => [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]].every(([a, b]) => bateu(x + a, y, z + b) === null);
  function fugindo(dt) {
    const { pos } = q; e.foge += dt; if (e.bom) { const d = v.subVectors(e.bom, pos).length(), passo = Math.min(d, dt * (3 + d * 3)); if (d > .02) pos.addScaledVector(v, passo / d); if (d - passo > .02) return; } else { pos.y += dt * 4; if (!livreEmVolta(pos.x, pos.y, pos.z) && pos.y < m.tetoEm(pos.x, pos.z)) return; }
    e.foge = 0; e.vx = e.vy = e.vz = 0; e.recua = .3;
  }
  function quicar(nome) { // volta como bola de borracha, rodopiando
    const { pos } = q; let nx = 0, nz = 0; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = Math.sin(a), z = Math.cos(a); if (bateu(pos.x + x * .5, pos.y, pos.z + z * .5) === null) { nx += x; nz += z; } }
    let n = Math.hypot(nx, nz); const vel = Math.hypot(e.vx, e.vz, e.vy); if (n < .3) { nx = -e.vx; nz = -e.vz; n = Math.hypot(nx, nz) || 1; } nx /= n; nz /= n;
    const d = e.vx * nx + e.vz * nz; if (d < 0) { e.vx -= 1.75 * d * nx; e.vz -= 1.75 * d * nz; } e.vx = e.vx * .8 + nx * 1.1; e.vz = e.vz * .8 + nz * 1.1; e.vy = bateu(pos.x, pos.y + .35, pos.z) !== null && bateu(pos.x, pos.y - .3, pos.z) === null ? -Math.abs(e.vy) * .3 - .6 : Math.abs(e.vy) * .3 + .6; /* bateu por cima: volta para baixo */ if (e.batidas > .8) { e.vx *= .5; e.vz *= .5; } // batida atrás de batida: cada vez mais mansa
    if (vel > 1.6 && e.calmo <= 0) {
      e.calmo = .5; e.recua = .45; e.batidas = Math.min(4, e.batidas + 1); const lado = Math.sign(e.vx * Math.cos(q.rumo) - e.vz * Math.sin(q.rumo)) || 1; e.roda = (e.roda || 0) + lado * Math.PI * 2 * (vel > 5 ? 2 : 1); e.va += (Math.random() - .5) * 5; e.vb -= lado * 5; m.ronco.tocar('boing'); m.fumo().soltar(v.copy(pos), .5);
      if (e.batidas > 2.4) { e.batidas = 0; fugir(); if (e.folga <= 0) { e.tonto = TONTO; e.folga = 10; m.dizer('Ficou tonto!', 2.5); } } else m.dizer(nome ? `Boing! Bateu ${nome}.` : 'Boing!', 1.8);
    }
  }

  return {
    get ativo() { return !!q; }, get estado() { return e; }, ima, soltos, get entregas() { return entregas; }, comecar, mexerIma, festejar,
    montar(cena_) { cena = cena_; },
    entrar(quem, solo) { // de corda dada, ele sobe sozinho um pouco; de onde estava pousado, espera
      q = quem; Object.assign(e, { vx: 0, vy: 0, vz: 0, gira: 0, a: 0, va: 0, b: 0, vb: 0, forca: solo ? .4 : 0, tonto: 0, batidas: 0, calmo: 0, sob: q.onde === 'palco', bom: null, foge: 0, recua: 0, folga: 0, fugas: 0, tregua: 0, roda: 0, sobeSo: solo ? 0 : 1.7 }); q.solo = true; q.onde ||= 'praca'; cena.add(q.m.fio, q.m.ima); e.re = false; e.lado = e.manda = 0; m.dizer(m.toque ? 'Aponte a alavanca para onde quer ir. Solte tudo e ele para no ar.' : 'Setas: voar. Espaço: subir. Shift: descer. Solte tudo e ele para no ar.', 7);
    },
    sair() { if (!q) return; largar(); parar(); ima.fora = false; ima.L = 0; q.m.fio.visible = q.m.ima.visible = false; bIma.hidden = bEntregas.hidden = true; q.pirueta = 0; q = null; },
    voar(dt, soTela) {
      const L = m.guia.ler(soTela), { pos } = q, P = Math.min(dt, .05); apontar(L, q.rumo, m.olhar(), e); e.manda = L.forca; L.acelera = L.cima; L.desce = L.baixo; e.calmo -= P; e.recua -= P; e.folga -= P; e.tregua = (e.tregua || 0) - P; e.tonto = Math.max(0, e.tonto - P); e.batidas = Math.max(0, e.batidas - P * .45); e.sobeSo = Math.max(0, e.sobeSo - P);
      const pesa = ima.leva ? .8 : 1, sobe = L.acelera || (e.sobeSo > 0 && e.sobeSo < 1.1), desce = L.desce && !sobe, frente = e.recua > 0 ? Math.min(0, L.frente || 0) : L.frente || 0; e.forca += ((e.tonto ? .25 : q.solo && !sobe ? .45 : 1) - e.forca) * Math.min(1, P * (e.tonto ? 5 : 2.6));
      if (!m.vao(pos.x, pos.z, true)) e.sob = pos.y < m.coreto.piso + m.forro + .3;
      // o corpo é um pêndulo pendurado na hélice: a inclinação passa do ponto, volta, e é ela que o empurra
      const s = Math.sin(q.rumo), c = Math.cos(q.rumo), anda = e.vx * s + e.vz * c, lado = e.vx * c - e.vz * s; let qa = frente * INCLINADO * pesa, qb = -L.vira * Math.min(1, Math.abs(anda) / 4) * .42; if (!frente) qa = lim(-anda * .1, -.3, .3); // sem mandar, ele se freia sozinho
      if (e.tonto) { qa = Math.sin(t * 9) * .35; qb = Math.cos(t * 7) * .35; } if (q.solo) { const [f, l] = m.ladeira(s, c); qa = -Math.atan(f); qb = Math.atan(l); } else { qa += Math.sin(t * 1.7) * .02; qb += Math.sin(t * 1.3 + 1) * .025; }
      if (ima.leva) { barriga(w); qa += lim(((ima.p.x - w.x) * s + (ima.p.z - w.z) * c) * -.12, -.15, .15); qb += lim(((ima.p.x - w.x) * c - (ima.p.z - w.z) * s) * .14, -.18, .18); } // a carga puxa para o lado em que balança
      const n = Math.ceil(P / .01), h = P / n; for (let i = 0; i < n; i++) { e.va += ((qa - e.a) * MOLA_T - e.va * FREIO_T) * h; e.a += e.va * h; e.vb += ((qb - e.b) * MOLA_T - e.vb * FREIO_T) * h; e.b += e.vb * h; } e.a = lim(e.a, -.8, .8); e.b = lim(e.b, -.8, .8);
      if (L.truque && !q.truque && !q.solo && !e.tonto) { if (ima.leva) { e.roda = (e.roda || 0) + (Math.sign(L.vira) || 1) * Math.PI * 2; } else { const deLado = Math.abs(L.vira) > .2, l = Math.sign(L.vira); m.truque(q, deLado ? 'rola' : 'laco', deLado ? -l : frente < -.2 ? -1 : 1, .8); if (deLado) { e.vx += c * l * 3.5; e.vz -= s * l * 3.5; } else { e.vx += s * 2.5 * (frente < -.2 ? -1 : 1); e.vz += c * 2.5 * (frente < -.2 ? -1 : 1); } } e.vy += 2.6; m.ronco.turbo(); m.aplauso(ima.leva ? 'Rodopio' : Math.abs(L.vira) > .2 ? 'Pirueta' : 'Cambalhota'); m.girou?.(); } // com carga, só rodopia
      e.gira += (L.vira * GIRA * (q.solo ? .4 : e.tonto ? .3 : 1) - e.gira) * Math.min(1, P * 6); q.rumo += e.gira * P;
      if (!q.solo) {
        const f = FORCA * e.a * e.forca * pesa * P; e.vx += s * f - e.vx * ARRASTO * P; e.vz += c * f - e.vz * ARRASTO * P; const tira = lado * Math.min(1, P * 1.9); e.vx -= c * tira; e.vz += s * tira; // de lado ele escorrega um pouco antes de seguir o nariz
        const quer = sobe ? SOBE * pesa : desce ? -CAI : Math.sin(t * 2.1) * .12; if (e.tonto) e.vy += (-.5 - e.vy) * Math.min(1, P * 3); else e.vy += (quer - e.vy) * Math.min(1, P * (sobe || desce ? 4 : 6));
        if (m.longeDemais(pos.x, pos.z)) { const g = m.paraDentro(pos.x, pos.z); e.vx += Math.sin(g) * 16 * P; e.vz += Math.cos(g) * 16 * P; if (!e.avisou) { e.avisou = true; m.dizer('O vento trouxe você de volta para a praça.', 3); } } else e.avisou = false;
      } else { const f = 1 - Math.min(1, P * 6); e.vx *= f; e.vz *= f; e.vy = 0; if (sobe && e.forca > .75) { q.solo = false; e.vy = 1.2; q.vMola = .8; } }
      // anda em passos curtos, para não atravessar parede em celular lento
      if (!q.solo && !e.foge) sobTelhado(sobe, P);
      if (!q.solo && !e.foge && bateu(pos.x, pos.y, pos.z) !== null) fugir();
      if (e.foge) fugindo(P); else { const passos = Math.max(1, Math.ceil(Math.hypot(e.vx, e.vy, e.vz) * P / .15)); for (let i = 0; i < passos; i++) { const x = pos.x + e.vx * P / passos, y = pos.y + e.vy * P / passos, z = pos.z + e.vz * P / passos, o = bateu(x, y, z); if (o !== null && !q.solo) { quicar(o); break; } pos.set(x, y, z); } if ((e.olha = (e.olha || 0) - P) < 0) { e.olha = .12; if (livreEmVolta(pos.x, pos.y, pos.z)) (e.bom ||= new THREE.Vector3()).copy(pos); } }
      const teto = m.tetoEm(pos.x, pos.z); if (pos.y > teto) { pos.y = Math.max(teto, pos.y - P * 9); e.vy = Math.min(0, e.vy); }
      const ap = m.apoio(pos.x, pos.z, pos.y, e.sob), chao = ap.h + PE; if (q.solo) { if (chao < pos.y - .15) q.solo = false; else pos.y = chao; q.onde = ap.q; }
      else if (!e.foge && pos.y <= chao) {
        const forte = -e.vy; pos.y = chao; q.vMola = -Math.min(1.8, .3 + Math.abs(e.vy) * .35);
        if (!m.serve(pos.x, pos.z, ap)) { e.vy = 2.4; if (e.calmo <= 0) { m.ronco.tocar('boing'); e.calmo = .5; } } // banco e canteiro são cama elástica
        else if (sobe) e.vy = Math.max(e.vy, .5); else if (forte > 2.2) { e.vy = forte * .42; m.ronco.pousou(); m.fumo().soltar(v.copy(pos).setY(pos.y - PE), .7); if (forte > 4.4) m.ronco.tocar('boing'); } // quica
        else if (desce || e.tonto) { q.solo = true; q.onde = ap.q; e.vy = 0; m.ronco.pousou(); m.dizer(m.rampa(pos) ? 'Pousou na megarrampa! Toque em Subir no carrinho.' : { palco: 'Pousou no coreto!', cobertura: 'Pousou em cima do coreto!', telhado: 'Pousou no telhado!' }[ap.q] || 'Pousou!'); } else e.vy = .5;
      }
      if (!q.solo && pos.y - chao < 1.1 && e.forca > .6 && (e.po = (e.po || 0) - P) < 0) { e.po = .55; m.fumo().soltar(v.set(pos.x, chao - PE + .05, pos.z), .55); } // o vento da hélice levanta poeira
      q.noCoreto = e.sob && Math.hypot(pos.x - m.coreto.x, pos.z - m.coreto.z) < m.coreto.raio + 3; if (e.roda) { const d = Math.sign(e.roda) * Math.min(Math.abs(e.roda), P * (3 + Math.abs(e.roda) * 2.2)); e.roda -= d; q.pirueta = (q.pirueta || 0) + d; if (!e.roda) q.pirueta = 0; } // o rodopio é só do corpo: a câmera não roda junto
      q.incl = -e.a; m.ronco.quadro(P, Math.hypot(e.vx, e.vz), sobe); pendulo(P); return { vel: Math.hypot(e.vx, e.vz), tomba: e.b };
    },
    quadro(dt, modo) { // todo quadro, com alguém dentro ou não
      t += dt; const P = Math.min(dt, .05); cairSoltos(P); chover(P); for (const c of m.carros()) if (c.largado && !c.emUso && !ima.leva && (c.largado -= dt) <= 0) m.praVaga(c);
      const no = modo === 'heli'; bIma.hidden = bEntregas.hidden = !no; if (!no) { if (q && modo === 'volta') { largar(); parar(); ima.fora = false; ima.L = 0; q.m.fio.visible = q.m.ima.visible = false; } return; }
      rotular(bIma, 'ima', ima.leva ? 'Soltar' : ima.fora ? 'Recolher' : 'Ímã'); bIma.setAttribute('aria-pressed', ima.fora); rotular(bEntregas, entregas ? 'fechar' : 'tempo', entregas ? 'Parar entregas' : 'Entregas');
      if (entregas) { entregas.t += dt; entregas.luz.material.opacity = .13 + Math.sin(t * 4) * .05; for (const l of entregas.latas) { l.malha.seta.position.y = 1 + Math.sin(t * 4) * .1; l.malha.seta.visible = !l.feita && l !== ima.leva; } const s = `Entrega ${entregas.conta + 1} de ${ENTREGAS} · ${tempo(entregas.t)}`; placar.hidden = false; if (placar.textContent !== s) placar.textContent = s; }
      const { fio, ima: peso } = q.m; fio.visible = peso.visible = ima.L > .06; if (fio.visible) { barriga(w); v.subVectors(ima.p, w); const d = v.length() || .01; fio.position.copy(w); fio.scale.set(1, d, 1); fio.quaternion.setFromUnitVectors(w.set(0, -1, 0), v.divideScalar(d)); peso.position.copy(ima.p); peso.quaternion.copy(fio.quaternion); }
    },
    // a hélice, a chave e as molas; usa: alguém dentro
    animar(b, dt, usa) {
      const { m: o } = b, f = usa ? e.forca : 0; b.gira_ = (b.gira_ || 0) + ((usa ? .25 + f * .75 : 0) - (b.gira_ || 0)) * Math.min(1, dt * (usa ? 3 : 1)); const g = b.gira_; o.helice.rotation.y += dt * g * 34; o.rabo.rotation.x += dt * g * 40; o.chave.rotation.x -= dt * g * 3.2;
      o.disco.material.opacity = Math.max(0, g - .5) * .5; o.disco.visible = g > .5; const dobra = usa && !b.solo ? .05 + lim(e.vy * .035, -.12, .16) : -.09 * (1 - g); for (const f_ of o.pas) f_.rotation.z += (dobra - f_.rotation.z) * Math.min(1, dt * 6);
      const ar = usa && !b.solo, alvo = ar ? .06 : 0, n = Math.max(1, Math.ceil(Math.min(dt, .05) / .008)), h = Math.min(dt, .05) / n; for (let i = 0; i < n; i++) { b.vMola += ((alvo - b.mola) * 230 - b.vMola * 6) * h; b.mola = lim(b.mola + b.vMola * h, -.13, .1); } // no ar os patins pendem; no chão o corpo afunda nas molas
      o.trem.position.y = ar ? -b.mola : 0; o.corpo.position.y = ar ? 0 : b.mola; for (const s of o.molas) { const de = o.trem.position.y - .5, ate = o.corpo.position.y - .28; s.position.y = de; s.scale.y = Math.max(.02, ate - de); }
    },
  };
}
