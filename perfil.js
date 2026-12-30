// O perfil do boneco: corpo, cores, chapéu e tema da cultura local. Fica só no aparelho (localStorage) e vai pela sala
// (sala.js) para os outros verem; tudo o que chega de fora passa por limparPerfil antes de ser usado.
import { conferir, receber } from './moderacao.js';

export const PELES = ['#f6d5b8', '#f1c7a3', '#d9a066', '#a86b43', '#7a4a2e', '#4a2e1e'];
export const CABELOS = ['#111111', '#2a1d15', '#4a3020', '#7a5230', '#c9a25c', '#b5472a', '#cfcfcf'];
export const CORES = ['#e5243b', '#f77f00', '#ffc21a', '#22a45d', '#2ec4b6', '#1d4fb8', '#7b2cbf', '#ff5d8f', '#ffffff', '#3b3b3b', '#8b5a2b', '#2f3d5c'];
export const ESTILOS = ['Curto', 'Longo', 'Careca', 'Raspado', 'Chanel', 'Cachos', 'Black power', 'Coque', 'Rabo de cavalo', 'Tranças'];
export const BARBAS = ['Sem barba', 'Barba', 'Bigode', 'Cavanhaque'];
export const ROUPAS = ['Camisa', 'Camiseta', 'Moletom', 'Blusa', 'Vestido', 'Vestido longo']; // as três últimas só na mulher
export const BAIXOS = ['Calça', 'Bermuda', 'Saia', 'Saia longa']; // as duas últimas só na mulher
export const ESTAMPAS = ['Liso', 'Xadrez', 'Listrado', 'Chita'];
export const CALCADOS = ['Tênis', 'Bota', 'Chinelo', 'Sapato', 'Descalço'];
export const ACESSORIOS = ['Nenhum', 'Óculos', 'Óculos escuros', 'Mochila', 'Brincos'];
export const CHAPEUS = ['Sem chapéu', 'Palha', 'Boné', 'Couro', 'Cartola', 'Gorro', 'Casquete de fitas'];
// cada tema muda o visual e já sugere roupa, cores e chapéu (a pessoa pode mexer depois); mulher: o que muda nela
export const TEMAS = [
  { nome: 'Nenhum', dica: 'Sem tema' },
  { nome: 'Caipira', dica: 'Chapéu de palha, camisa xadrez e lenço no pescoço', predef: { chapeu: 1, camisa: '#e5243b', calca: '#24406b', estampa: 1, roupa: 0, baixo: 0, calcado: 1 }, mulher: { baixo: 3 } },
  { nome: 'Carnaval', dica: 'Máscara, colar de miçangas e cartola colorida', predef: { chapeu: 4, camisa: '#7b2cbf', calca: '#ffc21a', estampa: 0, roupa: 1, baixo: 0, calcado: 0 }, mulher: { baixo: 2 } },
  { nome: 'Festa do Divino', dica: 'Capa e fita vermelhas, como nos festejos do Divino', predef: { chapeu: 0, camisa: '#ffffff', calca: '#ffffff', estampa: 0, roupa: 0, baixo: 0, calcado: 3 }, mulher: { roupa: 3, baixo: 3 } },
  { nome: 'Saci', dica: 'Gorro vermelho e cachimbo, o moleque de uma perna só do folclore', predef: { chapeu: 5, camisa: '#8b5a2b', calca: '#e5243b', estampa: 0, roupa: 1, baixo: 1, calcado: 4 } },
  { nome: 'Moçambique', dica: 'Roupa branca, fitas cruzadas no peito e guizos nas canelas', predef: { chapeu: 6, camisa: '#ffffff', calca: '#ffffff', estampa: 0, roupa: 0, baixo: 0, calcado: 0 } },
];
export const doTema = (i, sexo) => (i ? { tema: i, estampaBaixo: 0, ...TEMAS[i].predef, ...(sexo === 1 ? TEMAS[i].mulher : {}) } : { tema: 0 });
export const MAX_NOME = 14;
const COR = /^#[0-9a-f]{6}$/i;
const indice = (v, n, padrao = 0) => (Number.isInteger(v) && v >= 0 && v < n ? v : padrao);
const cor = (v, padrao) => (typeof v === 'string' && COR.test(v) ? v.toLowerCase() : padrao);
const sorte = l => l[Math.floor(Math.random() * l.length)];

// aceita qualquer coisa (o que veio da rede ou do localStorage) e devolve um perfil válido
export function limparPerfil(p) {
  p = p && typeof p === 'object' ? p : {};
  const sexo = p.sexo === 1 ? 1 : 0, crianca = p.crianca === 1 ? 1 : 0, tema = indice(p.tema, TEMAS.length);
  // perfil guardado antes do boneco novo: sem as peças, ganha as de costume
  const roupa = indice(p.roupa, sexo ? ROUPAS.length : 3, sexo ? 3 : 0), baixo = indice(p.baixo, sexo ? BAIXOS.length : 2, sexo && p.saia === 1 ? 2 : 0);
  return {
    nome: receber(p.nome, MAX_NOME),
    sexo, crianca,
    pele: indice(p.pele, PELES.length),
    cabelo: indice(p.cabelo, CABELOS.length),
    estilo: indice(p.estilo, ESTILOS.length),
    camisa: cor(p.camisa, CORES[0]),
    calca: cor(p.calca, '#2f3d5c'),
    roupa, baixo, saia: baixo > 1 || roupa > 3 ? 1 : 0, // saia: o que o boneco antigo entende
    estampa: indice(p.estampa, ESTAMPAS.length, tema === 1 ? 1 : 0),
    estampaBaixo: indice(p.estampaBaixo, ESTAMPAS.length), // o tecido da calça, da bermuda ou da saia
    calcado: indice(p.calcado, CALCADOS.length, sexo ? 3 : 0),
    barba: sexo || crianca ? 0 : indice(p.barba, BARBAS.length),
    acessorio: indice(p.acessorio, ACESSORIOS.length),
    chapeu: indice(p.chapeu, CHAPEUS.length),
    tema, ...(p.xerife === 1 && { xerife: 1 }), // só do administrador (xerife.js): o que vem da sala, sala.js confere com o banco
  };
}
// o traje de xerife por cima do visual da pessoa: ficam o corpo, o cabelo, a barba e os óculos
export const trajeDeXerife = p => ({ ...p, tema: 1, roupa: 0, camisa: '#efe3c8', estampa: 0, baixo: 0, saia: 0, calca: '#46362c', estampaBaixo: 0, calcado: 1, chapeu: 3, acessorio: p.acessorio === 3 ? 0 : p.acessorio });

export function sortear() {
  const sexo = Math.random() < .5 ? 1 : 0, n = l => Math.floor(Math.random() * l.length), talvez = (chance, l) => (Math.random() < chance ? sorte(l) : 0);
  return limparPerfil({
    nome: '', sexo, pele: n(PELES), cabelo: n(CABELOS), estilo: sorte(sexo ? [0, 1, 1, 4, 5, 6, 7, 8, 9] : [0, 0, 0, 1, 2, 3, 5, 6]), barba: talvez(.35, [1, 2, 3]),
    roupa: sorte(sexo ? [0, 1, 2, 3, 3, 4, 5] : [0, 0, 1, 1, 2]), baixo: sorte(sexo ? [0, 0, 1, 2, 3] : [0, 0, 1]), estampa: talvez(.45, [1, 2, 3]), estampaBaixo: talvez(.2, [1, 2, 3]), calcado: sorte([0, 0, 1, 2, 3]),
    camisa: sorte(CORES), calca: sorte(['#2f3d5c', '#3b3b3b', '#5a4a3a', '#24406b', '#e8e2d2']), chapeu: talvez(.3, [1, 1, 2, 3]), acessorio: talvez(.35, sexo ? [1, 2, 3, 4] : [1, 2, 3]), tema: 0,
  });
}

const CHAVE = 'jogo3d-perfil';
export const guardado = () => { try { const t = localStorage.getItem(CHAVE); return t ? limparPerfil({ ...JSON.parse(t), xerife: 0 }) : null; } catch { return null; } };
export const guardar = p => { try { localStorage.setItem(CHAVE, JSON.stringify({ ...p, xerife: undefined })); } catch { /* navegação privada: vale só nesta visita */ } };

// confere o apelido digitado: { texto } ou { erro }
export const conferirNome = t => (t.trim() ? conferir(t, MAX_NOME) : { texto: '' });
