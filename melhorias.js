// As melhorias do cenário, cada uma com a sua chave. No automático, quem decide é o aparelho: se ele não dá conta, desliga todas e religa uma por uma,
// da mais leve para a mais pesada, medindo quanto cada uma pesou; a que não couber fica desligada, e isso fica guardado para a próxima visita.
// O painel (menu Mais) só aparece para quem tem a chave do ?gravar (cidade.js); a escolha feita ali vale só naquele aparelho e desliga o automático.
import { icone } from './icones.js';
import { lembrar, caiu } from './carga.js';

const LISTA = [
  ['bonecos', 'Bonecos novos', 'Com dedos, roupas e movimentos; desligado, volta o boneco simples'],
  ['miolo', 'Casas de trás', 'As do miolo das quadras, que se veem do alto'],
  ['morros', 'Morros e mata', 'As casinhas e as árvores do fundo'],
  ['bichos', 'Bichos e bonecões', 'Pombos, cachorros, a pipoqueira, João Paulino e Maria Angu'],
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
// a ordem de religar: primeiro o que muda mais a praça por menos trabalho; por último, o que mais pesa
const ORDEM = ['sol', 'copas', 'rebatida', 'vento', 'grama', 'nuvens', 'piso', 'sombras', 'relevo', 'bichos', 'bancos', 'flores', 'luminarias', 'pessoas', 'morros', 'miolo', 'bonecos'];
const MANUAL = 'jogo3d-melhorias', AUTO = 'jogo3d-auto', PESOS = 'jogo3d-pesos', SEMANA = 7 * 864e5;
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
  const tinha = nomes.filter(n => melhoria[n].value), montar = ['bonecos', 'miolo', 'morros', 'bichos'];
  if (tinha.length === nomes.length) return () => {};
  deixar(nomes.filter(n => melhoria[n].value || !montar.includes(n))); return () => deixar(tinha);
}

// ---------- quanto cada uma pesou neste aparelho ----------
// { quadro: { nome: ms a mais por quadro }, montar: { nome: ms de montagem }, rede: KB por segundo }
export const pesos = Object.assign({ quadro: {}, montar: {}, rede: null }, lembrar(PESOS));
export const anotarPeso = (tipo, nome, v) => { if (tipo === 'rede') pesos.rede = Math.round(v); else pesos[tipo][nome] = +v.toFixed(1); lembrar(PESOS, pesos); mostrar(); };

// ---------- o automático ----------
const LENTO = 26, FOLGA = 17.5; // ms por quadro: 38 e 57 quadros por segundo
let fase = leve ? 'subir' : 'normal', fila = [], testando = null, base = 0, pular = 0, sofrendo = 0;
const salvar = (pode = () => true) => { guardado = { fora: nomes.filter(n => !melhoria[n].value && pode(n)), quando: Date.now() }; lembrar(AUTO, guardado); }; // o que só a internet impediu não conta: na próxima visita ela pode estar boa
const troca = (nome, v) => { melhoria[nome].value = v; mudou(); pular = 2; }; // a placa engasga ao trocar: as duas medidas seguintes não valem
// media: ms por quadro dos últimos 45 quadros; baixa: a nitidez já desceu até o normal da tela; minima: não tem mais o que descer;
// pode(nome): se dá para ligar agora (os bonecos dependem da internet); ocupado: ainda montando. Devolve true se cuidou, e aí a nitidez não muda
export function ritmo(media, { baixa, minima, pode, ocupado }) {
  if (manual) return false;
  sofrendo = media > LENTO + (ocupado ? 10 : 0) && baixa ? sofrendo + 1 : 0;
  if (ocupado) { if (fase === 'normal' && !guardado && sofrendo > 1) { deixar([]); pular = 2; fase = 'subir'; } return fase !== 'normal'; } // nem terminou de montar e já não dá conta: o que falta espera a vez
  if (pular) { pular--; return true; }
  if (fase === 'normal') {
    if (guardado && Date.now() - guardado.quando > SEMANA && media < FOLGA && nomes.some(n => !melhoria[n].value)) { guardado = null; fase = 'subir'; return true; } // de vez em quando, tenta de novo as que ficaram fora
    if (sofrendo < 2) return false;
    if (!guardado) { deixar([]); pular = 2; fase = 'subir'; return true; }
    if (!minima) return false; // já se sabe o que cabe: primeiro desce a nitidez, depois sai a mais pesada
    const pior = [...ORDEM].reverse().filter(n => melhoria[n].value).sort((a, b) => (pesos.quadro[b] || 0) - (pesos.quadro[a] || 0))[0]; if (!pior) return false;
    troca(pior, 0); salvar(); return true;
  }
  if (testando) { // a que acabou de ser ligada
    anotarPeso('quadro', testando, Math.max(0, media - base));
    if (media > LENTO && media - base > 1) troca(testando, 0); else base = media;
    testando = null; return true;
  }
  if (fase === 'subir') { fila = ORDEM.filter(n => !melhoria[n].value && pode(n)); fase = 'testar'; base = media; }
  if (media > LENTO && !minima && fila.length) { base = media; return false; } // sem nada ligado e ainda lento: antes de ligar, desce a nitidez
  if (media > LENTO) fila = []; // nem assim: fica no leve
  base = media;
  const nome = fila.shift(); if (nome) { testando = nome; troca(nome, 1); return true; }
  fase = 'normal'; salvar(pode); return true;
}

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
  const trocar = f => { f(); manual = nomes.filter(nome => !melhoria[nome].value); lembrar(MANUAL, manual); mudou(); };
  const [auto] = chave('Automático', 'O aparelho testa e decide o que cabe', () => { if (manual) { manual = null; guardado = null; fase = 'subir'; testando = null; try { localStorage.removeItem(MANUAL); } catch { /* sem armazenamento */ } deixar([]); pular = 2; } else trocar(() => {}); });
  const botoes = LISTA.map(([nome, titulo, detalhe]) => [nome, detalhe, ...chave(titulo, detalhe, () => trocar(() => { melhoria[nome].value = 1 - melhoria[nome].value; }))]);
  mostrar = () => {
    auto.setAttribute('aria-checked', !manual);
    for (const [nome, detalhe, b, d] of botoes) {
      const q = pesos.quadro[nome], m = pesos.montar[nome], l = [nome === 'bonecos' && 'baixa 0,9 MB', m && `${(m / 1000).toFixed(1).replace('.', ',')} s para montar`, q !== undefined && (q < .5 ? 'não pesou no desenho' : `${String(q).replace('.', ',')} ms por quadro`)].filter(Boolean);
      b.setAttribute('aria-checked', !!melhoria[nome].value); d.textContent = detalhe + (l.length ? `. Neste aparelho: ${l.join(', ')}` : '');
    }
  };
  const tudo = novo('button', 'linha', folha.corpo); tudo.innerHTML = icone('recarregar'); novo('b', '', novo('span', '', tudo), 'Ligar tudo de novo');
  tudo.addEventListener('click', () => trocar(() => { for (const m of Object.values(melhoria)) m.value = 1; }));
  novo('p', 'melhorias-medida', folha.corpo, 'Vale só neste aparelho. Nos outros, cada um decide no automático.');
  doca.opcao('controles', 'Melhorias da praça', 'Ligar e desligar o que pesa', () => folha.mostrar(true));
  mostrar();
}
