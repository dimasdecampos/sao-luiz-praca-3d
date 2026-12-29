// Os brinquedos da praça: um aviãozinho e um carrinho. A Cuca (a velha feiticeira do folclore, com desenho próprio daqui) toma conta deles: quem chega perto
// encolhe pelo feitiço, cabe no brinquedo e sobrevoa a praça (com teto de altura e sem passar das casas) ou dirige por ela. Longe, volta ao tamanho.
// Só neste aparelho: para os outros, a pessoa continua parada onde subiu.
import * as THREE from 'three';
import { fundir } from './leve.js';
import { rotular } from './icones.js';
import { manche } from './manche.js';
import { motor } from './motor.js';
import { carrinho } from './carrinho.js';

const MENOR = .36, LONGE = 3.6, PERTO = 1.7, SOBE = 2.8, PISO = 2.6, TETO = 26, LENTO = 3.5, RAPIDO = 10, GIRO = 1.7, CORRE = 6.5, DEGRAU = .2;
const mat = (cor, mais) => new THREE.MeshLambertMaterial({ color: cor, ...mais });
const peca = (pai, geo, cor, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof cor === 'string' ? mat(cor) : cor); o.position.set(x, y, z); pai.add(o); return o; };
const lim = THREE.MathUtils.clamp, suave = THREE.MathUtils.smoothstep;
const dentro = (area, x, z) => { let sim = false; for (let i = 0, j = area.length - 1; i < area.length; j = i++) { const [ax, az] = area[i], [bx, bz] = area[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) sim = !sim; } return sim; };

// mola de amortecedor, de pé, com 1 de altura: quem usa estica e encolhe pela escala
function mola(r, voltas = 4) { const c = new THREE.Curve(); c.getPoint = (k, v = new THREE.Vector3()) => v.set(Math.cos(k * voltas * 6.283) * r, k, Math.sin(k * voltas * 6.283) * r); return new THREE.TubeGeometry(c, voltas * 9, .009, 4); }
const esticar = (m, de, ate) => { m.position.y = de; m.scale.y = Math.max(.02, ate - de); };

function aviao() { // 1,8 m de asa a asa, o nariz para +z; o corpo balança em cima do trem de pouso
  const raiz = new THREE.Group(), g = new THREE.Group(), trem = new THREE.Group(), fixo = new THREE.Group(), AZUL = '#1f6fb5', IPE = '#f2b705', CREME = '#f6efdc', caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  peca(fixo, new THREE.CylinderGeometry(.2, .23, .75, 12).rotateX(Math.PI / 2), AZUL, 0, 0, .2); peca(fixo, new THREE.CylinderGeometry(.23, .07, .8, 12).rotateX(Math.PI / 2), AZUL, 0, 0, -.57);
  peca(fixo, new THREE.SphereGeometry(.2, 12, 8).scale(1, 1, .6), IPE, 0, 0, .57);
  peca(fixo, new THREE.TorusGeometry(.17, .025, 6, 16).rotateX(Math.PI / 2), CREME, 0, .205, -.06);
  peca(fixo, caixa(1.8, .035, .4), IPE, 0, -.08, .16); for (const l of [-1, 1]) { peca(fixo, caixa(.16, .038, .404), AZUL, l * .74, -.08, .16); peca(trem, new THREE.CylinderGeometry(.09, .09, .05, 12).rotateZ(Math.PI / 2), '#2b2b2e', l * .24, -.31, .28); peca(trem, caixa(.03, .12, .03), CREME, l * .2, -.27, .28); }
  peca(fixo, caixa(.7, .03, .22), IPE, 0, .03, -.88); peca(fixo, caixa(.03, .32, .24), IPE, 0, .18, -.9); peca(fixo, new THREE.SphereGeometry(.05, 8, 6), '#2b2b2e', 0, -.2, -.86);
  fundir(fixo); fundir(trem); g.add(fixo); raiz.add(g, trem);
  const molas = [-1, 1].map(l => { const m = peca(raiz, mola(.032, 3), '#d8d8dc', l * .2, 0, .28); return m; });
  const leme = (geo, x, y, z) => { const e = new THREE.Group(); e.position.set(x, y, z); peca(e, geo, AZUL); g.add(e); return e; }; // presos pela beirada da frente
  const asas = [-1, 1].map(l => leme(caixa(.42, .025, .11).translate(0, 0, -.055), l * .43, -.08, -.04)), profundor = leme(caixa(.68, .022, .1).translate(0, 0, -.05), 0, .03, -.99), deriva = leme(caixa(.022, .28, .1).translate(0, 0, -.05), 0, .18, -1.02);
  const helice = new THREE.Group(); peca(helice, caixa(.7, .07, .02), '#6b4526'); peca(helice, new THREE.SphereGeometry(.05, 8, 6), CREME); helice.position.z = .71; g.add(helice);
  raiz.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { g: raiz, corpo: g, helice, trem, molas, asas, profundor, deriva };
}

function cuca() { // manto de folhas, chapéu de palha com penas de arara e um cajado com cabaça acesa
  const g = new THREE.Group(), PELE = '#8a5a3c', bola = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 12, 9).scale(x, y, z);
  [['#4b5a2a', .5, .7, .35], ['#6f7a34', .43, .6, .68], ['#8c6b2c', .34, .5, .98]].forEach(([c, r, h, y]) => peca(g, new THREE.CylinderGeometry(r * .5, r, h, 9), c, 0, y));
  peca(g, bola(.17, 1, 1.1, 1), PELE, 0, 1.38); peca(g, new THREE.ConeGeometry(.035, .15, 7).rotateX(Math.PI / 2 + .3), PELE, 0, 1.36, .2);
  for (const l of [-1, 1]) { peca(g, bola(.026), '#f7e9a0', l * .065, 1.42, .15); peca(g, bola(.012), '#1c1c1c', l * .065, 1.42, .174); for (let k = 0; k < 5; k++) peca(g, bola(.05, 1, 1.1, 1), '#d9d6cf', l * .17, 1.32 - k * .085, .05); }
  peca(g, bola(.18, 1, .9, .8), '#d9d6cf', 0, 1.41, -.06);
  peca(g, new THREE.CylinderGeometry(.34, .36, .03, 14), '#cda349', 0, 1.52); peca(g, new THREE.CylinderGeometry(.13, .19, .2, 12), '#cda349', 0, 1.62);
  ['#d2342c', '#1f6fb5', '#f2b705'].forEach((c, k) => peca(g, new THREE.ConeGeometry(.03, .34, 5).rotateZ(-.25 - k * .3), c, .14 + k * .05, 1.74 - k * .03));
  peca(g, new THREE.CylinderGeometry(.018, .024, 1.5, 6), '#5a3b22', .46, .75, .16); fundir(g);
  peca(g, bola(.1, 1, 1.2, 1), mat('#f0a83a', { emissive: '#c46a10' }), .46, 1.56, .16); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

// vagas: { aviao, carro } ({ x, z } ou null); altura(x, z): o chão de andar; livre(x, z): dá para passar; eu(): o passeio; coreto: { x, z, raio, topo };
// olhos(): altura do olhar; ligado(): se os bichos estão ligados; aproximar(d): traz a câmera
export function brinquedos(area, casca, { vagas, centro, limites, altura, livre, coreto, olhos, eu, teclas, ligado, aproximar }) {
  const lista = [['aviao', vagas.aviao, .4], ['carro', vagas.carro, 0]].filter(([, v]) => v).map(([tipo, v, alto]) => { const giro = Math.atan2(centro.x - v.x, centro.z - v.z), casa = new THREE.Vector3(v.x, altura(v.x, v.z) + alto, v.z); return { tipo, giro, casa, pos: casa.clone(), rumo: giro, m: null, mola: 0, vMola: 0, esterco: 0, s: null, r: tipo === 'aviao' ? .8 : .6 }; });
  if (!lista.length) return { obstaculos: [], dentro: false, montar() {}, descer() {}, quadro() {} };
  const chefe = lista[0], dela = { x: chefe.casa.x + Math.cos(chefe.giro) * 1.55, z: chefe.casa.z - Math.sin(chefe.giro) * 1.55 };
  const caixa = document.createElement('div'), acao = document.createElement('button'); caixa.className = 'vista-projetor voo-acao'; acao.type = 'button'; acao.className = 'chip principal'; caixa.append(acao); casca.aqui.append(caixa); caixa.hidden = true;
  const guia = manche(casca, teclas), ronco = motor(caixa); let bruxa = null, brilhos = null, em = null, modo = '', vel = 0, subida = 0, tomba = 0, t = 0, volta = null, k = 0, magia = 0, longe = 9; // em: o brinquedo em uso; k: 0 tamanho normal, 1 encolhido
  const tamanhos = new WeakMap(), tamanho = g => { if (!tamanhos.has(g)) tamanhos.set(g, g.scale.x); g.scale.setScalar(tamanhos.get(g) * (1 - (1 - MENOR) * k)); };
  const maisPerto = p => { let b = null, m = Infinity; for (const q of lista) { const d = Math.hypot(p.x - q.casa.x, p.z - q.casa.z); if (d < m && Math.abs(p.y - q.casa.y) < 2) { m = d; b = q; } } return [b, m]; };
  function sair() { // do avião, ao lado da vaga; do carrinho, onde ele estiver (e ele volta sozinho para a vaga)
    const q = em, g = eu().grupo, ar = q.tipo === 'aviao', c = Math.cos(q.rumo), s = Math.sin(q.rumo), x = ar ? q.casa.x - Math.cos(q.giro) * 1.5 : q.pos.x + c * .7, z = ar ? q.casa.z + Math.sin(q.giro) * 1.5 : q.pos.z - s * .7;
    modo = ''; em = null; vel = subida = tomba = 0; q.s = null; q.esterco = 0; if (ar) { q.vMola = -1.1; if (volta) ronco.pousou(); } volta = null; ronco.desligar(); const rumo = q.rumo; q.pos.copy(q.casa); q.rumo = q.giro; guia.desligar(); area.classList.remove('voando'); eu().guiando = false; g.rotation.x = g.rotation.z = 0; eu().pular(x, z, rumo); eu().marcas(true); magia = 1; aproximar(longe); // a câmera volta à distância de antes
  }
  acao.addEventListener('click', () => {
    acao.blur(); if (modo === 'voa') { modo = 'volta'; guia.desligar(); volta = { t: 0, de: em.pos.clone(), dura: 2.5 + em.pos.distanceTo(em.casa) / 11 }; return; }
    if (modo === 'dirige') { sair(); return; } if (modo || eu().sentado || eu().voando) return;
    const [q] = maisPerto(eu().posicao); if (!q) return; em = q; eu().pular(eu().posicao.x, eu().posicao.z, eu().rumo); modo = q.tipo === 'aviao' ? 'voa' : 'dirige'; vel = 0; k = 1; area.classList.add('voando'); eu().marcas(false); guia.ligar(modo === 'voa'); ronco.ligar(modo === 'voa'); longe = aproximar(modo === 'voa' ? 6 : 4.2);
  });
  function voar(dt, soTela) {
    const { pos, casa } = em, L = guia.ler(soTela); let vira = L.vira;
    const fx = pos.x + Math.sin(em.rumo) * 9, fz = pos.z + Math.cos(em.rumo) * 9;
    if (!dentro(limites, fx, fz) || !dentro(limites, pos.x, pos.z)) { const q = Math.atan2(centro.x - pos.x, centro.z - pos.z) - em.rumo; vira = lim(Math.atan2(Math.sin(q), Math.cos(q)) * 2, -1.5, 1.5); } // perto das casas, vira sozinho para dentro da praça
    vel = Math.max(2.6, vel + ((L.acelera ? RAPIDO : LENTO) - subida * .35 - vel) * Math.min(1, dt * 1.2)); // subir gasta velocidade, descer ganha
    tomba += (-lim(vira, -1.3, 1.3) * .6 - tomba) * Math.min(1, dt * 5); em.rumo += -tomba / .6 * GIRO * dt * Math.min(1.4, vel / 4); // primeiro a asa inclina, e é a inclinação que faz a curva
    em.lemes = [vira, L.sobe]; ronco.quadro(dt, vel, L.acelera);
    const falta = Math.hypot(fx - coreto.x, fz - coreto.z) < coreto.raio + 1.5 && pos.y < coreto.topo() ? .25 : 1; // diante do coreto, primeiro sobe
    const nx = pos.x + Math.sin(em.rumo) * vel * falta * dt, nz = pos.z + Math.cos(em.rumo) * vel * falta * dt, solo = altura(nx, nz), chao = Number.isFinite(solo) ? solo : casa.y;
    const noCoreto = Math.min(Math.hypot(nx - coreto.x, nz - coreto.z), Math.hypot(fx - coreto.x, fz - coreto.z)) < coreto.raio + 1.5, minimo = noCoreto ? coreto.topo() + 1 : chao + PISO, maximo = casa.y + TETO;
    let quer = L.sobe * 4; if (pos.y < minimo) quer = noCoreto ? 9 : 3; else if (quer < 0) quer = Math.max(quer, (minimo - pos.y) * 2); else if (quer > 0) quer = Math.min(quer, Math.max(0, maximo - pos.y) * 2);
    subida += (quer - subida) * Math.min(1, dt * 5); pos.set(nx, Math.min(maximo, pos.y + subida * dt), nz);
  }
  function pousar(dt) { // sozinho, num arco, até a vaga
    const { pos, casa, giro } = em; volta.t += dt; ronco.quadro(dt, 3 * (1 - volta.t / volta.dura), false); const q = Math.min(1, volta.t / volta.dura), e = q * q * (3 - 2 * q); pos.lerpVectors(volta.de, casa, e); pos.y = Math.max(casa.y, volta.de.y + (casa.y - volta.de.y) * e ** 2.2);
    const g = (q < .75 ? Math.atan2(casa.x - volta.de.x, casa.z - volta.de.z) : giro) - em.rumo; em.rumo += Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 3); tomba *= 1 - Math.min(1, dt * 4); subida = -1; if (q >= 1) sair();
  }
  function dirigir(dt, soTela) {
    const { pos, casa } = em, L = guia.ler(soTela), quer = L.acelera ? CORRE : L.re ? -2.2 : 0, eraVel = vel, eraRumo = em.rumo; vel += (quer - vel) * Math.min(1, dt * (quer ? 1.6 : 2.4)); if (!quer && Math.abs(vel) < .05) vel = 0;
    em.esterco += (L.vira - em.esterco) * Math.min(1, dt * 9); const gira = Math.max(L.acelera || L.re ? .5 : 0, Math.min(1, Math.abs(vel) / 2.5)); em.rumo += em.esterco * 2 * gira * (vel < -.1 ? -1 : 1) * dt; // encostado numa parede, acelerando, ainda vira
    em.vai ??= em.rumo; const solto = em.rumo - em.vai; em.vai += solto * Math.min(1, dt * (11 - Math.abs(vel))); // o pneu escorrega um pouco: em velocidade, o carro demora a ir para onde aponta
    const passa = (x, z) => { const h = altura(x, z); return Number.isFinite(h) && Math.abs(h - pos.y) <= DEGRAU && dentro(limites, x, z) && (livre(x, z) || Math.hypot(x - casa.x, z - casa.z) < 1 || !livre(pos.x, pos.z)); };
    const n = Math.max(1, Math.ceil(Math.abs(vel) * dt / .08)), p = vel * dt / n, dx = Math.sin(em.vai) * p, dz = Math.cos(em.vai) * p;
    for (let i = 0; i < n; i++) { if (passa(pos.x + dx, pos.z + dz)) pos.set(pos.x + dx, altura(pos.x + dx, pos.z + dz), pos.z + dz); else { ronco.bateu(Math.abs(vel)); vel *= -.3; em.vai = em.rumo; break; } } // bateu: um pulinho para trás
    ronco.quadro(dt, vel, L.acelera, em.esterco); tomba = subida = 0; if (dt > 0) molejo(em, dt, lim((vel - eraVel) / dt, -14, 14), lim((em.rumo - eraRumo) / dt * vel, -12, 12));
  }
  // as quatro molas: cada roda acompanha o chão embaixo dela e empurra o seu canto da carroceria; o amortecedor freia o balanço.
  // s: altura, bico e tombo da carroceria, com as velocidades. Contas em passos curtos, para a mola não estourar em celular lento
  function molejo(q, dt, arranca, curva_) {
    const { pos, rumo, m } = q, s = q.s ||= { y: pos.y, vy: 0, a: 0, va: 0, b: 0, vb: 0 }, sn = Math.sin(rumo), cs = Math.cos(rumo), K = 420, D = 17;
    const chao = m.rodas.map(r => { const x = pos.x + r.x * cs + r.z * sn, z = pos.z - r.x * sn + r.z * cs, h = altura(x, z); return pos.y + (Number.isFinite(h) ? lim(h - pos.y, -.1, .1) : 0) + Math.sin(x * 23) * Math.sin(z * 23) * .006; }); // e o calçamento treme de leve
    const n = Math.ceil(dt / .008), h = dt / n;
    for (let i = 0; i < n; i++) {
      let fy = 0, fa = 0, fb = 0;
      m.rodas.forEach((r, j) => { const canto = s.y - s.a * r.z + s.b * r.x, v = s.vy - s.va * r.z + s.vb * r.x, f = ((chao[j] - canto) * K - v * D) / 4; fy += f; fa -= f * r.z * 7; fb += f * r.x * 7; });
      s.vy += fy * h; s.va += (fa - arranca * 3.2) * h; s.vb += (fb + curva_ * 4) * h; s.y += s.vy * h; s.a += s.va * h; s.b += s.vb * h;
    }
    s.y = lim(s.y, pos.y - .08, pos.y + .1); s.a = lim(s.a, -.16, .16); s.b = lim(s.b, -.16, .16);
    m.corpo.position.y = s.y - pos.y; m.corpo.rotation.set(s.a, 0, s.b);
    m.rodas.forEach((r, j) => { r.eixo.position.y = r.raio + chao[j] - pos.y; r.eixo.rotation.y = r.frente ? q.esterco * .5 : 0; r.roda.rotation.x += vel * dt / r.raio; esticar(r.mola, r.eixo.position.y, (r.frente ? .3 : .38) + s.y - pos.y - s.a * r.z + s.b * r.x); }); m.volante.rotation.z = -q.esterco * 1.4;
  }
  // o avião: no ar as pernas esticam; ao tocar o chão, o corpo afunda nas molas e balança até parar
  function pernas(q, dt, ar) {
    const alvo = ar ? .05 : 0, n = Math.ceil(dt / .008), h = dt / n; for (let i = 0; i < n; i++) { q.vMola += ((alvo - q.mola) * 260 - q.vMola * 9) * h; q.mola = lim(q.mola + q.vMola * h, -.07, .07); }
    const { m } = q, [v, s] = ar && q.lemes || [0, 0], leva = (o, eixo, a) => { o.rotation[eixo] += (a - o.rotation[eixo]) * Math.min(1, dt * 9); }; m.trem.position.y = ar ? -q.mola : 0; m.corpo.position.y = ar ? 0 : q.mola; // no ar quem desce são as rodas
    for (const o of m.molas) esticar(o, m.trem.position.y - .27, m.corpo.position.y - .1); leva(m.asas[0], 'x', v * .45); leva(m.asas[1], 'x', -v * .45); leva(m.profundor, 'x', s * .5); leva(m.deriva, 'y', v * .4);
  }
  return {
    ronco, obstaculos: [...lista.map(q => ({ x: q.casa.x, z: q.casa.z, r: q.r })), { ...dela, r: .4 }], caixa, get dentro() { return !!modo; }, get voa() { return modo === 'voa'; }, get em() { return em; }, get vel() { return vel; },
    montar(cena) {
      for (const q of lista) { q.m = q.tipo === 'aviao' ? aviao() : carrinho(mola); q.m.g.rotation.order = 'YXZ'; cena.add(q.m.g); }
      const c = lista.find(q => q.tipo === 'carro'); if (c) { // o carrinho espera virado para o lado com mais caminho livre
        let melhor = -1; for (let i = 0; i < 24; i++) { const g = c.giro + i * Math.PI / 12; let d = 1.1; while (d < 14 && [-.35, 0, .35].every(l => livre(c.casa.x + Math.sin(g) * d + Math.cos(g) * l, c.casa.z + Math.cos(g) * d - Math.sin(g) * l))) d += .3; if (d > melhor + .2) { melhor = d; c.rumo = g; } } c.giro = c.rumo;
      }
      bruxa = cuca(); bruxa.position.set(dela.x, altura(dela.x, dela.z), dela.z); bruxa.rotation.y = chefe.giro; cena.add(bruxa);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36 * 3), 3));
      brilhos = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#b9f26a', size: .07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); brilhos.frustumCulled = false; brilhos.visible = false; cena.add(brilhos);
    },
    descer() { if (modo) sair(); },
    quadro(dt, cameraSolta) { // depois de eu.andar: no brinquedo, quem manda na posição do boneco é ele
      if (!bruxa || !ligado()) { if (modo) sair(); if (k) { k = 0; tamanho(eu().grupo); } caixa.hidden = true; return; }
      t += dt; magia -= dt; const p = eu().posicao, antes = k, [perto, d] = maisPerto(p);
      if (!modo) { const quer = perto ? 1 - suave(d, PERTO, LONGE) : 0; k += lim(quer - k, -dt * 1.6, dt * 1.6); if (k || antes) tamanho(eu().grupo); }
      if (Math.abs(k - antes) > 1e-4) magia = .3; brilhos.visible = magia > 0;
      if (brilhos.visible) { const a = brilhos.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const f = (i / a.count + t * .6) % 1, g = i * 2.4 + t * 4; a.setXYZ(i, p.x + Math.cos(g) * (.55 - f * .3), p.y + f * 1.8, p.z + Math.sin(g) * (.55 - f * .3)); } a.needsUpdate = true; }
      bruxa.position.y = altura(dela.x, dela.z) + Math.abs(Math.sin(t * 1.6)) * .025; bruxa.rotation.y = chefe.giro + Math.sin(t * .7) * .18;
      if (modo === 'voa') voar(dt, cameraSolta); else if (modo === 'volta') pousar(dt); else if (modo === 'dirige') dirigir(dt, cameraSolta);
      for (const q of lista) { if (dt > 0) { if (q.tipo === 'aviao') pernas(q, dt, q === em && q.pos.y > q.casa.y + .15); else if (q !== em) { q.vai = undefined; molejo(q, dt, 0, 0); } } q.m.g.position.copy(q.pos); q.m.g.rotation.set(q === em ? -subida * .07 : 0, q.rumo, q === em ? tomba : 0); if (q === em && q.m.helice) q.m.helice.rotation.z += dt * (10 + vel * 3); }
      if (em) { // o corpo dentro do brinquedo, só do peito para cima
        const g = eu().grupo, ar = em.tipo === 'aviao', { corpo } = em.m; em.m.g.updateMatrixWorld(true); eu().guiando = true; tamanho(g); g.rotation.order = 'YXZ'; g.quaternion.setFromRotationMatrix(corpo.matrixWorld); g.position.set(0, ar ? -.08 : .17, ar ? -.08 : -.14).applyMatrix4(corpo.matrixWorld); p.set(em.pos.x, em.pos.y - olhos() + (ar ? .2 : .6), em.pos.z);
      }
      caixa.hidden = !(modo === 'voa' || modo === 'dirige' || (!modo && d < SOBE && k > .3)); rotular(acao, modo ? 'baixo' : 'enviar', modo === 'voa' ? 'Pousar' : modo ? 'Descer do carrinho' : perto?.tipo === 'carro' ? 'Dirigir o carrinho' : 'Voar no aviãozinho');
    },
  };
}
