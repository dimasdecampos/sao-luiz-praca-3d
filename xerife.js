// O traje de xerife, só do administrador: ele libera o aparelho em slparaitinga.com/admin › Conversa da praça, e aqui aparece a opção de ligar e desligar.
// O segredo do aparelho nunca vai para a sala: vai para o banco, que confere e diz a todos qual boneco é o do xerife (castigo.js). O perfil não pesa nada nisso.
import { pedir, aparelho } from './castigo.js';

const ONDE = 'jogo3d-xerife', DESLIGADO = 'jogo3d-xerife-desligado', VALE = /^[0-9a-f]{32}$/;
let segredo = null, ligado = false;
try {
  const veio = location.hash.match(/^#xerife=([0-9a-f]{32})$/)?.[1]; // o painel abre a praça com o segredo depois do #, que não vai para servidor nenhum
  if (veio) { localStorage.setItem(ONDE, veio); localStorage.removeItem(DESLIGADO); history.replaceState(null, '', location.pathname + location.search); }
  segredo = localStorage.getItem(ONDE); if (!VALE.test(segredo || '')) segredo = null; ligado = !!segredo && localStorage.getItem(DESLIGADO) !== '1';
} catch { /* sem armazenamento: sem xerife */ }

export const souXerife = () => !!segredo && ligado;
export const comTraje = p => (souXerife() ? { ...p, xerife: 1 } : p); // o meu boneco
// conta ao banco se este boneco (o id na sala) está de xerife; devolve se o banco aceitou
export async function contarXerife(id) {
  if (!segredo) return false;
  const vale = await pedir('praca_xerife', { p_segredo: segredo, p_aparelho: aparelho, p_sala: id, p_ligado: ligado });
  if (!vale) { segredo = null; ligado = false; try { localStorage.removeItem(ONDE); } catch { /* idem */ } } // o administrador tirou deste aparelho
  return vale;
}
// a opção em Mais; mudar(): veste ou tira do meu boneco e avisa a sala
export function opcaoXerife(casca, mudar) {
  if (!segredo) return; const texto = () => (ligado ? 'Ligado: todos veem a estrela' : 'Desligado');
  const op = casca.opcao('xerife', 'Traje de xerife', texto(), async () => {
    ligado = !ligado; try { if (ligado) localStorage.removeItem(DESLIGADO); else localStorage.setItem(DESLIGADO, '1'); } catch { /* idem */ }
    op.querySelector('small').textContent = texto(); await mudar(); op.hidden = !segredo; op.querySelector('small').textContent = texto();
  });
}
