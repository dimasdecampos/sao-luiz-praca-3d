// As melhorias do cenário que dá para ligar e desligar com a praça aberta, para achar o que pesa num aparelho. O painel fica no menu Mais e só
// aparece para quem tem a chave do ?gravar (cidade.js); vale só naquele aparelho, que lembra a escolha. Para os visitantes está tudo ligado.
import { icone } from './icones.js';

const LISTA = [
  ['bonecos', 'Bonecos novos', 'Com dedos, roupas e movimentos; desligado, volta o boneco simples'],
  ['sombras', 'Sombras', 'Das casas e das árvores'],
  ['pessoas', 'Sombra das pessoas', 'De quem anda: gente, cachorros e bonecões'],
  ['relevo', 'Relevo das fachadas', 'Janelas e portas fundas, molduras saltadas'],
  ['piso', 'Piso variado', 'Manchas, limo e cada bloquete de um tom'],
  ['sol', 'Sol no céu', 'O disco e o clarão, no lugar de verdade'],
  ['nuvens', 'Nuvens', 'As que passam devagar no céu'],
  ['bancos', 'Bancos detalhados', 'Quinas quebradas nas ripas e ferro bem curvo'],
  ['luminarias', 'Luminárias detalhadas', 'Saia recortada, voluta e pingente das lanternas'],
  ['flores', 'Flores detalhadas', 'Mais pétalas nas flores e mais folhas nas touceiras'],
  ['grama', 'Tufos de grama', 'Na beira dos canteiros'],
  ['rebatida', 'Luz rebatida', 'A cor do chão no pé das paredes'],
  ['copas', 'Sombra dentro das copas', 'Folhas de dentro mais escuras'],
  ['vento', 'Vento', 'Folhas, jerivás e capim balançando'],
];
// 1 ligada, 0 desligada; servem direto de uniform nos materiais
export const melhoria = Object.fromEntries(LISTA.map(([nome]) => [nome, { value: 1 }]));
const avisar = []; // quem precisa refazer alguma coisa na hora da troca
export const aoMudar = f => { avisar.push(f); f(); };
const mudou = () => { for (const f of avisar) f(); };

let feitos = 0; export const quadroFeito = () => { feitos++; };

export function painelDeMelhorias(doca) {
  const CHAVE = 'jogo3d-melhorias';
  try { for (const nome of JSON.parse(localStorage.getItem(CHAVE)) || []) if (melhoria[nome]) melhoria[nome].value = 0; } catch { /* sem armazenamento: tudo ligado */ }
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  let relogio = 0, medida = null;
  const folha = doca.folha('melhorias', 'Melhorias da praça', null, 'folha-ajuda', null, () => {
    clearInterval(relogio); let antes = performance.now(), n = feitos; medida.textContent = 'Medindo…';
    relogio = setInterval(() => { if (folha.el.hidden) { clearInterval(relogio); return; } const agora = performance.now(); medida.textContent = `${Math.round((feitos - n) * 1000 / (agora - antes))} quadros por segundo`; antes = agora; n = feitos; }, 1500);
  });
  medida = novo('p', 'melhorias-medida', folha.corpo);
  const botoes = [];
  const mostrar = () => { for (const [nome, b] of botoes) b.setAttribute('aria-checked', !!melhoria[nome].value); };
  const trocar = f => { f(); try { localStorage.setItem(CHAVE, JSON.stringify(LISTA.map(([nome]) => nome).filter(nome => !melhoria[nome].value))); } catch { /* sem armazenamento: não lembra */ } mostrar(); mudou(); };
  for (const [nome, titulo, detalhe] of LISTA) {
    const b = novo('button', 'linha chave', folha.corpo), t = novo('span', '', b); novo('b', '', t, titulo); novo('small', '', t, detalhe); novo('i', '', b);
    b.setAttribute('role', 'switch'); b.addEventListener('click', () => trocar(() => { melhoria[nome].value = 1 - melhoria[nome].value; })); botoes.push([nome, b]);
  }
  const tudo = novo('button', 'linha', folha.corpo); tudo.innerHTML = icone('recarregar'); novo('b', '', novo('span', '', tudo), 'Ligar tudo de novo');
  tudo.addEventListener('click', () => trocar(() => { for (const m of Object.values(melhoria)) m.value = 1; }));
  novo('p', 'melhorias-medida', folha.corpo, 'Vale só neste aparelho. Os visitantes veem tudo ligado.');
  doca.opcao('controles', 'Melhorias da praça', 'Ligar e desligar o que pesa', () => folha.mostrar(true));
  mostrar(); mudou();
}
