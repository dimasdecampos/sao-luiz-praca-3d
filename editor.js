// O editor do personagem, o mesmo na praça em 3D (painel.js) e na praça em pixels (mapa.js): apelido, corpo, roupa e enfeites.
// O que se escolhe fica no perfil guardado (perfil.js), que as duas leem: o personagem é um só.
import { rotular } from './icones.js';
import { PELES, CABELOS, CORES, ESTILOS, BARBAS, ROUPAS, BAIXOS, ESTAMPAS, CALCADOS, ACESSORIOS, CHAPEUS, TEMAS, doTema, MAX_NOME, sortear, guardar, guardado, conferirNome } from './perfil.js';

const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai?.append(el); return el; };

// caixa: a janela já com o título; eu: { perfil, vestir(perfil) }; listar(): algo mudou; fechar(): a pessoa terminou
export function editor(caixa, eu, { listar = () => {}, fechar }) {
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

  bPronto.addEventListener('click', () => {
    const nome = conferirApelido();
    if (nome === null) { campoNome.focus(); return; } // apelido barrado: corrige antes de entrar
    rascunho.nome = nome; salvar(); fechar();
  });
  return {
    pronto: bPronto, campo: campoNome, bloco,
    abrir(texto) { rascunho = { ...eu.perfil }; campoNome.value = rascunho.nome; avisoNome.hidden = true; bPronto.textContent = texto; desenhar(); },
  };
}

// a outra praça, aberta em outra aba ou antes do botão Voltar, trocou o personagem: esta troca também
export function acompanhar(eu, livre, mudou = () => {}) {
  const ver = () => { const p = guardado(); if (!p || !livre() || JSON.stringify(p) === JSON.stringify(eu.perfil)) return; eu.vestir(p); mudou(); };
  addEventListener('storage', ev => { if (ev.key === 'jogo3d-perfil') ver(); }); addEventListener('pageshow', ev => { if (ev.persisted) ver(); });
}
