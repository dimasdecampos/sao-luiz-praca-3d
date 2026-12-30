// A casca do jogo: a barra de baixo (doca) com as ações principais, as ações do lugar onde o boneco está (aqui), o menu Mais e as janelas (folhas).
// Tudo o que fica embaixo mora em .base, uma pilha: dica, ações do lugar, janela aberta e a doca. Cada um empurra o outro, sem alturas fixas.
import { icone, rotular } from './icones.js';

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

  const item = (desenho, texto, ordem, classe = '') => { const b = rotular(novo('button', `doca-item ${classe}`, barra), desenho, texto); b.style.order = ordem; return b; };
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
    ['sentar', 'Sentar', 'Toque num banco.'], ['fala', 'Conversar', 'Toque em Falar. O que já foi dito também fica ali.'], ['lugar', 'Ir direto a um lugar', 'Toque em Lugares e escolha a foto.'],
  ] : [
    ['andar', 'Andar', 'Clique no chão, ou use W A S D e as setas. Com Shift, corre.'], ['mover', 'Olhar em volta', 'Arraste com o mouse. Com Shift, a vista vai para os lados.'], ['aproximar', 'Aproximar', 'Use a roda do mouse. Bem de longe, você vê a praça do alto.'],
    ['sentar', 'Sentar', 'Clique num banco.'], ['fala', 'Conversar', 'Clique em Falar. O que já foi dito também fica ali.'], ['lugar', 'Ir direto a um lugar', 'Clique em Lugares e escolha a foto.'],
  ]) { const l = novo('div', 'linha', ajuda.corpo); l.innerHTML = icone(d); const x = novo('span', '', l); novo('b', '', x, t); novo('small', '', x, s); }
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
  return { base, aqui, topo, barra, item, folha, opcao, lugares };
}
