// As melhorias do cenário, cada uma com a sua chave. No automático, quem decide é o aparelho: se ele não dá conta de uns 30 quadros por segundo, desliga
// uma etapa de cada vez, das que menos se notam para as que dão a cara da praça, e para assim que couber. Com folga, a última a sair volta. Fica guardado para a próxima visita.
// O painel (menu Mais) só aparece para quem tem a chave do ?gravar (cidade.js); a escolha feita ali vale só naquele aparelho e desliga o automático.
import { icone } from './icones.js';
import { lembrar, caiu } from './carga.js';

const LISTA = [
  ['bonecos', 'Bonecos novos', 'Com dedos, roupas e movimentos; desligado, volta o boneco simples'],
  ['rosario', 'Rua do Rosário', 'A ladeira atrás da Matriz e a igreja lá do alto'],
  ['centro', 'Ruas do centro', 'A R. Barão do Paraitinga, do canto da praça para baixo'],
  ['miolo', 'Casas de trás', 'As do miolo das quadras, que se veem do alto'],
  ['morros', 'Morros e mata', 'As casinhas e as árvores do fundo'],
  ['bichos', 'Bichos', 'Pombos, cachorros, a pipoqueira e o Saci'],
  ['bonecoes', 'João Paulino e Maria Angu', 'Os bonecões que passeiam pela praça'],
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
// as etapas, na ordem de sair: [nitidez a que se desce antes, melhorias]. As da primeira quase não se notam na tela pequena; a sombra das casas, o piso, o céu e
// o boneco novo só saem em último caso (combinado com o usuário, 29/12/2026); João Paulino e Maria Angu também (30/12/2026)
const ETAPAS = [
  [1.25, ['copas', 'pessoas', 'rebatida', 'relevo', 'bancos']],
  [1, ['luminarias', 'flores', 'grama', 'vento']],
  [.85, ['miolo', 'morros']],
  [.85, ['bichos']],
  [.7, ['bonecos', 'bonecoes', 'nuvens', 'sol', 'piso', 'sombras']],
];
const MANUAL = 'jogo3d-melhorias', AUTO = 'jogo3d-auto-2', PESOS = 'jogo3d-pesos', SEMANA = 7 * 864e5; // auto-2: o que o automático antigo guardou (tudo desligado) não vale mais
const nomes = LISTA.map(([nome]) => nome), filme = new URLSearchParams(location.search).has('filme');
let manual = filme ? [] : lembrar(MANUAL), guardado = lembrar(AUTO); if (!Array.isArray(manual)) manual = null; if (!Array.isArray(guardado?.fora)) guardado = null;
const leve = !manual && caiu; // a abertura passada caiu no meio: começa com tudo desligado
// 1 ligada, 0 desligada; servem direto de uniform nos materiais
export const melhoria = Object.fromEntries(nomes.map(nome => [nome, { value: leve || (manual || guardado?.fora || []).includes(nome) ? 0 : 1 }]));
const avisar = []; // quem precisa refazer alguma coisa na hora da troca
export const aoMudar = f => { avisar.push(f); f(); };
const mudou = () => { for (const f of avisar) f(); mostrar(); };
let mostrar = () => {};
// liga só as que estão na lista
export const deixar = lista => { for (const nome of nomes) melhoria[nome].value = lista.includes(nome) ? 1 : 0; mudou(); };

// só para a foto ultrarrealista: liga o que é de desenho, mesmo num aparelho que desligou para o jogo correr (o que precisa baixar ou montar fica como está).
// Devolve quem põe tudo como era; nada disso é guardado
export function tudoNaFoto() {
  const tinha = nomes.filter(n => melhoria[n].value), montar = ['bonecos', 'rosario', 'centro', 'miolo', 'morros', 'bichos', 'bonecoes'];
  if (tinha.length === nomes.length) return () => {};
  deixar(nomes.filter(n => melhoria[n].value || !montar.includes(n))); return () => deixar(tinha);
}

// ---------- quanto cada uma pesou neste aparelho ----------
// { etapa: { número: ms por quadro que ela pesava }, montar: { nome: ms de montagem }, rede: KB por segundo }
export const pesos = Object.assign({ etapa: {}, montar: {}, rede: null }, lembrar(PESOS));
export const anotarPeso = (tipo, nome, v) => { if (tipo === 'rede') pesos.rede = Math.round(v); else pesos[tipo][nome] = +v.toFixed(1); lembrar(PESOS, pesos); mostrar(); };

// ---------- o automático ----------
export const LENTO = 36; // ms por quadro: uns 28 quadros por segundo. Mais lento que isso, algo tem de sair
const PESADO = 50; // uns 20: só daí para baixo sai a última etapa, a que dá a cara da praça; e as duas primeiras saem juntas, porque uma só não bastaria
const limite = e => (e === ETAPAS.length - 1 ? PESADO : LENTO);
const MARGEM = 4, CALMA = 6, SEM_MEDIDA = 10, PESO_MAX = 12; // PESO_MAX: um engasgo que passou bem na hora da medida não conta como peso; uma etapa volta se, com o peso dela, ainda sobram MARGEM ms, por CALMA medidas seguidas; SEM_MEDIDA: o peso de quem nunca foi medida
let pular = 0, sofrendo = 0, calmo = 0, voltando = -1, saiu = null; // voltando: a etapa em teste; saiu: [etapa, ms de antes], para saber quanto ela pesava
const recusadas = guardado?.recusadas || {}; // { etapa: quando }: tentou voltar e não coube; só tenta de novo daí a uma semana
const ligadas = e => ETAPAS[e][1].filter(n => melhoria[n].value), apagadas = (e, pode) => ETAPAS[e][1].filter(n => !melhoria[n].value && pode(n));
const salvar = pode => { guardado = { fora: nomes.filter(n => n !== 'rosario' && n !== 'centro' && !melhoria[n].value && pode(n)), recusadas, quando: Date.now() }; lembrar(AUTO, guardado); }; // o que só a internet impediu não conta: na próxima visita ela pode estar boa
const trocar = (lista, v, pode) => { for (const n of lista) melhoria[n].value = v; mudou(); salvar(pode); pular = 1; sofrendo = calmo = 0; }; // a placa engasga ao trocar: a medida seguinte não vale
// media: ms por quadro dos últimos 45 quadros; nitidez: a de agora; minima: não tem mais o que descer; pode(nome): se dá para ligar agora (os bonecos dependem da internet);
// ocupado: ainda montando. Devolve true se cuidou, e aí a nitidez não muda
export function ritmo(media, { nitidez, minima, pode, ocupado }) {
  if (manual) return false;
  if (pular) { pular--; return true; }
  if (saiu) { if (!ocupado) anotarPeso('etapa', saiu[0], Math.min(PESO_MAX, Math.max(0, saiu[1] - media))); saiu = null; }
  const soAUltima = ETAPAS.slice(0, -1).every((_, i) => !ligadas(i).length); // aí o limite é outro
  if (media > (soAUltima ? PESADO : LENTO) + (ocupado ? 10 : 0)) {
    calmo = 0; if (++sofrendo < 2) return false;
    const e = voltando >= 0 ? voltando : ETAPAS.findIndex((_, i) => ligadas(i).length);
    if (e < 0 || media <= limite(e) || (ocupado && e > 2)) return false; // montando, a lentidão é passageira; mas as casas de trás já saem, e nem são montadas
    if (voltando < 0 && nitidez > (ocupado ? Math.max(1, ETAPAS[e][0]) : ETAPAS[e][0]) && !minima) return false; // antes, desce a nitidez (montando, só até 1)
    if (voltando >= 0) recusadas[e] = Date.now(); else if (!ocupado) saiu = [e, media];
    const duas = voltando < 0 && !e && media > PESADO; if (duas) saiu = null;
    voltando = -1; trocar(duas ? [...ligadas(0), ...ligadas(1)] : ligadas(e), 0, pode); return true;
  }
  sofrendo = 0; if (ocupado) return false;
  if (voltando >= 0) { if (++calmo >= 3) voltando = -1; return true; } // a que voltou coube
  // a que saiu por último é a primeira a voltar
  let e = ETAPAS.length - 1; while (e >= 0 && !(apagadas(e, pode).length && Date.now() - (recusadas[e] || 0) > SEMANA)) e--;
  if (e < 0 || media + Math.max(2, pesos.etapa[e] ?? SEM_MEDIDA) > limite(e) - MARGEM) { calmo = 0; return false; }
  if (++calmo < (leve ? 2 : CALMA)) return false;
  voltando = e; trocar(apagadas(e, pode), 1, pode); return true;
}

export const esgotado = () => ETAPAS.every((_, i) => !ligadas(i).length);

let feitos = 0; export const quadroFeito = () => { feitos++; };

export function painelDeMelhorias(doca) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  let relogio = 0, medida = null;
  const folha = doca.folha('melhorias', 'Melhorias da praça', null, 'folha-ajuda', null, () => {
    clearInterval(relogio); let antes = performance.now(), n = feitos; medida.textContent = 'Medindo…';
    relogio = setInterval(() => { if (folha.el.hidden) { clearInterval(relogio); return; } const agora = performance.now(); medida.textContent = `${Math.round((feitos - n) * 1000 / (agora - antes))} quadros por segundo${pesos.rede ? `, internet a ${pesos.rede} KB por segundo` : ''}`; antes = agora; n = feitos; }, 1500);
  });
  medida = novo('p', 'melhorias-medida', folha.corpo);
  const chave = (titulo, detalhe, clicar) => { const b = novo('button', 'linha chave', folha.corpo), t = novo('span', '', b); novo('b', '', t, titulo); const d = novo('small', '', t, detalhe); novo('i', '', b); b.setAttribute('role', 'switch'); b.addEventListener('click', clicar); return [b, d]; };
  const escolher = f => { f(); manual = nomes.filter(nome => !melhoria[nome].value); lembrar(MANUAL, manual); mudou(); };
  const [auto] = chave('Automático', 'O aparelho desliga aos poucos o que não couber', () => { if (manual) { manual = guardado = saiu = null; voltando = -1; for (const e in recusadas) delete recusadas[e]; try { localStorage.removeItem(MANUAL); localStorage.removeItem(AUTO); } catch { /* sem armazenamento */ } deixar(nomes); pular = 1; } else escolher(() => {}); });
  const botoes = LISTA.map(([nome, titulo, detalhe]) => [nome, detalhe, ...chave(titulo, detalhe, () => escolher(() => { melhoria[nome].value = 1 - melhoria[nome].value; }))]);
  mostrar = () => {
    auto.setAttribute('aria-checked', !manual);
    for (const [nome, detalhe, b, d] of botoes) {
      const q = pesos.etapa[ETAPAS.findIndex(([, l]) => l.includes(nome))], m = pesos.montar[nome], l = [nome === 'bonecos' && 'baixa 0,9 MB', m && `${(m / 1000).toFixed(1).replace('.', ',')} s para montar`, q !== undefined && (q < .5 ? 'o grupo dela não pesou no desenho' : `o grupo dela pesou ${String(q).replace('.', ',')} ms por quadro`)].filter(Boolean);
      b.setAttribute('aria-checked', !!melhoria[nome].value); d.textContent = detalhe + (l.length ? `. Neste aparelho: ${l.join(', ')}` : '');
    }
  };
  const tudo = novo('button', 'linha', folha.corpo); tudo.innerHTML = icone('recarregar'); novo('b', '', novo('span', '', tudo), 'Ligar tudo de novo');
  tudo.addEventListener('click', () => escolher(() => { for (const m of Object.values(melhoria)) m.value = 1; }));
  novo('p', 'melhorias-medida', folha.corpo, 'Vale só neste aparelho. Nos outros, cada um decide no automático.');
  doca.opcao('controles', 'Melhorias da praça', 'Ligar e desligar o que pesa', () => folha.mostrar(true));
  mostrar();
}
