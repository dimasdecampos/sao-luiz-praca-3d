// Câmera livre, para fazer cenas: ela se solta do boneco, desliza para os lados, sobe, desce e gira em volta de qualquer ponto da praça.
// Computador: botão direito arrasta de lado, WASD ou setas deslizam, Q e E descem e sobem (Shift: mais rápido). Celular: dois dedos deslizam.
import * as THREE from 'three';

const LONGE = 75; // metros do coreto: até onde o ponto de mira vai (depois disso não há mais casas)
const TETO = 25; // metros acima do chão

// chao(x, z): altura do piso; boneco(): onde está o meu boneco (altura do peito); mudou(sim): entrou ou saiu
export function cameraLivre(area, { camera, controles, foto, centro, chao, boneco, mudou }) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const abrir = novo('button', 'chip', area.querySelector('.vista-topo'), '🎥'); abrir.title = 'Câmera livre'; abrir.setAttribute('aria-label', 'Câmera livre'); abrir.setAttribute('aria-pressed', false);
  novo('span', 'so-largo', abrir, 'Câmera');
  const barra = novo('div', 'camera-barra', area); barra.hidden = true; barra.setAttribute('role', 'toolbar'); barra.setAttribute('aria-label', 'Câmera livre');
  const toque = matchMedia('(pointer: coarse)').matches;
  novo('p', 'camera-dica', barra, toque ? 'Toque em algo para girar em volta. Dois dedos deslizam.' : 'Clique em algo para girar em volta. Botão direito ou WASD desliza, Q e E mudam a altura.');
  let solta = false, foco = null;
  const segurando = new Set(), frente = new THREE.Vector3(), anda = new THREE.Vector3();

  // move a câmera e o ponto de mira juntos: a direção e a distância não mudam
  function deslizar(lado, fundo, alto) {
    camera.getWorldDirection(frente); frente.y = 0; if (frente.lengthSq() < 1e-6) frente.set(0, 0, -1); frente.normalize();
    anda.set(-frente.z * lado + frente.x * fundo, alto, frente.x * lado + frente.z * fundo);
    controles.target.add(anda); camera.position.add(anda); foco = null;
  }
  // zoom: aproxima (k < 1) ou afasta (k > 1) a câmera do ponto de mira, sem passar dos limites dos controles
  function zoom(k) {
    const d = camera.position.distanceTo(controles.target), nova = THREE.MathUtils.clamp(d * k, controles.minDistance, controles.maxDistance);
    camera.position.sub(controles.target).setLength(nova).add(controles.target);
  }
  const botao = (rotulo, nome, qual) => {
    const b = novo('button', 'chip', barra, rotulo); b.title = nome; b.setAttribute('aria-label', nome);
    const larga = () => segurando.delete(qual);
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.setPointerCapture(ev.pointerId); segurando.add(qual); });
    for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(e, larga);
    b.addEventListener('contextmenu', ev => ev.preventDefault()); // segurar no celular não abre o menu
    b.addEventListener('click', ev => { if (ev.detail !== 0) return; if (qual === 'mais' || qual === 'menos') zoom(qual === 'mais' ? .8 : 1.25); else deslizar(qual === 'd' ? 1 : qual === 'e' ? -1 : 0, 0, qual === 'cima' ? .5 : qual === 'baixo' ? -.5 : 0); }); // pelo teclado: um passo
  };
  botao('◀', 'Deslizar para a esquerda', 'e'); botao('▶', 'Deslizar para a direita', 'd'); botao('▲', 'Subir', 'cima'); botao('▼', 'Descer', 'baixo'); botao('➕', 'Aproximar (zoom)', 'mais'); botao('➖', 'Afastar (zoom)', 'menos');
  const bGirar = novo('button', 'chip', barra, '🔄 Girar'); bGirar.title = 'Girar sozinha em volta do ponto';
  const girar = sim => { controles.autoRotate = sim; controles.autoRotateSpeed = 1.6; bGirar.setAttribute('aria-pressed', sim); };
  bGirar.addEventListener('click', () => { girar(!controles.autoRotate); bGirar.blur(); });
  const bBoneco = novo('button', 'chip', barra, '🧍 Boneco'); bBoneco.title = 'Mirar no meu boneco'; bBoneco.addEventListener('click', () => { mirar(boneco()); bBoneco.blur(); });
  novo('button', 'chip', barra, '📷 Foto').addEventListener('click', ev => { ev.currentTarget.blur(); foto(); });
  // só a cena na tela, para gravar; um toque (ou Esc) traz os botões de volta
  const volta = novo('p', 'camera-volta', area, 'Toque na tela para os botões voltarem'); volta.hidden = true;
  const esconder = sim => { area.classList.toggle('so-cena', sim); volta.hidden = !sim; };
  const mostrar = () => { const estava = area.classList.contains('so-cena'); esconder(false); return estava; };
  const bEsconder = novo('button', 'chip', barra, '🙈 Esconder'); bEsconder.title = 'Esconder os botões para gravar a cena'; bEsconder.addEventListener('click', () => { bEsconder.blur(); esconder(true); });
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && solta && !area.querySelector('.vista-foto') && !mostrar()) soltar(false); });
  novo('button', 'chip', barra, '✕ Sair').addEventListener('click', () => soltar(false));
  abrir.addEventListener('click', () => { soltar(!solta); abrir.blur(); });

  const mirar = p => { foco = p.clone(); };
  function soltar(sim) {
    if (sim === solta) return;
    solta = sim; foco = null; esconder(false); segurando.clear(); girar(false);
    controles.enablePan = sim; controles.screenSpacePanning = false; controles.minDistance = sim ? 1.5 : 3.5; // o arrasto de lado corre rente ao chão; a altura tem os seus botões
    barra.hidden = !sim; abrir.setAttribute('aria-pressed', sim); area.classList.toggle('camera-solta', sim); mudou(sim);
  }
  addEventListener('blur', () => segurando.clear());
  controles.addEventListener('start', () => { foco = null; });

  return {
    get solta() { return solta; }, soltar, mirar, mostrar,
    // teclas: as que estão apertadas (cidade.js)
    quadro(dt, teclas) {
      const tem = q => (teclas.has(q) || segurando.has(q) ? 1 : 0), alvo = controles.target;
      const lado = tem('d') - tem('e'), fundo = tem('f') - tem('t'), alto = tem('cima') - tem('baixo');
      if (lado || fundo || alto) {
        const v = dt * THREE.MathUtils.clamp(camera.position.distanceTo(alvo) * .45, 2.5, 22) * (teclas.has('correr') ? 2.5 : 1); // de longe, passos maiores
        deslizar(lado * v, fundo * v, alto * v * .6);
      }
      const perto = tem('mais') - tem('menos'); if (perto) zoom(Math.exp(-perto * dt * 1.4)); // segurando + ou −: o zoom anda sem parar
      if (foco) { alvo.lerp(foco, 1 - Math.exp(-dt * 5)); if (alvo.distanceTo(foco) < .01) foco = null; } // só o olhar vira: a câmera fica onde está
      // o ponto de mira não sai da praça nem entra no chão; a câmera vai junto, para a cena não girar sozinha
      anda.copy(alvo);
      const dx = alvo.x - centro.x, dz = alvo.z - centro.z, r = Math.hypot(dx, dz); if (r > LONGE) { alvo.x = centro.x + dx / r * LONGE; alvo.z = centro.z + dz / r * LONGE; }
      const y = chao(alvo.x, alvo.z); alvo.y = THREE.MathUtils.clamp(alvo.y, y + .3, y + TETO);
      if (!foco) camera.position.add(anda.subVectors(alvo, anda));
    },
  };
}
