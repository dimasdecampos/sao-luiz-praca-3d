// O caderninho do 3D: o que há para fazer na praça, o que a pessoa já fez e um atalho para cada coisa. No 2D ele fica em festa.js; os dois guardam na
// mesma lista do navegador, então o que se faz num vale no outro.
import { icone, rotular } from './icones.js';

const FEITAS = 'jogo3d-caderninho', VIU = 'jogo3d-caderninho-viu', ESPERA = 7000, DURA = 4500; // ms: até o convite aparecer (depois que o menu se recolhe); de cada aviso
const COISAS = [
  ['banco', 'Sentar num banco', 'Toque num banco da praça'],
  ['cao', 'Visitar o caramelo', 'Ele cochila perto do coreto e acorda com companhia'],
  ['fala', 'Dizer alguma coisa', 'Chegue perto de alguém e toque em Falar'],
  ['pipoca', 'Dar 10 pipocas aos pombos', 'No carrinho da pipoqueira, de dia'],
  ['saci', 'Pegar o Saci', 'Siga o redemoinho de folhas'],
  ['matriz', 'Visitar a Matriz', 'A igreja no alto da escadaria'],
  ['rosario', 'Conhecer a igreja do Rosário', 'No alto da ladeira, atrás da Matriz'],
  ['carro', 'Dirigir pelas ruas', 'No carrinho, no jipe ou no Fusca'],
  ['corrida', 'Terminar uma corrida', 'No carrinho, toque em Corrida'],
  ['aviao', 'Voar no aviãozinho', 'Chegue perto dele e toque em Voar'],
  ['argolas', 'Passar por todas as argolas', 'No aviãozinho, toque em Argolas'],
  ['heli', 'Voar no helicóptero', 'Ele tem um ímã que carrega coisas'],
  ['tapa', 'Levar uma mãozada dos bonecões', 'Fique perto enquanto eles giram'],
  ['bonecao', 'Ser um bonecão', 'Passe por todas as argolas e abra o menu Mais'],
];
// o que já dava para saber pelos recordes de antes do caderninho: [chave, a partir de quanto]
const ANTIGAS = { pipoca: ['praca-pipoca-recorde', 10], saci: ['praca-saci-recorde', 1], argolas: ['praca-argolas-recorde', .1], corrida: ['praca-corrida-recorde', .1] };
const ler = c => { try { return JSON.parse(localStorage.getItem(c)); } catch { return null; } };
const gravar = (c, v) => { try { localStorage.setItem(c, JSON.stringify(v)); } catch { /* vale só nesta visita */ } };

// ja: { coisa: () => true quando acabou de ser feita }, olhado de vez em quando; ir: { coisa: () => leva até lá }; tem(coisa): dá para fazer neste aparelho;
// ocupado(): dirigindo, filmando: o aviso espera
export function caderninho(area, casca, { ja, ir, tem, ocupado }) {
  const novo = (tag, classe, pai, texto = '') => { const e = document.createElement(tag); e.className = classe; e.textContent = texto; if (tag === 'button') e.type = 'button'; pai?.append(e); return e; };
  const guardadas = ler(FEITAS), feitas = new Set(Array.isArray(guardadas) ? guardadas : []); // com as que só existem no 2D, se um dia houver
  for (const [c, [chave, min]] of Object.entries(ANTIGAS)) if (Number(ler(chave)) >= min) feitas.add(c);
  const lista = () => COISAS.filter(([c]) => feitas.has(c) || tem(c)), quantas = () => { const l = lista(); return [l.filter(([c]) => feitas.has(c)).length, l.length]; }, pronto = () => quantas().join(' de ');

  const folha = casca.folha('caderninho', 'Caderninho da praça', null, 'folha-ajuda folha-caderno', null, () => { gravar(VIU, 1); convite.hidden = true; pintar(); });
  const conta = novo('p', 'caderno-conta', folha.corpo), barra = novo('progress', 'caderno-barra', folha.corpo), itens = novo('div', '', folha.corpo); barra.setAttribute('aria-hidden', 'true');
  function pintar() {
    const [n, de] = quantas(); conta.textContent = n === de ? 'Caderninho completo! A praça toda é sua.' : n ? `Você já fez ${n} de ${de}.` : `${de} coisas para fazer na praça. Toque numa delas para ir até lá.`; barra.max = de; barra.value = n;
    itens.textContent = '';
    for (const [c, nome, dica] of lista()) {
      const feita = feitas.has(c), leva = ir[c], l = novo(leva ? 'button' : 'div', `linha caderno-item${feita ? ' feita' : ''}`, itens), marca = novo('i', '', l), t = novo('span', '', l);
      if (feita) marca.innerHTML = icone('pronto'); novo('b', '', t, nome); novo('small', '', t, feita ? 'Feito!' : dica);
      if (leva) { l.insertAdjacentHTML('beforeend', icone('ir')); l.setAttribute('aria-label', `${nome}${feita ? ', feito' : ''}. Ir até lá`); l.addEventListener('click', () => { folha.mostrar(false); leva(); }); }
    }
  }
  const op = casca.opcao('caderno', 'Caderninho', pronto(), () => folha.mostrar(true)); op.parentElement.prepend(op);

  // o convite de quem ainda não abriu o caderninho
  const convite = novo('div', 'vista-projetor caderno-convite', casca.aqui), abre = rotular(novo('button', 'chip principal', convite), 'caderno', 'O que fazer na praça?'), fecha = rotular(novo('button', 'chip', convite), 'fechar'); convite.hidden = true;
  fecha.setAttribute('aria-label', 'Dispensar o convite'); abre.addEventListener('click', () => folha.mostrar(true)); fecha.addEventListener('click', () => { convite.hidden = true; gravar(VIU, 1); });
  if (!ler(VIU)) setTimeout(() => { if (!ler(VIU)) convite.hidden = false; }, ESPERA);

  const aviso = novo('p', 'caderno-aviso', area), fila = []; aviso.hidden = true; aviso.setAttribute('role', 'status'); let ate = 0;
  function fez(c) {
    if (feitas.has(c)) return; feitas.add(c); gravar(FEITAS, [...new Set([...(ler(FEITAS) || []), ...feitas])]); op.querySelector('small').textContent = pronto(); if (!folha.el.hidden) pintar();
    const [n, de] = quantas(); fila.push(n === de ? 'Caderninho completo! A praça toda é sua.' : `${COISAS.find(q => q[0] === c)[1]}: feito! ${n} de ${de}`);
  }
  setInterval(() => {
    if (document.hidden) return;
    for (const c in ja) if (!feitas.has(c) && ja[c]()) fez(c);
    const t = performance.now(); if (!aviso.hidden && t > ate) aviso.hidden = true;
    if (aviso.hidden && fila.length && !ocupado()) { aviso.innerHTML = icone('pronto'); novo('span', '', aviso, fila.shift()); aviso.hidden = false; ate = t + DURA; }
    const s = op.querySelector('small'), p = pronto(); if (s.textContent !== p) s.textContent = p;
  }, 400);
  return { fez, abrir: () => folha.mostrar(true) };
}
