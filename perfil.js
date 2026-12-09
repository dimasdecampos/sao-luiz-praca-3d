// O perfil do boneco: corpo, cores, chapéu e tema da cultura local. Fica só no aparelho (localStorage) e vai pela sala
// (sala.js) para os outros verem; tudo o que chega de fora passa por limparPerfil antes de ser usado.
import { conferir, receber } from './moderacao.js';

export const PELES = ['#f6d5b8', '#f1c7a3', '#d9a066', '#a86b43', '#7a4a2e', '#4a2e1e'];
export const CABELOS = ['#111111', '#2a1d15', '#4a3020', '#7a5230', '#c9a25c', '#b5472a', '#cfcfcf'];
export const CORES = ['#e5243b', '#f77f00', '#ffc21a', '#22a45d', '#2ec4b6', '#1d4fb8', '#7b2cbf', '#ff5d8f', '#ffffff', '#3b3b3b', '#8b5a2b', '#2f3d5c'];
export const ESTILOS = ['Curto', 'Longo', 'Careca'];
export const CHAPEUS = ['Sem chapéu', 'Palha', 'Boné', 'Couro', 'Cartola', 'Gorro'];
// cada tema muda o visual e já sugere cores e chapéu (a pessoa pode mexer depois)
export const TEMAS = [
  { nome: 'Nenhum', dica: 'Sem tema' },
  { nome: 'Caipira', dica: 'Chapéu de palha, camisa xadrez e lenço no pescoço', predef: { chapeu: 1, camisa: '#e5243b', calca: '#24406b' } },
  { nome: 'Carnaval', dica: 'Máscara, colar de miçangas e cartola colorida', predef: { chapeu: 4, camisa: '#7b2cbf', calca: '#ffc21a' } },
  { nome: 'Festa do Divino', dica: 'Capa e fita vermelhas, como nos festejos do Divino', predef: { chapeu: 0, camisa: '#ffffff', calca: '#ffffff' } },
  { nome: 'Saci', dica: 'Gorro vermelho e cachimbo, o moleque de uma perna só do folclore', predef: { chapeu: 5, camisa: '#8b5a2b', calca: '#e5243b' } },
];
export const MAX_NOME = 14;
const COR = /^#[0-9a-f]{6}$/i;
const indice = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);
const cor = (v, padrao) => (typeof v === 'string' && COR.test(v) ? v.toLowerCase() : padrao);
const sorte = l => l[Math.floor(Math.random() * l.length)];

// aceita qualquer coisa (o que veio da rede ou do localStorage) e devolve um perfil válido
export function limparPerfil(p) {
  p = p && typeof p === 'object' ? p : {};
  const sexo = p.sexo === 1 ? 1 : 0;
  return {
    nome: receber(p.nome, MAX_NOME),
    sexo,
    pele: indice(p.pele, PELES.length),
    cabelo: indice(p.cabelo, CABELOS.length),
    estilo: indice(p.estilo, ESTILOS.length),
    camisa: cor(p.camisa, CORES[0]),
    calca: cor(p.calca, '#2f3d5c'),
    saia: sexo && p.saia === 1 ? 1 : 0,
    chapeu: indice(p.chapeu, CHAPEUS.length),
    tema: indice(p.tema, TEMAS.length),
  };
}

export function sortear() {
  const sexo = Math.random() < .5 ? 1 : 0;
  return limparPerfil({
    nome: '', sexo, pele: Math.floor(Math.random() * PELES.length), cabelo: Math.floor(Math.random() * CABELOS.length), estilo: sexo ? 1 : 0,
    camisa: sorte(CORES), calca: sorte(['#2f3d5c', '#3b3b3b', '#5a4a3a', '#24406b', '#e8e2d2']), saia: sexo && Math.random() < .4 ? 1 : 0, chapeu: Math.random() < .4 ? 1 : 0, tema: 0,
  });
}

const CHAVE = 'jogo3d-perfil';
export const guardado = () => { try { const t = localStorage.getItem(CHAVE); return t ? limparPerfil(JSON.parse(t)) : null; } catch { return null; } };
export const guardar = p => { try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* navegação privada: vale só nesta visita */ } };

// confere o apelido digitado: { texto } ou { erro }
export const conferirNome = t => (t.trim() ? conferir(t, MAX_NOME) : { texto: '' });
