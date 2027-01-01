import { chegou, velocidade, rede, abrindo, lembrar } from './carga.js';
import { teclas } from './teclas.js';

const area = document.querySelector('#vista'), nota = document.querySelector('#nota');
// a tela de abertura: o que está acontecendo, a barra e, se demorar, por quê
const el = (tag, classe, pai) => { const o = document.createElement(tag); o.className = classe; pai.append(o); return o; };
nota.textContent = ''; const texto = el('span', '', nota), barra = el('progress', 'carga', nota), porque = el('small', '', nota); barra.max = 1; texto.textContent = 'Baixando a praça…';
let feito = 0, montando = false; const passar = v => { barra.value = feito = Math.max(feito, v); };
const olhar = () => {
  if (!montando) passar(chegou() * .6);
  const v = velocidade(), s = performance.now() / 1000;
  if (!montando && s > 5) porque.textContent = navigator.onLine === false ? 'Você está sem internet.' : v && rede() !== 'rapida' ? `Internet lenta (${Math.round(v)} KB por segundo): abrindo só o essencial.` : 'A internet está demorando para responder.';
  else if (montando) porque.textContent = s > 25 ? 'Este aparelho é mais devagar para montar o 3D. Falta pouco.' : '';
};
// a versão em 2D (mapa.js): escolhida no menu Mais, no aviso de engasgo ou no de "não abriu"; ?2d=1 entra e ?2d=0 sai
const pedido = new URLSearchParams(location.search).get('2d');
if (pedido !== null) lembrar('jogo3d-2d', pedido !== '0');
const em2d = !!lembrar('jogo3d-2d') && !new URLSearchParams(location.search).has('filme');
const irPara2d = () => { lembrar('jogo3d-2d', true); location.href = `${location.pathname}?2d=1`; };
const relogio = setInterval(olhar, 300); olhar();
// chamado por cidade.js entre uma parte e outra; espera a tela mostrar antes de seguir
const passo = (v, t) => { montando = true; passar(.6 + v * .4); texto.textContent = t; olhar(); return new Promise(ok => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 120); }); };

if (em2d) {
  clearInterval(relogio); texto.textContent = 'Abrindo a praça em 2D…'; barra.remove();
  try { const { abrirMapa } = await import('./mapa.js'); await abrirMapa(area); teclas(area); } catch (e) { console.error(e); nota.textContent = 'A internet falhou ao abrir a praça. Recarregue a página.'; }
} else try {
  const teste = document.createElement('canvas'), gl = teste.getContext('webgl2') || teste.getContext('webgl'); // antes de baixar e montar tudo à toa
  if (!gl) throw new Error('WebGL indisponível'); gl.getExtension('WEBGL_lose_context')?.loseContext();
  abrindo(true); addEventListener('pagehide', () => abrindo(false));
  // a placa largou o desenho e não voltou: quase sempre falta de memória. A próxima abertura vem no modo leve
  area.addEventListener('webglcontextlost', () => setTimeout(() => { if (document.hidden || voltou) return; contar(9); falhou(new Error('memória do 3D')); addEventListener('pagehide', () => abrindo(true)); }, 5000), true);
  let voltou = false; area.addEventListener('webglcontextrestored', () => { voltou = true; }, true);
  const { criarCidade } = await import('./cidade.js'); // aqui dentro: se a internet falhar ao baixar o jogo, o aviso aparece
  await criarCidade(area, passo); if (!document.body.classList.contains('filme')) teclas(area);
  clearInterval(relogio); abrindo(false); area.classList.remove('abrindo');
  nota.textContent = matchMedia('(pointer: coarse)').matches
    ? 'Toque no chão para andar. Arraste para olhar.' : 'Clique no chão para andar. Arraste para olhar em volta.'; // o resto está em Mais, Como jogar
  nota.classList.add('dica'); area.querySelector('.base').prepend(nota);
  setTimeout(() => { nota.classList.add('some'); }, 14000); // já deu para ler: deixa a praça livre
  contar(0);
} catch (e) { console.error(e); clearInterval(relogio); abrindo(false); await falhou(e); }

// quantas vezes seguidas esta aba já tentou; null: o navegador não guarda, então não recarrega sozinha (não teria como parar)
function contar(n) {
  try { if (n !== undefined) sessionStorage.setItem('jogo3d-tentou', n); return +sessionStorage.getItem('jogo3d-tentou') || 0; } catch { return null; }
}
// Não montou: quase sempre é um arquivo que não chegou. Recarrega sozinha até duas vezes; depois diz o motivo e deixa um botão.
async function falhou(e) {
  const texto = String(e?.message || e), semPlaca = /webgl/i.test(texto), memoria = /memória/.test(texto), velho = !HTMLScriptElement.supports?.('importmap'), n = contar();
  if (!semPlaca && !memoria && !velho && n !== null && n < 2) {
    nota.textContent = 'A conexão falhou. Tentando de novo…'; contar(n + 1);
    setTimeout(() => location.reload(), n ? 4000 : 1500); return;
  }
  contar(0); area.append(nota); nota.classList.remove('dica', 'some');
  nota.textContent = semPlaca ? 'Este aparelho não conseguiu abrir o 3D. Feche outras abas e jogos e tente de novo.' : memoria ? 'Faltou memória para o 3D neste aparelho. Feche outras abas; a praça vai abrir no modo leve.'
    : velho ? 'O navegador deste aparelho é antigo demais para o 3D. Atualize-o ou abra em outro.' : 'Não foi possível montar a praça em 3D. Confira a internet e tente de novo.';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = 'Tentar de novo'; b.addEventListener('click', () => location.reload());
  const motivo = document.createElement('small'); motivo.textContent = `Motivo: ${texto.slice(0, 160)}`; nota.classList.add('falhou'); nota.append(b, motivo);
  if (semPlaca || memoria) { const f = document.createElement('button'); f.type = 'button'; f.className = 'chip principal'; f.textContent = 'Abrir a praça em 2D'; f.addEventListener('click', irPara2d); nota.insertBefore(f, motivo); }
  if (semPlaca || memoria) return;
  // o erro do navegador nem sempre diz qual arquivo faltou: confere um por um
  const faltam = (await Promise.all([...document.querySelectorAll('link[rel=modulepreload], link[rel=preload]')].map(async l => {
    try { const r = await fetch(l.href, { cache: 'no-store', signal: AbortSignal.timeout?.(10000) }); return r.ok ? null : `${l.href} (${r.status})`; } catch { return `${l.href} (não chegou)`; }
  }))).filter(Boolean).map(x => x.replace(/^.*\/([^/?]+)(\?[^ ]*)?/, '$1'));
  if (faltam.length) motivo.textContent = `Motivo: ${faltam.length > 3 ? `${faltam.length} arquivos não chegaram, como ${faltam[0]}` : `faltou ${faltam.join(', ')}`}`;
}
