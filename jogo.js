const area = document.querySelector('#vista'), nota = document.querySelector('#nota');
try {
  const { criarCidade } = await import('./cidade.js'); // aqui dentro: se a internet falhar ao baixar o jogo, o aviso aparece
  await criarCidade(area);
  nota.textContent = matchMedia('(pointer: coarse)').matches
    ? 'Toque no chão para andar e num banco para sentar. Arraste para olhar em volta; com dois dedos, para os lados.'
    : 'Clique no chão para andar e num banco para sentar. No teclado: ↑/W anda, ←→/A D viram, Shift corre. Arraste para olhar em volta; com Shift, para os lados.';
  nota.classList.add('dica');
  setTimeout(() => { nota.classList.add('some'); }, 14000); // já deu para ler: deixa a praça livre
  contar(0);
} catch (e) { console.error(e); await falhou(e); }

// quantas vezes seguidas esta aba já tentou; null: o navegador não guarda, então não recarrega sozinha (não teria como parar)
function contar(n) {
  try { if (n !== undefined) sessionStorage.setItem('jogo3d-tentou', n); return +sessionStorage.getItem('jogo3d-tentou') || 0; } catch { return null; }
}
// Não montou: quase sempre é um arquivo que não chegou. Recarrega sozinha até duas vezes; depois diz o motivo e deixa um botão.
async function falhou(e) {
  const texto = String(e?.message || e), semPlaca = /webgl/i.test(texto), n = contar();
  if (!semPlaca && n !== null && n < 2) {
    nota.textContent = 'A conexão falhou. Tentando de novo…'; contar(n + 1);
    setTimeout(() => location.reload(), n ? 4000 : 1500); return;
  }
  contar(0);
  nota.textContent = semPlaca ? 'Este aparelho não conseguiu abrir o 3D. Feche outras abas e jogos e tente de novo.' : 'Não foi possível montar a praça em 3D. Confira a internet e tente de novo.';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = '🔄 Tentar de novo'; b.addEventListener('click', () => location.reload());
  const motivo = document.createElement('small'); motivo.textContent = `Motivo: ${texto.slice(0, 160)}`; nota.classList.add('falhou'); nota.append(b, motivo);
  // o erro do navegador nem sempre diz qual arquivo faltou: confere um por um
  const faltam = (await Promise.all([...document.querySelectorAll('link[rel=modulepreload], link[rel=preload]')].map(async l => {
    try { const r = await fetch(l.href, { cache: 'no-store', signal: AbortSignal.timeout?.(10000) }); return r.ok ? null : `${l.href} (${r.status})`; } catch { return `${l.href} (não chegou)`; }
  }))).filter(Boolean).map(x => x.replace(/^.*\/([^/?]+)(\?[^ ]*)?/, '$1'));
  if (faltam.length) motivo.textContent = `Motivo: ${faltam.length > 3 ? `${faltam.length} arquivos não chegaram, como ${faltam[0]}` : `faltou ${faltam.join(', ')}`}`;
}
