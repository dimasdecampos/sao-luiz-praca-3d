// No computador não há alavanca nem botões de pilotar na tela: um quadro no canto mostra as teclas do momento (a pé, no carro, no avião, no helicóptero), no 3D e
// no 2D. Quem encosta o dedo na tela volta a ver os controles de toque (notebook com tela de toque). H esconde e mostra o quadro; a escolha fica guardada.
import { lembrar } from './carga.js';

const ESCONDEU = 'jogo3d-sem-teclas', SETAS = ['↑', '↓', '←', '→'], RADIO = [['R'], 'Rádio da praça', { liga: '.voo-radio' }], CAMERA = [['C'], 'Soltar a câmera', { liga: '.voo-camera' }];
const MEGA = [['M'], 'Megarrampa', { liga: '.voo-mega' }]; // só depois do segredo
const SAIDAS = [[['Enter'], 'Falar'], [['F'], 'Tirar foto'], [['G'], 'Gestos']];
// [teclas, o que fazem, { liga: o botão que diz se está ligado (escondido, a linha some); nivel: de onde vem a barrinha }]
const turbo = onde => ({ nivel: () => parseFloat(document.querySelector(onde)?.style.getPropertyValue('--carga') || 100) }), gas = { nivel: () => +document.querySelector('.acelerador')?.getAttribute('aria-valuenow') || 0 };
const MODOS = {
  pe: ['A pé', [[['W', 'A', 'S', 'D'], 'Andar (ou setas)'], [['Shift'], 'Correr'], [['Mouse'], 'Arraste para olhar'], ...SAIDAS]],
  carro: ['Dirigindo', [[['↑', '←', '→'], 'Dirigir'], [['↓'], 'Frear e dar ré'], [['Espaço'], 'Turbo', turbo('.comando .cima')], [['Q'], 'Pular'], MEGA, CAMERA, RADIO]],
  aviao: ['No avião', [[['←', '→'], 'Virar'], [['↓'], 'Subir'], [['↑'], 'Descer'], [['Espaço'], 'Acelerar', gas], [['Shift'], 'Desacelerar'], [['Q'], 'Pirueta'], CAMERA, RADIO]],
  heli: ['No helicóptero', [[SETAS, 'Voar'], [['Espaço'], 'Subir'], [['Shift'], 'Descer'], [['Q'], 'Pirueta'], [['E'], 'Ímã', { liga: '.voo-ima' }], MEGA, CAMERA, RADIO]],
  pe2d: ['A pé', [[['W', 'A', 'S', 'D'], 'Andar (ou setas)'], [['Shift'], 'Correr'], ...SAIDAS]],
  carro2d: ['Dirigindo', [[SETAS, 'Dirigir'], [['Mouse'], 'Segure para ir até lá'], [['Espaço'], 'Turbo', turbo('.mapa-manche .turbo')], RADIO]],
  aviao2d: ['No avião', [[SETAS, 'Voar'], [['Mouse'], 'Segure para ir até lá'], [['Espaço'], 'Subir'], [['Shift'], 'Descer'], [['E'], 'Modo Esporte', { liga: '.voo-esporte' }], RADIO]],
};

export function teclas(area) {
  const novo = (tag, classe, pai, texto = '') => { const e = document.createElement(tag); e.className = classe; e.textContent = texto; pai?.append(e); return e; };
  const quadro = novo('aside', 'teclas', area), cab = novo('button', 'teclas-cab', quadro), titulo = novo('b', '', cab), dica = novo('span', '', cab), lista = novo('div', 'teclas-lista', quadro);
  quadro.setAttribute('aria-label', 'Teclas'); cab.type = 'button'; cab.title = 'Esconder ou mostrar as teclas (H)'; novo('kbd', '', dica, 'H');
  let aberto = !lembrar(ESCONDEU), modo = '', linhas = [];
  const abrir = sim => { aberto = sim; lembrar(ESCONDEU, !sim); modo = ''; olhar(); };
  cab.addEventListener('click', () => { cab.blur(); abrir(!aberto); });
  const qual = () => { const m = area.querySelector('.voo-manche:not([hidden])'); return !m ? (area.classList.contains('mapa') ? 'pe2d' : 'pe') : m.dataset.tipo || (m.querySelector('.sobe')?.hidden === false ? 'aviao2d' : 'carro2d'); };
  function olhar() {
    const q = qual();
    if (q !== modo) {
      modo = q; const [nome, itens] = MODOS[q]; titulo.textContent = aberto ? nome : 'Teclas'; cab.setAttribute('aria-expanded', aberto); lista.hidden = !aberto; lista.textContent = '';
      linhas = itens.map(([quais, faz, mais = {}]) => { const l = novo('div', 'teclas-linha', lista), k = novo('span', 'teclas-quais', l); for (const t of quais) novo('kbd', '', k, t); const o = novo('span', '', l, faz), barra = mais.nivel && novo('i', '', o); return { l, barra, ...mais }; });
    }
    for (const { l, barra, nivel, liga } of linhas) {
      if (barra) barra.style.setProperty('--nivel', `${nivel()}%`);
      if (liga) { const b = area.querySelector(liga); l.hidden = !b || b.hidden; l.classList.toggle('ligada', b?.getAttribute('aria-pressed') === 'true'); }
    }
  }
  const pc = sim => area.classList.toggle('teclado', sim); pc(!matchMedia('(pointer: coarse)').matches);
  addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch') pc(false); }, { capture: true, passive: true });
  addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest?.('input, textarea, select')) return;
    if (/^(Arrow|Key[WASD]$)/.test(ev.code)) pc(true); // tablet com teclado
    if (ev.code === 'KeyH' && !ev.repeat && area.classList.contains('teclado')) abrir(!aberto);
  });
  olhar(); setInterval(() => { if (!document.hidden && area.classList.contains('teclado')) olhar(); }, 120);
}
