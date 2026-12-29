// Pipoca aos pombos: no carrinho, a pessoa pega um saquinho e tem um tempo para alimentar os pombos. Quem corre espanta o bando.
// Só neste aparelho, como os pombos (bichos.js); o recorde fica guardado no navegador.
import { rotular } from './icones.js';

const PUNHADOS = 12, TEMPO = 75, ALCANCE = 3.4, CHAVE = 'praca-pipoca-recorde';
const ler = () => { try { return Number(localStorage.getItem(CHAVE)) || 0; } catch { return 0; } };
const gravar = n => { try { localStorage.setItem(CHAVE, n); } catch { /* sem guardar, o jogo segue */ } };

// aves(): o que bichos.js oferece, ou null se os bichos estão desligados; eu: { posicao, giro(), jogar() }
export function pipoca(casca, { carrinho, aves, eu }) {
  const el = (tag, classe, pai) => { const e = document.createElement(tag); e.className = classe; if (tag === 'button') e.type = 'button'; pai?.append(e); return e; };
  const placar = el('p', 'jogo-placar'), recado = el('p', 'jogo-placar'), caixa = el('div', 'vista-projetor', casca.aqui), acao = el('button', 'chip principal', caixa), sair = el('button', 'chip', caixa);
  casca.aqui.before(placar, recado); recado.setAttribute('role', 'status'); placar.hidden = recado.hidden = caixa.hidden = sair.hidden = true; rotular(sair, 'fechar', 'Parar');
  let jogando = false, resta = 0, punhados = 0, some = 0, espera = 0, antes = null, vel = 0;
  const dizer = (t, s = 6) => { recado.textContent = t; recado.hidden = false; some = s; };
  function acabar() {
    const a = aves(), n = a?.comeu || 0, velho = ler(); jogando = false; if (a) { a.ativa = false; a.limpar(); }
    if (n > velho) gravar(n);
    dizer(n ? `Os pombos comeram ${n} ${n === 1 ? 'pipoca' : 'pipocas'}. ${n > velho ? 'É o seu recorde!' : `Seu recorde é ${velho}.`}` : 'Os pombos não comeram nada. Jogue a pipoca e espere parado.', 8);
  }
  acao.addEventListener('click', () => {
    acao.blur(); const a = aves(); if (!a) return;
    if (!jogando) {
      if (a.dormem()) { dizer('Os pombos estão dormindo. Volte de dia.'); return; }
      jogando = true; resta = TEMPO; punhados = PUNHADOS; espera = 0; a.limpar(); a.comeu = 0; a.ativa = true; dizer('Jogue a pipoca no calçamento e ande devagar: correr espanta os pombos.'); return;
    }
    if (espera > 0 || !punhados) return;
    if (!a.jogar(eu.posicao, eu.giro())) { dizer('Aqui não dá. Vire para o calçamento.', 3); return; }
    punhados--; espera = .6; eu.jogar();
  });
  sair.addEventListener('click', () => { sair.blur(); if (jogando) acabar(); });
  return {
    get jogando() { return jogando; },
    quadro(dt) {
      const a = aves(), p = eu.posicao;
      if (antes && dt > 0) vel += (Math.min(9, Math.hypot(p.x - antes[0], p.z - antes[1]) / dt) - vel) * Math.min(1, dt * 6);
      antes = [p.x, p.z]; espera -= dt; if (!recado.hidden && (some -= dt) < 0) recado.hidden = true;
      if (jogando) {
        if (!a) { jogando = false; } else { a.medo = vel > 2.6 ? 3.2 : .8; resta -= dt; if (resta <= 0 || a.dormem() || (!punhados && !a.sobra())) acabar(); }
      }
      placar.hidden = !jogando; sair.hidden = !jogando;
      caixa.hidden = !a || !(jogando || (carrinho && Math.hypot(p.x - carrinho.x, p.z - carrinho.z) < ALCANCE));
      if (jogando) { const s = Math.ceil(resta), t = `${a.comeu} comidas · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (placar.textContent !== t) placar.textContent = t; }
      if (acao.disabled !== (jogando && !punhados)) acao.disabled = jogando && !punhados;
      rotular(acao, jogando ? 'gesto' : 'tocar', jogando ? `Jogar pipoca (${punhados})` : 'Pipoca aos pombos');
    },
  };
}
