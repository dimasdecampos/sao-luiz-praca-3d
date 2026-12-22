const area = document.querySelector('#vista'), nota = document.querySelector('#nota');
try {
  const { criarCidade } = await import('./cidade.js'); // aqui dentro: se a internet falhar ao baixar o jogo, o aviso aparece
  await criarCidade(area);
  nota.textContent = matchMedia('(pointer: coarse)').matches
    ? 'Toque no chão para andar e num banco para sentar. Arraste para olhar em volta.'
    : 'Clique no chão para andar e num banco para sentar. No teclado: ↑/W anda, ←→/A D viram, Shift corre. Arraste para olhar em volta.';
  nota.classList.add('dica');
  setTimeout(() => { nota.classList.add('some'); }, 14000); // já deu para ler: deixa a praça livre
} catch (e) { console.error(e); nota.textContent = 'Não foi possível montar a praça em 3D. Confira a internet e recarregue a página.'; }
