// A casca do jogo: a barra de baixo (doca) com as ações principais, as ações do lugar onde o boneco está (aqui), o menu Mais e as janelas (folhas).
// Tudo o que fica embaixo mora em .base, uma pilha: dica, ações do lugar, janela aberta e a doca. Cada um empurra o outro, sem alturas fixas.
import { icone, rotular } from './icones.js';
import { lembrar } from './carga.js';

const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai?.append(el); return el; };

// só uma janela aberta por vez: abrir uma fecha as outras. fechar(porFora): porFora é um toque na praça
export function janela(area, nome, fechar) {
  area.addEventListener('janela', ev => { if (ev.detail !== nome) fechar(!ev.detail); });
  return () => area.dispatchEvent(new CustomEvent('janela', { detail: nome }));
}

export function doca(area) {
  const topo = novo('div', 'vista-topo', area), base = novo('div', 'base', area), aqui = novo('div', 'aqui', base), barra = novo('nav', 'doca', base);
  aqui.setAttribute('role', 'group'); aqui.setAttribute('aria-label', 'O que fazer aqui'); barra.setAttribute('aria-label', 'Ações');
  area.addEventListener('pointerdown', ev => { if (ev.target.tagName === 'CANVAS') area.dispatchEvent(new CustomEvent('janela', { detail: '' })); });
  addEventListener('keydown', ev => { if (ev.key === 'Escape') area.dispatchEvent(new CustomEvent('janela', { detail: '' })); });

  const item = (desenho, texto, ordem, classe = '') => { const b = rotular(novo('button', `doca-item ${classe}`, barra), desenho, texto); b.style.order = ordem; b.dataset.acao = desenho; return b; };

  // ---------- tela limpa: um botão redondo no canto guarda a doca e os botões de cima. "Botões sempre à mostra", em Mais, volta ao jeito antigo ----------
  const FIXOS = 'jogo3d-botoes-fixos', bola = novo('button', 'menu-bola'), chamada = novo('button', 'menu-chamada'); barra.before(chamada, bola);
  bola.innerHTML = icone('menu') + icone('fechar'); bola.setAttribute('aria-label', 'Abrir ou fechar o menu'); bola.title = 'Menu'; rotular(chamada, 'fala'); chamada.setAttribute('aria-label', 'Falaram com você: abrir a conversa'); chamada.hidden = true;
  let limpa = !lembrar(FIXOS), relogio = 0, sumir = 0, mexeu = -1e9; // mexeu: quando o mouse andou por cima do menu (parado não conta: ele pode ter nascido debaixo do dedo)
  barra.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' && (ev.movementX || ev.movementY)) mexeu = performance.now(); });
  const avisarMenu = janela(area, 'menu', () => menu(false));
  const menu = sim => { clearTimeout(relogio); area.classList.toggle('menu-aberto', sim); bola.setAttribute('aria-expanded', sim); }; menu(false);
  bola.addEventListener('click', ev => {
    if (ev.detail) bola.blur(); // pelo teclado, o foco fica
    if (area.classList.contains('menu-aberto')) { menu(false); return; }
    if ([...area.querySelectorAll('.folha:not([hidden], .projetor-barra)')].length) { area.dispatchEvent(new CustomEvent('janela', { detail: '' })); return; } // com uma janela aberta, ele é o ✕ dela
    avisarMenu(); menu(true);
  });
  barra.addEventListener('click', ev => { if (ev.target.closest('button')) menu(false); });
  // alguém falou: um atalho para a conversa em cima do botão. O de uma fala para todos some sozinho; o da privada espera a pessoa ler
  const calar = () => { clearTimeout(sumir); chamada.hidden = true; chamada.classList.remove('privada'); };
  const chamou = privada => { clearTimeout(sumir); chamada.hidden = false; if (privada) chamada.classList.add('privada'); if (!chamada.classList.contains('privada')) sumir = setTimeout(calar, 12000); };
  chamada.addEventListener('click', () => { calar(); barra.querySelector('.vista-falar')?.click(); });
  // Câmera, Mais e quem está na praça moram em cima ou dentro do menu, conforme o jeito escolhido
  const deCima = () => [['.abre-camera', topo, 6], ['.vista-passear', area, 7], ['.abre-mais', topo, 9]].map(([s, casa, ordem]) => [area.querySelector(s), casa, ordem]).filter(([el]) => el);
  const arrumar = () => { area.classList.toggle('limpa', limpa); if (!limpa) menu(false); for (const [el, casa, ordem] of deCima()) { el.style.order = ordem; (limpa ? barra : casa).append(el); } };
  // com tudo montado; ao entrar, o menu fica aberto uns segundos e se recolhe no botão, para mostrar onde as coisas estão
  function recolher() {
    arrumar(); const entrou = () => !area.matches('.abrindo, .na-capa'), mostrar = () => { if (!limpa) return; menu(true); const fechar = () => { if (performance.now() - mexeu < 1500 || barra.matches(':focus-within')) relogio = setTimeout(fechar, 1500); else menu(false); }; relogio = setTimeout(fechar, 5000); };
    if (entrou()) { mostrar(); return; }
    const olho = new MutationObserver(() => { if (entrou()) { olho.disconnect(); mostrar(); } }); olho.observe(area, { attributes: true, attributeFilter: ['class'] });
  }
  // atalhos do teclado: Enter fala, F foto, G gestos
  const ATALHOS = { Enter: 'fala', KeyF: 'foto', KeyG: 'gesto' };
  addEventListener('keydown', ev => {
    const acao = ATALHOS[ev.code]; if (!acao || ev.defaultPrevented || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest?.('input, textarea, select, button, a')) return;
    if (area.matches('.abrindo, .na-capa, .no-perfil, .camera-solta, .circulo-aberto') || document.body.classList.contains('filme') || area.querySelector('.vista-foto, .foto-revelando, .video-veu')) return;
    const b = barra.querySelector(`[data-acao="${acao}"]`); if (!b) return; ev.preventDefault(); b.click(); menu(false); if (acao === 'fala') base.querySelector('.vista-frases:not([hidden]) .vista-campo')?.focus({ preventScroll: true });
  });
  // uma janela com título e ✕; botao: quem abre e fecha
  function folha(nome, titulo, botao, classe = '', pai = null, aoAbrir) {
    const el = novo('section', `folha ${classe}`); el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', titulo); if (pai) pai.append(el); else barra.before(el);
    const cab = novo('header', 'folha-cab', el); novo('h2', '', cab, titulo); const x = rotular(novo('button', 'redondo', cab), 'fechar'); x.setAttribute('aria-label', 'Fechar');
    const corpo = novo('div', 'folha-corpo', el), avisar = janela(area, nome, () => mostrar(false));
    function mostrar(sim) { if (sim) { avisar(); aoAbrir?.(); } el.hidden = !sim; botao?.setAttribute('aria-expanded', sim); }
    botao?.setAttribute('aria-expanded', false); botao?.addEventListener('click', () => { mostrar(el.hidden); botao.blur(); }); x.addEventListener('click', () => { mostrar(false); botao?.focus({ preventScroll: true }); });
    return { el, corpo, mostrar };
  }

  // ---------- Mais ----------
  const bMais = rotular(novo('button', 'chip abre-mais', topo), 'mais', 'Mais'); bMais.setAttribute('aria-label', 'Mais opções'); bMais.style.order = 9;
  const mais = folha('mais', 'Mais', bMais, 'folha-mais', area);
  const opcao = (desenho, texto, detalhe, fazer) => {
    const b = novo('button', 'linha', mais.corpo); b.innerHTML = icone(desenho); const t = novo('span', '', b); novo('b', '', t, texto); if (detalhe) novo('small', '', t, detalhe);
    b.addEventListener('click', () => { mais.mostrar(false); fazer(); }); return b;
  };

  // ---------- Como jogar ----------
  const toque = matchMedia('(pointer: coarse)').matches, ajuda = folha('ajuda', 'Como jogar', null, 'folha-ajuda');
  for (const [d, t, s] of toque ? [
    ['andar', 'Andar', 'Toque no chão, e o boneco vai até lá.'], ['mover', 'Olhar em volta', 'Arraste com um dedo. Com dois, a vista vai para os lados.'], ['aproximar', 'Aproximar', 'Junte ou separe dois dedos. Bem de longe, você vê a praça do alto.'],
    ['sentar', 'Sentar', 'Toque num banco.'], ['fala', 'Conversar', 'No botão do canto, toque em Falar. O que já foi dito também fica ali.'], ['lugar', 'Ir direto a um lugar', 'No botão do canto, toque em Lugares e escolha a foto.'],
  ] : [
    ['andar', 'Andar', 'Clique no chão, ou use W A S D e as setas. Com Shift, corre.'], ['mover', 'Olhar em volta', 'Arraste com o mouse. Com Shift, a vista vai para os lados.'], ['aproximar', 'Aproximar', 'Use a roda do mouse. Bem de longe, você vê a praça do alto.'],
    ['sentar', 'Sentar', 'Clique num banco.'], ['fala', 'Conversar', 'Aperte Enter, ou clique em Falar no botão do canto. O que já foi dito também fica ali.'], ['lugar', 'Ir direto a um lugar', 'No botão do canto, clique em Lugares e escolha a foto.'], ['foto', 'Atalhos', 'F tira foto, G abre os gestos e Esc fecha o que estiver aberto.'],
  ]) { const l = novo('div', 'linha', ajuda.corpo); l.innerHTML = icone(d); const x = novo('span', '', l); novo('b', '', x, t); novo('small', '', x, s); }
  const bFixos = opcao('controles', 'Botões sempre à mostra', 'Desligado: tudo fica no botão do canto', () => { limpa = !limpa; lembrar(FIXOS, !limpa); arrumar(); marcarFixos(); });
  bFixos.classList.add('chave'); bFixos.setAttribute('role', 'switch'); novo('i', '', bFixos); const marcarFixos = () => bFixos.setAttribute('aria-checked', !limpa); marcarFixos();
  opcao('ajuda', 'Como jogar', 'Andar, olhar, sentar e conversar', () => ajuda.mostrar(true));

  // ---------- Lugares: um cartão com foto para cada parada da praça ----------
  const bLugares = item('lugar', 'Lugares', 1), quadro = folha('lugares', 'Para onde vamos?', bLugares, 'folha-lugares', null, () => { for (const i of quadro.corpo.querySelectorAll('img[data-src]')) { i.src = i.dataset.src; delete i.dataset.src; } }); // as fotos só vêm quando a janela abre
  // lista: [{ nome, detalhe, foto, icone, ir() }]
  function lugares(lista) {
    for (const l of lista) {
      const b = novo('button', 'cartao', quadro.corpo), img = novo('img', '', b); img.alt = ''; img.dataset.src = l.foto; img.width = 320; img.height = 200;
      const t = novo('span', 'cartao-texto', b); novo('b', '', t, l.nome); novo('small', '', t, l.detalhe);
      b.addEventListener('click', () => { quadro.mostrar(false); l.ir(); });
    }
  }
  return { base, aqui, topo, barra, item, folha, opcao, lugares, recolher, chamou, calar };
}
