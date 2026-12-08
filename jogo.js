import { criarCidade } from './cidade.js';

const area = document.querySelector('#vista'), nota = document.querySelector('#nota');
try {
  await criarCidade(area);
  nota.textContent = 'Toque em "Passear na praça" e depois no chão para andar.';
} catch (e) { console.error(e); nota.textContent = 'Não foi possível montar a cidade em 3D neste aparelho.'; }
