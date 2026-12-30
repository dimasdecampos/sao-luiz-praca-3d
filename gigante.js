// Ser um bonecão: a pessoa entra no João Paulino ou na Maria Angu, anda com ele pela praça e gira quando quiser (bonecoes.js desenha; passeio.js avisa os outros).
// Antes, é preciso completar a corrida das argolas (argolas.js), uma vez em cada aparelho. Um de cada vez: quem está dentro fica com ele até sair, ir embora ou passar três minutos parado.
import { rotular } from './icones.js';
import { completou } from './argolas.js';

export const QUEM = { joao: ['o João Paulino', 'do João Paulino'], maria: ['a Maria Angu', 'da Maria Angu'] };
export const GIRO = 10; // pela rede o giro vai como um gesto de número alto (gestos.js); a versão antiga do jogo não o conhece e não faz nada
const PERTO = 5.5, PARADO = 180000; // metros para aparecer o botão; ms sem andar nem girar até devolver

// eu(): o passeio; bonecoes(): os bonecões, se estiverem na praça; livre(): dá para entrar agora; entrou() e saiu(): para a câmera; girar(): avisa os outros
export function gigante(area, casca, { eu, bonecoes, livre, entrou, saiu, girar, irAoAviao }) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const caixa = novo('div', 'vista-projetor gigante-caixa', casca.aqui), bGirar = novo('button', 'chip principal', caixa), bSair = novo('button', 'chip', caixa), bEntrar = novo('button', 'chip', caixa); caixa.hidden = true;
  rotular(bGirar, 'girar', 'Girar'); rotular(bSair, 'pessoa', 'Voltar a ser você');
  const recado = novo('p', 'jogo-placar', casca.base); casca.aqui.before(recado); recado.setAttribute('role', 'status'); recado.hidden = true; let some = 0;
  const dizer = t => { recado.textContent = t; recado.hidden = false; clearTimeout(some); some = setTimeout(() => { recado.hidden = true; }, 6000); };
  const liberado = () => completou() || !irAoAviao;
  let mexeu = 0, perto = null; const aqui = { x: 0, z: 0 };

  function entrar(qual) {
    if (eu().gigante === qual) return; if (!liberado()) { folha.mostrar(true); return; } if (!livre()) { dizer('Primeiro levante ou desça de onde você está.'); return; }
    if (!bonecoes()) { dizer('Os bonecões estão descansando neste aparelho.'); return; }
    if (eu().donoDe(qual)) { dizer(`Alguém já está dentro ${QUEM[qual][1]}. Tente daqui a pouco.`); return; }
    const era = eu().gigante; eu().gigante = qual; mexeu = performance.now(); area.classList.add('sendo-gigante'); if (!era) entrou(); dizer(`Agora você é ${QUEM[qual][0]}! Gire perto das pessoas para dar uma mãozada.`);
  }
  function sair(aviso = '') { if (!eu().gigante) return; eu().gigante = null; area.classList.remove('sendo-gigante'); recado.hidden = true; saiu(); if (aviso) dizer(aviso); }
  function rodar() { if (!eu().gigante || !bonecoes()?.girar(eu().gigante)) return; mexeu = performance.now(); girar(); }
  bGirar.addEventListener('click', () => { bGirar.blur(); rodar(); }); bSair.addEventListener('click', () => { bSair.blur(); sair(); }); bEntrar.addEventListener('click', () => { bEntrar.blur(); if (!perto) return; if (liberado()) entrar(perto); else folha.mostrar(true); });
  addEventListener('keydown', ev => { if (ev.code !== 'Space' || ev.repeat || !eu().gigante || ev.target.closest?.('input, textarea, select, button, a')) return; ev.preventDefault(); rodar(); });
  setInterval(() => { if (eu().gigante && performance.now() - mexeu > PARADO) sair('Você ficou um tempo parado, e o bonecão voltou a passear sozinho.'); }, 5000); // também com a página escondida

  // de qualquer lugar da praça, pelo menu Mais
  const folha = casca.folha('gigante', 'Quem você quer ser?', null, 'folha-ajuda', null, () => listar());
  function listar() {
    folha.corpo.replaceChildren();
    if (!liberado()) {
      novo('p', 'desafio-texto', folha.corpo, 'Para virar bonecão, complete o desafio das argolas: suba no aviãozinho, toque em Argolas e passe por todas. Não precisa ser rápido, só chegar até a última.');
      const b = rotular(novo('button', 'chip principal', folha.corpo), 'ir', 'Ir para o aviãozinho'); b.addEventListener('click', () => { folha.mostrar(false); if (livre()) irAoAviao(); else dizer('Primeiro levante ou desça de onde você está.'); }); return;
    }
    for (const qual in QUEM) {
      const [nome] = QUEM[qual], b = novo('button', 'linha', folha.corpo), t = novo('span', '', b), dono = eu().donoDe(qual), sou = eu().gigante === qual; novo('b', '', t, nome.slice(2));
      novo('small', '', t, !bonecoes() ? 'Está descansando neste aparelho' : sou ? 'É você agora' : dono ? 'Alguém já está dentro' : 'Andar pela praça e girar os braços'); b.disabled = !bonecoes() || !!dono;
      b.addEventListener('click', () => { folha.mostrar(false); entrar(qual); });
    }
  }
  casca.opcao('pessoas', 'Ser um bonecão', 'João Paulino ou Maria Angu', () => folha.mostrar(true));

  return {
    entrar, sair, rodar,
    // a cada quadro. Se dois entraram juntos, fica um só (passeio.js), e o outro volta a ser ele mesmo
    quadro() {
      const p = eu().posicao, sou = eu().gigante, g = bonecoes(); if (Math.hypot(p.x - aqui.x, p.z - aqui.z) > .2) { aqui.x = p.x; aqui.z = p.z; mexeu = performance.now(); }
      if (sou && !g) sair('Os bonecões foram descansar neste aparelho.'); else if (sou && eu().donoDe(sou)) sair('Outra pessoa entrou no bonecão antes de você.'); else if (sou && !livre()) sair();
      perto = null; if (!eu().gigante && g && livre()) { let menor = PERTO; for (const qual in QUEM) { const o = g.lugar(qual), d = o ? Math.hypot(o.x - p.x, o.z - p.z) : 99; if (d < menor && !eu().donoDe(qual)) { menor = d; perto = qual; } } }
      const dentro = !!eu().gigante; caixa.hidden = !dentro && !perto; bGirar.hidden = bSair.hidden = !dentro; bEntrar.hidden = !perto; if (perto) rotular(bEntrar, liberado() ? 'pessoas' : 'cadeado', `Ser ${QUEM[perto][0]}`);
      if (dentro) bGirar.disabled = !g.pronto(eu().gigante);
    },
  };
}
