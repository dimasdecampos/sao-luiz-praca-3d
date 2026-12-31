// Câmera livre, para fazer cenas: ela se solta do boneco, desliza para os lados, sobe, desce e gira em volta de qualquer ponto da praça.
// Perto do chão ela abre no jeito do fotógrafo (👀 Olhar daqui): fica onde foi posta e o arrasto vira só o olhar, para qualquer lado.
// Computador: Shift (ou botão direito) arrasta de lado, WASD ou setas deslizam, Q e E descem e sobem (Shift: mais rápido). Celular: dois dedos deslizam.
import * as THREE from 'three';
import { rotular } from './icones.js';
import { grausDe } from './lentes.js';

const LONGE = 92; // metros do coreto: até onde o ponto de mira vai (até o altar da Matriz)
const TETO = 25; // metros acima do chão (com a cidade em volta, vai até CEU)
const PERTO = .05, CEU = 300, FORA = 150; // olhando daqui: a mira anda colada na frente da câmera; até onde sobe e até onde vai (metros)
const PASSOS = [3, 5, 8]; // segundos de um ângulo ao outro (o botão ⏱ alterna)
// lentes, em mm (quadro cheio, 24 mm de altura): menos mm, mais campo de visão. A do jogo (55 graus na vertical) dá 23 mm
const PADRAO = 12 / Math.tan(THREE.MathUtils.degToRad(55 / 2));
const LENTES = [[10, 'abre tudo; as beiradas esticam'], [14, 'abre bem o campo de visão'], [20, 'campo aberto'], [PADRAO, 'a normal do jogo'], [35, 'um pouco mais fechada'], [50, 'fechada, como num retrato'], [85, 'traz o fundo para perto']];
const LARGAS = [[10, 'a mais aberta de todas'], [12, 'bem aberta, a clássica da arquitetura'], [14, 'bem aberta'], [16, 'aberta, boa para fachadas'], [20, 'aberta, boa para paisagem'], [24, 'aberta, boa para ruas'], [28, 'pouco aberta, boa com gente']]; // as da grande angular
const GUARDADOS = 'jogo3d-angulos', MAX = 20; // os ângulos ficam só neste aparelho

// chao(x, z): altura do piso; boneco(): onde está o meu boneco (altura do peito); mudou(sim): entrou ou saiu
// miniatura(): promessa da foto pequena do próximo quadro, para a fila de cenas
// manter: ao sair, a lente escolhida continua, para andar pela praça com ela (no roteiro dos filmes, não)
// lugares: [[rótulo, levar()]]: põe o boneco lá e devolve (ou promete) o rumo dele; semMarcas(sim): esconde os anéis do chão enquanto grava
export function cameraLivre(area, { camera, controles, foto, miniatura, centro, chao, boneco, telao, mudou, lugares, semMarcas, alcance = () => 0, manter = true }) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const abrir = rotular(novo('button', 'chip abre-camera', area.querySelector('.vista-topo')), 'camera', 'Câmera'); abrir.title = 'Câmera livre'; abrir.setAttribute('aria-label', 'Câmera livre'); abrir.setAttribute('aria-pressed', false);
  const barra = novo('div', 'camera-barra folha', area.querySelector('.base')); barra.hidden = true; barra.setAttribute('role', 'toolbar'); barra.setAttribute('aria-label', 'Câmera livre');
  // três abas: mover a câmera, as lentes e as cenas guardadas; foto, esconder e sair ficam sempre à mão
  const cab = novo('div', 'camera-cab', barra), abas = novo('div', 'abas', cab); abas.setAttribute('role', 'group'); abas.setAttribute('aria-label', 'Controles da câmera');
  const toque = matchMedia('(pointer: coarse)').matches;
  const dica = novo('p', 'camera-dica', barra), GIRANDO = toque ? 'Toque em algo para girar em volta. Dois dedos deslizam.' : 'Clique em algo para girar em volta. Shift e arrastar (ou WASD) desliza, Q e E mudam a altura.'; let DICA = GIRANDO; dica.textContent = DICA;
  const OLHANDO = toque ? 'Arraste para olhar em volta. Os botões ou dois dedos levam a câmera. Toque em algo para girar em volta dele.' : 'Arraste para olhar em volta. WASD anda, Q e E mudam a altura, a roda do mouse avança. Clique em algo para girar em volta dele.';
  const paineis = ['mover', 'lente', 'cenas'].map(n => novo('div', `camera-painel camera-${n}`, barra)), [pMover, pLente, pCenas] = paineis, setas = novo('div', 'camera-setas', pMover);
  const bAbas = ['Mover', 'Lentes', 'Cenas'].map((n, i) => { const b = novo('button', 'aba', abas, n); b.addEventListener('click', () => { b.blur(); if (levando) levar(false); aba(i); }); return b; });
  const aba = i => { bAbas.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); paineis.forEach((p, n) => { p.hidden = n !== i; }); }; aba(0);
  const acaoCab = (desenho, nome) => { const b = rotular(novo('button', 'redondo', cab), desenho); b.title = nome; b.setAttribute('aria-label', nome); return b; };
  let solta = false, foco = null;
  const segurando = new Set(), frente = new THREE.Vector3(), anda = new THREE.Vector3();

  const teto = () => (alcance() ? CEU : TETO), maisLonge = () => (alcance() ? 300 : 140); // com as ruas em volta montadas, o voo é da cidade inteira
  // move a câmera e o ponto de mira juntos: a direção e a distância não mudam
  function deslizar(lado, fundo, alto) {
    camera.getWorldDirection(frente); frente.y = 0; if (frente.lengthSq() < 1e-6) frente.set(0, 0, -1); frente.normalize();
    anda.set(-frente.z * lado + frente.x * fundo, alto, frente.x * lado + frente.z * fundo);
    controles.target.add(anda); camera.position.add(anda); foco = null;
  }
  // zoom: aproxima (k < 1) ou afasta (k > 1) a câmera do ponto de mira, sem passar dos limites dos controles
  function zoom(k, metros = 3) {
    if (olhando) { camera.getWorldDirection(anda).multiplyScalar(-Math.log(k) * Math.max(metros, Math.min(60, altura() * .5))); camera.position.add(anda); controles.target.add(anda); return; } // olhando daqui: anda para a frente ou para trás
    const d = camera.position.distanceTo(controles.target), nova = THREE.MathUtils.clamp(d * k, controles.minDistance, controles.maxDistance);
    camera.position.sub(controles.target).setLength(nova).add(controles.target);
  }
  // olhar daqui: a mira fica colada na câmera, e girar em volta dela é virar o olhar sem sair do lugar
  let olhando = false, longe = 8; // longe: a que distância a mira volta a ficar
  const altura = () => camera.position.y - chao(camera.position.x, camera.position.z);
  const mirarA = d => { camera.getWorldDirection(frente); controles.target.copy(camera.position).addScaledVector(frente, d); };
  const ateOChao = d => { camera.getWorldDirection(frente); return frente.y < -.01 ? THREE.MathUtils.clamp((altura() - .4) / -frente.y, 1.5, d) : d; }; // sem passar do piso
  function olhar(sim) {
    if (sim !== olhando) {
      olhando = sim; foco = null; camera.lookAt(controles.target);
      if (sim) { longe = THREE.MathUtils.clamp(camera.position.distanceTo(controles.target), 3, maisLonge() * .8); mirarA(PERTO); } else if (camera.position.distanceTo(controles.target) < .5) mirarA(ateOChao(Math.max(longe, Math.min(maisLonge() * .8, altura() * 2)))); // do alto, gira em volta do que está no meio da tela
      if (!sim) { controles.rotateSpeed = controles.panSpeed = 1; }
    }
    controles.minDistance = sim ? .005 : solta ? 1.5 : 3.5; controles.maxDistance = sim ? .5 : maisLonge();
    DICA = sim ? OLHANDO : GIRANDO; bOlhar.setAttribute('aria-pressed', sim);
  }
  // depois de ir para um ângulo: olhando para a frente, ou onde a mira não pode ficar, a câmera fica solta
  const conforme = () => { const a = controles.target; olhar(altura() < 8 || Math.hypot(a.x - centro.x, a.z - centro.z) > LONGE + alcance() || a.y < chao(a.x, a.z) + .3 || a.y > chao(a.x, a.z) + teto()); };
  const botao = (rotulo, nome, qual) => {
    const b = rotular(novo('button', 'chip', setas), rotulo); b.title = nome; b.setAttribute('aria-label', nome);
    const larga = () => segurando.delete(qual);
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.setPointerCapture(ev.pointerId); segurando.add(qual); });
    for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(e, larga);
    b.addEventListener('contextmenu', ev => ev.preventDefault()); // segurar no celular não abre o menu
    b.addEventListener('click', ev => { if (ev.detail !== 0) return; if (qual === 'mais' || qual === 'menos') zoom(qual === 'mais' ? .8 : 1.25); else deslizar(qual === 'd' ? 1 : qual === 'e' ? -1 : 0, 0, qual === 'cima' ? .5 : qual === 'baixo' ? -.5 : 0); }); // pelo teclado: um passo
  };
  botao('esquerda', 'Deslizar para a esquerda', 'e'); botao('direita', 'Deslizar para a direita', 'd'); botao('cima', 'Subir', 'cima'); botao('baixo', 'Descer', 'baixo'); botao('aproximar', 'Aproximar (zoom)', 'mais'); botao('afastar', 'Afastar (zoom)', 'menos');
  const bOlhar = rotular(novo('button', 'chip', pMover), 'olhar', 'Olhar daqui'); bOlhar.title = 'A câmera fica onde está e o arrasto vira só o olhar'; bOlhar.setAttribute('aria-pressed', false);
  bOlhar.addEventListener('click', () => { bOlhar.blur(); parar(); if (levando) levar(false); olhar(!olhando); dica.textContent = DICA; });
  const bGirar = rotular(novo('button', 'chip', pMover), 'girar', 'Girar sozinha'); bGirar.title = 'Girar sozinha em volta do ponto';
  const girar = sim => { controles.autoRotate = sim; controles.autoRotateSpeed = 1.6; bGirar.setAttribute('aria-pressed', sim); };
  bGirar.addEventListener('click', () => { const sim = !controles.autoRotate; if (sim && olhando && altura() > 8) { olhar(false); dica.textContent = DICA; } girar(sim); bGirar.blur(); });
  const bBoneco = rotular(novo('button', 'chip', pMover), 'mirar', 'Mirar no boneco'); bBoneco.title = 'Mirar no meu boneco'; bBoneco.addEventListener('click', () => { mirar(boneco()); bBoneco.blur(); });
  // levar o boneco: o toque no chão manda ele andar (cidade.js), e a câmera vai junto, do mesmo ângulo; os lugares prontos levam na hora
  const bLevar = rotular(novo('button', 'chip', pMover), 'andar', 'Levar o boneco'); bLevar.title = 'Tocar no chão para o boneco ir até lá, com a câmera junto';
  let levando = false; const ondeEstava = new THREE.Vector3();
  function levar(sim) {
    levando = sim; bLevar.setAttribute('aria-pressed', sim); destinos.hidden = !sim; if (sim) aba(0); area.classList.toggle('levando', sim);
    dica.textContent = sim ? `${toque ? 'Toque' : 'Clique'} no chão: o boneco anda até lá e a câmera vai junto.` : DICA; rotular(bLevar, sim ? 'pronto' : 'andar', sim ? 'Pronto' : 'Levar o boneco');
    if (sim) { ondeEstava.copy(boneco()); mirar(ondeEstava); }
  }
  bLevar.addEventListener('click', () => { levar(!levando); bLevar.blur(); });
  acaoCab('foto', 'Tirar foto').addEventListener('click', ev => { ev.currentTarget.blur(); foto(); });
  const destinos = novo('div', 'camera-cena', pMover); destinos.hidden = true;
  for (const { nome: rotulo, por } of lugares) novo('button', 'chip', destinos, rotulo).addEventListener('click', async ev => {
    ev.currentTarget.blur(); const rumo = await por(); if (rumo === undefined || !solta) return;
    girar(false); olhar(false); foco = null; ondeEstava.copy(boneco()); controles.target.copy(ondeEstava); // a câmera aparece atrás dele, um pouco de lado
    camera.position.set(-Math.sin(rumo + .35) * 5.5, 1.3, -Math.cos(rumo + .35) * 5.5).add(ondeEstava);
  });
  // ---------- cena: ângulos guardados e a passagem automática entre eles ----------
  // cada ângulo: posição da câmera, ponto de mira, lente, olho de peixe e grande angular (os guardados antes não têm os últimos: lente normal, sem eles). O décimo número, 1, diz que a lente vale também na grande angular: antes ela era sempre de 12 mm
  const um = a => Array.isArray(a) && (a.length === 6 || (a.length >= 7 && a.length <= 10 && a.slice(7).every(k => k >= 0 && k <= 1) && a[6] >= 8 && a[6] <= 200)) && a.every(Number.isFinite);
  let angulos = [], passo = 1, cena = null; // cena: a passagem que está tocando
  try { angulos = (JSON.parse(localStorage.getItem(GUARDADOS)) || []).filter(um).slice(0, MAX).map(a => (a.length === 9 && a[8] > .5 ? [...a.slice(0, 6), 12, a[7], a[8], 1] : a)); } catch { /* sem armazenamento */ }
  // a lente: trocada no botão, ela desliza até a nova; a câmera não sai do lugar
  let lente = PADRAO, lenteAgora = PADRAO, peixe = 0, peixeAgora = 0, grande = 0, grandeAgora = 0; // a escolhida e a que está na câmera neste quadro; peixe: o olho de peixe, de 0 a 1, com qualquer lente; grande: a grande angular, de 0 a 1, com a lente escolhida na fila dela
  const filaLentes = novo('div', 'camera-cena camera-numeros camera-lentes', pLente); filaLentes.setAttribute('role', 'group'); filaLentes.setAttribute('aria-label', 'Lente da câmera, em milímetros'); novo('span', '', filaLentes, toque ? 'mm' : 'Lente (mm)');
  let deAntes = PADRAO; // a lente de antes de ligar a grande angular
  const botoesLente = [...LENTES.map(l => [...l, 0]), ...LARGAS.map(l => [...l, 1])].map(([mm, jeito, larga]) => {
    const b = novo('button', 'chip', filaLentes, `${Math.round(mm)}`); b.title = `Lente ${Math.round(mm)} mm: ${jeito}`; b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => { b.blur(); parar(); lente = mm; marcarLente(); dica.textContent = `${b.title}.${falta()}`; });
    return [mm, b, larga];
  });
  const normal = () => Math.abs(lente - PADRAO) < .1 && peixe < .01 && grande < .01;
  const falta = () => (escolhido >= 0 ? ` Em Cenas, toque em Atualizar para guardar na cena ${escolhido + 1}.` : manter && !normal() ? ' Saindo da câmera, você anda pela praça com ela.' : '');
  const bPeixe = rotular(novo('button', 'chip', pLente), 'peixe', 'Olho de peixe'); bPeixe.title = 'Curvar a imagem como numa lente olho de peixe, com qualquer lente'; bPeixe.setAttribute('aria-pressed', false);
  bPeixe.addEventListener('click', () => { bPeixe.blur(); parar(); peixe = peixe > .5 ? 0 : 1; if (grande > .5) lente = deAntes; grande = 0; marcarLente(); dica.textContent = `Olho de peixe ${peixe ? 'ligado: vale com qualquer lente' : 'desligado'}.${falta()}`; });
  const bGrande = rotular(novo('button', 'chip', pLente), 'angular', 'Grande angular'); bGrande.title = 'Grande angular de fotógrafo, de 10 a 28 mm: abre bem o campo, com as linhas retas'; bGrande.setAttribute('aria-pressed', false);
  bGrande.addEventListener('click', () => { bGrande.blur(); parar(); grande = grande > .5 ? 0 : 1; peixe = 0; if (grande) { deAntes = lente; lente = 12; } else lente = deAntes; marcarLente(); dica.textContent = `${grande ? 'Grande angular: escolha a lente. Chegue perto de algo, que ele cresce e o resto se afasta' : `De volta à lente ${Math.round(lente)} mm`}.${falta()}`; });
  const marcarLente = () => { bPeixe.setAttribute('aria-pressed', peixe > .5); bGrande.setAttribute('aria-pressed', grande > .5); for (const [mm, b, larga] of botoesLente) { b.hidden = !!larga !== grande > .5; b.setAttribute('aria-pressed', Math.abs(mm - lente) < .1); } };
  const porLente = (mm, p, k) => { const graus = grausDe(mm, p, k, camera); lenteAgora = mm; camera.userData.peixe = peixeAgora = p; camera.userData.grande = grandeAgora = k; if (camera.fov === graus) return; camera.fov = graus; camera.updateProjectionMatrix(); };
  // desliza até a lente pedida; com a grande angular, confere sempre: ela depende de a tela estar em pé ou deitada
  const ajustarLente = (dt, mm, p, g) => {
    if (lenteAgora === mm && peixeAgora === p && grandeAgora === g && !g) return;
    const k = Math.exp(-dt * 7), perto = (de, a) => { const d = (de - a) * k; return Math.abs(d) < .003 ? a : a + d; }; porLente(Math.abs(lenteAgora / mm - 1) < .002 ? mm : mm * (lenteAgora / mm) ** k, perto(peixeAgora, p), perto(grandeAgora, g));
  };
  // andando com outra lente: o botão que mostra qual é e volta para a normal
  const bNormal = novo('button', 'chip lente-voltar', area.querySelector('.vista-topo')); bNormal.hidden = true; bNormal.title = 'Voltar à lente normal';
  bNormal.addEventListener('click', () => { bNormal.blur(); lente = deAntes = PADRAO; peixe = grande = 0; marcarLente(); avisarLente(); });
  const avisarLente = () => { bNormal.hidden = solta || normal(); if (bNormal.hidden) return; const n = nomeLente(lente, peixe, grande); rotular(bNormal, 'fechar', n[0].toUpperCase() + n.slice(1)); bNormal.setAttribute('aria-label', `${n}. Voltar à lente normal`); };
  const trocarLente = (mm, p = 0, k = 0) => { lente = mm; peixe = p; grande = k; porLente(mm, p, k); marcarLente(); avisarLente(); }; // na hora
  // os ângulos guardados, um botão numerado para cada: o toque leva a câmera até ele, e aí dá para trocar pelo de agora ou excluir
  const filaCaixa = novo('div', 'camera-fila-caixa', pCenas), fila = novo('div', 'camera-cena camera-fila', filaCaixa), acoes = novo('div', 'camera-cena', pCenas); let escolhido = -1, anterior = null; // anterior: a lista antes da última mudança
  fila.setAttribute('role', 'group'); fila.setAttribute('aria-label', 'Cenas guardadas');
  // não cabendo todas: uma seta em cada ponta, que só aparece se há mais fotos daquele lado; a roda do mouse também corre a fila
  const pontas = [['esquerda', 'Cenas anteriores', -1], ['direita', 'Próximas cenas', 1]].map(([d, texto, lado]) => {
    const b = rotular(novo('button', `chip fila-ponta ${d}`, filaCaixa), d); b.title = texto; b.setAttribute('aria-label', texto); b.addEventListener('click', () => { b.blur(); fila.scrollBy({ left: lado * fila.clientWidth * .75, behavior: 'smooth' }); }); return b;
  });
  const verPontas = () => { const resta = fila.scrollWidth - fila.clientWidth; pontas[0].hidden = fila.scrollLeft < 6; pontas[1].hidden = fila.scrollLeft > resta - 6; };
  fila.addEventListener('scroll', verPontas, { passive: true }); new ResizeObserver(verPontas).observe(fila);
  fila.addEventListener('wheel', ev => { if (fila.scrollWidth <= fila.clientWidth) return; ev.preventDefault(); fila.scrollLeft += (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY) * (ev.deltaMode ? 30 : 1); }, { passive: false });
  const bAntes = novo('button', 'chip', acoes), bDepois = novo('button', 'chip', acoes), bNovo = novo('button', 'chip', acoes), bAtualizar = novo('button', 'chip', acoes), bExcluir = novo('button', 'chip', acoes), bVoltar = rotular(novo('button', 'chip', acoes), 'desfazer', 'Voltar'); bVoltar.title = 'Deixar a cena como está'; bAtualizar.title = 'Trocar esta cena pelo que a câmera mostra agora'; rotular(bAtualizar, 'guardar', 'Atualizar'); rotular(bExcluir, 'excluir', 'Excluir');
  for (const [b, d, texto, lado] of [[bAntes, 'esquerda', 'Passar para antes', -1], [bDepois, 'direita', 'Passar para depois', 1]]) { rotular(b, d).title = texto; b.setAttribute('aria-label', texto); b.classList.add('estreito'); b.addEventListener('click', () => { b.blur(); mudarOrdem(escolhido, escolhido + lado); }); }
  const linha = novo('div', 'camera-cena', pCenas);
  const bGuardar = novo('button', 'chip', linha), bTocar = rotular(novo('button', 'chip', linha), 'tocar', 'Tocar'), bDesfazer = rotular(novo('button', 'chip', linha), 'desfazer', 'Desfazer'), bTempo = novo('button', 'chip', linha), bTelao = rotular(novo('button', 'chip', linha), 'tour', 'Tour pronto');
  bGuardar.title = 'Guardar este ângulo'; bTocar.title = 'Passar pelos ângulos guardados, sem os botões'; bDesfazer.title = 'Desfazer a última mudança nos ângulos'; bTempo.title = 'Tempo de um ângulo ao outro'; bTelao.title = 'Um passeio pronto: a volta no coreto com o vídeo que está tocando, terminando no telão';
  const nomeLente = (mm, p, k) => (k > .5 ? `grande angular ${Math.round(mm)} mm` : `lente ${Math.round(mm)} mm${p > .5 ? ', olho de peixe' : ''}`);
  // a foto de cada cena, guardada pelo próprio ângulo: vai junto quando a ordem muda
  const FOTOS = 'jogo3d-angulos-fotos', chave = a => a.join(); let fotos = {};
  try { fotos = JSON.parse(localStorage.getItem(FOTOS)) || {}; } catch { /* sem armazenamento */ }
  const fotografar = a => miniatura().then(f => { if (!f) return; fotos[chave(a)] = f; contar(); }).catch(() => {});
  function contar() {
    const cheio = angulos.length >= MAX;
    rotular(bGuardar, 'lugar', cheio ? `Cheio: ${MAX} cenas` : 'Guardar esta cena'); bGuardar.disabled = bNovo.disabled = cheio;
    rotular(bNovo, 'lugar', cheio ? `Cheio: ${MAX} cenas` : 'Guardar outra depois'); bNovo.title = 'Guardar o que a câmera mostra agora como uma cena nova, logo depois desta';
    bTocar.disabled = angulos.length < 2; bDesfazer.hidden = !anterior; rotular(bTempo, 'tempo', `${PASSOS[passo]} s`);
    bAntes.disabled = escolhido <= 0; bDepois.disabled = escolhido >= angulos.length - 1;
    const onde = fila.scrollLeft;
    fila.replaceChildren(...angulos.map((a, n) => {
      const b = novo('button', 'cena', fila), f = fotos[chave(a)]; if (f) { const i = novo('img', '', b); i.src = f; i.alt = ''; i.draggable = false; } novo('span', '', b, `${n + 1}`);
      b.setAttribute('aria-pressed', n === escolhido); b.title = `Cena ${n + 1} (${nomeLente(a[6] ?? PADRAO, a[7], a[8])})`; b.setAttribute('aria-label', `Ir para a cena ${n + 1} (${nomeLente(a[6] ?? PADRAO, a[7], a[8])})`);
      b.addEventListener('click', () => { b.blur(); if (!arrastou) escolher(n); }); b.addEventListener('pointerdown', ev => pegar(ev, b, n)); return b;
    }));
    fila.scrollLeft = onde; const e = fila.children[escolhido]; if (e) { if (e.offsetLeft < fila.scrollLeft) fila.scrollLeft = e.offsetLeft - 8; else if (e.offsetLeft + e.offsetWidth > fila.scrollLeft + fila.clientWidth) fila.scrollLeft = e.offsetLeft + e.offsetWidth - fila.clientWidth + 8; }
    filaCaixa.hidden = !angulos.length; verPontas(); acoes.hidden = escolhido < 0; linha.hidden = escolhido >= 0; // uma cena escolhida: só as ações dela, para o painel não crescer
    try { localStorage.setItem(GUARDADOS, JSON.stringify(angulos)); localStorage.setItem(FOTOS, JSON.stringify(Object.fromEntries(angulos.map(chave).filter(k => fotos[k]).map(k => [k, fotos[k]])))); } catch { /* sem armazenamento */ }
  }
  // arrastar corre a fila; segurando um instante antes, a cena vem na mão e muda de ordem (igual com o dedo e com o mouse)
  let arrastou = false, puxando = null;
  function pegar(ev, b, n) {
    if (ev.button || puxando) return; arrastou = false;
    const x0 = ev.clientX, y0 = ev.clientY, dedo = ev.pointerType !== 'mouse', id = ev.pointerId; let x = x0, para = n, rola = 0;
    const todas = [...fila.children], passoX = todas.length > 1 ? todas[1].offsetLeft - todas[0].offsetLeft : 0, rolagem = () => fila.scrollLeft;
    let de = rolagem(), correndo = false; // correndo: o mouse puxa a fila (com o dedo, o navegador já faz isso)
    const comecar = () => { arrastou = true; de = rolagem(); puxando = b; b.classList.add('puxada'); fila.classList.add('puxando'); navigator.vibrate?.(15); rola = requestAnimationFrame(rolar); };
    const mostrarOrdem = () => {
      const dx = x - x0 + rolagem() - de; b.style.transform = `translateX(${dx}px) scale(1.06)`;
      para = passoX ? THREE.MathUtils.clamp(Math.round(n + dx / passoX), 0, todas.length - 1) : 0;
      todas.forEach((e, k) => { if (k !== n) e.style.transform = k > n && k <= para ? `translateX(${-passoX}px)` : k < n && k >= para ? `translateX(${passoX}px)` : ''; });
    };
    const rolar = () => { const r = fila.getBoundingClientRect(), v = x < r.left + 36 ? -7 : x > r.right - 36 ? 7 : 0; if (v) { fila.scrollLeft += v; mostrarOrdem(); } rola = requestAnimationFrame(rolar); }; // perto da beira, a fila corre
    const espera = setTimeout(comecar, dedo ? 420 : 300);
    const move = e => { if (e.pointerId !== id) return; x = e.clientX; if (!puxando) { const d = Math.hypot(x - x0, e.clientY - y0); if (dedo) { if (d > 8) fim(); return; } if (!correndo && d < 6) return; clearTimeout(espera); correndo = arrastou = true; fila.scrollLeft = de - (x - x0); return; } mostrarOrdem(); };
    const segura = e => { if (puxando && e.cancelable) e.preventDefault(); }; // com a cena na mão, o dedo não corre a fila
    const fim = e => {
      if (e?.pointerId !== undefined && e.pointerId !== id) return; clearTimeout(espera); cancelAnimationFrame(rola); removeEventListener('pointermove', move); removeEventListener('pointerup', fim); removeEventListener('pointercancel', fim); b.removeEventListener('touchmove', segura);
      if (!puxando) { if (correndo) setTimeout(() => { arrastou = false; }); return; } puxando = null; b.classList.remove('puxada'); fila.classList.remove('puxando');
      if (e?.type === 'pointerup' && para !== n) mudarOrdem(n, para); else contar(); setTimeout(() => { arrastou = false; });
    };
    addEventListener('pointermove', move); addEventListener('pointerup', fim); addEventListener('pointercancel', fim); b.addEventListener('touchmove', segura, { passive: false });
  }
  fila.addEventListener('contextmenu', ev => ev.preventDefault());
  function mudarOrdem(de, para) {
    const nova = [...angulos], [a] = nova.splice(de, 1); nova.splice(para, 0, a); const era = angulos[escolhido];
    mudarLista(nova, era ? nova.indexOf(era) : -1, `A cena ${de + 1} agora é a ${para + 1}.`);
  }
  const mira = new THREE.Vector3(), aMira = () => (olhando ? mira.copy(camera.position).addScaledVector(camera.getWorldDirection(frente), ateOChao(8)) : controles.target);
  const agora = () => [...camera.position.toArray(), ...aMira().toArray(), lente, peixe, grande, 1].map(n => +n.toFixed(3));
  const guardar = (nova, a, qual, aviso) => { mudarLista(nova, qual, aviso); fotografar(a); fila.scrollLeft = 1e5 * (nova.at(-1) === a); };
  const mudarLista = (nova, qual, aviso) => { anterior = angulos; angulos = nova; escolhido = qual; dica.textContent = aviso; contar(); };
  function escolher(n) {
    parar(); girar(false); olhar(false); foco = null; escolhido = n; const amortece = controles.enableDamping; controles.enableDamping = false; controles.update(); controles.enableDamping = amortece; // sem sobra do último arrasto
    camera.position.fromArray(angulos[n]); controles.target.fromArray(angulos[n], 3); trocarLente(angulos[n][6] ?? PADRAO, angulos[n][7], angulos[n][8]); conforme(); dica.textContent = `Cena ${n + 1}, ${nomeLente(lente, peixe, grande)}. Mova a câmera ou troque a lente e toque em Atualizar.`; contar(); if (!fotos[chave(angulos[n])]) fotografar(angulos[n]); // guardada antes de haver fotos
  }
  bGuardar.addEventListener('click', () => { bGuardar.blur(); const a = agora(); guardar([...angulos, a], a, -1, `Cena ${angulos.length + 1} guardada.${angulos.length ? ' Segure uma foto e arraste para mudar a ordem.' : ' Mova a câmera e guarde a próxima.'}`); });
  bNovo.addEventListener('click', () => { bNovo.blur(); const n = escolhido + 1; const a = agora(); guardar([...angulos.slice(0, n), a, ...angulos.slice(n)], a, -1, `Cena ${n + 1} guardada.`); });
  bAtualizar.addEventListener('click', () => { bAtualizar.blur(); const a = agora(); guardar(angulos.map((q, n) => (n === escolhido ? a : q)), a, -1, `Cena ${escolhido + 1} atualizada.`); });
  bVoltar.addEventListener('click', () => { bVoltar.blur(); escolhido = -1; dica.textContent = DICA; contar(); });
  bExcluir.addEventListener('click', () => { bExcluir.blur(); mudarLista(angulos.filter((_, n) => n !== escolhido), -1, `Cena ${escolhido + 1} excluída.`); });
  bDesfazer.addEventListener('click', () => { bDesfazer.blur(); angulos = anterior; anterior = null; escolhido = -1; dica.textContent = 'Mudança desfeita.'; contar(); });
  bTempo.addEventListener('click', () => { passo = (passo + 1) % PASSOS.length; contar(); bTempo.blur(); });
  bTocar.addEventListener('click', () => { bTocar.blur(); if (angulos.length > 1) tocar([{ lista: angulos }]); });
  bTelao.addEventListener('click', () => { bTelao.blur(); telao.soar(true); tocar(noTelao()); });

  // o tour pronto, em três atos: chegada rápida dando a volta no coreto, um tempo no telão e a saída devagar, com o endereço do site
  function noTelao() {
    const { meio, frente: f, largura, coreto, chao: piso_ } = telao.de, tg = 12 / PADRAO; // o tour é sempre com a lente normal
    const d = Math.max(4.6, largura / 2 / tg / camera.aspect * 1.05), rumo = Math.atan2(f.x, f.z); // em pé, mais longe para o telão caber
    const em = (de, graus, longe, y) => { const a = rumo + THREE.MathUtils.degToRad(graus); return [de.x + Math.sin(a) * longe, y, de.z + Math.cos(a) * longe, de.x, de.y, de.z]; };
    const miolo = coreto.clone().setY(piso_ + 2), fora = (g, r, h) => em(miolo, g, r, piso_ + h); // graus a partir da frente, metros do meio do coreto, metros acima do piso dele
    const perto = k => em(meio, 0, d * k, meio.y), k = PASSOS[passo] / 5; // o botão ⏱ estica ou encurta tudo
    return [
      { lista: [fora(20, 28, 13), fora(110, 20, 8), fora(200, 17, 6), fora(290, 15, 4.5), fora(360, 13, 3), perto(1.08)], dura: 13 * k },
      { lista: [perto(1.08), perto(.98)], dura: 9 * k }, // quase parada, chegando de leve
      { lista: [perto(.98), fora(0, 14, 3.2), fora(-10, 22, 8), fora(-20, 36, 18)], dura: 14 * k, fim: true },
    ];
  }
  const roteiro = qual => (qual === 'tour' ? noTelao() : [{ lista: angulos }]);
  // cada ângulo vira o ponto de mira mais distância, altura e volta em torno dele: a passagem faz arcos, não corta por dentro
  function preparar({ lista, dura = PASSOS[passo] * (lista.length - 1), fim }) {
    const chaves = lista.map(([px, py, pz, x, y, z, mm = PADRAO, p = 0, k = 0]) => {
      const s = new THREE.Spherical().setFromVector3(anda.set(px - x, py - y, pz - z));
      return [x, y, z, Math.log(Math.max(.1, s.radius)), s.phi, s.theta, Math.log(mm), p, k]; // distância e lente na mesma escala: afastando e fechando a lente juntas, o assunto não muda de tamanho e o fundo cresce atrás dele
    });
    for (let i = 1; i < chaves.length; i++) { const d = chaves[i][5] - chaves[i - 1][5]; chaves[i][5] -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; } // pelo lado mais curto
    return { chaves, dura, fim, t: 0 };
  }
  // atos: um depois do outro, cada um acelerando e freando
  function tocar(atos) {
    girar(false); olhar(false); segurando.clear(); foco = null; convite.hidden = true;
    controles.enableDamping = false; controles.update(); // sem sobra do último arrasto
    const [primeiro, ...depois] = atos.map(preparar);
    cena = { ...primeiro, t: -1, depois }; // começa parada um segundo
    esconder(true);
  }
  const convite = novo('p', 'camera-convite', area, 'Visite'); convite.hidden = true; novo('b', '', convite, '3d.slparaitinga.com'); // aparece no fim do tour
  const parar = () => { if (!cena) return; cena = null; controles.enableDamping = true; marcarLente(); if (solta) conforme(); };
  // curva suave que passa por todos os ângulos; acelera no começo e freia no fim
  function seguir(dt) {
    const { chaves, dura } = cena, fim = chaves.length - 1;
    cena.t += dt;
    const s = THREE.MathUtils.clamp(cena.t / dura, 0, 1), r = Math.min(.25, .8 / fim); // r: parte do tempo acelerando (e a mesma freando)
    const u = fim * (s < r ? s * s / (2 * r) : s > 1 - r ? 1 - r - (1 - s) ** 2 / (2 * r) : s - r / 2) / (1 - r);
    const i = Math.min(fim - 1, Math.floor(u)), k = u - i, k2 = k * k, k3 = k2 * k;
    const [x, y, z, logR, phi, theta, logMm, noPeixe, naGrande] = chaves[i].map((a, n) => {
      const b = chaves[i + 1][n]; let ma = i ? (b - chaves[i - 1][n]) / 2 : b - a, mb = i + 2 <= fim ? (chaves[i + 2][n] - a) / 2 : b - a;
      if (n >= 6) { const d = b - a, freia = m => (m * d <= 0 ? 0 : Math.sign(d) * Math.min(Math.abs(m), 3 * Math.abs(d))); ma = freia(ma); mb = freia(mb); } // a lente nunca passa do ponto: entre dois ângulos com a mesma, ela fica parada
      return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * ma + (-2 * k3 + 3 * k2) * b + (k3 - k2) * mb;
    });
    controles.target.set(x, y, z); lente = Math.exp(logMm); peixe = THREE.MathUtils.clamp(noPeixe, 0, 1); grande = THREE.MathUtils.clamp(naGrande, 0, 1); porLente(lente, peixe, grande);
    camera.position.setFromSphericalCoords(Math.exp(logR), THREE.MathUtils.clamp(phi, .05, 3), theta).add(controles.target);
    if (cena.fim && s > .65) convite.hidden = false;
    if (s < 1) return;
    const [proximo, ...depois] = cena.depois;
    if (proximo) cena = { ...proximo, depois }; else parar(); // fica no último ângulo, ainda sem botões: um toque traz de volta
  }
  contar();
  // só a cena na tela, para gravar; um toque (ou Esc) traz os botões de volta
  const volta = novo('p', 'camera-volta', area, 'Toque na tela para os botões voltarem'); volta.hidden = true;
  const esconder = sim => { area.classList.toggle('so-cena', sim); volta.hidden = !sim; semMarcas(sim); };
  const mostrar = () => { const estava = area.classList.contains('so-cena'); parar(); convite.hidden = true; esconder(false); return estava; };
  const bEsconder = acaoCab('esconder', 'Esconder os botões'); bLevar.classList.add('fica'); destinos.classList.add('fica'); bEsconder.title = 'Esconder os botões para gravar a cena'; bEsconder.addEventListener('click', () => { bEsconder.blur(); esconder(true); });
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && solta && !area.querySelector('.vista-foto') && !mostrar()) soltar(false); });
  acaoCab('fechar', 'Sair da câmera').addEventListener('click', () => soltar(false));
  abrir.addEventListener('click', () => { soltar(!solta); abrir.blur(); });

  const mirar = p => { olhar(false); dica.textContent = levando ? dica.textContent : DICA; foco = p.clone(); };
  function soltar(sim) {
    if (sim === solta) return;
    parar(); olhar(false); solta = sim; foco = null; convite.hidden = true; esconder(false); if (!sim) telao.soar(false); segurando.clear(); girar(false); levar(false); foco = null; if (!manter) trocarLente(PADRAO); marcarLente(); avisarLente();
    escolhido = -1; anterior = null; contar(); if (sim) { area.dispatchEvent(new CustomEvent('janela', { detail: 'camera' })); aba(0); } barra.hidden = !sim; abrir.setAttribute('aria-pressed', sim); area.classList.toggle('camera-solta', sim); mudou(sim);
    olhar(sim); /* abre sempre solta: gira para qualquer lado sem sair do lugar */ dica.textContent = DICA;
  }
  addEventListener('blur', () => segurando.clear());
  controles.addEventListener('start', () => { foco = null; parar(); });

  return {
    get solta() { return solta; },
    // para o vídeo (video.js): toca a passagem e diz quantos segundos ela dura
    get guardados() { return angulos.length; }, get convidando() { return !convite.hidden; },
    duracao(qual) { return 1 + roteiro(qual).reduce((s, a) => s + (a.dura ?? PASSOS[passo] * (a.lista.length - 1)), 0); },
    gravar(qual) { soltar(true); tocar(roteiro(qual)); },
    get lente() { return lente; }, get peixe() { return peixe; }, get grande() { return grande; }, trocarLente,
    get vezes() { return lente / PADRAO; }, // quanto a lente escolhida aproxima (1: a normal)
    // a cada quadro, fora da câmera livre: a lente escolhida, ou a normal enquanto o telão, a galeria ou o editor do boneco estão abertos
    andar(dt, comum) { if (manter) ajustarLente(dt, comum ? PADRAO : lente, comum ? 0 : peixe, comum ? 0 : grande); },
    get inclina() { return cena || olhando ? 172 : 118; }, // até onde o olhar sobe, em graus
    get levando() { return levando; }, soltar, mirar, mostrar,
    // teclas: as que estão apertadas (cidade.js)
    quadro(dt, teclas) {
      if (levando) { // vai junto com o boneco (menos na passagem dos ângulos guardados, que tem o seu próprio caminho)
        anda.copy(boneco()).sub(ondeEstava); ondeEstava.add(anda);
        if (!cena) { controles.target.add(anda); camera.position.add(anda); if (foco) foco.add(anda); }
      }
      if (cena) { seguir(dt); return; }
      ajustarLente(dt, lente, peixe, grande);
      const tem = q => (teclas.has(q) || segurando.has(q) ? 1 : 0), alvo = controles.target;
      if (olhando) {
        const d = camera.position.distanceTo(alvo); if (d > PERTO / 8 && d < PERTO * 8 && Math.abs(d / PERTO - 1) > .001) zoom(d / PERTO, 8); // a roda do mouse ou a pinça
        mirarA(PERTO); const alta = THREE.MathUtils.clamp(altura(), 3, 120);
        controles.rotateSpeed = -THREE.MathUtils.mapLinear(Math.min(alta, 40), 3, 40, 1.5, 3) * THREE.MathUtils.degToRad(camera.fov) / (2 * Math.PI); controles.panSpeed = alta * 1.5 / PERTO; // embaixo a cena quase acompanha o dedo, para enquadrar; do alto, um arrasto vira bem mais
      } else if (camera.position.distanceTo(alvo) < .5 && !foco) olhar(true);
      const lado = tem('d') - tem('e'), fundo = tem('f') - tem('t'), alto = tem('cima') - tem('baixo');
      if (alto > 0 && !olhando && !levando && !foco && !controles.autoRotate && alvo.y > chao(alvo.x, alvo.z) + 6) { olhar(true); dica.textContent = DICA; } // subiu além do que mirava: solta, para não girar em volta de um ponto no ar
      if (lado || fundo || alto) {
        const v = dt * THREE.MathUtils.clamp((olhando ? altura() : camera.position.distanceTo(alvo)) * .45, 2.5, alcance() ? 45 : 22) * (teclas.has('correr') ? 2.5 : 1) * Math.min(1, PADRAO / lente); // de longe, passos maiores; com a lente fechada, menores
        deslizar(lado * v, fundo * v, alto * v * (alcance() ? .9 : .6));
      }
      const perto = tem('mais') - tem('menos'); if (perto) zoom(Math.exp(-perto * dt * 1.4)); // segurando + ou −: o zoom anda sem parar
      if (foco) { alvo.lerp(foco, 1 - Math.exp(-dt * 5)); if (alvo.distanceTo(foco) < .01) foco = null; } // só o olhar vira: a câmera fica onde está
      if (olhando) { // só a câmera tem limites: o piso, o alto e a volta da praça
        const p = camera.position; anda.copy(p); const dx = p.x - centro.x, dz = p.z - centro.z, r = Math.hypot(dx, dz); const ate = FORA + alcance(); if (r > ate) { p.x = centro.x + dx / r * ate; p.z = centro.z + dz / r * ate; }
        const y = chao(p.x, p.z); p.y = THREE.MathUtils.clamp(p.y, y + .42, y + CEU); alvo.add(anda.subVectors(p, anda)); return;
      }
      // o ponto de mira não sai da praça nem entra no chão; a câmera vai junto, para a cena não girar sozinha
      anda.copy(alvo);
      const dx = alvo.x - centro.x, dz = alvo.z - centro.z, r = Math.hypot(dx, dz); const ate = LONGE + alcance(); if (r > ate) { alvo.x = centro.x + dx / r * ate; alvo.z = centro.z + dz / r * ate; }
      const y = chao(alvo.x, alvo.z), noChao = alto < 0 && alvo.y < y + .3, desceu = camera.position.y; alvo.y = THREE.MathUtils.clamp(alvo.y, y + .3, y + teto());
      if (!foco) camera.position.add(anda.subVectors(alvo, anda));
      if (noChao) camera.position.y = Math.min(camera.position.y, Math.max(desceu, chao(camera.position.x, camera.position.z) + .42)); // a mira encostou no piso: a câmera continua descendo
    },
  };
}
