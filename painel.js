// Os botões e painéis do passeio: editor do personagem (abre pelo botão 🧑), lista de quem está na praça (clicou, vai até a pessoa),
// recarregar a página e o apelido flutuando sobre cada boneco.
import { curvar } from './lentes.js';
import { rotular } from './icones.js';
import { janela } from './doca.js';
import * as THREE from 'three';
import { editor, acompanhar } from './editor.js';

const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai?.append(el); return el; };

// area: a vista; camada: onde ficam os apelidos; eu: o passeio (passeio.js)
// privado(id): abrir a conversa só com essa pessoa; denunciar(id): abrir a denúncia dela
// editando(sim): o editor abriu ou fechou (a câmera chega perto do boneco); entrou(): a pessoa escolheu e entrou na praça
export function painel(area, camada, eu, { editando, entrou, doca, privado, denunciar }) {
  const mudos = new Set(); // quem eu silenciei (só neste aparelho)
  let primeira = false; // o jogo abre direto na praça; o editor só abre pelo botão

  // ---------- botões do canto ----------
  const gente = novo('button', 'chip vista-passear', area);
  gente.setAttribute('aria-expanded', 'false');
  const bPerfil = doca.item('pessoa', 'Personagem', 5);
  doca.opcao('recarregar', 'Recarregar a página', 'Se algo travou ou não apareceu', () => location.reload());

  // ---------- quem está na praça ----------
  const lista = novo('div', 'vista-lista folha', area); lista.hidden = true; let recado = '';
  const avisarLista = janela(area, 'pessoas', () => abrirLista(false)), avisarPerfil = janela(area, 'perfil', porFora => { if (!porFora && !caixa.hidden) bPronto.click(); });
  const abrirLista = (sim, dica = '') => { if (sim) { avisarLista(); recado = dica; } lista.hidden = !sim; gente.setAttribute('aria-expanded', sim); if (sim) listar(); };
  gente.addEventListener('click', () => abrirLista(lista.hidden));
  function listar() {
    const outros = eu.pessoas();
    rotular(gente, 'pessoas', `${outros.length + 1} na praça`);
    etiquetar(outros);
    if (lista.hidden) return;
    lista.replaceChildren();
    novo('h2', '', lista, 'Quem está na praça'); if (recado) novo('p', 'vista-lista-recado', lista, recado); if (outros.length) novo('p', 'vista-lista-titulo', lista, 'Toque em um nome para ir até a pessoa.');
    const eu_ = novo('div', 'vista-pessoa', lista); novo('span', 'vista-pessoa-nome', eu_, eu.perfil.nome ? `${eu.perfil.nome} (você)` : 'Você');
    if (!outros.length) novo('p', 'vista-lista-vazio', lista, 'Ninguém mais por aqui agora. Chame alguém para passear!');
    for (const { id, nome } of outros) {
      const linha = novo('div', 'vista-pessoa', lista);
      const ir = novo('button', 'vista-pessoa-ir', linha, nome || 'Visitante');
      ir.title = 'Ir até a pessoa';
      ir.addEventListener('click', () => { eu.irAte(id); if (area.clientWidth < 700) abrirLista(false); });
      const so = novo('button', 'vista-pessoa-mudo', linha); rotular(so, 'fala'); so.title = `Conversar só com ${nome || 'esta pessoa'}`; so.setAttribute('aria-label', so.title); so.addEventListener('click', () => { abrirLista(false); privado(id); });
      const den = novo('button', 'vista-pessoa-mudo', linha); rotular(den, 'denunciar'); den.title = `Denunciar ${nome || 'esta pessoa'}`; den.setAttribute('aria-label', den.title); den.addEventListener('click', () => { abrirLista(false); denunciar(id); });
      const mudo = novo('button', 'vista-pessoa-mudo', linha); rotular(mudo, mudos.has(id) ? 'mudo' : 'som');
      mudo.title = mudos.has(id) ? 'Ouvir de novo' : 'Silenciar as mensagens desta pessoa';
      mudo.setAttribute('aria-label', mudo.title);
      mudo.addEventListener('click', () => { if (mudos.has(id)) mudos.delete(id); else mudos.add(id); listar(); });
    }
  }

  // ---------- apelidos sobre os bonecos ----------
  const etiquetas = new Map(); // id (null = eu) → elemento
  function etiquetar(outros) {
    const quer = new Map([[null, eu.perfil.nome], ...outros.map(p => [p.id, p.nome])]);
    for (const [id, el] of etiquetas) if (!quer.has(id) || !quer.get(id)) { el.remove(); etiquetas.delete(id); }
    for (const [id, nome] of quer) {
      if (!nome) continue;
      if (!etiquetas.has(id)) etiquetas.set(id, novo('div', 'vista-etiqueta', camada));
      etiquetas.get(id).textContent = nome;
    }
  }
  const v = new THREE.Vector3();

  // ---------- o editor do personagem ----------
  const caixa = novo('section', 'vista-perfil', area); caixa.hidden = true;
  caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-label', 'Seu personagem');
  novo('h2', '', caixa, 'Seu personagem');
  const dica = novo('p', 'perfil-dica', caixa, 'Escolha como você aparece na praça.');
  const ed = editor(caixa, eu, { listar: () => listar(), fechar() { abrirPerfil(false); if (primeira) { primeira = false; entrou(); } } }), bPronto = ed.pronto, campoNome = ed.campo;
  acompanhar(eu, () => caixa.hidden, () => listar());

  function abrirPerfil(sim) {
    if (sim) {
      avisarPerfil(); area.querySelector('.vista-nota')?.classList.add('some');
      dica.hidden = false; ed.abrir(primeira ? 'Entrar na praça' : 'Pronto');
    }
    caixa.hidden = !sim; area.classList.toggle('no-perfil', sim); bPerfil.setAttribute('aria-pressed', sim);
    editando(sim);
    if (sim && !matchMedia('(pointer: coarse)').matches) campoNome.focus({ preventScroll: true }); // no celular o teclado taparia tudo
  }
  bPerfil.addEventListener('click', () => abrirPerfil(caixa.hidden));
  addEventListener('keydown', ev => { if (ev.key === 'Escape') { if (!caixa.hidden && !primeira) bPronto.click(); else abrirLista(false); } });

  listar();
  return {
    abrirPerfil, listar, chamar: () => abrirLista(true, eu.pessoas().length ? 'Chegue perto de alguém para conversar.' : ''),
    get aberto() { return !caixa.hidden; },
    mudo: id => mudos.has(id),
    // a cada quadro: o apelido acompanha o boneco
    quadro(camera) {
      const W = camada.clientWidth, H = camada.clientHeight;
      for (const [id, el] of etiquetas) {
        const p = eu.onde(id);
        if (!p) { el.hidden = true; continue; }
        eu.topo(id, v); curvar(v.project(camera), camera);
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        el.hidden = v.z > 1 || x < -40 || x > W + 40 || y < 0 || y > H || camera.position.distanceTo(p) > 45;
        if (!el.hidden) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      }
    },
  };
}
