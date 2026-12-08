import { criarCidade } from './cidade.js';

const area = document.querySelector('#vista'), nota = document.querySelector('#nota');
try {
  await criarCidade(area);
  nota.textContent = 'Toque no chão para andar. No computador: ↑/W anda, ←→/A D viram, Shift corre. Arraste para olhar em volta (também para o alto).';
} catch (e) { console.error(e); nota.textContent = 'Não foi possível montar a praça em 3D neste aparelho.'; }
