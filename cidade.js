// A cidade em 3D: o relevo com os monumentos e os casarões da praça, e o passeio com o próprio boneco.
// As ruas, o rio e as matas (data/vista.json) são pintados no chão.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aoMudarVisitantes } from './presenca.js';
import { folioes } from './folioes.js';
import { igreja, coreto, cruzeiro, funcaoRelevo } from './modelos.js';
import { casario } from './casario.js';
import { passeio } from './passeio.js';
import { conversa, FRASES } from './conversa.js';

const carregar = nome => fetch(`data/${nome}.json`).then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));

// area: elemento com a classe .vista
export async function criarCidade(area) {
  const [d, marcos, relevo] = await Promise.all(['vista', 'marcos', 'relevo'].map(carregar));
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const nomes = novo('div', 'vista-nomes', area), barra = novo('div', 'vista-barra', area);
  novo('small', 'vista-credito', area, 'Construções: Microsoft Building Footprints (ODbL)');
  const btFoto = novo('button', 'chip', barra, 'Vista do alto'), btGirar = novo('button', 'chip', barra, 'Girar'), btPraca = novo('button', 'chip', barra, 'Praça');
  btFoto.setAttribute('aria-pressed', 'true'); btGirar.setAttribute('aria-pressed', 'false');
  const ALTO = 1.25; // morros um pouco exagerados
  // igrejas maiores para se destacarem de longe; a Matriz e as Mercês menos, para não passarem por cima das ruas
  const escalaIgreja = nome => (/Matriz|Mercês/.test(nome) ? 1.15 : 1.4);
  const base = funcaoRelevo(relevo), alt = (x, z) => base(x, z) * ALTO;
  let s = 3; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const um = l => l[Math.floor(sorte() * l.length)];

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // os monumentos não se mexem: as sombras são calculadas uma vez só
  area.prepend(renderer.domElement);
  const cena = new THREE.Scene(); cena.fog = new THREE.Fog(0xcfe3f0, 900, 3600);
  const camera = new THREE.PerspectiveCamera(40, 1, 2, 9000);
  cena.add(new THREE.HemisphereLight(0xeaf4ff, 0x8d8a62, 1.7));
  const sol = new THREE.DirectionalLight(0xfff0d4, 2.4); sol.position.set(-420, 520, -260); sol.castShadow = true;
  Object.assign(sol.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 50, far: 1600 });
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0008; sol.shadow.normalBias = .8; cena.add(sol);

  // ---------- chão: o terreno de verdade pintado com pasto, matas, ruas e o rio ----------
  // Duas texturas: uma leve para o terreno inteiro (~4 km) e outra bem mais fina só para a cidade, que é o que aparece de perto.
  // A malha da cidade usa os mesmos vértices do terreno (alinhada à grade dele) e fica por cima, sem brigar com ele.
  const R = relevo, W = R.x1 - R.x0, D = R.z1 - R.z0, NX = 215, NZ = 188, celular = area.clientWidth < 700, maxTex = renderer.capabilities.maxTextureSize;
  const manchas = Array.from({ length: 2600 }, () => [um(['rgba(160,185,80,.35)', 'rgba(90,125,50,.3)', 'rgba(185,175,95,.22)', 'rgba(120,150,60,.35)']), R.x0 + sorte() * W, R.z0 + sorte() * D, 6 + sorte() * 45, 4 + sorte() * 25, sorte() * 3]);
  const praca = d.verdes.filter(v => v.t === 'park');
  const CHAO_CASAS = '#d6d5d1', TELHADO = '#b9b7b1'; // cinza onde há casas
  function pintar(x0, z0, x1, z1, T) {
    const e = T / (x1 - x0), tela = document.createElement('canvas'); tela.width = T; tela.height = Math.round((z1 - z0) * e);
    const g = tela.getContext('2d');
    g.fillStyle = '#86a647'; g.fillRect(0, 0, tela.width, tela.height);
    g.setTransform(e, 0, 0, e, -x0 * e, -z0 * e); // daqui em diante em metros
    for (const [cor, x, z, rx, rz, giro] of manchas) { if (x + rx < x0 || x - rx > x1 || z + rx < z0 || z - rx > z1) continue; g.fillStyle = cor; g.beginPath(); g.ellipse(x, z, rx, rz, giro, 0, 7); g.fill(); }
    const traco = p => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); };
    const area_ = (p, cor) => { traco(p); g.fillStyle = cor; g.fill(); };
    const linha = (p, w, cor) => { traco(p); g.strokeStyle = cor; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
    for (const v of d.verdes) area_(v.p, { wood: '#4d7233', grass: '#93b24f', park: '#9cbd5c', pitch: '#7fae55', cemetery: '#b9b7a6' }[v.t] || '#93b24f');
    // a área urbana inteira em cinza clarinho (casas, quintais e miolo das quadras); a beira do rio continua verde
    g.beginPath();
    for (const p of d.urbano) { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
    g.fillStyle = CHAO_CASAS; g.fill('evenodd');
    for (const r of d.rios) linha(r.p, r.w + (r.w > 10 ? 36 : 14), '#7f9e48');
    // as casas, uma a uma (também as da beira do rio e as isoladas): um pouco de quintal em volta e o telhado um tom abaixo.
    // Cada passada é um traço só, para a cor ficar uniforme
    g.beginPath();
    for (const p of d.casas) { if (p[0] < x0 - 60 || p[0] > x1 + 60 || p[1] < z0 - 60 || p[1] > z1 + 60) continue; g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
    g.lineJoin = g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = g.fillStyle = CHAO_CASAS; g.stroke(); g.fill();
    for (const v of d.verdes) if (v.t === 'park' || v.t === 'pitch' || v.t === 'cemetery') area_(v.p, { park: '#9cbd5c', pitch: '#7fae55', cemetery: '#b9b7a6' }[v.t]); // praças e campos
    g.beginPath();
    for (const p of d.casas) { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
    g.fillStyle = TELHADO; g.fill();
    for (const r of d.rios) { linha(r.p, r.w + 12, '#5f7d3a'); linha(r.p, r.w, '#8c7a50'); linha(r.p, r.w * .45, '#9a8a60'); }
    for (const p of d.aguas) area_(p, '#8c7a50');
    for (const r of d.ruas) linha(r.p, r.w + 1.6, '#d8cdb8');
    for (const r of d.ruas) linha(r.p, r.w * .85, r.w > 3 ? '#a9a196' : '#c4b79c');
    for (const v of praca) linha(v.p, 3, '#e8dfca');
    const t = new THREE.CanvasTexture(tela); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  // pedaço da grade do terreno, das colunas i0..i1 e linhas k0..k1
  function terreno(i0, i1, k0, k1, T, opcoes = {}) {
    const x0 = R.x0 + W * i0 / NX, x1 = R.x0 + W * i1 / NX, z0 = R.z0 + D * k0 / NZ, z1 = R.z0 + D * k1 / NZ;
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, i1 - i0, k1 - k0); geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, alt(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: pintar(x0, z0, x1, z1, Math.min(T, maxTex)), ...opcoes })); m.receiveShadow = true; cena.add(m);
    return m;
  }
  terreno(0, NX, 0, NZ, celular ? 1024 : 2048);
  // a cidade: do Rosário ao Alto do Cruzeiro e aos morros em volta (cerca de 1,8 × 1,6 km)
  const col = x => Math.round((x - R.x0) / W * NX), lin = z => Math.round((z - R.z0) / D * NZ);
  const chaoCidade = terreno(col(-800), col(1000), lin(-700), lin(900), celular ? 2048 : 4096, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

  // ---------- construções ----------
  const sombrear = o => { o.traverse(x => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); cena.add(o); return o; };
  for (const m of marcos) {
    const o = m.tipo === 'igreja' ? igreja(m) : m.tipo === 'cruzeiro' ? cruzeiro(m) : coreto(m);
    o.position.y = alt(m.x, m.y) - .3;
    if (m.tipo === 'igreja') o.scale.setScalar(escalaIgreja(m.nome));
    sombrear(o);
  }
  // casarões em volta da praça: as peças lisas são juntadas por cor (cada casa é um grupo); as fachadas têm textura própria
  const casaroes = casario(alt);
  const lisos = new THREE.Group(); lisos.add(...casaroes.lisos.children.map(juntar)); sombrear(lisos);
  sombrear(casaroes.pintados);

  const mercado = sombrear(mercadao(d.mercado, telhadoQuatroAguas()));
  mercado.position.set(d.mercado.x, alt(d.mercado.x, d.mercado.y) - .3, d.mercado.y);

  const hospital = sombrear(santaCasa(d.hospital));
  hospital.position.y = alt(d.hospital.x, d.hospital.y) - .3;

  const casaOswaldo = sombrear(juntar(casaOswaldoCruz(CASA_OSWALDO, telhadoQuatroAguas())));
  casaOswaldo.position.set(CASA_OSWALDO.x, alt(CASA_OSWALDO.x, CASA_OSWALDO.y), CASA_OSWALDO.y);

  const bombas = sombrear(juntar(posto(POSTO)));
  bombas.position.set(POSTO.x, alt(POSTO.x, POSTO.y), POSTO.y);

  const terminal = sombrear(juntar(rodoviaria(RODOVIARIA)));
  terminal.position.set(RODOVIARIA.x, alt(RODOVIARIA.x, RODOVIARIA.y) - .3, RODOVIARIA.y);

  const coretoGrande = marcos.find(m => m.nome.startsWith('Coreto Elp'));
  const turma = folioes(cena, coretoGrande, alt);
  // passeando, o meu boneco já está na praça: um folião a menos dançando
  let passeando = false, visitantes = 1;
  let outros = 0, btPassear = null;
  // quem está andando sai da roda de dança
  const contar = () => {
    turma.quantos(passeando ? visitantes - 1 - outros : visitantes);
    if (btPassear) btPassear.textContent = !passeando ? '🚶 Passear na praça' : outros ? `✕ Sair do passeio · ${outros + 1} na praça` : '✕ Sair do passeio';
  };
  aoMudarVisitantes(n => { visitantes = n; contar(); });
  const eu = passeio(cena, alt, n => { outros = n; contar(); }, (id, n) => { if (FRASES[n]) papo.falou(id, n); });
  const papo = conversa(area, nomes, { onde: eu.onde, dizer: eu.dizer });

  renderer.shadowMap.needsUpdate = true;

  // ---------- nomes ----------
  // as hastes ficam todas por baixo dos nomes (z-index), para não riscar o nome de quem está na frente
  const haste = () => novo('i', 'vista-haste', nomes);
  // o nome de um lugar só aparece quando se toca nele (o do trio fica sempre)
  let tocado = null;
  const pontos = [
    ...marcos.filter(m => m.tipo === 'igreja').map(m => ({ nome: m.nome.match(/Matriz|Rosário|Mercês/)?.[0] || m.nome, x: m.x, z: m.y, h: m.alturaTorre * escalaIgreja(m.nome), ux: m.ux, uy: m.uy, comp: m.comp })),
    { nome: 'Mercadão', x: d.mercado.x, z: d.mercado.y, h: 12 },
    { nome: 'Hospital', x: d.hospital.x, z: d.hospital.y, h: 10 },
    // ux, uy: para onde a fachada olha (a câmera para de frente para ela)
    { nome: 'Casa de Oswaldo Cruz', x: CASA_OSWALDO.x, z: CASA_OSWALDO.y, h: 14, ux: CASA_OSWALDO.fx, uy: CASA_OSWALDO.fy, comp: CASA_OSWALDO.fundo },
    { nome: 'Posto Petrobras', x: POSTO.x, z: POSTO.y, h: 11 },
    { nome: 'Rodoviária', x: RODOVIARIA.x, z: RODOVIARIA.y, h: 10 },
  ].map(p => {
    const el = novo('button', '', nomes, p.nome);
    // nas igrejas o nome aponta para a torre, na frente, e não para o meio da nave
    const frente = p.ux === undefined ? 0 : (p.comp / 2 - 2) * escalaIgreja(p.nome);
    const v = new THREE.Vector3(p.x + (p.ux || 0) * frente, alt(p.x, p.z) + p.h, p.z + (p.uy || 0) * frente);
    el.addEventListener('click', () => {
      if (p.ux === undefined) return voar(new THREE.Vector3(p.x, alt(p.x, p.z) + 6, p.z), 130);
      // nas igrejas a câmera para de frente para a fachada, um pouco de lado
      const a = Math.atan2(p.uy, p.ux) + .12, dist = Math.max(55, p.h * 2.5), alvo = new THREE.Vector3(p.x + p.ux * p.comp / 2, alt(p.x, p.z) + 6, p.z + p.uy * p.comp / 2);
      voar(alvo, dist, new THREE.Vector3(Math.cos(a), .27, Math.sin(a)).normalize());
    });
    const h = haste(); el.hidden = h.hidden = true;
    return { el, v, haste: h, pe: new THREE.Vector3(v.x, alt(p.x, p.z), v.z) };
  });
  // toque sem arrastar: o lugar cujo desenho (do chão ao alto) está sob o dedo; fora deles, o nome some
  let apertou = null;
  renderer.domElement.addEventListener('pointerdown', e => { apertou = e.isPrimary ? [e.clientX, e.clientY] : null; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!apertou || Math.hypot(e.clientX - apertou[0], e.clientY - apertou[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect(), dedo = new THREE.Vector2(e.clientX - r.left, e.clientY - r.top);
    if (passeando) { // o toque é o destino do boneco
      const mira = new THREE.Raycaster();
      mira.setFromCamera(new THREE.Vector2(dedo.x / r.width * 2 - 1, 1 - dedo.y / r.height * 2), camera);
      const [toque] = mira.intersectObject(chaoCidade);
      if (toque) eu.ir(toque.point.x, toque.point.z);
      return;
    }
    const naTela = q => { const s = q.clone().project(camera); return new THREE.Vector2((s.x + 1) / 2 * r.width, (1 - s.y) / 2 * r.height); };
    let perto = 30; tocado = null;
    for (const p of pontos) {
      const a = naTela(p.pe), ab = naTela(p.v).sub(a), f = Math.min(1, Math.max(0, dedo.clone().sub(a).dot(ab) / (ab.lengthSq() || 1)));
      const d = a.addScaledVector(ab, f).distanceTo(dedo);
      if (d < perto) { perto = d; tocado = p; }
    }
  });

  // ---------- câmera ----------
  const controles = new OrbitControls(camera, renderer.domElement);
  Object.assign(controles, { enableDamping: true, dampingFactor: .08, minDistance: 30, maxDistance: 1600, maxPolarAngle: 82 * Math.PI / 180, autoRotateSpeed: .6, screenSpacePanning: false });
  const ALVO = new THREE.Vector3(48, 4.5, 70);
  const DE = new THREE.Vector2(-.884, -.468).normalize(); // de frente para a Matriz: Rosário à esquerda, Mercadão e rio à direita
  const posicao = (alvo, dist, inclinacao = 19.3) => {
    const a = inclinacao * Math.PI / 180;
    return alvo.clone().add(new THREE.Vector3(DE.x * Math.cos(a) * dist, Math.sin(a) * dist, DE.y * Math.cos(a) * dist));
  };
  // em tela estreita (celular) a câmera recua para as quatro construções caberem
  const distanciaGeral = () => 473 * Math.max(1, 1.85 / camera.aspect);
  let voo = null;
  function voar(alvo, dist, direcao) {
    passear(false);
    btFoto.setAttribute('aria-pressed', 'false');
    const dir = direcao || camera.position.clone().sub(controles.target).normalize();
    voo = { t0: performance.now(), de: camera.position.clone(), alvoDe: controles.target.clone(), alvo, para: alvo.clone().addScaledVector(dir, dist) };
  }
  function geral(animar) {
    passear(false);
    const para = posicao(ALVO, distanciaGeral());
    btFoto.setAttribute('aria-pressed', 'true');
    if (animar) voo = { t0: performance.now(), de: camera.position.clone(), alvoDe: controles.target.clone(), alvo: ALVO, para };
    else { camera.position.copy(para); controles.target.copy(ALVO); }
  }
  const girar = v => { controles.autoRotate = v; btGirar.setAttribute('aria-pressed', v); };
  btFoto.addEventListener('click', () => { girar(false); geral(true); });
  // de perto: a praça com os casarões dos lados e a Matriz ao fundo
  btPraca.addEventListener('click', () => { girar(false); voar(new THREE.Vector3(18, alt(18, 8) + 6, 8), 135 * Math.max(1, 1.4 / camera.aspect), new THREE.Vector3(-.907, .5, -.42).normalize()); });
  btGirar.addEventListener('click', () => girar(!controles.autoRotate));
  // um lado da praça de cada vez, de frente para as fachadas
  const btFachadas = novo('button', 'chip', barra, 'Fachadas'); let vez = 0;
  btFachadas.addEventListener('click', () => {
    const f = casaroes.frentes[vez++ % casaroes.frentes.length]; girar(false);
    voar(new THREE.Vector3(f.x, f.y, f.z), Math.max(34, f.larg * .68 * Math.max(1, 1.8 / camera.aspect)), new THREE.Vector3(...f.olhar).normalize());
  });
  // passear: a câmera chega perto do boneco e o acompanha (dá para girar e aproximar em volta dele)
  btPassear = novo('button', 'chip vista-passear', area, '🚶 Passear na praça');
  const ORBITA = { minDistance: 30, maxDistance: 1600, enablePan: true };
  function passear(sim) {
    if (sim === passeando) return;
    passeando = sim; eu.mostrar(sim); if (!sim) papo.fechar();
    Object.assign(controles, sim ? { minDistance: 14, maxDistance: 80, enablePan: false } : ORBITA);
    btPassear.setAttribute('aria-pressed', sim); contar();
  }
  btPassear.addEventListener('click', () => {
    if (passeando) { passear(false); btPraca.click(); return; }
    girar(false); tocado = null;
    voar(eu.posicao.clone(), 40, new THREE.Vector3(-.58, .77, -.27).normalize());
    passear(true);
  });
  controles.addEventListener('start', () => { voo = null; btFoto.setAttribute('aria-pressed', 'false'); });

  let primeira = true;
  const medir = () => {
    const r = area.getBoundingClientRect(); if (!r.width) return;
    renderer.setSize(r.width, r.height); camera.aspect = r.width / r.height;
    camera.setViewOffset(r.width, r.height, 0, -r.height * .15, r.width, r.height); // desce a cidade na tela para sobrar céu sobre os morros
    camera.updateProjectionMatrix();
    if (primeira || btFoto.getAttribute('aria-pressed') === 'true') geral(false);
    primeira = false;
  };
  new ResizeObserver(() => { if (area.clientWidth) medir(); }).observe(area); medir();

  const v = new THREE.Vector3();
  let antes = 0;
  const passo = new THREE.Vector3();
  const quadro = t => {
    const dt = Math.min(.1, (t - antes) / 1000); antes = t;
    if (passeando) {
      eu.andar(dt);
      if (!voo) { passo.subVectors(eu.posicao, controles.target).multiplyScalar(Math.min(1, dt * 6)); controles.target.add(passo); camera.position.add(passo); }
    }
    if (voo) {
      const f = Math.min(1, (t - voo.t0) / 900), e = f * f * (3 - 2 * f);
      camera.position.lerpVectors(voo.de, voo.para, e); controles.target.lerpVectors(voo.alvoDe, voo.alvo, e);
      if (f >= 1) voo = null;
    }
    controles.update();
    const chaoCamera = alt(camera.position.x, camera.position.z) + 8; // não entrar dentro do morro
    if (camera.position.y < chaoCamera) camera.position.y = chaoCamera;
    turma.dancar(t, Math.min(3, Math.max(1, camera.position.distanceTo(controles.target) / 150)));
    renderer.render(cena, camera);
    if (passeando) papo.quadro(camera, eu.perto());
    const W = renderer.domElement.clientWidth, H = renderer.domElement.clientHeight, postos = [];
    for (const p of pontos) {
      if (p !== tocado) { p.el.hidden = p.haste.hidden = true; continue; }
      v.copy(p.v).project(camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      p.el.hidden = p.haste.hidden = v.z > 1 || x < 0 || x > W || y < 0 || y > H;
      if (p.el.hidden) continue;
      // quanto mais longe o lugar, menor o nome
      const e = Math.min(1, Math.max(.65, distanciaGeral() * .72 / camera.position.distanceTo(p.v)));
      const w = p.el.offsetWidth * e, h = p.el.offsetHeight * e;
      let topo = y - h - 8 * e; // nomes que se encostam sobem um degrau
      while (postos.some(o => Math.abs(o.x - x) < (o.w + w) / 2 + 4 && Math.abs(o.y - topo) < h + 3)) topo -= h + 5;
      postos.push({ x, y: topo, w });
      p.el.style.transform = `translate(${(x - w / 2).toFixed(1)}px, ${topo.toFixed(1)}px) scale(${e.toFixed(3)})`;
      p.haste.style.transform = `translate(${x.toFixed(1)}px, ${(topo + h).toFixed(1)}px)`; p.haste.style.height = `${(y - topo - h).toFixed(1)}px`;
    }
  };
  renderer.setAnimationLoop(quadro);

}

// telhado de quatro águas de 1 × 1 × 1, para esticar em cada ala
function telhadoQuatroAguas() {
  const A = [-.5, 0, -.5], B = [.5, 0, -.5], C = [.5, 0, .5], E = [-.5, 0, .5], P = [-.24, 1, 0], Q = [.24, 1, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([E, C, Q, E, Q, P, B, A, P, B, P, Q, C, B, Q, A, E, P].flat(), 3));
  g.computeVertexNormals();
  return g;
}

// Santa Casa de Misericórdia (o hospital): a planta de verdade levantada em paredes claras, telhado e uma cruz vermelha em cima.
// É um volume simples, só para marcar o lugar.
function santaCasa(h) {
  const g = new THREE.Group();
  const forma = new THREE.Shape(h.planta.map(([x, z]) => new THREE.Vector2(x - h.x, h.y - z))); // y da forma = norte
  const camada = (alto, base, cor) => {
    const geo = new THREE.ExtrudeGeometry(forma, { depth: alto, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, base, 0);
    g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor, flatShading: true })));
  };
  camada(1, 0, '#8f9ca3'); camada(5.6, 1, '#f7f5ee'); camada(.9, 6.6, '#b4532f');
  const cruz = new THREE.Group(); cruz.position.y = 8; cruz.rotation.y = Math.atan2(-h.uy, h.ux); g.add(cruz);
  const peca = (w, alto, d, y, cor) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, alto, d), new THREE.MeshLambertMaterial({ color: cor })); o.position.y = y; cruz.add(o); };
  peca(10, .4, 10, 0, '#ffffff'); peca(7.6, .5, 2.4, .35, '#d7263d'); peca(2.4, .5, 7.6, .36, '#d7263d');
  g.position.set(h.x, 0, h.y);
  return g;
}

// junta as peças da mesma cor numa só: a construção vira poucos desenhos por quadro
function juntar(g) {
  const porCor = new Map();
  g.updateMatrixWorld(true);
  const volta = g.matrixWorld.clone().invert();
  g.traverse(o => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.deleteAttribute('uv'); geo.applyMatrix4(volta.clone().multiply(o.matrixWorld));
    if (!porCor.has(o.material)) porCor.set(o.material, []);
    porCor.get(o.material).push(geo);
  });
  const novo = new THREE.Group(); novo.position.copy(g.position); novo.rotation.copy(g.rotation); novo.scale.copy(g.scale);
  for (const [material, geos] of porCor) novo.add(new THREE.Mesh(mergeGeometries(geos), material));
  return novo;
}

// Casa de Oswaldo Cruz: planta de city.json, fachada para a Rua Doutor Oswaldo Cruz (fx, fy). Desenhada a partir de foto.
const CASA_OSWALDO = { x: 164.2, y: 137.9, fx: -.922, fy: -.386, larg: 19, fundo: 14 };
function casaOswaldoCruz(c, telhadoGeo) {
  const g = new THREE.Group(), L = c.larg, F = c.fundo / 2, H = 6.4, material = {};
  const BRANCO = '#fbfaf5', AZUL = '#4a55a8', TELHA = '#a95a38', PEDRA = '#8d877c', VERDE = '#4f7a35';
  const peca = (geo, cor, x, y, z) => { const o = new THREE.Mesh(geo, (material[cor] ||= new THREE.MeshLambertMaterial({ color: cor, flatShading: true, side: THREE.DoubleSide }))); o.position.set(x, y, z); g.add(o); return o; };
  const caixa = (w, h, d, cor, x, y, z) => peca(new THREE.BoxGeometry(w, h, d), cor, x, y, z);
  const disco = (r, cor, x, y, z) => { peca(new THREE.CylinderGeometry(r, r, .16, 12), cor, x, y, z).rotation.x = Math.PI / 2; };
  caixa(L + .4, 3, c.fundo + .4, PEDRA, 0, -1.1, 0); // alicerce de pedra (o terreno é inclinado)
  caixa(L, H, c.fundo, BRANCO, 0, H / 2 + .4, 0);
  caixa(9, H, 12, BRANCO, -L / 2 + 4.5, H / 2 + .4, -F - 6); // ala dos fundos
  // beiral azul e telhado de quatro águas
  caixa(L + 1.1, .55, c.fundo + 1.1, AZUL, 0, H + .5, 0); caixa(10, .55, 12.6, AZUL, -L / 2 + 4.5, H + .5, -F - 6);
  peca(telhadoGeo, TELHA, 0, H + .75, 0).scale.set(L + 1.7, 3.4, c.fundo + 1.7);
  const ala = peca(telhadoGeo, TELHA, -L / 2 + 4.5, H + .75, -F - 5); ala.rotation.y = Math.PI / 2; ala.scale.set(15, 2.6, 10.6);
  // fachada: quatro janelas, a porta e mais duas janelas, com as vergas em arco
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 2.55, porta = i === 4, base = porta ? .5 : 2.9, alto = porta ? 5 : 2.6, topo = base + alto;
    caixa(1.75, alto, .16, AZUL, x, base + alto / 2, F + .04);
    const arco = peca(new THREE.CylinderGeometry(.875, .875, .16, 14, 1, false, Math.PI / 2, Math.PI), AZUL, x, topo, F + .04);
    arco.rotation.x = Math.PI / 2; arco.scale.z = .35;
    caixa(1.25, 1.25, .08, '#ffffff', x, topo - .7, F + .15);
    for (const dx of [-.21, .21]) caixa(.05, 1.25, .04, '#8f96b8', x + dx, topo - .7, F + .2);
    caixa(1.25, .05, .04, '#8f96b8', x, topo - .7, F + .2);
    caixa(1.25, alto - 1.55, .08, porta ? '#6470c0' : '#323a78', x, base + .12 + (alto - 1.55) / 2, F + .15);
    if (!porta && i % 2) disco(.3, '#c9c6bd', x, 1.5, F + .04); // óculos do porão
  }
  for (const lado of [-1, 1]) caixa(.45, H, .45, '#eeece4', lado * L / 2, H / 2 + .4, F); // cunhais
  // busto dourado ao lado da porta e arbustos na frente
  caixa(.7, 1.2, .7, PEDRA, 3.9, 1, F + 1.2); caixa(.8, .55, .45, '#d4a52a', 3.9, 1.85, F + 1.2); peca(new THREE.SphereGeometry(.28, 8, 6), '#d4a52a', 3.9, 2.4, F + 1.2);
  for (let x = -L / 2 + .6; x < L / 2; x += 1.5) peca(new THREE.SphereGeometry(.38, 6, 5), VERDE, x, .55, F + 1.9);
  g.rotation.y = Math.atan2(c.fx, c.fy); // a fachada (+z) vira para (fx, fy)
  g.scale.setScalar(1.3);
  return g;
}

// Posto Petrobras: ponto do Google Maps, de frente (fx, fy) para a Avenida Celestino Campos Coelho. Desenho simples, sem foto.
const POSTO = { x: 13, y: -244, fx: .91, fy: -.42 };
function posto(p) {
  const g = new THREE.Group(), material = {};
  const peca = (geo, cor, x, y, z) => { const o = new THREE.Mesh(geo, (material[cor] ||= new THREE.MeshLambertMaterial({ color: cor }))); o.position.set(x, y, z); g.add(o); return o; };
  const caixa = (w, h, d, cor, x, y, z) => peca(new THREE.BoxGeometry(w, h, d), cor, x, y, z);
  const VERDE = '#00854a', AMARELO = '#ffcc00', BRANCO = '#f7f7f2';
  caixa(18, 1.6, 17, '#8d918f', 0, -.5, -2.5); // pátio
  for (const x of [-4, 4]) { caixa(.6, 5, .6, BRANCO, x, 2.8, .5); caixa(1, 1.8, .8, AMARELO, x, 1.2, 2); } // pilares e bombas
  caixa(14, 1, 9, VERDE, 0, 5.8, .5); caixa(14.2, .3, 9.2, AMARELO, 0, 5.2, .5); // cobertura
  caixa(11, 3.6, 4.5, BRANCO, 0, 2.1, -8); // loja
  g.rotation.y = Math.atan2(p.fx, p.fy);
  g.scale.setScalar(1.2);
  return g;
}

// Rodoviária: centro, comprimento, largura e direção do prédio do terminal no OpenStreetMap (way 490770970)
const RODOVIARIA = { x: -297.6, y: 264.5, ux: .095, uy: .995, comp: 33, larg: 16 };
// Desenho simples, sem foto de referência: salão de um lado, plataforma coberta sobre pilares do lado da rua e um ônibus parado.
function rodoviaria(r) {
  const g = new THREE.Group(), L = r.comp, W = r.larg, material = {};
  const peca = (geo, cor, x, y, z) => { const o = new THREE.Mesh(geo, (material[cor] ||= new THREE.MeshLambertMaterial({ color: cor }))); o.position.set(x, y, z); g.add(o); return o; };
  const caixa = (w, h, d, cor, x, y, z) => peca(new THREE.BoxGeometry(w, h, d), cor, x, y, z);
  caixa(L + 2, .4, W + 3, '#c9c2b4', 0, .2, 0); // calçada
  caixa(L, 4.2, W * .45, '#f4efe2', 0, 2.5, -W * .275); // salão
  caixa(L + .2, 1, W * .45 + .2, '#2f6fb5', 0, .9, -W * .275);
  for (let x = -L / 2 + 3; x < L / 2 - 1; x += 4.5) caixa(2.2, 2, .2, '#3b5a78', x, 2.4, -W * .05);
  for (let x = -L / 2 + 1; x <= L / 2 - 1; x += (L - 2) / 6) caixa(.45, 4.6, .45, '#e8e4da', x, 2.7, W / 2 - .8); // pilares
  caixa(L + 2, .5, W + 2, '#b4532f', 0, 5.2, 0); // cobertura
  caixa(L - 2, .5, W * .5, '#9c4527', 0, 5.65, 0);
  caixa(L * .45, 1.1, .3, '#12833f', 0, 5.2, W / 2 + 1.1); // faixa da frente
  // ônibus encostado na plataforma
  const z = W / 2 + 3.2;
  caixa(11, 2.7, 2.8, '#ffc21a', -4, 2.2, z); caixa(10, 1, 2.9, '#2c3a48', -3.8, 2.7, z); caixa(11.1, .25, 2.9, '#f4f4f0', -4, 3.65, z);
  const roda = new THREE.CylinderGeometry(.65, .65, 3, 10);
  for (const x of [-7.8, -.6]) peca(roda, '#26231f', x, .85, z).rotation.x = Math.PI / 2;
  g.rotation.y = Math.atan2(-r.uy, r.ux);
  g.scale.setScalar(1.15);
  return g;
}

// Mercado Municipal: quadra de quatro alas com pátio no meio, portas em arco e telhado de barro
function mercadao(m, telhadoGeo) {
  const g = new THREE.Group(), L = Math.max(30, Math.min(m.comp, 44)), W = Math.max(28, Math.min(m.larg, 40)), H = 6, ala = 8.5;
  const mat = cor => new THREE.MeshLambertMaterial({ color: cor, flatShading: true, side: THREE.DoubleSide });
  const caixa = (w, h, d, cor, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(cor)); o.position.set(x, y, z); g.add(o); return o; };
  caixa(L - 1, .3, W - 1, '#cdbfa3', 0, .2, 0); // pátio
  const lados = [[L, ala, 0, (W - ala) / 2], [L, ala, 0, -(W - ala) / 2], [W - ala * 2, ala, (L - ala) / 2, 0, true], [W - ala * 2, ala, -(L - ala) / 2, 0, true]];
  for (const [c, l, x, z, virado] of lados) {
    const a = new THREE.Group(); a.position.set(x, 0, z); if (virado) a.rotation.y = Math.PI / 2; g.add(a);
    const parede = new THREE.Mesh(new THREE.BoxGeometry(c, H, l), mat('#fdf6e3')); parede.position.y = H / 2; a.add(parede);
    const barra = new THREE.Mesh(new THREE.BoxGeometry(c + .2, 1, l + .2), mat('#e0a526')); barra.position.y = .5; a.add(barra);
    const t = new THREE.Mesh(telhadoGeo, mat('#b4532f')); t.position.y = H; t.scale.set(c + (virado ? ala * 1.6 : 1.4), 3.6, l + 1.4); a.add(t);
    const vaos = Math.floor(c / 4.6);
    for (let i = 0; i < vaos; i++) for (const f of [1, -1]) { // portas em arco
      const px = (i - (vaos - 1) / 2) * (c / vaos);
      const porta = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, .3), mat('#2f6fb5')); porta.position.set(px, 1.6, f * (l / 2 + .05)); a.add(porta);
      const arco = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .3, 12), mat('#2f6fb5')); arco.rotation.x = Math.PI / 2; arco.position.set(px, 3.2, f * (l / 2 + .05)); a.add(arco);
    }
  }
  g.rotation.y = Math.atan2(-m.uy, m.ux);
  g.scale.setScalar(1.25);
  return g;
}
