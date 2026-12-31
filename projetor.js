// O cinema do coreto: um projetor de rolo e um telão, com "A Dor da Saudade", de Elpídio dos Santos, que dá nome ao coreto,
// e músicas da cidade. O vídeo é o do YouTube (as músicas têm direitos autorais; o jogo não guarda cópia) e só começa quando a pessoa pede. O tocador fica
// numa camada atrás do desenho 3D, na posição exata do telão, e o telão é um "buraco" no desenho: quem passa na frente tapa o vídeo.
// O filme é um só para quem está na sala (sala.js): quem liga, troca ou desliga muda para todos, e cada aparelho acerta o ponto do vídeo
// para todos verem a mesma cena. Pausar e o som são só de cada um.
// Cada um também pode pôr um vídeo do próprio aparelho (telao-local.js): o próprio vídeo fica atrás do buraco, e só ele vê. Na foto e com lente curva, a imagem dele faz parte do desenho.
// Sem filme, o telão e o projetor ficam guardados embaixo do piso e o coreto fica livre: sobem quando alguém pede um vídeo ou perto da hora da programação.
import { noTelao, reforco } from './lentes.js';
import * as THREE from 'three';
import { rotular } from './icones.js';
import { programa } from './programa.js';
import { cartaz } from './cartaz.js';
import { abrirVideo, emTrechos } from './telao-local.js';

// os vídeos vêm do painel (programa.js); estes são a reserva, se o banco não responder
const RESERVA = [
  { youtube: '0TxlnN5Xk6Q', nome: 'A Dor da Saudade', artista: 'Mazzaropi', dura: 187, visivel: true }, // dura: segundos
  { youtube: 'alExOmm_m88', nome: 'A Dor da Saudade', artista: 'Paranga e Renato Teixeira', dura: 183, visivel: true },
  { youtube: 'GpW2ZmVQCX0', nome: 'Solte Sua Linha', artista: 'Estrambelhados', dura: 231, visivel: true },
];
const YOUTUBE = 'https://www.youtube-nocookie.com';
const PERTO = 5, LONGE = 48; // metros: até onde aparece o botão; de onde em diante não se ouve mais e o vídeo faz pausa
const L = 4, A = 2.25, PX = 640; // o telão em metros (16:9) e a largura do tocador em pixels
const CONTAGEM = 10; // segundos de contagem regressiva antes da programação
const ANTES_DA_HORA = 5 * 60e3; // o telão sobe, com o cartaz, isso antes da programação
const SUBIDA = 3; // segundos para subir ou descer
const FUNDO = 3.7, PE = 1; // do projetor ao telão; do piso à beira de baixo do telão

const COLAR = 'colar', ARQUIVO = 'arquivo'; // as opções da lista que abrem o campo do link e a escolha de um vídeo do aparelho
const relogioDe = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// o que foi colado → { id, s: em que segundo começar }, ou null se não é um vídeo do YouTube
function lerLink(texto) {
  let u; try { u = new URL(/^https?:/i.test(texto.trim()) ? texto.trim() : `https://${texto.trim()}`); } catch { return null; }
  const casa = u.hostname.replace(/^(www|m|music)\./, ''), partes = u.pathname.split('/');
  const id = casa === 'youtu.be' ? partes[1] : casa === 'youtube.com' || casa === 'youtube-nocookie.com' ? u.searchParams.get('v') || (['shorts', 'live', 'embed'].includes(partes[1]) ? partes[2] : null) : null;
  if (!/^[\w-]{11}$/.test(id || '')) return null;
  const t = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(u.searchParams.get('t') || u.searchParams.get('start') || '');
  return { id, s: t ? (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0) : 0 };
}

// x, z, chao: o meio do piso do coreto; frente: [x, z] para onde o telão está virado (a escada)
// assistindo(sim): a câmera passou a girar em volta do telão ou voltou para o boneco; ir(x, z): leva o boneco;
// eu(): { id (o meu, na sala), nome(id): o apelido de quem está na praça, ou undefined se já saiu, sentado, sentar(b, u), outros: posições das outras pessoas }
// avisar(f): conta para a sala que o filme mudou; ocupar(sim): o telão começou a subir (ninguém passa por ele) ou acabou de se guardar;
// parou(): acabou de subir ou de descer (a sombra muda); fixo: sempre em pé (os roteiros de filme/); meuVideo: oferecer o vídeo do aparelho na lista
export function projetor(cena, area, tela3d, { x, z, chao, frente, assistindo, ir, eu, avisar, ocupar, parou, fixo, meuVideo }) {
  const [fx, fz] = frente, ponto = (f, l) => [x + fx * f + fz * l, z + fz * f - fx * l]; // f metros para a frente, l para o lado
  const g = new THREE.Group(); g.position.set(x, chao, z); g.rotation.y = Math.atan2(fx, fz); cena.add(g); // +z do grupo é a frente
  const movel = new THREE.Group(); g.add(movel); // o que sobe e desce: o projetor e o telão
  const tinta = (cor, mais) => new THREE.MeshLambertMaterial({ color: cor, ...mais }), ferro = tinta('#2b2c2f'), cinza = tinta('#6f7276'), latao = tinta('#c99a3a'), madeira = tinta('#6b3f22');
  const peca = (geo, cor, px, py, pz, pai = movel) => { const o = new THREE.Mesh(geo, cor); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const cil = (r1, r2, h, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n), caixa = (a, b, c) => new THREE.BoxGeometry(a, b, c);

  // ---------- o projetor: mesinha, corpo, lente virada para o telão (-z) e os dois rolos ----------
  for (const a of [-1, 1]) for (const b of [-1, 1]) peca(cil(.025, .02, .66, 6), madeira, a * .2, .33, b * .26);
  peca(caixa(.5, .04, .64), madeira, 0, .68, 0);
  peca(caixa(.2, .26, .34), cinza, 0, .83, 0);
  peca(cil(.05, .06, .2), ferro, 0, .87, -.26).rotation.x = Math.PI / 2;
  peca(cil(.056, .056, .02), latao, 0, .87, -.35).rotation.x = Math.PI / 2;
  const rolos = [[1.12, -.16], [1.05, .22]].map(([y, pz]) => {
    peca(caixa(.03, .3, .04), ferro, .09, y - .13, pz * .8);
    const r = new THREE.Group(); r.position.set(.13, y, pz); movel.add(r);
    peca(cil(.09, .09, .035, 16), tinta('#17161a'), 0, 0, 0, r).rotation.z = Math.PI / 2; // o filme enrolado
    peca(new THREE.TorusGeometry(.16, .012, 6, 24), cinza, 0, 0, 0, r).rotation.y = Math.PI / 2;
    for (let k = 0; k < 3; k++) peca(caixa(.015, .32, .025), cinza, .02, 0, 0, r).rotation.x = k * Math.PI / 3;
    return r;
  });

  // ---------- o telão: armação, pano (branco desligado, "buraco" ligado) e o avesso ----------
  const yT = PE + A / 2;
  // a beira do pano fica dentro dos ferros: sem fresta entre o vídeo e a armação, de qualquer ângulo
  for (const l of [-1, 1]) { peca(cil(.035, .035, PE + A + .1, 8), ferro, l * (L / 2 + .02), (PE + A + .1) / 2, -FUNDO); peca(caixa(.08, .05, .8), ferro, l * (L / 2 + .02), .025, -FUNDO); }
  for (const y of [PE - .02, PE + A + .02]) peca(caixa(L + .2, .07, .06), ferro, 0, y, -FUNDO);
  const plano = new THREE.PlaneGeometry(L, A), pano = peca(plano, tinta('#f4f1e8'), 0, yT, -FUNDO);
  let posado = false; // com a imagem da foto ou do vídeo da praça no lugar do que está passando
  const branco = pano.material, anuncio = cartaz(getComputedStyle(area).fontFamily); // desligado, com programação marcada: o cartaz do que vem
  const buraco = peca(plano, new THREE.MeshBasicMaterial({ color: 0, opacity: 0, blending: THREE.NoBlending, fog: false }), 0, yT, -FUNDO); buraco.castShadow = false; buraco.visible = false; const vazado = buraco.material;
  peca(plano, tinta('#d8d4c8'), 0, yT, -FUNDO - .02).rotation.y = Math.PI;
  // o facho de luz, da lente às quatro pontas do telão
  const o = [0, .87, -.37], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * L / 2, yT + b * A / 2, -FUNDO + .03]);
  const luz = new THREE.BufferGeometry(); luz.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((p, i) => [...o, ...p, ...q[(i + 1) % 4]]), 3));
  const facho = new THREE.Mesh(luz, new THREE.MeshBasicMaterial({ color: '#fff3cf', transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false, fog: false })); facho.visible = false; movel.add(facho);
  g.updateMatrixWorld(true);

  // ---------- subir e descer: começa guardado; guardado, sai da cena (não se desenha nem se toca nele) ----------
  const FUNDURA = PE + A + .2; let altura = 0, ocupando = false; // altura: 0 guardado, 1 em pé
  const por = a => { altura = a; movel.position.y = (a * a * (3 - 2 * a) - 1) * FUNDURA; }; por(fixo ? 1 : 0);
  const emPe = () => fixo || ligado || vendo || palco || !!noAr || comeca - performance.now() < ANTES_DA_HORA;
  function mover(dt) {
    const sobe = emPe();
    if (sobe && !ocupando) {
      ocupando = true; g.add(movel); ocupar(true);
      const p = eu(); if (!p.sentado && obstaculos.some(q => Math.hypot(p.onde.x - q.x, p.onde.z - q.z) < q.r + .1)) ir(...ponto(.2, 2)); // estava em cima dele
    }
    if (altura !== +sobe) { por(sobe ? Math.min(1, altura + dt / SUBIDA) : Math.max(0, altura - dt / SUBIDA)); if (altura === +sobe) parou(); }
    if (!altura && !sobe && movel.parent) { g.remove(movel); if (ocupando) { ocupando = false; ocupar(false); } }
    facho.visible = ligado && altura === 1;
  }
  const obstaculos = [{ x, z, r: .6 }, ...[-1.8, -1.2, -.6, 0, .6, 1.2, 1.8].map(l => { const [ox, oz] = ponto(-FUNDO, l); return { x: ox, z: oz, r: .45 }; })];

  // ---------- botões e tocador ----------
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const camada = document.createElement('div'); camada.className = 'vista-projecao'; tela3d.before(camada); // atrás do desenho
  const botoes = novo('div', 'vista-projetor', area.querySelector('.aqui')); botoes.hidden = true;
  const bVer = novo('button', 'chip principal', botoes, ''), bChao = novo('button', 'chip', botoes, '');
  const bSom = document.createElement('button'); bSom.type = 'button'; bSom.className = 'chip'; bSom.hidden = true; // o som do vídeo: fica na barra do alto, só com o filme ligado
  const barra = novo('div', 'projetor-barra folha', area.querySelector('.base')); area.querySelector('.doca').before(barra); barra.hidden = true; barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Cinema do coreto');
  // assistindo, a barra some depois de uns segundos e fica só um ícone meio transparente; passar o mouse (ou tocar) nele a traz de volta
  const icone = rotular(novo('button', 'doca-item projetor-icone', area.querySelector('.doca')), 'filme', 'Vídeo'); icone.hidden = true; icone.title = 'Controles do vídeo'; icone.setAttribute('aria-label', 'Mostrar os controles do vídeo');
  let some = 0;
  const recolher = ms => { clearTimeout(some); some = setTimeout(() => { if (document.activeElement === escolha || !colar.hidden || !pegar.hidden || document.activeElement === regua) recolher(2000); /* com a lista aberta, espera */ else if (vendo) { barra.hidden = true; icone.hidden = false; } }, ms); };
  const mostrarBarra = () => { barra.hidden = false; icone.hidden = true; recolher(5000); };
  const mexeu = ev => ev.pointerType === 'mouse' && (ev.movementX || ev.movementY); // mouse parado em cima não conta
  icone.addEventListener('pointermove', ev => { if (mexeu(ev)) mostrarBarra(); });
  icone.addEventListener('click', ev => { mostrarBarra(); if (!ev.detail) barra.querySelector('button').focus(); }); // pelo teclado, o foco segue para a barra
  barra.addEventListener('pointermove', ev => { if (mexeu(ev)) recolher(4000); });
  barra.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') recolher(1200); });
  barra.addEventListener('click', () => recolher(5000));
  const letreiro = novo('p', 'projetor-nome', barra);
  // para quem toca o que eu escolher. Quem põe um vídeo para todos é o dono dele: enquanto estiver na praça, só ele troca ou desliga; os outros podem ver outro só no seu aparelho
  const quemVe = novo('div', 'projetor-quem', barra), bTodos = novo('button', '', quemVe, 'Para todos'), bMim = novo('button', '', quemVe, 'Só para mim'), aviso = novo('p', 'projetor-recado projetor-aviso', barra); let soMim = false;
  quemVe.setAttribute('role', 'group'); quemVe.setAttribute('aria-label', 'Para quem toca o vídeo'); aviso.hidden = true; aviso.setAttribute('role', 'status');
  let radio = false, quadroYT = null, ligado = false, // radio: num veículo, com o rádio ligado: ouve-se de qualquer lugar, sem perder com a distância (brinquedos.js)
    vendo = false, volume = -1, pausado = false, vez = 0, olhei = 0, desliza = false;
  const mandar = (func, ...args) => quadroYT?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), YOUTUBE);
  const escolha = novo('select', 'chip projetor-escolha', barra); escolha.setAttribute('aria-label', 'Escolher o vídeo');
  // um link colado: toca só neste aparelho, sem avisar a sala e sem guardar nada (recarregou, sumiu)
  let meu = null; // { youtube, nome, artista, dura, inicio }; do aparelho, também local (telao-local.js)
  const trocarMeu = novo => { meu?.local?.fechar(); meu = novo; };
  const colar = novo('form', 'projetor-colar', barra); colar.hidden = true;
  const campo = novo('input', 'projetor-link', colar); campo.type = 'text'; campo.inputMode = 'url'; campo.autocomplete = 'off'; campo.placeholder = 'Cole o link do YouTube'; campo.setAttribute('aria-label', campo.placeholder);
  novo('button', 'chip', colar, 'Tocar').type = 'submit';
  const recado = novo('p', 'projetor-recado', colar, 'Toca só no seu aparelho e não fica salvo.');
  const avisarLink = texto => { colar.hidden = false; recado.textContent = texto; };
  function tocarLink() {
    const l = lerLink(campo.value);
    if (!l) { avisarLink('Esse não parece um link de vídeo do YouTube.'); return; }
    trocarMeu({ youtube: l.id, nome: 'Seu link', artista: '', dura: 6 * 3600, inicio: performance.now() - l.s * 1000 });
    campo.value = ''; campo.blur(); colar.hidden = true; recado.textContent = 'Toca só no seu aparelho e não fica salvo.';
    listar(); aplicar();
  }
  colar.addEventListener('submit', ev => { ev.preventDefault(); tocarLink(); });
  campo.addEventListener('paste', () => setTimeout(() => { if (lerLink(campo.value)) tocarLink(); }));
  const largarLink = () => { trocarMeu(null); listar(); aplicar(); if (vendo) mostrarQuem(); };
  // um vídeo do aparelho: também só aqui, e o arquivo não é enviado para ninguém
  const pegar = novo('div', 'projetor-colar', barra), arquivo = novo('input', '', pegar); pegar.hidden = arquivo.hidden = true; arquivo.type = 'file'; arquivo.accept = 'video/*,.mkv';
  const LOCAL = 'Toca só no seu aparelho: o vídeo não é enviado para ninguém.';
  const bPegar = novo('button', 'chip', pegar, 'Escolher o vídeo'), recadoArquivo = novo('p', 'projetor-recado', pegar, LOCAL); let contei = 0, escolheu = null; // escolheu(erro): quem pediu fora da barra (video.js)
  recadoArquivo.setAttribute('role', 'status');
  bPegar.addEventListener('click', () => { escolheu = null; arquivo.click(); });
  arquivo.addEventListener('change', async () => {
    const [f] = arquivo.files, pediu = escolheu, n = ++contei; arquivo.value = ''; if (!f) return; recadoArquivo.textContent = 'Abrindo o vídeo…'; let l = null, erro = '';
    try { l = await abrirVideo(f); } catch (x) { console.warn(x); erro = 'Este aparelho não conseguiu abrir esse vídeo. Tente um MP4 (H.264).'; }
    if (n !== contei || copiando || dormindo) { l?.fechar(); return; } // já escolheu outro, ou está montando o vídeo da praça
    recadoArquivo.textContent = erro || LOCAL;
    if (l) { mexer(false); pegar.hidden = colar.hidden = true; trocarMeu({ youtube: `aparelho-${n}`, nome: 'Seu vídeo', artista: '', dura: l.dura, inicio: performance.now(), local: l }); listar(); aplicar(); }
    pediu?.(erro);
  });
  escolha.addEventListener('change', () => {
    const v = escolha.value; escolha.blur();
    if (v === COLAR) { colar.hidden = false; pegar.hidden = true; if (passando) escolha.value = passando.video.youtube; campo.focus(); return; }
    colar.hidden = true; pegar.hidden = v !== ARQUIVO;
    if (v === ARQUIVO) { if (passando) escolha.value = passando.video.youtube; escolheu = null; if (navigator.userActivation?.isActive !== false) arquivo.click(); return; }
    if (meu && v === meu.youtube) return;
    tocar(v);
  });
  // os controles do YouTube nunca aparecem (a engrenagem dele muda a velocidade, e não dá para tirar só isso): os daqui bastam. Enquanto ligados, o toque também vai para o tocador, em vez de girar a câmera (pular anúncio)
  const bMexer = rotular(novo('button', 'chip', barra), 'controles', 'Controles');
  const mexer = sim => { area.classList.toggle('mexendo', sim); bMexer.setAttribute('aria-pressed', sim); porControle(); if (sim) desliza = true; };
  bMexer.addEventListener('click', () => mexer(!area.classList.contains('mexendo')));
  // tocar, pausar e a régua: sempre à mão no vídeo do aparelho; nos do YouTube, pelo botão Controles. A régua é só para o que toca neste aparelho: no vídeo de todos, o ponto é o da sala
  const controle = novo('div', 'projetor-colar projetor-regua', barra); controle.hidden = true;
  const bPausa = novo('button', 'chip', controle), regua = novo('input', '', controle), tempo = novo('span', '', controle); regua.type = 'range'; regua.min = 0; regua.step = .1; regua.setAttribute('aria-label', 'Ponto do vídeo');
  function porControle() { const l = local(); controle.hidden = !l && !area.classList.contains('mexendo'); regua.hidden = tempo.hidden = !l && (passando?.video !== meu || !(duracao > 0)); const ate = l ? l.dura : duracao; if (ate > 0) regua.max = ate; }
  const mostrarPonto = (parado, s, dura) => { rotular(bPausa, ...(parado ? ['tocar', 'Tocar'] : ['pausar', 'Pausar'])); if (document.activeElement !== regua) regua.value = s; const texto = `${relogioDe(s)} / ${relogioDe(dura)}`; if (tempo.textContent !== texto) tempo.textContent = texto; };
  bPausa.addEventListener('click', () => { if (meu?.local) meu.local.parado = !meu.local.parado; else mandar(situacao === 1 || situacao === 3 ? 'pauseVideo' : 'playVideo'); });
  regua.addEventListener('input', () => { meu?.local?.ir(+regua.value); recolher(5000); }); regua.addEventListener('change', () => { if (meu && !local()) { segundo = +regua.value; mandar('seekTo', segundo, true); } regua.blur(); });
  const bChao2 = novo('button', 'chip', barra, '');
  rotular(novo('button', 'chip principal', barra), 'andar', 'Voltar à praça').addEventListener('click', () => ver(false));
  const bDesligar = rotular(novo('button', 'chip', barra), 'desligar', 'Desligar'); bDesligar.title = 'Desligar o vídeo para todos'; bDesligar.addEventListener('click', () => { if (meu) largarLink(); else mudar(null); mostrarQuem(); }); // no link colado, só ele sai

  // ---------- o filme da sala: { r: quantas vezes já mudou, q: quem mudou, v: o código do vídeo no YouTube (null: desligado) } e quando começou ----------
  let filme = { r: 0, q: '', v: null }, inicio = 0, mudei = -1e9;
  // o que está no telão: { chave, video, inicio } ou null. A programação do painel tem prioridade sobre o que os visitantes escolhem
  let passando = null, noAr = null, comeca = Infinity; // comeca: quando entra o próximo da programação (performance.now())
  const jaVem = () => noAr || comeca - performance.now() < 60e3;
  const catalogo = () => prog.videos?.length ? prog.videos : RESERVA, achar = id => catalogo().find(v => v.youtube === id);
  const prog = programa(() => { listar(); aplicar(); });
  function listar() {
    escolha.replaceChildren(...catalogo().filter(v => v.visivel).map(v => new Option(v.artista ? `${v.nome} · ${v.artista}` : v.nome, v.youtube)));
    if (meu && !meu.lista) escolha.add(new Option(meu.nome, meu.youtube));
    if (meuVideo) escolha.add(new Option('Vídeo do aparelho…', ARQUIVO));
    escolha.add(new Option('Colar link do YouTube…', COLAR));
    if (passando) escolha.value = passando.video.youtube;
  }
  const local = () => passando?.video.local || null; // o vídeo do aparelho que está no telão
  const seg = () => (local() ? local().segundo : (performance.now() - passando.inicio) / 1000); // em que segundo do vídeo todos estão
  let copiando = false, dormindo = false, semLegendas = 0, previsto = null, duracao = 0; // previsto: a janela de escolher o trecho está aberta; duracao: a que o tocador contou
  // o YouTube escolhe a nitidez pelo tamanho do tocador: ele fica em Full HD e é só encolhido para caber na largura w, com o canto em x, y
  const emFullHD = (f, x, y, w) => { if (+f.width !== 1920) { f.width = 1920; f.height = 1080; } f.style.visibility = 'visible'; f.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(${w / 1920})`; };
  let palco = false; // no tour da câmera o som fica no volume cheio, mesmo com o boneco longe
  const estado = () => (filme.r ? { ...filme, s: Math.round((performance.now() - inicio) / 100) / 10 } : null);
  const deTodos = () => { const v = filme.v && achar(filme.v); return v && performance.now() - inicio < v.dura * 1000 ? v : null; }; // o que alguém pôs para todos e ainda não acabou
  const dono = () => (deTodos() && filme.q !== eu().id ? eu().nome(filme.q) : undefined); // o apelido de outra pessoa que é a dona do vídeo; undefined: está livre (ou o dono já foi embora)
  // toca um vídeo da lista: para todos, ou só aqui
  function tocar(id) {
    if (noAr) return; const v = achar(id); if (!v) return;
    if (!soMim && dono() === undefined) { if (meu) trocarMeu(null); mudar(id); listar(); }
    else { trocarMeu({ ...v, inicio: performance.now(), lista: true }); listar(); aplicar(); }
    mostrarQuem();
  }
  function mostrarQuem() {
    const d = dono(), mim = soMim || d !== undefined || !!meu, meuPublico = !meu && !!deTodos() && filme.q === eu().id; quemVe.hidden = !!noAr;
    bTodos.disabled = d !== undefined; bTodos.setAttribute('aria-pressed', !mim); bMim.setAttribute('aria-pressed', mim); bTodos.title = d !== undefined ? `${d} está passando um vídeo para todos` : 'Todos na praça veem o vídeo que você escolher'; bMim.title = 'Só o seu aparelho vê o vídeo que você escolher';
    const texto = noAr ? '' : d !== undefined ? (meu ? `Este toca só para você. ${d} está passando outro para todos.` : `${d} está passando este vídeo para todos. O que você escolher toca só para você.`) : meu ? 'Este toca só para você.' : soMim ? 'O próximo que você escolher toca só para você.' : meuPublico ? 'Você está passando este vídeo para todos. Só você pode trocar.' : '';
    if (aviso.textContent !== texto) aviso.textContent = texto; aviso.hidden = !texto || !colar.hidden || !pegar.hidden; barra.classList.toggle('com-aviso', !aviso.hidden);
    bDesligar.hidden = !!noAr || (d !== undefined && !meu); const volta = !!meu && !!deTodos(); rotular(bDesligar, volta ? 'recarregar' : 'desligar', volta ? 'Ver o de todos' : 'Desligar'); bDesligar.title = volta ? 'Voltar para o vídeo que todos estão vendo' : meu ? 'Tirar o meu vídeo do telão' : 'Desligar o vídeo para todos';
  }
  bMim.addEventListener('click', () => { bMim.blur(); soMim = true; mostrarQuem(); });
  bTodos.addEventListener('click', () => { // se já via um da lista só para si, ele passa para todos, do ponto em que está
    bTodos.blur(); if (dono() !== undefined) return; soMim = false;
    if (meu?.lista) { const { youtube, inicio: de } = meu; if (performance.now() - mudei < 1000) return; trocarMeu(null); mudar(youtube, de); listar(); } else if (meu) largarLink();
    mostrarQuem();
  });
  function mudar(v, de) { // de: desde quando já está tocando
    if (noAr || dono() !== undefined) return; // na hora da programação ninguém troca; nem o vídeo de quem está na praça
    if (v !== null && performance.now() - mudei < 1000) return; // cliques seguidos não enchem a sala de avisos
    mudei = performance.now(); filme = { r: filme.r + 1, q: eu().id, v }; inicio = de ?? mudei;
    aplicar(); avisar(estado());
  }
  // veio da rede: confere antes de usar; vale a mudança mais nova (empate: a mesma escolha em todos os aparelhos)
  function receber(f) {
    if (!f || !Number.isSafeInteger(f.r) || f.r < 1 || f.r > 1e12 || typeof f.q !== 'string' || f.q.length > 12 || !Number.isFinite(f.s) || f.s < 0) return;
    if (f.v !== null && typeof f.v !== 'string') return; // só toca se estiver na lista (achar)
    if (f.r < filme.r || (f.r === filme.r && f.q <= filme.q)) return;
    filme = { r: f.r, q: f.q, v: f.v }; inicio = performance.now() - f.s * 1000; aplicar();
  }
  function aplicar() {
    if (copiando) return; // o vídeo da praça está copiando o telão (video.js)
    const agora = performance.now(), v = filme.v && achar(filme.v);
    noAr = meu?.local ? null : prog.agora(); // o vídeo do aparelho não é interrompido: pode estar sendo filmado
    // fora da programação: só o que um visitante pediu, até acabar; senão, o telão fica guardado
    const escolheu = v && agora - inicio < v.dura * 1000;
    const novo = noAr ? noAr.video && { chave: noAr.chave, video: noAr.video, inicio: agora - noAr.s * 1000 }
      : meu ? { chave: `meu-${meu.youtube}`, video: meu, inicio: meu.inicio }
      : escolheu ? { chave: `v${filme.r}-${filme.q}`, video: v, inicio } : null;
    escolha.hidden = bDesligar.hidden = !!noAr;
    const nome = x => (x.artista ? `${x.nome}, ${x.artista}` : x.nome), igual = noAr && (noAr.video || noAr.proximo).nome.replace(/\s+/g, ' ') === noAr.nome.replace(/\s+/g, ' ');
    letreiro.textContent = (noAr ? (igual ? '' : `${noAr.nome}: `) : '') + (novo ? nome(novo.video) : noAr ? `já vem ${nome(noAr.proximo)}` : '');
    if (novo?.chave === passando?.chave && novo?.video.youtube === passando?.video.youtube) { if (novo) passando.inicio = novo.inicio; return; }
    if (meu && noAr) meu = null; // entrou a programação: ela vale para todos
    passando = novo; quadroYT = null; camada.replaceChildren(); // o tocador entra no próximo quadro, se o boneco estiver perto o bastante
    if (!posado) buraco.material = vazado; bMexer.hidden = !!local(); duracao = 0; porControle();
    const sim = !!novo; if (sim) escolha.value = novo.video.youtube;
    if (sim !== ligado) { ligado = sim; pano.visible = !sim; buraco.visible = sim; bSom.hidden = !sim; }
    if (!sim && !noAr) ver(false);
  }

  // ---------- o som: só deste aparelho. Sem nenhum toque na página o navegador só deixa tocar mudo ----------
  let mudo = false, semToque = !navigator.userActivation?.hasBeenActive, mudoAgora = null;
  addEventListener('click', () => { semToque = false; }, true);
  // o clique acima já tirou o semToque: mudoAgora diz como o vídeo está de verdade
  bSom.addEventListener('click', () => { mudo = !(mudo || mudoAgora); semToque = false; bSom.blur(); });

  // ---------- o que o tocador conta: se está tocando e em que segundo ----------
  let situacao = null, segundo = 0, contou = 0, pulou = 0, pulos = 0, firme = 0, ritmo = 1, carga = 4, mediu = false, abriu = 0, insistiu = false, semLegenda = 0;
  addEventListener('message', ev => {
    if (ev.origin !== YOUTUBE || !quadroYT || ev.source !== quadroYT.contentWindow) return;
    let i, evento; try { ({ info: i, event: evento } = JSON.parse(ev.data)); } catch { return; }
    if (evento === 'onError' && meu) { largarLink(); avisarLink('Esse vídeo não deixa tocar fora do YouTube.'); return; }
    if (!i || typeof i !== 'object') return;
    if (Number.isInteger(i.playerState)) {
      if (i.playerState === 1 && situacao !== 1) { firme = performance.now(); if (!mediu) { mediu = true; carga = Math.min(8, Math.max(1, (firme - abriu) / 1000)); } } // carga: quanto o tocador leva para começar
      situacao = i.playerState; // firme: desde quando toca sem parar
      if (meu && i.playerState === 0 && passando.video === meu && !previsto) { largarLink(); return; } // o link acabou
    }
    if (i.duration > 0) duracao = i.duration;
    if (Number.isFinite(i.currentTime)) { segundo = i.currentTime; contou = performance.now(); }
  });

  const ouvir = () => quadroYT?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YOUTUBE); // pede para o tocador contar o que faz
  listar();
  function passar(v, de = Math.floor(seg() + (v === meu ? 0 : carga))) { // de: em que segundo começa
    quadroYT = document.createElement('iframe');
    quadroYT.src = `${YOUTUBE}/embed/${v.youtube}?autoplay=1&playsinline=1&rel=0&controls=0&disablekb=1&enablejsapi=1&mute=${mudo || semToque || !teto() ? 1 : 0}${v.aoVivo ? '' : `&start=${Math.max(0, Math.min(de, v.dura - 2))}`}&origin=${encodeURIComponent(location.origin)}`;
    quadroYT.title = v.nome; quadroYT.allow = 'autoplay; encrypted-media; picture-in-picture'; quadroYT.referrerPolicy = 'strict-origin-when-cross-origin';
    quadroYT.width = PX; quadroYT.height = PX * A / L;
    camada.replaceChildren(quadroYT); volume = -1; pausado = false; mudoAgora = mudo || semToque || !teto(); situacao = null; contou = pulou = pulos = firme = 0; ritmo = 1; mediu = false; abriu = performance.now(); insistiu = false; semLegenda = 0; duracao = 0;
  }
  // a câmera vai para a frente do telão e passa a girar em volta dele, ou volta para o boneco
  function ver(sim) {
    if (vendo === sim) return;
    vendo = desliza = sim; mexer(false); if (sim) { mostrarQuem(); mostrarBarra(); } else { clearTimeout(some); barra.hidden = icone.hidden = true; } area.classList.toggle('assistindo', sim);
    if (!sim) document.activeElement?.blur(); // o teclado volta para o jogo
    assistindo(sim);
  }
  // sentar no chão para assistir: três fileiras entre o telão e a entrada, sem ninguém na frente da lente
  const LUGARES = [[-1.5, .75], [-1.5, -.75], [-1.5, 1.65], [-1.5, -1.65], [-.6, 1.2], [-.6, -1.2], [-.6, 2.1], [-.6, -2.1], [1.4, .8], [1.4, -.8], [1.4, 1.7], [1.4, -1.7], [2.4, 0], [2.4, 1.2], [2.4, -1.2]];
  function sentar() {
    if (eu().sentado) { ir(...ponto(.2, 2)); return; } // levanta
    const lugares = () => { const outros = eu().outros; return LUGARES.filter(([f, l]) => { const [px, pz] = ponto(f, l); return outros.every(o => Math.hypot(o.x - px, o.z - pz) > .7); }).map(([f, l]) => ({ trilho: [ponto(f - .3, l), ponto(f, l)], y: chao + .08, giro: Math.atan2(-fx, -fz), chao })); };
    if (!lugares().length) return;
    eu().sentar({ lugares }, 0);
    desliza = vendo; // assistindo: a câmera recua para mostrar também quem está sentado
  }
  bChao.addEventListener('click', sentar); bChao2.addEventListener('click', sentar);
  // alguém pediu o telão sem dizer o vídeo: um dos marcados no painel como plano de fundo (cada hora é um), ou o primeiro da lista
  const pedir = () => { const id = prog.fundo()?.video.youtube || escolha.options[0]?.value; if (id && id !== COLAR && id !== ARQUIVO) tocar(id); };
  function abrir() {
    if (!eu().sentado) ir(...ponto(.2, 2)); // o boneco fica ao lado do projetor, fora da frente do telão
    if (!ligado && !jaVem()) pedir(); // faltando pouco para a programação, espera por ela
    if (!ligado && !jaVem()) return;
    ver(true);
  }
  bVer.addEventListener('click', abrir);

  // leva o tocador para cima do telão: pixels do tocador → metros → tela (a mesma conta que a câmera faz com o desenho)
  const meio = new THREE.Vector3(0, yT, -FUNDO).applyMatrix4(g.matrixWorld), dir = new THREE.Vector3(fx, 0, fz), v = new THREE.Vector3(), m = new THREE.Matrix4(), t = new THREE.Matrix4();
  function encaixar(camera, tela = quadroYT) {
    const afrente = v.copy(meio).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) > .5 && v.dot(dir) < 0; // telão na frente da câmera, pelo lado certo
    tela.style.visibility = afrente ? 'visible' : 'hidden'; if (!afrente) return;
    const W = area.clientWidth, H = area.clientHeight, e = L / PX;
    m.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 1, 0, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(buraco.matrixWorld);
    const curvo = noTelao(camera, m, L, A, W, H), s = curvo?.cresce || 1; if (curvo) m.premultiply(curvo.ajuste); // com a grande angular
    m.multiply(t.set(e * s, 0, 0, -L / 2 * s, 0, -e * s, 0, A / 2 * s, 0, 0, e, 0, 0, 0, 0, 1));
    const n = m.elements, w = n[15]; tela.style.transform = `matrix3d(${n.map(k => +(k / w).toFixed(9)).join(',')})`;
  }

  // para o vídeo da praça (video.js): o telão como estava em cada instante da filmagem (guardado, subindo, tocando), para a montagem repetir
  function fita() {
    const t = [], l = []; let i = 0, posto = -1, ligou = null, desligou = Infinity, ponto = 0, filme = null, daqui = null; // ligou, desligou: segundos da filmagem; ponto: em que segundo do vídeo ele estava ao ligar
    return {
      get ligou() { return ligou; }, get desligou() { return desligou; }, get ponto() { return ponto; },
      get local() { return daqui; }, get trechos() { return emTrechos(t.map((s, n) => ({ s, v: l[n].daqui && l[n].daqui === daqui ? l[n].v : null, toca: l[n].toca }))); }, // o vídeo do aparelho e que parte dele apareceu em cada instante
      cena: () => (daqui ? (daqui.fechado ? null : daqui.copia()) : filme ? cenaDe(filme.id, filme.parte) : null),
      anotar(s) {
        t.push(s); const q = ligado ? local() : null; l.push({ altura, ligado, pano: pano.material, daqui: q, v: q?.segundo, toca: q?.tocando }); if (q) daqui = q; if (!ligado) { if (ligou !== null && desligou === Infinity) desligou = s; return; }
        if (ligou === null) { ligou = s; ponto = seg(); } desligou = Infinity; filme = { id: passando.video.youtube, parte: seg() / passando.video.dura };
      },
      abrir() { g.add(movel); i = 0; posto = -1; },
      por(s) {
        if (!t.length) return; while (i < t.length - 1 && t[i + 1] <= s) i++; while (i > 0 && t[i] > s) i--;
        const a = l[i], b = l[i + 1] || a, k = b === a ? 0 : Math.min(1, Math.max(0, (s - t[i]) / (t[i + 1] - t[i]))), h = a.altura + (b.altura - a.altura) * k, video = a.ligado && buraco.material !== vazado; // sem a imagem do vídeo: o pano, e não um buraco
        por(h); movel.visible = h > 0; pano.visible = !video; buraco.visible = video; facho.visible = a.ligado && h === 1; pano.material = a.pano; if (a.ligado) for (const r of rolos) r.rotation.x = -s * 3;
        if (h !== posto && (posto < 0 || h === 0 || h === 1)) parou(); posto = h; // a sombra
      },
      fechar() { movel.visible = true; por(+emPe()); pano.visible = !ligado; buraco.visible = ligado; if (!altura && !ocupando) g.remove(movel); parou(); },
    };
  }
  const cenaDe = (id, parte) => Promise.race([anuncio.cena(id, parte), new Promise(ok => setTimeout(ok, 2500, null))]);
  const barrou = () => { semToque = true; };
  // a cada quadro, com um vídeo do aparelho: a imagem nova, os controles, o som e a pausa de quem foi para longe
  function quadroLocal(l, camera, dt, d, abafado) {
    // pelo buraco, o vídeo original, sem perder definição; o buraco não se entorta com a lente curva: aí vai a cópia
    if (l.tela.parentNode !== camada) { l.tela.width = PX; l.tela.height = PX * A / L; camada.replaceChildren(l.tela); }
    if (!posado) { if (reforco(camera) === 1) { buraco.material = vazado; encaixar(camera, l.tela); } else { buraco.material = l.acompanhar(); l.tela.style.visibility = 'hidden'; } }
    if (l.tocando) for (const r of rolos) r.rotation.x -= dt * 3;
    if ((vez += dt) < .25) return; vez = 0;
    if (vendo && !barra.hidden) mostrarPonto(l.parado, l.segundo, l.dura);
    mudoAgora = mudo || semToque; l.som(mudoAgora, volumeDe(d, abafado) / 100); l.tocar(vendo || radio || palco || d <= LONGE, barrou);
  }
  const teto = () => (noAr?.video?.volume === undefined ? 100 : prog.agora()?.video?.volume ?? noAr.video.volume); // o que o administrador escolheu no "Tocar agora"; no resto, cheio
  const volumeDe = (d, abafado) => Math.round(teto() * (vendo || radio || palco ? 1 : Math.min(1, Math.max(0, 1 - (d - 4) / (LONGE - 4))) ** 1.6 * (abafado ? .3 : 1))); // cheio no coreto, some aos poucos até a beira da praça
  const longe = p => Math.hypot(p.x - x, p.z - z), olho = new THREE.Vector3();
  return {
    grupo: g, som: bSom, abrir, sair: () => ver(false),
    // para o tour da câmera: onde estão o telão e o coreto; o som cheio durante o tour (o vídeo segue de onde está)
    palco: {
      de: { meio, frente: dir, largura: L, coreto: new THREE.Vector3(x, chao, z), chao },
      soar(sim) { palco = sim; if (sim && !ligado && !jaVem()) pedir(); }, // o tour precisa do telão em pé, com filme
    },
    estado, receber,
    // para a foto: a cena que vai no lugar do vídeo (o desenho não enxerga o tocador), posta só no quadro fotografado
    cena: () => (ligado ? local()?.copia() || cenaDe(passando.video.youtube, seg() / passando.video.dura) : null), fita,
    posar(material) { posado = !!material; buraco.material = material || vazado; },
    // o vídeo do aparelho: o que está no telão, ou null; e a escolha de um, dentro de um clique. pronto(erro): '' se deu certo
    get local() { return ligado ? local() : null; }, escolherArquivo(pronto) { escolheu = pronto; arquivo.click(); },
    get naTela() { // o vídeo está tocando e aparece no quadro?
      if (!ligado || situacao !== 1 || !quadroYT || quadroYT.style.visibility === 'hidden') return false;
      const r = quadroYT.getBoundingClientRect(), t = area.getBoundingClientRect(); return r.right > t.left && r.left < t.right && r.bottom > t.top && r.top < t.bottom;
    },
    get ligado() { return ligado; },
    get segundo() { return ligado ? seg() : 0; }, // em que ponto do vídeo o telão está
    // para o vídeo da praça (video.js): o tocador vem para a frente, do tamanho da tela, e toca a partir do segundo dado; a página copia o que aparece
    camada, naFrente: () => area.classList.add('copiando'),
    // a janela de escolher o trecho (video.js): o tocador aparece em cima do elemento lugar. Ele não pode mudar de lugar na página (recarregaria): só é posto por cima
    previa(lugar) {
      copiando = true; if (!quadroYT) passar(passando.video);
      let toca = true, alvo = null, pedi = performance.now(); // alvo: o segundo pedido por último, e quando
      const por = () => { const r = lugar.getBoundingClientRect(), a = area.getBoundingClientRect(); emFullHD(quadroYT, r.left - a.left, r.top - a.top, r.width); };
      area.classList.add('previa'); por();
      const vigia = setInterval(() => {
        por(); if (!contou) ouvir(); if (situacao === 1) { pedi = performance.now(); if (volume !== 70) { volume = 70; mandar('setPlaybackRate', 1); mandar(mudo ? 'mute' : 'unMute'); mandar('setVolume', 70); } mandar('unloadModule', 'captions'); }
        else if (toca && performance.now() - pedi > 6000) { pedi = performance.now(); passar(passando.video, Math.floor(alvo ?? seg())); por(); } // travou carregando: abre de novo, já no ponto
        else if (toca && situacao !== 3) mandar('playVideo');
      }, 250);
      previsto = { fechar() { clearInterval(vigia); area.classList.remove('previa'); previsto = null; } };
      return {
        ir(s) { alvo = s; pedi = performance.now(); mandar('seekTo', s, true); }, tocar(sim) { toca = sim; pedi = performance.now(); mandar(sim ? 'playVideo' : 'pauseVideo'); }, fechar: previsto.fechar,
        get segundo() { return contou && situacao === 1 ? segundo + (performance.now() - contou) / 1000 : null; }, // null: carregando ou parado
        get dura() { return duracao || (passando.video === meu ? 0 : passando.video.dura); }, // 0: ainda não se sabe
      };
    },
    async copiar(desde, escondido) { // escondido: o Chrome copia o tocador mesmo coberto pela tela de espera
      previsto?.fechar(); copiando = true; const ANTES = 5; // começa um pouco antes: dá tempo de o título do YouTube sumir e a imagem ficar nítida
      if (!quadroYT) passar(passando.video);
      const W = area.clientWidth, H = area.clientHeight, w = Math.floor(Math.min(W, H * 16 / 9)), alvo = Math.max(0, desde - ANTES), por = () => emFullHD(quadroYT, (W - w) / 2, (H - w * 9 / 16) / 2, w);
      if (!escondido) area.classList.add('copiando'); por();
      const espera = () => new Promise(ok => setTimeout(ok, 200)), noPonto = () => contou && situacao === 1 && segundo > alvo - 1.5 && segundo < Math.max(desde - 1, alvo + .5);
      // vai ao ponto e espera tocar; se travar carregando, abre o tocador de novo já no ponto
      for (let vez = 0; ; vez++) {
        if (vez) { passar(passando.video, Math.floor(alvo)); por(); } else { mandar('seekTo', alvo, true); mandar('playVideo'); await espera(); contou = 0; }
        const limite = performance.now() + (vez ? 15000 : 7000);
        while (!noPonto() && performance.now() < limite) { if (!contou) ouvir(); if (situacao !== 1 && situacao !== 3) mandar('playVideo'); await espera(); }
        if (noPonto()) break; if (vez === 2) throw new Error('o vídeo do telão não começou a tocar');
      }
      mandar('setPlaybackRate', 1); mandar('unMute'); mandar('setVolume', 100); mandar('unloadModule', 'captions');
      semLegendas = setInterval(() => { mandar('unloadModule', 'captions'); mandar('unloadModule', 'cc'); }, 400); // às vezes a legenda volta sozinha
      return { tela: quadroYT, segundo: () => segundo + (situacao === 1 ? (performance.now() - contou) / 1000 : 0), acabou: () => situacao === 0 };
    },
    largar() { // devolve o tocador ao telão
      previsto?.fechar(); if (!copiando) return; copiando = false; clearInterval(semLegendas); area.classList.remove('copiando');
      if (quadroYT) { quadroYT.width = PX; quadroYT.height = PX * A / L; } volume = -1; mudoAgora = null; pulou = pulos = 0; aplicar();
    },
    // montando o vídeo da praça: o tocador para, com som e tudo, e o computador fica só para o desenho; depois volta ao ponto em que a sala está
    dormir(sim) {
      if (sim === dormindo) return; dormindo = sim; if (sim && altura) { por(+emPe()); parou(); } // no vídeo ele não fica parado no meio da subida
      mandar(sim ? 'pauseVideo' : 'playVideo'); local()?.tocar(!sim, barrou); pausado = sim; if (!sim) { volume = -1; pulou = pulos = 0; }
    },
    get vendo() { return vendo; },
    get deslizando() { return desliza; },
    perto: p => longe(p) < PERTO,
    get passando() { return ligado; },
    get titulo() { return passando?.video.nome || ''; }, ouvir(sim) { radio = sim; if (sim) mudo = false; vez = 1; },
    // o meio do telão, para quem está em p olhar: no coreto, do lado da imagem e com o telão em pé; senão null
    olhado: p => (altura > .5 && longe(p) < PERTO && Math.abs(p.y - chao) < .6 && (p.x - x) * fx + (p.z - z) * fz > .6 - FUNDO ? meio : null),
    obstaculos, // só enquanto ele não está guardado (ocupar)
    diante: ponto(1.2, 0),
    eh(obj) { for (; obj; obj = obj.parent) if (obj === g) return true; return false; },
    soltar() { desliza = false; }, // a pessoa arrastou: a câmera é dela
    // assistindo: a câmera desliza até caber o telão inteiro; dali em diante gira e aproxima em volta dele (alvo = o centro da órbita)
    camera(camera, alvo, dt) {
      const tg = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), d = Math.max(A / 2 / tg * 1.9, L / 2 / tg / camera.aspect * 1.5, eu().sentado ? 5.6 : 0), k = Math.min(1, dt * 4);
      alvo.lerp(meio, k); if (!desliza) return;
      camera.position.lerp(olho.copy(meio).addScaledVector(dir, d), k);
      if (camera.position.distanceTo(olho) < .02) desliza = false;
    },
    // a cada quadro, depois de desenhar: p = onde está o boneco
    // abafado: dentro da igreja
    quadro(camera, dt, p, abafado) {
      if (copiando || dormindo) return;
      const d = longe(p);
      const resta = (comeca - performance.now()) / 1000; if (resta <= 0) { comeca = Infinity; olhei = 1; } // chegou a hora
      if ((olhei += dt) > .5) { // começou ou acabou um vídeo da programação?
        olhei = 0; aplicar(); if (vendo) mostrarQuem();
        const vem = noAr ? (noAr.video ? [] : [{ dia: 'A seguir', hora: '', falta: noAr.falta, nome: noAr.nome, video: noAr.proximo }]) : prog.proximas();
        comeca = vem.length ? performance.now() + vem[0].falta * 1000 : Infinity;
        if (!ligado && movel.parent && d < LONGE * 2 && !(vem[0]?.falta <= CONTAGEM)) pano.material = anuncio.mostrar(vem) || branco;
      }
      if (!ligado && resta > 0 && resta <= CONTAGEM && d < LONGE * 2) pano.material = anuncio.contar(resta);
      mover(dt);
      botoes.hidden = vendo || d > (ligado || noAr ? LONGE : PERTO); bChao.hidden = d > PERTO;
      if (vendo || !botoes.hidden) {
        const chao = eu().sentado ? ['levantar', 'Levantar'] : ['sentar', 'Sentar no chão'];
        rotular(bVer, 'telao', ligado || jaVem() ? 'Ver o telão' : 'Ligar o telão');
        rotular(bChao, ...chao); rotular(bChao2, ...chao);
      }
      if (!ligado) return;
      const som = mudo || mudoAgora ? 'mudo' : 'som'; if (bSom.dataset.som !== som) { bSom.dataset.som = som; rotular(bSom, som, 'Som'); bSom.title = som === 'mudo' ? 'Ligar o som do vídeo' : 'Desligar o som do vídeo'; bSom.setAttribute('aria-label', bSom.title); }
      if (local()) { quadroLocal(local(), camera, dt, d, abafado); return; }
      if (seg() >= passando.video.dura) { aplicar(); if (!ligado) return; } // acabou
      if (!quadroYT) { if (!vendo && !radio && d > LONGE) return; passar(passando.video); }
      encaixar(camera); if (!pausado) for (const r of rolos) r.rotation.x -= dt * 3;
      // o som diminui com a distância; longe demais, pausa e continua quando a pessoa volta
      if ((vez += dt) < .25) return; vez = 0;
      const agora = performance.now();
      if (!contou) ouvir();
      if (vendo && !barra.hidden && area.classList.contains('mexendo')) { porControle(); mostrarPonto(situacao !== 1 && situacao !== 3, segundo, duracao); }
      // o navegador barrou o vídeo com som: tenta uma vez mudo (o botão liga o som)
      if (!insistiu && agora - abriu > 6000) { insistiu = true; if (situacao === -1 || situacao === 5) { semToque = true; mudoAgora = null; mandar('mute'); mandar('playVideo'); } }
      if (semLegenda < 20 && situacao === 1) { semLegenda++; mandar('unloadModule', 'captions'); } // legenda desligada (insiste nos primeiros segundos: às vezes ela carrega depois)
      const calado = mudo || semToque || !teto(); /* no zero, mudo de verdade: o iPhone não obedece ao volume */ if (calado !== mudoAgora) { mudoAgora = calado; mandar(calado ? 'mute' : 'unMute'); }
      // adiantado ou atrasado em relação à sala (anúncio, internet lenta, voltou da pausa): pula para o ponto certo
      // diferença pequena: acelera ou freia de leve até alcançar (pular faz o vídeo carregar de novo e atrasar mais, o que virava um trava-trava);
      // só pula longe demais, e só depois de tocar firme uns segundos
      if (meu && situacao !== null && contou) meu.inicio = passando.inicio = agora - (segundo + (situacao === 1 ? (agora - contou) / 1000 : 0)) * 1000; // no link colado manda o tocador: dá para avançar e voltar à vontade
      else if (!passando.video.aoVivo && situacao === 1 && agora - contou < 1500 && agora - firme > 3000) {
        const dif = segundo + (agora - contou) / 1000 - seg(); // + adiantado, - atrasado
        if (Math.abs(dif) > (pulos ? 15 : 3) && agora - pulou > 20000) { pulou = agora; pulos++; mandar('seekTo', seg() + 1, true); } // cada pulo recarrega: um por vídeo, depois só se desandar muito
        else { const r = dif < -.8 ? 1.15 : dif > .8 ? .9 : Math.abs(dif) < .2 ? 1 : ritmo; if (r !== ritmo) { ritmo = r; mandar('setPlaybackRate', r); } }
      }
      const fora = !vendo && !radio && d > LONGE;
      if (fora !== pausado) { pausado = fora; mandar(fora ? 'pauseVideo' : 'playVideo'); }
      const alto = volumeDe(d, abafado);
      if (alto !== volume) { volume = alto; mandar('setVolume', alto); }
    },
  };
}
