// Conversa no passeio: em Falar, a frase escolhida sai num balão sobre o boneco e também sobe no canto da tela de todos, como numa live
// (assim se lê até quem está longe). O que já foi dito fica no histórico, dentro do Falar: só na memória, some ao sair da praça.
// Frases prontas (pela rede vai só o número) ou texto livre, que passa pela moderação (moderacao.js) antes de sair
// e de novo quando chega (sala.js).
import { curvar } from './lentes.js';
import * as THREE from 'three';
import { rotular, icone } from './icones.js';
import { janela } from './doca.js';
import { conferir, MAX_FALA } from './moderacao.js';
import { meuCastigo, avisoDoCastigo, aoMudar, escreverAoAdmin, ehXerife } from './castigo.js';
import { souXerife } from './xerife.js';

export const FRASES = ['Oi! 👋', 'Tchau! 👋', 'Vamos ver um vídeo no coreto? 🎬']; // só o básico: o resto a pessoa escreve no campo de texto
const DURA = 5000, INTERVALO = 1500; // ms: quanto o balão fica, e o mínimo entre duas falas
const SOBE = 9000, NA_TELA = 5, HISTORICO = 80, MUDO = 'jogo3d-fala-muda'; // ms de cada fala no canto da tela; quantas de uma vez; quantas o histórico guarda
const CORES = ['#ffd166', '#8ce0a4', '#8fd0ff', '#ffb3c7', '#d7b8ff', '#ffbe8a']; // a cor do nome, no escuro

// area: a vista; camada: onde vão os balões; topo(id, v): põe em v o alto da cabeça do boneco (id null = o meu), ou undefined; dizer(n): avisa os outros; nome(id): o apelido, se tiver
export function conversa(area, camada, { topo, dizer, nome, doca, sozinho, falando, pessoas, segredo, denunciar }) { // pessoas(): quem mais está na praça; segredo(id, texto): manda só para essa pessoa; sozinho(): tocou em Falar sem ninguém por perto; falando(id, ms): o balão dele apareceu
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai?.append(el); return el; };
  const abrir = doca.item('fala', 'Falar', 2, 'vista-falar'), menu = novo('div', 'vista-frases folha', doca.base); doca.barra.before(menu); let temGente = false;
  const avisarJanela = janela(area, 'falar', () => mostrarMenu(false));
  // o histórico, com o botão do som
  const cab = novo('header', 'papo-cab', menu); novo('h2', '', cab, 'Conversa da praça'); const bSom = novo('button', 'chip', cab);
  const historico = novo('div', 'papo-historico', menu), vazio = novo('p', 'papo-vazio', menu); historico.tabIndex = 0; historico.setAttribute('role', 'region'); historico.setAttribute('aria-label', 'O que já foi falado');
  // para quem vai a fala: todos, ou só uma pessoa (e aí o histórico mostra só a conversa dos dois)
  let para = null, paraNome = '', novaDe = null; const alguem = () => pessoas().length > 0; // novaDe: quem mandou uma privada que ainda não vi
  const destino = novo('label', 'papo-para', menu); novo('span', '', destino, 'Para'); const quemRecebe = novo('select', '', destino);
  quemRecebe.addEventListener('change', () => { escolher(quemRecebe.value || null); });
  // texto livre: uma linha, com aviso se a moderação barrar
  const livre = novo('form', 'vista-livre', menu), campo = novo('input', 'vista-campo', livre), aviso = novo('p', 'vista-aviso', menu);
  campo.type = 'text'; campo.maxLength = MAX_FALA; campo.placeholder = 'Escreva uma mensagem…'; campo.autocomplete = 'off'; campo.enterKeyHint = 'send'; campo.setAttribute('aria-label', 'Mensagem');
  const bEnviar = rotular(novo('button', 'chip principal vista-enviar', livre), 'enviar'); bEnviar.type = 'submit'; bEnviar.setAttribute('aria-label', 'Enviar'); const prontas = novo('div', 'frases-prontas', menu);
  aviso.hidden = true; aviso.setAttribute('role', 'alert');
  // denunciar: a bandeirinha em cada fala dos outros, ou o botão ao escolher uma pessoa; pede confirmação antes de enviar
  const bDenunciar = novo('button', 'chip papo-denunciar', null), caixaD = novo('div', 'papo-denuncia', null), textoD = novo('p', '', caixaD), bSim = novo('button', 'chip', caixaD, 'Denunciar'), bNao = novo('button', 'chip', caixaD, 'Cancelar'); let suspeito = null;
  destino.after(bDenunciar, caixaD); caixaD.hidden = bDenunciar.hidden = true; caixaD.setAttribute('role', 'group'); caixaD.setAttribute('aria-label', 'Denunciar');
  const abrirDenuncia = (id, quem) => { suspeito = { id, quem }; textoD.textContent = `Denunciar ${quem} por desrespeitar as regras? O administrador recebe as últimas falas. Se outra pessoa também denunciar, ${quem} fica sem falar.`; bSim.hidden = false; bSim.disabled = false; bNao.textContent = 'Cancelar'; caixaD.hidden = false; bNao.focus({ preventScroll: true }); };
  const fecharDenuncia = () => { suspeito = null; caixaD.hidden = true; };
  bDenunciar.addEventListener('click', () => abrirDenuncia(para, paraNome)); bNao.addEventListener('click', fecharDenuncia);
  bSim.addEventListener('click', async () => {
    const alvo = suspeito; if (!alvo) return; bSim.disabled = true; let r = 'falhou';
    const falas = [...historico.children].filter(p => p.dataset.de === alvo.id).slice(-4).map(p => p.querySelector('span').textContent).join('\n');
    try { r = await denunciar(alvo.id, nome(alvo.id) || '', falas); } catch { /* sem conexão */ } if (suspeito !== alvo) return;
    textoD.textContent = { ok: 'Denúncia enviada. Obrigado por avisar.', calado: `Denúncia enviada. ${alvo.quem} está sem falar até o administrador decidir.`, repetida: `Você já denunciou ${alvo.quem}.`, recusada: 'Não deu para enviar esta denúncia. Se já fez várias hoje, tente amanhã.', antiga: `${alvo.quem} está com uma página antiga aberta, e não dá para denunciar agora.` }[r] || 'Não foi. Confira a conexão e tente de novo.';
    bSim.hidden = r !== 'falhou'; bSim.disabled = false; bNao.textContent = 'Fechar';
  });
  // silenciado: só escreve para o administrador
  const recado = novo('form', 'vista-livre papo-recado', menu), campoR = novo('input', 'vista-campo', recado), bRecado = novo('button', 'chip principal', recado, 'Enviar'), notaR = novo('p', 'papo-vazio', menu); recado.hidden = notaR.hidden = true; notaR.setAttribute('role', 'status');
  campoR.type = 'text'; campoR.maxLength = 300; campoR.autocomplete = 'off'; campoR.placeholder = 'Escreva para o administrador…'; campoR.setAttribute('aria-label', 'Mensagem para o administrador'); bRecado.type = 'submit';
  recado.addEventListener('submit', async ev => {
    ev.preventDefault(); const t = campoR.value.trim(); if (!t || bRecado.disabled) return; bRecado.disabled = true; let foi = null; try { foi = await escreverAoAdmin(nome(null) || '', t); } catch { /* sem conexão */ }
    bRecado.disabled = false; if (foi) campoR.value = ''; notaR.hidden = false; notaR.textContent = foi ? 'Mensagem enviada ao administrador.' : foi === false ? 'Não foi: são até 5 mensagens por dia.' : 'Não foi. Confira a conexão e tente de novo.';
  });
  const avisar = msg => { aviso.textContent = msg; aviso.hidden = !msg; };
  // quem saiu continua escolhido: se voltasse para "todos" sozinho, o que era privado sairia em público
  function escolher(id) { para = id; paraNome = id ? comNumero().find(p => p.id === id)?.nome || paraNome || 'Visitante' : ''; if (id && novaDe === id) marcarNova(null); avisar(''); arrumarMenu(); historico.scrollTop = historico.scrollHeight; }
  const comNumero = () => { const l = pessoas().map(p => ({ id: p.id, nome: p.nome || 'Visitante' })), conta = {}; for (const p of l) { const n = conta[p.nome] = (conta[p.nome] || 0) + 1; if (n > 1) p.nome += ` ${n}`; } return l; }; // dois com o mesmo nome
  const marcarNova = id => { novaDe = id; abrir.classList.toggle('tem-privada', !!id); };
  const arrumarMenu = () => {
    const gente = comNumero(), aqui = !para || gente.some(p => p.id === para), opcoes = [['', 'Todos na praça'], ...gente.map(p => [p.id, `Só ${p.nome}`]), ...(aqui ? [] : [[para, `${paraNome} (saiu da praça)`]])];
    const chave = JSON.stringify(opcoes); if (quemRecebe.dataset.lista !== chave) { quemRecebe.dataset.lista = chave; quemRecebe.replaceChildren(...opcoes.map(([v, t]) => new Option(t, v))); } quemRecebe.value = para || '';
    menu.classList.toggle('privada', !!para); campo.placeholder = para ? `Só ${paraNome} vai ler…` : 'Escreva uma mensagem…';
    let tem = 0; for (const p of historico.children) { p.hidden = !!para && p.dataset.com !== para; if (!p.hidden) tem++; }
    const ha = gente.length > 0; destino.hidden = !ha && !para; livre.hidden = !ha || !aqui; prontas.hidden = !ha || !!para; historico.hidden = !tem;
    vazio.textContent = para && !aqui ? `${paraNome} saiu da praça.` : para ? (tem ? '' : `O que vocês dois escreverem aqui, só vocês leem.`) : !ha ? 'Agora não há mais ninguém na praça.' : tem ? '' : 'Ninguém falou ainda. Comece a conversa!'; vazio.hidden = !vazio.textContent;
    const c = meuCastigo(); bDenunciar.hidden = !para || !!c; if (para) rotular(bDenunciar, 'denunciar', `Denunciar ${paraNome}`); if (c && !caixaD.hidden) fecharDenuncia(); menu.classList.toggle('punido', !!c);
    recado.hidden = c?.tipo !== 'silenciado'; if (recado.hidden) notaR.hidden = true;
    if (c) { destino.hidden = livre.hidden = prontas.hidden = true; vazio.textContent = avisoDoCastigo(); vazio.hidden = false; }
  };
  const mostrarMenu = sim => { if (sim) { avisarJanela(); doca.calar(); if (novaDe && !campo.value) escolher(novaDe); marcarNova(null); arrumarMenu(); } menu.hidden = !sim; if (sim) historico.scrollTop = historico.scrollHeight; abrir.setAttribute('aria-expanded', sim); if (!sim) { avisar(''); fecharDenuncia(); } };
  mostrarMenu(false);
  abrir.addEventListener('click', () => { abrir.blur(); if (!menu.hidden) mostrarMenu(false); else if (alguem() || historico.childElementCount || meuCastigo()) mostrarMenu(true); else sozinho(); });

  // ---------- as falas subindo no canto da tela ----------
  const live = novo('div', 'papo-live', doca.base), calmo = matchMedia('(prefers-reduced-motion: reduce)'); live.setAttribute('role', 'log'); live.setAttribute('aria-label', 'Conversa da praça');
  const corDe = id => CORES[[...String(id)].reduce((s, l) => (s * 31 + l.charCodeAt(0)) >>> 0, 7) % CORES.length];
  // a estrela dourada antes do nome do xerife, em cada fala dele. Quem diz que é ele é o banco; as estrelas no apelido dos outros saem, para ninguém imitar
  const nomear = (el, id, quem) => {
    const lei = id === null ? souXerife() : ehXerife(id), b = novo('b', '', el, lei ? quem : quem.replace(/[\u2605\u2606\u2721\u2729-\u2730\u2B50\u{1F31F}\u{1F52F}]\uFE0F?/gu, '').trim() || 'Visitante');
    if (lei) b.insertAdjacentHTML('afterbegin', `<i class="papo-xerife" role="img" aria-label="Xerife" title="Xerife">${icone('xerife')}</i>`); return b;
  };
  function subir(id, quem, t, privado) {
    const antes = [...live.children].map(el => [el, el.offsetTop]), el = novo('p', `papo-fala${privado ? ' privada' : ''}`, live), b = nomear(el, id, quem); if (privado) b.insertAdjacentHTML('afterbegin', icone('cadeado')); el.append(` ${t}`); b.style.color = id === null ? '#fff' : corDe(id);
    while (live.childElementCount > NA_TELA) live.firstChild.remove();
    if (!calmo.matches && el.animate) { // as de cima sobem para dar lugar
      for (const [o, y] of antes) if (o.isConnected) o.animate([{ transform: `translateY(${el.offsetHeight + 6}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      el.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    }
    setTimeout(() => { el.classList.add('vai'); setTimeout(() => el.remove(), 600); }, SOBE + Math.min(6000, t.length * 60));
  }
  function guardar(id, quem, t, com) { // com: a outra pessoa, se foi privada
    const noFim = historico.scrollHeight - historico.scrollTop - historico.clientHeight < 30, el = novo('p', `${id === null ? 'minha' : ''}${com ? ' privada' : ''}`, historico), b = nomear(el, id, quem); if (com) { el.dataset.com = com; b.insertAdjacentHTML('afterbegin', icone('cadeado')); } novo('time', '', b, new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })); novo('span', '', el, t);
    if (id !== null) { el.dataset.de = id; const d = rotular(novo('button', 'papo-bandeira', el), 'denunciar'); d.title = 'Denunciar'; d.setAttribute('aria-label', `Denunciar ${nome(id) || 'Visitante'}`); d.addEventListener('click', () => abrirDenuncia(id, nome(id) || 'Visitante')); }
    while (historico.childElementCount > HISTORICO) historico.firstChild.remove();
    if (!menu.hidden) { arrumarMenu(); if (noFim || id === null) historico.scrollTop = historico.scrollHeight; } // quem está lendo lá em cima não perde o lugar
  }

  // ---------- o sonzinho de quem fala: duas notas de marimba, baixinho. O navegador só deixa tocar depois do primeiro toque na página ----------
  let mudo = false, ctx = null, tocou = 0; try { mudo = localStorage.getItem(MUDO) === '1'; } catch { /* sem armazenamento */ }
  const acordar = () => { if (mudo) return; try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch { /* sem som neste aparelho */ } };
  for (const ev of ['pointerup', 'keydown']) addEventListener(ev, acordar, { passive: true });
  function tocar() {
    if (mudo || document.hidden || ctx?.state !== 'running' || performance.now() - tocou < 700) return; tocou = performance.now(); // várias falas juntas: um som só
    [[784, 0], [1175, .09]].forEach(([nota, quando]) => {
      const t = ctx.currentTime + quando, o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sine'; o.frequency.value = nota;
      v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.11, t + .012); v.gain.exponentialRampToValueAtTime(.0001, t + .38); o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + .4);
    });
  }
  const mostrarSom = () => { rotular(bSom, mudo ? 'mudo' : 'som', 'Som'); bSom.setAttribute('aria-pressed', !mudo); bSom.title = mudo ? 'Ligar o som das mensagens' : 'Desligar o som das mensagens'; }; mostrarSom();
  bSom.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem(MUDO, mudo ? '1' : '0'); } catch { /* sem armazenamento */ } mostrarSom(); acordar(); tocou = 0; tocar(); bSom.blur(); });
  const baloes = new Map(); // id → { el, ate }
  const apagar = id => { baloes.get(id)?.el.remove(); baloes.delete(id); };
  let ultima = 0;

  // frase pronta (n) ou texto livre; o balão de texto livre fica um pouco mais, para dar tempo de ler
  // privada: sem balão sobre o boneco; aparece no canto da tela e no histórico, com o cadeado. com: a outra pessoa
  function emSegredo(id, com, t, quem) { subir(id, quem, t, true); guardar(id, quem, t, com); }
  function falou(id, n, texto, privado) {
    if (privado) { emSegredo(id, id, texto, `${nome(id) || 'Visitante'}, só para você`); if (menu.hidden || para !== id) marcarNova(id); if (menu.hidden) doca.chamou(true); tocar(); return; }
    apagar(id);
    const t = texto || FRASES[n];
    if (!t) return;
    const el = novo('div', 'vista-balao', camada, t);
    const ms = DURA + (texto ? Math.min(6000, texto.length * 60) : 0); baloes.set(id, { el, ate: performance.now() + ms }); falando?.(id, ms);
    const quem = id === null ? 'Você' : nome(id) || 'Visitante'; subir(id, quem, t); guardar(id, quem, t); if (id !== null) { tocar(); if (menu.hidden) doca.chamou(false); }
  }
  let punido = false; aoMudar(() => { const c = meuCastigo(); if (c) subir('praca', 'Praça', avisoDoCastigo()); else if (punido) subir('praca', 'Praça', 'Você já pode conversar de novo.'); punido = !!c; if (!menu.hidden) arrumarMenu(); });
  const pode = () => performance.now() - ultima >= INTERVALO;
  FRASES.forEach((frase, n) => novo('button', 'chip', prontas, frase).addEventListener('click', () => {
    mostrarMenu(false);
    if (!pode()) return;
    ultima = performance.now(); falou(null, n); dizer(n);
  }));
  let mandando = false;
  livre.addEventListener('submit', async ev => {
    ev.preventDefault(); if (mandando) return;
    const r = conferir(campo.value, MAX_FALA);
    if (r.erro !== undefined && !r.texto) { avisar(r.erro); return; }
    if (!pode()) { avisar('Calma! Espere um segundinho para falar de novo.'); return; }
    if (para) { // a janela fica aberta, para a conversa seguir
      const quem = para, chama = paraNome; mandando = true; let foi = false; try { foi = await segredo(quem, r.texto); } catch { /* sem conexão */ } mandando = false;
      if (!foi) { avisar(`Não foi. ${chama} precisa estar na praça, com a página recarregada.`); return; }
      campo.value = ''; ultima = performance.now(); emSegredo(null, quem, r.texto, `Você, só para ${chama}`); return;
    }
    campo.value = ''; mostrarMenu(false);
    ultima = performance.now(); falou(null, null, r.texto); dizer(null, r.texto);
  });
  campo.addEventListener('input', () => avisar(''));

  const v = new THREE.Vector3();
  return {
    falou, denunciar(id) { mostrarMenu(true); abrirDenuncia(id, nome(id) || 'Visitante'); },
    listar() { if (!menu.hidden) arrumarMenu(); }, // chegou ou saiu alguém
    com(id) { mostrarMenu(true); escolher(id); campo.focus({ preventScroll: true }); }, // abre a conversa só com essa pessoa
    // a cada quadro: perto = há alguém ao alcance; vendo = assistindo ao filme do coreto
    quadro(camera, perto, vendo) {
      if (temGente !== !!perto) { temGente = !!perto; abrir.classList.toggle('tem-gente', temGente); abrir.title = 'Conversar com quem está na praça'; } 
      const W = camada.clientWidth, H = camada.clientHeight;
      for (const [id, b] of baloes) {
        const p = topo(id, v);
        if (!p || performance.now() > b.ate) { apagar(id); continue; }
        curvar(v.project(camera), camera);
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        const fora = v.z > 1 || x < 0 || x > W || y < 0 || y > H || (vendo && (x < 90 || x > W - 90 || y < 90));
        b.el.hidden = fora; if (fora) continue; // essa se lê no canto da tela
        b.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) translateY(${nome(id) ? -30 : -8}px)`; // o biquinho encosta na cabeça, ou no apelido quando há um;
      }
    },
    fechar() { mostrarMenu(false); for (const id of [...baloes.keys()]) apagar(id); },
  };
}
