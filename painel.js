// Os botões e painéis do passeio: editor do personagem (abre pelo botão 🧑), lista de quem está na praça (clicou, vai até a pessoa),
// recarregar a página e o apelido flutuando sobre cada boneco.
import { curvar } from './lentes.js';
import { rotular } from './icones.js';
import { janela } from './doca.js';
import * as THREE from 'three';
import { PELES, CABELOS, CORES, ESTILOS, BARBAS, ROUPAS, BAIXOS, ESTAMPAS, CALCADOS, ACESSORIOS, CHAPEUS, TEMAS, doTema, MAX_NOME, sortear, guardar, conferirNome } from './perfil.js';

const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai?.append(el); return el; };

// area: a vista; camada: onde ficam os apelidos; eu: o passeio (passeio.js)
// privado(id): abrir a conversa só com essa pessoa
// editando(sim): o editor abriu ou fechou (a câmera chega perto do boneco); entrou(): a pessoa escolheu e entrou na praça
export function painel(area, camada, eu, { editando, entrou, doca, privado }) {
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
  const bloco = novo('div', 'perfil-nome', caixa);
  const rotuloNome = novo('label', 'perfil-rotulo', bloco, 'Apelido (opcional)'); rotuloNome.htmlFor = 'perfil-apelido';
  const campoNome = novo('input', 'perfil-apelido', bloco); campoNome.id = 'perfil-apelido'; campoNome.maxLength = MAX_NOME; campoNome.autocomplete = 'off'; campoNome.placeholder = 'Como te chamam?';
  const avisoNome = novo('p', 'vista-aviso', bloco); avisoNome.hidden = true; avisoNome.setAttribute('role', 'alert');
  // três abas curtas em vez de uma lista comprida
  const abas = novo('div', 'abas', caixa), corpo = novo('div', 'perfil-corpo', caixa); let aba = 0; abas.setAttribute('role', 'group'); abas.setAttribute('aria-label', 'O que mudar');
  const bAbas = ['Corpo', 'Roupa', 'Enfeites'].map((n, i) => { const b = novo('button', 'aba', abas, n); b.addEventListener('click', () => { aba = i; desenhar(); corpo.scrollTop = 0; }); return b; });
  const rodape = novo('div', 'perfil-rodape', caixa);
  const bSortear = rotular(novo('button', 'chip', rodape), 'sortear', 'Sortear');
  const bPronto = novo('button', 'chip perfil-pronto', rodape, 'Entrar na praça');

  let rascunho = { ...eu.perfil };
  const salvar = () => { eu.vestir(rascunho); rascunho = { ...eu.perfil }; guardar(rascunho); listar(); };
  const mudar = parte => { rascunho = { ...rascunho, ...parte }; salvar(); desenhar(); };
  // o apelido só vale se passar pela moderação
  function conferirApelido() {
    const r = conferirNome(campoNome.value);
    avisoNome.hidden = !r.erro; avisoNome.textContent = r.erro || '';
    return r.erro ? null : r.texto;
  }
  campoNome.addEventListener('input', () => { const t = conferirApelido(); if (t !== null) { rascunho.nome = t; eu.vestir(rascunho); rascunho = { ...eu.perfil }; guardar(rascunho); listar(); } });

  const linha = (rotulo, pai = corpo) => { const l = novo('div', 'perfil-linha', pai); novo('span', 'perfil-rotulo', l, rotulo); return novo('div', 'perfil-opcoes', l); };
  const opcao = (pai, texto, ligado, aoClicar, titulo) => {
    const b = novo('button', 'chip', pai, texto); b.setAttribute('aria-pressed', ligado); if (titulo) b.title = titulo;
    b.addEventListener('click', aoClicar); return b;
  };
  const amostra = (pai, cor, ligado, nome, aoClicar) => {
    const b = novo('button', 'perfil-cor', pai); b.style.setProperty('--cor', cor); b.setAttribute('aria-pressed', ligado); b.setAttribute('aria-label', nome); b.title = nome;
    b.addEventListener('click', aoClicar); return b;
  };
  // paleta de cores prontas e uma livre
  const paleta = (pai, atual, aoEscolher, nome) => {
    CORES.forEach((c, i) => amostra(pai, c, atual === c, `${nome} ${i + 1}`, () => aoEscolher(c)));
    const livre = novo('label', 'perfil-cor perfil-cor-livre', pai); livre.title = `${nome}: outra cor`;
    const entrada = novo('input', '', livre); entrada.type = 'color'; entrada.value = atual; entrada.setAttribute('aria-label', `${nome}: outra cor`);
    if (!CORES.includes(atual)) livre.style.setProperty('--cor', atual), livre.classList.add('ligada');
    entrada.addEventListener('change', () => aoEscolher(entrada.value)); // só ao confirmar (cada cor nova cria um material)
  };

  function desenhar() {
    const p = rascunho, mulher = p.sexo === 1, crianca = p.crianca === 1;
    const lista_ = (rotulo, nomes, campo) => { const l = linha(rotulo); nomes.forEach((n, i) => opcao(l, n, p[campo] === i, () => mudar({ [campo]: i }))); };
    corpo.replaceChildren(); bAbas.forEach((b, i) => b.setAttribute('aria-pressed', i === aba));
    if (aba === 0) {
    const idade = linha('Idade');
    opcao(idade, 'Adulto', !crianca, () => mudar({ crianca: 0 })); opcao(idade, 'Criança', crianca, () => mudar({ crianca: 1 }));
    const sexo = linha('Corpo');
    opcao(sexo, crianca ? 'Menino' : 'Homem', !mulher, () => mudar({ sexo: 0, roupa: p.roupa > 2 ? 0 : p.roupa, baixo: p.baixo > 1 ? 0 : p.baixo, estilo: p.estilo === 1 ? 0 : p.estilo }));
    opcao(sexo, crianca ? 'Menina' : 'Mulher', mulher, () => mudar({ sexo: 1, estilo: p.estilo === 0 ? 1 : p.estilo }));
    lista_('Cabelo', ESTILOS, 'estilo');
    if (p.estilo !== 2 || p.barba) { const corCabelo = linha('Cor do cabelo'); CABELOS.forEach((c, i) => amostra(corCabelo, c, p.cabelo === i, `Cor do cabelo ${i + 1}`, () => mudar({ cabelo: i }))); }
    if (!mulher && !crianca) lista_('Barba', BARBAS, 'barba');
    const pele = linha('Pele');
    PELES.forEach((c, i) => amostra(pele, c, p.pele === i, `Tom de pele ${i + 1}`, () => mudar({ pele: i })));
    } else if (aba === 1) {
    const vestido = p.roupa > 3; lista_('Parte de cima', mulher ? ROUPAS : ROUPAS.slice(0, 3), 'roupa');
    lista_(vestido ? 'Tecido do vestido' : 'Tecido de cima', ESTAMPAS, 'estampa');
    paleta(linha(vestido ? 'Cor do vestido' : 'Cor de cima'), p.camisa, c => mudar({ camisa: c }), vestido ? 'Cor do vestido' : 'Cor de cima');
    if (!vestido) { lista_('Parte de baixo', mulher ? BAIXOS : BAIXOS.slice(0, 2), 'baixo'); lista_('Tecido de baixo', ESTAMPAS, 'estampaBaixo'); }
    paleta(linha(vestido ? 'Cor da faixa' : 'Cor de baixo'), p.calca, c => mudar({ calca: c }), vestido ? 'Cor da faixa' : 'Cor de baixo');
    if (p.tema !== 4) lista_('Calçado', CALCADOS, 'calcado'); // o saci anda descalço
    } else {
    const tema = linha('Tema da nossa terra');
    TEMAS.forEach((t, i) => opcao(tema, t.nome, p.tema === i, () => mudar(doTema(i, p.sexo)), t.dica));
    novo('p', 'perfil-dica', corpo, TEMAS[p.tema].dica);
    lista_('Chapéu', CHAPEUS, 'chapeu'); lista_('Acessório', ACESSORIOS, 'acessorio');
    }
  }
  bSortear.addEventListener('click', () => { rascunho = { ...sortear(), nome: rascunho.nome, crianca: rascunho.crianca }; salvar(); desenhar(); });

  function abrirPerfil(sim) {
    if (sim) {
      avisarPerfil(); area.querySelector('.vista-nota')?.classList.add('some');
      rascunho = { ...eu.perfil }; campoNome.value = rascunho.nome; avisoNome.hidden = true;
      bPronto.textContent = primeira ? 'Entrar na praça' : 'Pronto'; dica.hidden = false;
      desenhar();
    }
    caixa.hidden = !sim; area.classList.toggle('no-perfil', sim); bPerfil.setAttribute('aria-pressed', sim);
    editando(sim);
    if (sim && !matchMedia('(pointer: coarse)').matches) campoNome.focus({ preventScroll: true }); // no celular o teclado taparia tudo
  }
  bPronto.addEventListener('click', () => {
    const nome = conferirApelido();
    if (nome === null) { campoNome.focus(); return; } // apelido barrado: corrige antes de entrar
    rascunho.nome = nome; salvar();
    abrirPerfil(false);
    if (primeira) { primeira = false; entrou(); }
  });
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
