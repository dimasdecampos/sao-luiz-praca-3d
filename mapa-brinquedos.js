// O aviãozinho e o carrinho na praça em 2D (festa.js). As regras são as do 3D, sem mudar nada: brinquedos.js (voo, batidas, rampas, turbo) e argolas.js
// rodam com uma cena de mentira, e aqui se desenha onde eles dizem que cada coisa está. As alturas do chão, dos telhados e das copas vêm prontas de
// filme/mapa_voo.py. Muda só o comando: em vez de virar como um volante, o brinquedo vai para o lado que se aponta na tela.
import * as THREE from 'three';
import { brinquedos } from './brinquedos.js';
import { argolas } from './argolas.js';
import { rotular } from './icones.js';
import { AREA } from './passeio.js';
import { PELES, CABELOS } from './perfil.js';

const LADO = 64, MEIO = 32, PE = 46, RODA = .24, CRUZEIRO = 9; // o quadro do desenho e onde fica o chão nele; a altura das rodas do avião; a altura em que ele voa sozinho
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
const pontosDe = u => new Promise((ok, nao) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); ok(g.getImageData(0, 0, i.width, i.height).data); }; i.onerror = () => nao(new Error(`${u} não chegou`)); i.src = u; });

// ---------- os modelos, em cubinhos: [x para o lado, y para cima, z para o nariz, cor] ----------
function modelo(montar) {
  const m = new Map(), por = (cor, x0, x1, y0, y1, z0, z1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) m.set(`${x},${y},${z}`, [x, y, z, cor]); }; montar(por, m);
  const tem = (x, y, z) => m.has(`${x},${y},${z}`), tom = (cor, f) => { const n = parseInt(cor.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))})`; };
  return [...m.values()].filter(([x, y, z]) => !(tem(x + 1, y, z) && tem(x - 1, y, z) && tem(x, y + 1, z) && tem(x, y - 1, z) && tem(x, y, z + 1) && tem(x, y, z - 1))).map(([x, y, z, cor]) => [x, y, z, tom(cor, tem(x, y + 1, z) ? -.24 : .08)]); // o miolo não aparece; o que está coberto fica na sombra
}
const cabeca = (por, { pele, cabelo, camisa }, y, z) => { por(camisa, -2, 2, y, y + 1, z - 1, z + 1); por(pele, -2, 2, y + 2, y + 5, z - 1, z + 2); por(cabelo, -2, 2, y + 6, y + 6, z - 2, z + 1); por(cabelo, -2, 2, y + 3, y + 6, z - 2, z - 2); };
const aviaozinho = quem => modelo(por => {
  const AZUL = '#2f7fd0', IPE = '#ffc21a', CREME = '#fff3d8';
  for (let z = -12; z <= 10; z++) { const r = z < -3 ? Math.max(1, Math.round(3 + (z + 3) * .24)) : 3; por(z > 7 ? IPE : AZUL, -r + 1, r - 1, 5 - r + 1, 5 + r - 1, z, z); if (r > 1) { por(z > 7 ? IPE : AZUL, -r, r, 5 - r + 2, 5 + r - 2, z, z); } }
  por(IPE, -16, 16, 4, 4, -1, 5); por(AZUL, -14, -12, 4, 4, -1, 5); por(AZUL, 12, 14, 4, 4, -1, 5); por(IPE, -7, 7, 6, 6, -13, -10); por(IPE, 0, 0, 6, 12, -13, -10); por(AZUL, 0, 0, 10, 12, -13, -11);
  por(CREME, -3, 3, 8, 8, -4, 1); for (const l of [-4, 4]) { por(CREME, l, l, 2, 3, 3, 3); por('#2b2b34', l, l, 0, 2, 2, 4); } if (quem) cabeca(por, quem, 8, -2);
});
const carrinho = quem => modelo(por => {
  const VERM = '#e0342c', CREME = '#fff3d8', PRETO = '#2b2b34';
  por(VERM, -5, 5, 2, 5, -10, 10); por(VERM, -4, 4, 2, 4, 11, 12); por(CREME, -1, 1, 6, 6, 3, 10); por(CREME, -1, 1, 6, 6, -10, -6); por('#ffc21a', -4, -3, 4, 4, 12, 13); por('#ffc21a', 3, 4, 4, 4, 12, 13); por(CREME, -5, 5, 2, 2, 13, 13);
  por(PRETO, -4, 4, 6, 6, -5, 2); por('#a9defa', -4, 4, 7, 9, 3, 3); por(VERM, -4, 4, 6, 8, -7, -6); por('#8a8f9c', -3, -2, 3, 3, -12, -11); por('#8a8f9c', 2, 3, 3, 3, -12, -11);
  for (const x of [-7, 6]) for (const z of [-7, 7]) { por(PRETO, x, x + 1, 0, 5, z - 2, z + 2); por(PRETO, x, x + 1, 1, 4, z - 3, z + 3); por('#ffc21a', x < 0 ? x : x + 1, x < 0 ? x : x + 1, 2, 3, z - 1, z + 1); } if (quem) cabeca(por, quem, 6, -2);
});

export async function brinquedos2d({ m, versao, carrinhoDaPipoca, no, distanciaDe, longe, andar, eu, gente, casca, area, ar, emPe, noite, naCapa, rede, teclas, direcao, fez, avisar, queda, pertoDe, ocupado, vagas }) {
  const [d, piso, altos] = await Promise.all([fetch(`data/mapa-voo.json${versao}`).then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))), pontosDe(`img/mapa-piso.png${versao}`), pontosDe(`img/mapa-altos.png${versao}`)]);
  const { W, H, sen, cos, lado: [lu, lv], cima: [cu, cv] } = m.vista, { y0, coreto } = d; d.vagas = vagas;
  const acha = (g, x, z) => { const i = Math.round((x - g.x0) / g.cel), k = Math.round((z - g.z0) / g.cel); return i < 0 || k < 0 || i >= g.nx || k >= g.nz ? -1 : (k * g.nx + i) * 4; };
  const altura = (x, z) => { const i = acha(d.piso, x, z); return i < 0 || !(piso[i + 2] & 128) ? NaN : ((piso[i] << 8 | piso[i + 1]) - 5000) / 100; }, diz = bit => (x, z) => { const i = acha(d.piso, x, z); return i >= 0 && !!(piso[i + 2] & bit); };
  const terreno = (x, z) => { const i = acha(d.altos, x, z); return i < 0 || !altos[i + 1] ? NaN : altos[i + 1] / 8 - 12; }, telhado = (x, z) => { const i = acha(d.altos, x, z); return i < 0 || !altos[i] ? -Infinity : altos[i] / 7 - 4; };
  const solo = (x, z) => { const a = altura(x, z), t = telhado(x, z); return Math.max(Number.isFinite(a) ? a : terreno(x, z) || y0, t); }, em2 = (x, y, z) => no([x, z], y - y0);
  const tapado = (X, Y, p, h) => X >= 0 && Y >= 0 && X < W && Y < H && longe[Y * W + X] < distanciaDe(p, h) - 1.6;
  const daPipoca = (x, z, r) => Math.hypot(x - carrinhoDaPipoca[0], z - carrinhoDaPipoca[1]) < r, cabe_ = diz(64), livre_ = diz(32), aVista = (x, z) => { const h = altura(x, z) - y0, [X, Y] = no([x, z], h); return !tapado(Math.round(X), Math.round(Y), [x, z], h); };

  // ---------- os comandos: joystick no celular, dedo ou mouse na praça, ou as setas ----------
  const caixa = document.createElement('div'), manete = document.createElement('div'), bola = document.createElement('i'), presos = new Set(), B = {}, toque = matchMedia('(pointer: coarse)').matches; let voa = false, dedo = null, puxa = [0, 0], mira = null;
  caixa.className = 'voo-manche mapa-manche'; caixa.hidden = true; caixa.setAttribute('role', 'group'); caixa.setAttribute('aria-label', 'Dirigir'); manete.className = 'joystick'; manete.hidden = !toque; manete.setAttribute('role', 'application'); manete.setAttribute('aria-label', 'Joystick'); manete.append(bola); caixa.append(manete); casca.aqui.before(caixa);
  for (const [t, desenho, nome] of [['sobe', 'cima', 'Subir'], ['desce', 'baixo', 'Descer'], ['turbo', 'raio', 'Turbo']]) {
    const b = B[t] = rotular(document.createElement('button'), desenho, nome); b.type = 'button'; b.className = `chip ${t}`; caixa.append(b);
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); presos.add(t); try { b.setPointerCapture(ev.pointerId); } catch { /* sem captura */ } }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(q, () => presos.delete(t)); b.addEventListener('contextmenu', ev => ev.preventDefault());
    b.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); presos.add(t); } }); b.addEventListener('keyup', () => presos.delete(t));
  }
  const mexe = ev => { const r = manete.getBoundingClientRect(), R = r.width * .36, x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2, q = Math.hypot(x, y), f = q > R ? R / q : 1; puxa = [x * f / R, y * f / R]; bola.style.transform = `translate(${(x * f).toFixed(1)}px, ${(y * f).toFixed(1)}px)`; }, solta = () => { dedo = null; puxa = [0, 0]; bola.style.transform = ''; manete.classList.remove('preso'); };
  manete.addEventListener('pointerdown', ev => { if (dedo !== null) return; ev.preventDefault(); dedo = ev.pointerId; manete.classList.add('preso'); try { manete.setPointerCapture(dedo); } catch { /* idem */ } mexe(ev); }); manete.addEventListener('pointermove', ev => { if (ev.pointerId === dedo) mexe(ev); }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) manete.addEventListener(q, ev => { if (ev.pointerId === dedo) solta(); });
  addEventListener('keydown', ev => { if (caixa.hidden || ev.target.closest?.('input, textarea, select, button, a')) return; if (ev.code === 'Space') { ev.preventDefault(); presos.add(voa ? 'sobe' : 'turbo'); } else if (ev.key === 'Shift') presos.add(voa ? 'desce' : 'turbo'); });
  addEventListener('keyup', ev => { if (ev.code === 'Space') { presos.delete('sobe'); presos.delete('turbo'); } else if (ev.key === 'Shift') { presos.delete('desce'); presos.delete('turbo'); } }); addEventListener('blur', () => { presos.clear(); solta(); mira = null; });
  let altoQuer = 0, naTela = null, ganha = 0; // ganha: ainda subindo depois de decolar
  function para() { // para que lado se aponta, na tela; null: para nenhum
    if (Math.hypot(...puxa) > .22) return puxa; const t = direcao(); if (t) return t;
    if (mira && voo.em) { const p = voo.em.pos, [x, y] = naTela([p.x, p.z], p.y - y0), v = [mira[0] - x, mira[1] - y]; if (Math.hypot(...v) > 14) return v; } return null;
  }
  const guia = {
    ligar(ar_) { voa = ar_; caixa.hidden = false; B.sobe.hidden = B.desce.hidden = !voa; B.turbo.hidden = voa; altoQuer = d.casaDoAviao + CRUZEIRO; ganha = 4; presos.clear(); mira = null; fez(voa ? 'aviao' : 'carro'); avisar(voa ? (toque ? 'Aponte com o joystick para onde quer voar.' : 'Voe com as setas ou segurando o mouse. Espaço sobe, Shift desce.') : (toque ? 'Aponte com o joystick para onde quer ir. Suba nas rampas!' : 'Dirija com as setas ou segurando o mouse. Espaço é o turbo. Suba nas rampas!')); },
    desligar() { caixa.hidden = true; presos.clear(); solta(); mira = null; },
    carga(k, aceso) { const v = `${Math.round(k * 20) * 5}%`; if (B.turbo.dataset.carga !== v + aceso) { B.turbo.dataset.carga = v + aceso; B.turbo.style.setProperty('--carga', v); B.turbo.classList.toggle('aceso', aceso); } },
    ler() {
      const q = para(), { em } = voo; let vira = 0, anda = !!q;
      if (q) { const u = q[0], s = -q[1] / sen, falta = volta(Math.atan2(lu * u + cu * s, lv * u + cv * s) - em.rumo); vira = lim(falta * 2.6, voa ? -1.3 : -2.2, voa ? 1.3 : 2.2); }
      const maos = (presos.has('sobe') ? 1 : 0) - (presos.has('desce') ? 1 : 0), argola = voa && corrida.vez >= 0 ? corrida.alvo.y : null; if (maos) altoQuer = em.pos.y; if (em.solo) { altoQuer = d.casaDoAviao + CRUZEIRO; ganha = 4; if (maos < 0) anda = false; }
      if (ganha > 0 && !em.solo && voa) { ganha -= 1 / 30; if (maos < 0 || em.pos.y > d.casaDoAviao + 7) ganha = 0; else { em.imune = Math.max(em.imune || 0, .15); return { vira, sobe: 1, acelera: anda, turbo: false, re: false }; } } // até passar das copas, os galhos não derrubam
      return { vira, sobe: maos || lim(((argola ?? altoQuer) - em.pos.y) * .5, -.8, .8), acelera: anda, turbo: presos.has('turbo'), re: false }; // na corrida, a altura ele acerta sozinho: de cima não dá para julgar
    },
  };

  // ---------- as regras do 3D ----------
  const grupo = new THREE.Group(), onde = new THREE.Vector3(), fumaca = [], cena = { add(...l) { for (const o of l) if (o.geometry?.type === 'IcosahedronGeometry') fumaca.push(o); } };
  const pessoa = { posicao: onde, grupo, get rumo() { return eu.rumo; }, get sentado() { return eu.sentado || !!eu.banco || !!eu.gigante || naCapa() || ocupado(); }, get voando() { return !!eu.voo; }, set guiando(sim) { /* só no 3D */ }, marcas() {},
    pular(x, z, rumo) { eu.rota = []; eu.banco = null; eu.sentado = false; eu.gesto = null; eu.rumo = rumo; eu.p = andar.livre([x, z]) ? [x, z] : pertoDe([x, z]); rede.avisar(); } };
  function derrubar(x, z, r, vx, vz) { let n = 0; for (const b of gente.values()) { if (b.voo || b.sentado || b.banco || b.gigante || Math.hypot(b.p[0] - x, b.p[1] - z) > r) continue; n++; if (b.perfil.xerife === 1) continue; /* bate nele, mas ele fica de pé */ const ate = queda(b.p, vx, vz); if (ate) { b.voo = { de: b.p.slice(), ate, t: 0, volta: b.p.slice() }; b.rota = []; } } return n; } // cai, levanta e volta, só neste aparelho
  d.casaDoAviao = altura(d.vagas.aviao.x, d.vagas.aviao.z); const centro = d.centro, telao = d.coisas;
  const voo = brinquedos(area, casca, { vagas: { ...d.vagas, pipoca: { x: carrinhoDaPipoca[0], z: carrinhoDaPipoca[1] } }, centro, limites: AREA, altura, livre: (x, z) => livre_(x, z) && !daPipoca(x, z, 1.6) && aVista(x, z), cabe: (x, z) => cabe_(x, z) && !daPipoca(x, z, 1.1), fechado: diz(8), naPraca: diz(16), derrubar, coreto, coisas: () => telao, terreno, predios: () => [], olhos: () => 1.5, eu: () => pessoa, teclas: { has: () => false }, ligado: () => !naCapa() && !eu.gigante, aproximar: q => q,
    guia, radio: () => casca.radio, casas: { montar() {}, altura: telhado, nome: (x, z) => { const i = acha(d.altos, x, z); return i < 0 || !altos[i + 2] ? '' : d.nomes[Math.round(altos[i + 2] / 40) - 1]; } }, sobra: 6 });
  voo.montar(cena); const corrida = argolas({ add() {} }, casca, { voo, centro, limites: AREA, chao: coreto.piso });

  // ---------- o desenho ----------
  const tela = document.createElement('canvas'), q = tela.getContext('2d', { willReadFrequently: true }); tela.width = tela.height = LADO; let cara = '', modelos = {};
  const quadro_ = q.createImageData(LADO, LADO), px = new Uint32Array(quadro_.data.buffer), perto = new Float32Array(LADO * LADO), CONTORNO = 0xff2c182c, emNumero = new Map();
  const numero = cor => { let n = emNumero.get(cor); if (n === undefined) { const c = cor[0] === '#' ? [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16)) : cor.match(/\d+/g).map(Number); emNumero.set(cor, n = (0xff000000 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0); } return n; };
  function pintar(cubos, rumo, bico, tomba) { // gira os cubinhos, põe na vista inclinada da praça e contorna; direto na memória, porque o aparelho é fraco
    const sr = Math.sin(rumo), cr = Math.cos(rumo), sb = Math.sin(bico), cb = Math.cos(bico), st = Math.sin(tomba), ct = Math.cos(tomba); px.fill(0); perto.fill(1e9);
    for (const [x, y_, z, cor] of cubos) {
      const y = y_ - 5, a = x * ct - y * st, b = x * st + y * ct, e = b * cb - z * sb, g = b * sb + z * cb, wx = a * cr + g * sr, wz = -a * sr + g * cr, f = wx * cu + wz * cv, h = e + 5, d = f * cos - h * sen, X = Math.round(MEIO + wx * lu + wz * lv), Y = Math.round(PE - f * sen - h * cos) - 1; if (X < 1 || Y < 1 || X > LADO - 3 || Y > LADO - 3) continue;
      const n = numero(cor); for (const o of [Y * LADO + X, Y * LADO + X + 1, (Y + 1) * LADO + X, (Y + 1) * LADO + X + 1]) if (d < perto[o]) { perto[o] = d; px[o] = n; }
    }
    for (let o = LADO; o < px.length - LADO; o++) if (perto[o] === 1e9 && (perto[o - 1] < 1e9 || perto[o + 1] < 1e9 || perto[o - LADO] < 1e9 || perto[o + LADO] < 1e9)) px[o] = CONTORNO;
    q.putImageData(quadro_, 0, 0); return tela;
  }
  const parados = new Map(); // os que esperam na vaga não mudam: pintados uma vez
  function brinquedo(b, f, canto, t, n) {
    const usa = voo.em === b, aviao = b.tipo === 'aviao', eixo = b.m.g.rotation, h = b.pos.y - y0 - (aviao ? RODA : 0), p = [b.pos.x, b.pos.z], chao = solo(...p) - y0, no_ar = h - chao;
    const [sx, sy] = no(p, chao), X = Math.round(sx), Y = Math.round(sy), r = Math.round(lim(10 - no_ar * .25, 5, 10));
    if (!tapado(X, Y, p, chao)) { f.fillStyle = `rgba(42,22,70,${lim(.42 - no_ar * .012, .2, .42)})`; f.fillRect(X - canto[0] - r, Y - canto[1] - 2, r * 2, 5); f.fillRect(X - canto[0] - r + 2, Y - canto[1] - 3, r * 2 - 4, 7); }
    if (no_ar > 1.2) { const [, topo] = no(p, h); f.fillStyle = 'rgba(255,246,220,.55)'; for (let y = Y - 5; y > topo + 4; y -= 5) f.fillRect(X - canto[0], Math.round(y - canto[1]), 1, 2); } // o fio até a sombra mostra a altura
    let figura; if (usa) {
      const p_ = eu.perfil, cor = [p_.pele, p_.cabelo, p_.camisa].join(); if (cor !== cara) { cara = cor; const quem = { pele: PELES[p_.pele], cabelo: CABELOS[p_.cabelo], camisa: p_.camisa }; modelos = { aviao: aviaozinho(quem), carro: carrinho(quem) }; }
      const extra = []; if (aviao) { const a = t * 26; for (let i = -6; i <= 6; i++) extra.push([Math.round(Math.cos(a) * i), 5 + Math.round(Math.sin(a) * i), 12, i ? '#7a5230' : '#fff3d8']); } else if (b.turbo > 0) for (let i = 0; i < 9; i++) for (const l of [-3, 2]) extra.push([l + Math.floor(Math.random() * 2), 3 + Math.floor(Math.random() * 2), -13 - i, i < 3 ? '#e8fbff' : i < 6 ? '#6fc4ff' : '#2f7fd0']);
      figura = pintar([...modelos[b.tipo], ...extra], eixo.y, eixo.x, eixo.z);
    } else { figura = parados.get(b.tipo + b.rumo.toFixed(2)); if (!figura) { const c = document.createElement('canvas'); c.width = c.height = LADO; c.getContext('2d').drawImage(pintar(aviao ? aviaozinho() : carrinho(), b.rumo, 0, 0), 0, 0); parados.set(b.tipo + b.rumo.toFixed(2), figura = c); } }
    emPe(figura, p, h, { n, pulo: PE - LADO + 2, alto: LADO / (10 * cos), cor: usa ? [255, 214, 90, 170] : null });
  }
  const tabuas = new Map();
  function rampa(r) { // uma rampa de tábuas, com as setas para o lado do salto; o que uma árvore tapa já sai apagado
    if (tabuas.has(r)) return tabuas.get(r); const l = [], alto = k => r.alto * k ** r.curva, por = (k, v, y, cor) => { const a = (k - .5) * r.comp, b = v * r.largo / 2, x = r.x + r.s * a + r.c * b, z = r.z + r.c * a - r.s * b, [X, Y] = em2(x, r.y + y, z); l.push([(x * cu + z * cv) * cos - y * sen, Math.round(X), Math.round(Y), cor, [x, z], r.y + y - y0]); };
    const nk = Math.ceil(r.comp * 16), nv = Math.ceil(r.largo * 16);
    for (let i = 0; i <= nk; i++) { const k = i / nk, a = k * r.comp; for (let j = 0; j <= nv; j++) { const v = j / nv * 2 - 1, seta = (a + Math.abs(v) * .42) % .7; por(k, v, alto(k) + .02, k > .95 ? '#d2342c' : Math.abs(v) > .88 ? '#2f7fd0' : Math.abs(v) < .66 && seta < .2 ? '#ffcf33' : Math.floor(a / .26) % 2 ? '#d09a5c' : '#bd8247'); } for (const v of [-1, 1]) for (let y = 0; y < alto(k); y += .07) por(k, v, y, '#6e4527'); }
    for (let j = 0; j <= nv; j++) for (let y = 0; y < r.alto; y += .07) por(1, j / nv * 2 - 1, y, '#7d5230');
    l.sort((a, b) => b[0] - a[0]); const x0 = Math.min(...l.map(a => a[1])), y0_ = Math.min(...l.map(a => a[2])), c = document.createElement('canvas'); c.width = Math.max(...l.map(a => a[1])) - x0 + 2; c.height = Math.max(...l.map(a => a[2])) - y0_ + 2; const g = c.getContext('2d'); for (const [, X, Y, cor, p, h] of l) if (!tapado(X, Y, p, h)) { g.fillStyle = cor; g.fillRect(X - x0, Y - y0_, 1, 1); }
    const v = { c, x: x0, y: y0_ }; tabuas.set(r, v); return v;
  }
  function argola(f, canto, i, forca, t) { // um aro de pé no céu, com o fio até o chão
    const p = corrida.pontos[i], a = corrida.pontos[Math.max(0, i - 1)], b = corrida.pontos[Math.min(corrida.pontos.length - 1, i + 1)], n = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.z - a.z) / n, dz = -(b.x - a.x) / n, R = 1.9 * (forca === 1 ? 1 + Math.sin(t * 5) * .05 : 1);
    if (forca === 1) { const c = solo(p.x, p.z), [X, Y] = em2(p.x, c, p.z), [, T] = em2(p.x, p.y - R, p.z); f.fillStyle = 'rgba(42,22,70,.35)'; f.fillRect(Math.round(X - canto[0]) - 6, Math.round(Y - canto[1]) - 1, 12, 3); f.fillStyle = 'rgba(255,210,60,.6)'; for (let y = Y - 4; y > T; y -= 5) f.fillRect(Math.round(X - canto[0]), Math.round(y - canto[1]), 1, 2); }
    f.globalAlpha = forca; for (const passo of [0, 1]) for (let k = 0; k < 72; k++) { const g = k / 72 * 6.283, [X, Y] = em2(p.x + dx * Math.cos(g) * R, p.y + Math.sin(g) * R, p.z + dz * Math.cos(g) * R), x = Math.round(X - canto[0]), y = Math.round(Y - canto[1]); if (passo) { f.fillStyle = forca === 1 ? (k % 18 < 4 ? '#fff6dc' : '#ffc21a') : '#ffffff'; f.fillRect(x, y, 2, 2); } else if (forca === 1) { f.fillStyle = '#2c182c'; f.fillRect(x - 1, y - 1, 4, 4); } } f.globalAlpha = 1;
  }
  let ultimo = 0, poeira = 0;
  return {
    voo, corrida, vagas: d.vagas, get dentro() { return voo.dentro; },
    ligarTela(fn) { naTela = fn; }, apontar(p) { mira = p; },
    quadro(dt, t) {
      if (!voo.dentro) onde.set(eu.p[0], eu.h + y0, eu.p[1]); voo.quadro(dt, false); corrida.quadro(dt);
      if (voo.dentro && voo.em.tipo === 'carro' && !voo.em.ar && Math.abs(voo.vel) > 4 && (poeira -= dt) < 0) { poeira = .09; const { pos, rumo } = voo.em; ar.poeira(...no([pos.x - Math.sin(rumo) * .9, pos.z - Math.cos(rumo) * .9], pos.y - y0)); }
      if (corrida.vez > ultimo) ultimo = corrida.vez; else if (corrida.vez < 0) { if (ultimo === corrida.pontos.length - 1 && voo.voa) fez('argolas'); ultimo = 0; }
    },
    foco() { const { em, vel } = voo, k = lim(vel / 8, 0, 1) * 22, [x, y] = no([em.pos.x, em.pos.z], em.pos.y - y0), wx = Math.sin(em.rumo), wz = Math.cos(em.rumo); return [x + (wx * lu + wz * lv) * k, y - (wx * cu + wz * cv) * sen * k + 10]; }, // a vista vai um pouco adiante de quem corre
    lista(f, canto, t, n) {
      const l = voo.brinquedos.map(b => [[b.pos.x, b.pos.z], () => brinquedo(b, f, canto, t, n), b.tipo === 'aviao' && b.pos.y - y0 > 3 ? 1e3 : 0]); // no alto, por cima de quem está no chão
      if (corrida.vez >= 0) for (let k = 2; k >= 0; k--) { const i = corrida.vez + k; if (i < corrida.pontos.length) l.push([[corrida.pontos[i].x, corrida.pontos[i].z], () => argola(f, canto, i, k ? .5 / k : 1, t), 900]); }
      return l;
    },
    chao(f, canto) { if (voo.dentro && voo.em.tipo === 'carro' && voo.pistas.lista) for (const r of voo.pistas.lista) { const v = rampa(r); f.drawImage(v.c, v.x - canto[0], v.y - canto[1]); } },
    cima(f, canto, t) {
      for (const o of fumaca) if (o.visible) { const [x, y] = em2(o.position.x, o.position.y, o.position.z), r = Math.max(1, Math.round(o.scale.x * 14)); f.globalAlpha = Math.min(1, o.material.opacity * 1.3); f.fillStyle = '#efe2cf'; f.fillRect(Math.round(x - canto[0] - r), Math.round(y - canto[1] - r / 2), r * 2, r); f.fillRect(Math.round(x - canto[0] - r / 2), Math.round(y - canto[1] - r), r, r * 2); } f.globalAlpha = 1;
      if (corrida.vez >= 0 && voo.voa) { const p = voo.em.pos, a = corrida.alvo, [x, y] = em2(p.x, p.y, p.z), [ax, ay] = em2(a.x, a.y, a.z), v = Math.hypot(ax - x, ay - y); if (v > 34) { const g = Math.atan2(ay - y, ax - x), X = x + Math.cos(g) * 27 - canto[0], Y = y + Math.sin(g) * 27 - canto[1]; for (const [c, k] of [['#2c182c', 1], ['#ffc21a', 0]]) for (let i = 0; i < 9; i++) for (let j = -Math.floor((8 - i) / 2) - k; j <= Math.floor((8 - i) / 2) + k; j++) { f.fillStyle = c; f.fillRect(Math.round(X + Math.cos(g) * i - Math.sin(g) * j), Math.round(Y + Math.sin(g) * i + Math.cos(g) * j), 1 + k, 1 + k); } } } // para que lado está a argola
    },
  };
}
