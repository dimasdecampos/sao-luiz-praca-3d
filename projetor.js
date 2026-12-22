// O cinema do coreto: um projetor de rolo e um telão, com "A Dor da Saudade", de Elpídio dos Santos, que dá nome ao coreto.
// O vídeo é o do YouTube (a música tem direitos autorais; o jogo não guarda cópia) e só começa quando a pessoa pede. O tocador fica
// numa camada atrás do desenho 3D, na posição exata do telão, e o telão é um "buraco" no desenho: quem passa na frente tapa o vídeo.
// Cada um vê no seu aparelho.
import * as THREE from 'three';

const VIDEOS = [
  { id: '0TxlnN5Xk6Q', quem: 'Mazzaropi' },
  { id: 'alExOmm_m88', quem: 'Paranga e Renato Teixeira' },
];
const YOUTUBE = 'https://www.youtube-nocookie.com';
const PERTO = 5, LONGE = 30; // metros: até onde aparece o botão; de onde em diante o vídeo faz pausa
const L = 4, A = 2.25, PX = 640; // o telão em metros (16:9) e a largura do tocador em pixels
const FUNDO = 3.7, PE = 1; // do projetor ao telão; do piso à beira de baixo do telão

// x, z, chao: o meio do piso do coreto; frente: [x, z] para onde o telão está virado (a escada)
// tocando(sim): o filme ligou ou desligou; assistindo(sim): a câmera passou a girar em volta do telão ou voltou para o boneco; ir(x, z): leva o boneco
export function projetor(cena, area, tela3d, { x, z, chao, frente, tocando, assistindo, ir }) {
  const [fx, fz] = frente, ponto = (f, l) => [x + fx * f + fz * l, z + fz * f - fx * l]; // f metros para a frente, l para o lado
  const g = new THREE.Group(); g.position.set(x, chao, z); g.rotation.y = Math.atan2(fx, fz); cena.add(g); // +z do grupo é a frente
  const tinta = (cor, mais) => new THREE.MeshLambertMaterial({ color: cor, ...mais }), ferro = tinta('#2b2c2f'), cinza = tinta('#6f7276'), latao = tinta('#c99a3a'), madeira = tinta('#6b3f22');
  const peca = (geo, cor, px, py, pz, pai = g) => { const o = new THREE.Mesh(geo, cor); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const cil = (r1, r2, h, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n), caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c);

  // ---------- o projetor: mesinha, corpo, lente virada para o telão (-z) e os dois rolos ----------
  for (const a of [-1, 1]) for (const b of [-1, 1]) peca(cil(.025, .02, .66, 6), madeira, a * .2, .33, b * .26);
  peca(caixa(.5, .04, .64), madeira, 0, .68, 0);
  peca(caixa(.2, .26, .34), cinza, 0, .83, 0);
  peca(cil(.05, .06, .2), ferro, 0, .87, -.26).rotation.x = Math.PI / 2;
  peca(cil(.056, .056, .02), latao, 0, .87, -.35).rotation.x = Math.PI / 2;
  const rolos = [[1.12, -.16], [1.05, .22]].map(([y, pz]) => {
    peca(caixa(.03, .3, .04), ferro, .09, y - .13, pz * .8);
    const r = new THREE.Group(); r.position.set(.13, y, pz); g.add(r);
    peca(cil(.09, .09, .035, 16), tinta('#17161a'), 0, 0, 0, r).rotation.z = Math.PI / 2; // o filme enrolado
    peca(new THREE.TorusGeometry(.16, .012, 6, 24), cinza, 0, 0, 0, r).rotation.y = Math.PI / 2;
    for (let k = 0; k < 3; k++) peca(caixa(.015, .32, .025), cinza, .02, 0, 0, r).rotation.x = k * Math.PI / 3;
    return r;
  });

  // ---------- o telão: armação, pano (branco desligado, "buraco" ligado) e o avesso ----------
  const yT = PE + A / 2;
  for (const l of [-1, 1]) { peca(cil(.035, .035, PE + A + .1, 8), ferro, l * (L / 2 + .06), (PE + A + .1) / 2, -FUNDO); peca(caixa(.08, .05, .8), ferro, l * (L / 2 + .06), .025, -FUNDO); }
  for (const y of [PE - .05, PE + A + .05]) peca(caixa(L + .2, .07, .06), ferro, 0, y, -FUNDO);
  const plano = new THREE.PlaneGeometry(L, A), pano = peca(plano, tinta('#f4f1e8'), 0, yT, -FUNDO);
  const buraco = peca(plano, new THREE.MeshBasicMaterial({ color: 0, opacity: 0, blending: THREE.NoBlending, fog: false }), 0, yT, -FUNDO); buraco.castShadow = false; buraco.visible = false;
  peca(plano, tinta('#d8d4c8'), 0, yT, -FUNDO - .02).rotation.y = Math.PI;
  // o facho de luz, da lente às quatro pontas do telão
  const o = [0, .87, -.37], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * L / 2, yT + b * A / 2, -FUNDO + .03]);
  const luz = new THREE.BufferGeometry(); luz.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((p, i) => [...o, ...p, ...q[(i + 1) % 4]]), 3));
  const facho = new THREE.Mesh(luz, new THREE.MeshBasicMaterial({ color: '#fff3cf', transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false, fog: false })); facho.visible = false; g.add(facho);
  g.updateMatrixWorld(true);

  // ---------- botões e tocador ----------
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const camada = document.createElement('div'); camada.className = 'vista-projecao'; tela3d.before(camada); // atrás do desenho
  const bVer = novo('button', 'chip vista-projetor', area, ''); bVer.hidden = true;
  const barra = novo('div', 'projetor-barra', area); barra.hidden = true; barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Cinema do coreto');
  novo('p', 'projetor-nome', barra, 'A Dor da Saudade, de Elpídio dos Santos');
  let quadroYT = null, ligado = false, vendo = false, volume = -1, pausado = false, vez = 0, desliza = false;
  const mandar = (func, ...args) => quadroYT?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), YOUTUBE);
  const escolhas = VIDEOS.map((v, i) => { const b = novo('button', 'chip', barra, v.quem); b.addEventListener('click', () => passar(i)); return b; });
  // os controles do YouTube (pausar, avançar, volume): enquanto ligado, o toque vai para o tocador em vez de girar a câmera
  const bMexer = novo('button', 'chip', barra, '⏯ Controles do vídeo');
  const mexer = sim => { area.classList.toggle('mexendo', sim); bMexer.setAttribute('aria-pressed', sim); if (sim) desliza = true; };
  bMexer.addEventListener('click', () => mexer(!area.classList.contains('mexendo')));
  novo('button', 'chip', barra, '🚶 Voltar a passear').addEventListener('click', () => ver(false));
  novo('button', 'chip', barra, '✕ Desligar').addEventListener('click', desligar);

  function passar(i) {
    const v = VIDEOS[i]; quadroYT = document.createElement('iframe');
    quadroYT.src = `${YOUTUBE}/embed/${v.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    quadroYT.title = `A Dor da Saudade, com ${v.quem}`; quadroYT.allow = 'autoplay; encrypted-media; picture-in-picture'; quadroYT.referrerPolicy = 'strict-origin-when-cross-origin';
    quadroYT.width = PX; quadroYT.height = PX * A / L;
    camada.replaceChildren(quadroYT); volume = -1; pausado = false;
    escolhas.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  }
  // a câmera vai para a frente do telão e passa a girar em volta dele, ou volta para o boneco
  function ver(sim) {
    if (vendo === sim) return;
    vendo = desliza = sim; mexer(false); barra.hidden = !sim; area.classList.toggle('assistindo', sim);
    if (!sim) document.activeElement?.blur(); // o teclado volta para o jogo
    assistindo(sim);
  }
  function abrir() {
    ir(...ponto(.2, 2)); // o boneco fica ao lado do projetor, fora da frente do telão
    if (!ligado) { ligado = true; pano.visible = false; buraco.visible = facho.visible = true; passar(0); tocando(true); }
    ver(true);
  }
  function desligar() {
    ligado = false; pano.visible = true; buraco.visible = facho.visible = false; quadroYT = null; camada.replaceChildren();
    tocando(false); ver(false);
  }
  bVer.addEventListener('click', abrir);

  // leva o tocador para cima do telão: pixels do tocador → metros → tela (a mesma conta que a câmera faz com o desenho)
  const meio = new THREE.Vector3(0, yT, -FUNDO).applyMatrix4(g.matrixWorld), dir = new THREE.Vector3(fx, 0, fz), v = new THREE.Vector3(), m = new THREE.Matrix4(), t = new THREE.Matrix4();
  function encaixar(camera) {
    const afrente = v.copy(meio).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) > .5 && v.dot(dir) < 0; // telão na frente da câmera, pelo lado certo
    quadroYT.style.visibility = afrente ? 'visible' : 'hidden'; if (!afrente) return;
    const W = area.clientWidth, H = area.clientHeight, e = L / PX;
    m.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 1, 0, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(buraco.matrixWorld)
      .multiply(t.set(e, 0, 0, -L / 2, 0, -e, 0, A / 2, 0, 0, e, 0, 0, 0, 0, 1));
    const n = m.elements, w = n[15]; quadroYT.style.transform = `matrix3d(${n.map(k => +(k / w).toFixed(9)).join(',')})`;
  }

  const longe = p => Math.hypot(p.x - x, p.z - z), olho = new THREE.Vector3();
  return {
    grupo: g, abrir, sair: () => ver(false),
    get vendo() { return vendo; },
    get deslizando() { return desliza; },
    perto: p => longe(p) < PERTO,
    obstaculos: [{ x, z, r: .6 }, ...[-1.8, -1.2, -.6, 0, .6, 1.2, 1.8].map(l => { const [ox, oz] = ponto(-FUNDO, l); return { x: ox, z: oz, r: .45 }; })],
    diante: ponto(1.2, 0),
    eh(obj) { for (; obj; obj = obj.parent) if (obj === g) return true; return false; },
    soltar() { desliza = false; }, // a pessoa arrastou: a câmera é dela
    // assistindo: a câmera desliza até caber o telão inteiro; dali em diante gira e aproxima em volta dele (alvo = o centro da órbita)
    camera(camera, alvo, dt) {
      const tg = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), d = Math.max(A / 2 / tg, L / 2 / tg / camera.aspect) * 1.35, k = Math.min(1, dt * 4);
      alvo.lerp(meio, k); if (!desliza) return;
      camera.position.lerp(olho.copy(meio).addScaledVector(dir, d), k);
      if (camera.position.distanceTo(olho) < .02) desliza = false;
    },
    // a cada quadro, depois de desenhar: p = onde está o boneco
    quadro(camera, dt, p) {
      const d = longe(p);
      bVer.hidden = vendo || d > PERTO; if (!bVer.hidden) bVer.textContent = ligado ? '🎬 Ver o telão de perto' : '🎬 Ver o filme no telão';
      if (!ligado) return;
      encaixar(camera); if (!pausado) for (const r of rolos) r.rotation.x -= dt * 3;
      // o som diminui com a distância; longe demais, pausa e continua quando a pessoa volta
      if ((vez += dt) < .4) return; vez = 0;
      const fora = !vendo && d > LONGE;
      if (fora !== pausado) { pausado = fora; mandar(fora ? 'pauseVideo' : 'playVideo'); }
      const alto = vendo ? 100 : Math.round(100 * Math.max(.1, Math.min(1, 1 - (d - 5) / (LONGE - 5))));
      if (Math.abs(alto - volume) > 2) { volume = alto; mandar('setVolume', alto); }
    },
  };
}
