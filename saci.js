// Caça ao Saci (o do folclore, com o boneco que já é da praça): ele some num redemoinho de folhas e reaparece em outro canto, assobiando. Quem chega perto a tempo, pega.
// A cada captura ele fica mais ligeiro e, depois da terceira, aparece também um redemoinho vazio. Só neste aparelho; o recorde fica no navegador.
import * as THREE from 'three';
import { rotular } from './icones.js';
import { doTema } from './perfil.js';

const TEMPO = 90, PEGA = 1.7, ALCANCE = 3.6, FOLHAS = 34, ALTO = 5, SURGE = .7, CHAVE = 'praca-saci-recorde', MUDO = 'praca-brinquedos-mudo';
const ler = c => { try { return Number(localStorage.getItem(c)) || 0; } catch { return 0; } };
const gravar = (c, n) => { try { localStorage.setItem(c, n); } catch { /* sem guardar, o jogo segue */ } };
const relogio = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function apito() { // o assobio e o vento, feitos na hora
  let ctx = null, geral = null, mudo = !!ler(MUDO);
  const som = (f, forca) => { if (!ctx || mudo || document.hidden) return; const g = ctx.createGain(); g.connect(geral); f(ctx.currentTime + .02, g, forca); setTimeout(() => g.disconnect(), 1800); };
  return {
    get mudo() { return mudo; }, trocar() { mudo = !mudo; gravar(MUDO, mudo ? 1 : 0); }, get saida() { return geral; },
    abrir() { mudo = !!ler(MUDO); if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); geral = ctx.createGain(); geral.gain.value = .3; geral.connect(ctx.destination); } ctx.resume?.().catch?.(() => {}); },
    assobio: forca => som((t, g, v) => { g.gain.setValueAtTime(0, t); for (const [k, x] of [[.05, v], [.3, v], [.36, 0], [.44, v], [.8, v * .8], [.98, 0]]) g.gain.linearRampToValueAtTime(x, t + k); const o = ctx.createOscillator(); o.frequency.setValueAtTime(1250, t); o.frequency.linearRampToValueAtTime(1950, t + .32); o.frequency.setValueAtTime(2100, t + .42); o.frequency.exponentialRampToValueAtTime(1150, t + .95); o.connect(g); o.start(t); o.stop(t + 1); }, forca),
    vento: forca => som((t, g, v) => { const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1100, t + .4); f.frequency.linearRampToValueAtTime(250, t + .95); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .3); g.gain.linearRampToValueAtTime(0, t + .98); s.connect(f).connect(g); s.start(t); }, forca),
    pegou: () => som((t, g) => { g.gain.value = .5; [660, 880, 1320].forEach((h, i) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'triangle'; o.frequency.value = h; e.gain.setValueAtTime(.7, t + i * .09); e.gain.exponentialRampToValueAtTime(.001, t + i * .09 + .3); o.connect(e).connect(g); o.start(t + i * .09); o.stop(t + i * .09 + .32); }); }),
  };
}

// casa: onde ele espera ({ x, z } ou null); livre(x, z): dá para passar; chao: altura do piso; eu(): o passeio; pode(): bichos ligados; ocupado(): outro jogo em andamento
export function caca(casca, { casa, centro, coreto, livre, chao, eu, pode, ocupado }) {
  if (!casa) return { montar() {}, quadro() {} };
  const el = (tag, classe, pai) => { const e = document.createElement(tag); e.className = classe; if (tag === 'button') e.type = 'button'; pai?.append(e); return e; };
  const placar = el('p', 'jogo-placar'), recado = el('p', 'jogo-placar'), caixa = el('div', 'vista-projetor', casca.aqui), acao = el('button', 'chip principal', caixa), bSom = el('button', 'chip voo-som', caixa), som = apito();
  casca.aqui.before(placar, recado); recado.setAttribute('role', 'status'); placar.hidden = recado.hidden = caixa.hidden = bSom.hidden = true; bSom.setAttribute('aria-label', 'Som');
  let v = null, folhas = null, colunas = null, jogando = false, resta = 0, pegos = 0, some = 0, t = 0, vez = 0, prazo = 0, chama = 0, lugares = null, aqui = { ...casa }, falso = null, sopros = []; // aqui: onde ele está; vez: há quanto tempo; sopros: redemoinhos que se desfazem
  const dizer = (texto, s = 5) => { recado.textContent = texto; recado.hidden = false; some = s; };
  const dista = q => Math.hypot(eu().posicao.x - q.x, eu().posicao.z - q.z);
  // por onde dá para chegar a pé saindo da casa dele: só aí ele aparece, nunca dentro de um canteiro cercado
  function achar() {
    const visto = new Set(), fila = [[Math.round(casa.x), Math.round(casa.z)]], bons = []; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (livre(fila[0][0] + a, fila[0][1] + b)) { fila[0] = [fila[0][0] + a, fila[0][1] + b]; break; }
    visto.add(fila[0].join());
    for (let i = 0; i < fila.length; i++) {
      const [x, z] = fila[i], h = chao(x, z), doMeio = Math.hypot(x - coreto.x, z - coreto.z); if (doMeio > coreto.raio + 1.5 && [[.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([a, b]) => livre(x + a, z + b))) bons.push({ x, z });
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, nz = z + b, c = `${nx},${nz}`; if (visto.has(c) || Math.hypot(nx - centro.x, nz - centro.z) > 27) continue; visto.add(c); if (livre(nx, nz) && livre(x + a / 2, z + b / 2) && Math.abs(chao(nx, nz) - h) <= .4) fila.push([nx, nz]); }
    }
    return bons;
  }
  const sortear = (min, max, longe) => { for (const folga of [0, 4, 9, 40]) { const l = lugares.filter(q => { const d = dista(q); return d > min - folga / 3 && d < max + folga && Math.hypot(q.x - longe.x, q.z - longe.z) > 6; }); if (l.length) return l[Math.floor(Math.random() * l.length)]; } return casa; };
  function mudar(paraCasa = false) { // some daqui e surge em outro canto
    sopros.push({ ...aqui, t: 0 }); if (falso) sopros.push({ ...falso, t: 0 }); if (sopros.length > 2) sopros = sopros.slice(-2); falso = null; aqui = { ...(paraCasa ? casa : sortear(8, 16, aqui)) }; vez = 0; chama = .5; prazo = Math.max(6.5, 11 - pegos * .5);
    if (!paraCasa && pegos >= 3) { const f = sortear(7, 15, aqui); if (f !== casa) falso = { ...f }; } v.grupo.visible = false; som.vento(.5);
  }
  function acabar(conta = true) {
    jogando = false; const velho = ler(CHAVE); mudar(true); if (!conta) return; if (pegos > velho) gravar(CHAVE, pegos);
    dizer(pegos ? `Você pegou o Saci ${pegos} ${pegos === 1 ? 'vez' : 'vezes'}. ${pegos > velho ? 'É o seu recorde!' : `Seu recorde é ${velho}.`}` : 'Desta vez o Saci escapou. Siga o redemoinho e o assobio.', 8);
  }
  acao.addEventListener('click', () => {
    acao.blur(); if (jogando) { acabar(); return; } if (!v) return;
    lugares ||= achar(); if (lugares.length < 10) { lugares = null; dizer('O Saci está descansando. Tente daqui a pouco.'); return; }
    som.abrir(); jogando = true; resta = TEMPO; pegos = 0; mudar(); dizer('Procure o redemoinho de folhas e chegue perto do Saci antes que ele suma.');
  });
  bSom.addEventListener('click', () => { bSom.blur(); som.trocar(); });
  const obj = new THREE.Object3D();
  // desenha um redemoinho em (x, z): n é qual dos três; forca de 0 a 1
  function girar(n, q, forca) {
    const y = chao(q.x, q.z), c = colunas[n]; c.visible = forca > .02; c.position.set(q.x, y, q.z); c.rotation.y = -t * 5; c.scale.set(.6 + forca * .4, forca || .001, .6 + forca * .4);
    for (let i = 0; i < FOLHAS; i++) { const k = (i / FOLHAS + t * .22) % 1, a = i * 2.4 + t * (7 - k * 3), r = .28 + k * 1.05; obj.position.set(q.x + Math.cos(a) * r, y + .1 + k * ALTO * forca, q.z + Math.sin(a) * r); obj.rotation.set(t * 5 + i, a, i); obj.scale.setScalar(forca * (1 - k * .45)); obj.updateMatrix(); folhas.setMatrixAt(n * FOLHAS + i, obj.matrix); }
  }
  return {
    get boneco() { return v; }, get jogando() { return jogando; }, get onde() { return aqui; }, get falso() { return falso; }, get pegos() { return pegos; }, get lugares() { return lugares; }, som,
    montar(cena, boneco) {
      v = boneco(cena, chao, { nome: '', sexo: 0, pele: 4, cabelo: 0, estilo: 0, ...doTema(4, 0) }); v.colocar(casa.x, casa.z);
      const folha = new THREE.PlaneGeometry(.17, .1); folhas = new THREE.InstancedMesh(folha, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), FOLHAS * 3); folhas.frustumCulled = false; const cores = ['#8a6a2c', '#b5792b', '#6f7f35', '#c9a13b'].map(c => new THREE.Color(c)); for (let i = 0; i < FOLHAS * 3; i++) folhas.setColorAt(i, cores[i % 4]); cena.add(folhas);
      const geo = new THREE.CylinderGeometry(1.2, .22, ALTO, 14, 6, true).translate(0, ALTO / 2, 0), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 1.7) * .14); p.setZ(i, p.getZ(i) + Math.cos(y * 1.7) * .14); }
      colunas = [0, 1, 2].map(() => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#e9dcc0', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); m.visible = false; cena.add(m); return m; });
    },
    quadro(dt) {
      if (!recado.hidden && (some -= dt) < 0) recado.hidden = true;
      if (!v || !pode()) { if (jogando) { jogando = false; aqui = { ...casa }; falso = null; } placar.hidden = caixa.hidden = true; return; }
      t += dt; vez += dt; const p = eu().posicao, d = dista(aqui), surgiu = vez > SURGE;
      if (surgiu && !v.grupo.visible) { v.colocar(aqui.x, aqui.z); v.grupo.visible = true; if (jogando) v.gesto(1); }
      v.olhar(Math.atan2(p.x - aqui.x, p.z - aqui.z)); if (v.grupo.visible) v.andar(dt);
      if (jogando) {
        resta -= dt; if ((chama -= dt) < 0) { chama = 2.6; som.assobio(Math.max(.12, 1 - d / 22)); }
        if (ocupado()) acabar(false); else if (surgiu && d < PEGA && Math.abs(p.y - chao(aqui.x, aqui.z)) < 1) { pegos++; som.pegou(); dizer(['Pegou!', 'Pegou de novo!', 'Boa! Ele está ficando ligeiro.', 'Pegou! Cuidado: agora há um redemoinho vazio.'][Math.min(pegos, 4) - 1], 2.5); if (resta > 0) mudar(); }
        else if (falso && dista(falso) < PEGA) { sopros.push({ ...falso, t: 0 }); falso = null; dizer('Era só vento! O Saci está no outro.', 2.5); }
        else if (vez > prazo) { mudar(); dizer('Ele sumiu! Procure de novo.', 2.5); }
        if (jogando && resta <= 0) acabar();
      }
      // o do Saci fica alto enquanto ele está ali, para se ver de longe; em casa, só ao chegar
      girar(0, aqui, jogando ? Math.min(1, vez * 1.8) : Math.max(0, Math.min(1, vez * 2, 2.2 - vez))); if (falso) girar(1, falso, Math.min(1, vez * 1.8)); else girar(1, aqui, 0);
      for (const s of sopros) s.t += dt; sopros = sopros.filter(s => s.t < .8); const u = sopros[sopros.length - 1]; girar(2, u || aqui, u ? 1 - u.t / .8 : 0); folhas.instanceMatrix.needsUpdate = true;
      placar.hidden = !jogando; if (jogando) { const s = `Saci: ${pegos} · ${relogio(Math.max(0, Math.ceil(resta)))} · ${d < 5 ? 'está quente!' : d < 10 ? 'está morno' : 'está frio'}`; if (placar.textContent !== s) placar.textContent = s; }
      caixa.hidden = !(jogando || (!ocupado() && surgiu && d < ALCANCE)); bSom.hidden = !jogando; rotular(bSom, som.mudo ? 'mudo' : 'som', 'Som'); rotular(acao, jogando ? 'fechar' : 'tocar', jogando ? 'Parar' : 'Caçar o Saci');
    },
  };
}
