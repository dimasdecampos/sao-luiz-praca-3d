// A agenda da cidade no coreto: chegando nele, um botão abre em volta do boneco (circulo.js) os painéis de hoje, dos próximos 7 dias e de cada atração.
// Os dados são os mesmos de slparaitinga.com/agenda.html, com as mesmas regras (portal/backend.js): mudou lá, mudar aqui.
import * as THREE from 'three';
import { rotular } from './icones.js';
import { URL_BASE, CHAVE } from './banco.js';
import { horaCerta } from './programa.js';
import { painel } from './rio.js';

const SITE = 'https://slparaitinga.com', AGENDA = `${SITE}/agenda.html`, NOVO = `${AGENDA}#novo`, DO_SITE = '00000000-0000-0000-0000-000000000000/';
const HORA = 36e5, DIA = 24 * HORA, BRASILIA = 3 * HORA, RELER = 5 * 60e3, CARREGA = 40; // ms; metros do coreto em que já busca a agenda
const CORES = { 'Festa e tradição': '#e0263d', 'Música': '#d6338a', 'Religioso': '#2c5f7c', 'Esporte': '#2f6b4f', 'Cultura': '#a87600', 'Feira e comércio': '#c8452c', 'Comunidade': '#6b5ca5', 'Outros': '#6a655d' };
const FERIADO = /^(dia da consci[eê]ncia negra|dia do trabalho(?:ador)?|tiradentes|independ[eê]ncia do brasil|(?:dia da )?proclama[cç][aã]o da rep[uú]blica|finados|dia de finados|nossa senhora aparecida|confraterniza[cç][aã]o universal|ano novo|natal|sexta-feira santa)$/i;
const TINTA = '#1d1b18', FRACA = '#655f55', LINHA = '#e3dccd', VERMELHO = '#b3261e';
const COMPLETA = 'Agenda completa', AVISAR = 'Avisar um evento', PEDIDO = 'Ajude a manter o calendário atualizado';

// ---------- datas, sempre no horário de São Luiz ----------
const comeco = t => Math.floor((t - BRASILIA) / DIA) * DIA + BRASILIA; // meia-noite do dia de t
const data = (t, f) => new Date(t).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', ...f }), maiuscula = s => s[0].toUpperCase() + s.slice(1);
const hora = t => { const [h, m] = new Date(t).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).split(':'); return m === '00' ? `${+h}h` : `${+h}h${m}`; };
const semana = t => maiuscula(data(t, { weekday: 'long' }).replace('-feira', '')), curta = t => `${semana(t).slice(0, 3)} ${data(t, { day: '2-digit', month: '2-digit' })}`;
const nomeDia = (t, agora) => ['Hoje', 'Amanhã'][Math.round((comeco(t) - comeco(agora)) / DIA)] || `${semana(t)}, ${data(t, { day: '2-digit', month: '2-digit' })}`;
const diaTodo = e => (e.ini - BRASILIA) % DIA === 0 && (e.fim + 6e4 - BRASILIA) % DIA < 6e4;
// quem começou na véspera e acaba de madrugada (até as 6h) fica só no dia em que começou
const noDia = (e, d) => e.ini < d + DIA && e.fim > d && (e.ini >= d || e.fim - d > 6 * HORA);
export const quandoE = (e, agora) => {
  if (e.fim - e.ini > DIA + HORA) return comeco(e.ini) <= agora ? `Até ${nomeDia(e.fim - 6e4, agora).toLowerCase()}` : `${data(e.ini, { day: '2-digit', month: '2-digit' })} a ${data(e.fim - 6e4, { day: '2-digit', month: '2-digit' })}`;
  return `${nomeDia(e.ini, agora)}${diaTodo(e) ? '' : `, ${hora(e.ini)}`}`;
};

export async function buscar() {
  const agora = horaCerta(), r = await fetch(`${URL_BASE}/rest/v1/eventos_resumo?select=id,titulo,subtitulo,descricao,local,categoria,inicio,fim,imagem,programacao,confirmacoes,encerramentos,encerrado_em,oculto&fim=gte.${new Date(agora).toISOString()}&order=inicio&limit=40`, { headers: { apikey: CHAVE } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const n = e => Number(e.encerramentos) || 0;
  return (await r.json()).filter(e => !e.oculto && !e.encerrado_em && !(n(e) >= 2 && n(e) > (Number(e.confirmacoes) || 0)) && e.categoria !== 'Feriado nacional' && !FERIADO.test(String(e.titulo).trim())).map(e => {
    const prog = (e.programacao || '').trim(), sub = (e.subtitulo || '').trim(), troca = sub && sub !== prog && prog.toLowerCase() === e.titulo.trim().toLowerCase(); // o título é só o nome da programação: a atração vira o destaque
    const partes = (e.imagem || '').replace(DO_SITE, '').split('/').map(encodeURIComponent).join('/');
    return { id: e.id, titulo: troca ? sub : e.titulo.trim(), sub: troca ? prog : sub || prog, local: e.local || '', texto: (e.descricao || '').trim(), tipo: e.categoria, ini: Date.parse(e.inicio), fim: Date.parse(e.fim), imagem: !e.imagem ? null : e.imagem.startsWith(DO_SITE) ? `${SITE}/img/eventos/${partes}` : `${URL_BASE}/storage/v1/object/public/eventos/${partes}` };
  });
}

// ---------- os painéis ----------
function linhas(c, texto, largura, max) { // a fonte já está escolhida
  const l = [''];
  for (const p of String(texto).split(/\s+/)) { const t = `${l.at(-1)} ${p}`.trim(); if (!l.at(-1) || c.measureText(t).width <= largura) l[l.length - 1] = t; else l.push(p); }
  const corta = s => { while (s.length > 1 && c.measureText(`${s}…`).width > largura) s = s.slice(0, -1); return `${s.trim()}…`; };
  if (l.length > max) { l.length = max; l[max - 1] = corta(l[max - 1]); }
  return l.map(s => (c.measureText(s).width > largura ? corta(s) : s));
}
// escreve em até max linhas; devolve a altura da próxima
function paragrafo(p, texto, x, y, largura, max, peso, px, cor) { p.fonte(peso, px); for (const s of linhas(p.c, texto, largura, max)) { p.texto(s, x, y, peso, px, cor); y += px * 1.18; } return y; }
function convite(p, y) { // o pedido, numa faixa
  const { c } = p; c.fillStyle = '#fdeec4'; c.beginPath(); c.roundRect(60, y, 1080, 148, 22); c.fill();
  p.texto(PEDIDO, 92, y + 64, 800, 46); p.texto('Sabe de algo? Toque no painel e em “Avisar um evento”.', 92, y + 116, 600, 36, FRACA);
}
function lista(p, l, agora, quando, max, comHora) { // uma atração por linha
  const alto = 94; let y = 226;
  for (const e of l.length > max ? l.slice(0, max - 1) : l) {
    const { c } = p; c.fillStyle = CORES[e.tipo] || CORES.Outros; c.beginPath(); c.roundRect(60, y, 10, alto - 20, 5); c.fill();
    const q = quando(e); p.fonte(800, 40); const x = 92 + 250, vivo = e.ini - 15 * 6e4 <= agora && e.fim > agora && !diaTodo(e);
    p.texto(vivo ? 'Agora' : q, 92, y + 50, 800, 40, vivo ? VERMELHO : TINTA); p.fonte(800, 42); p.texto(linhas(c, e.titulo, 1140 - x, 1)[0], x, y + 34, 800, 42); p.fonte(600, 32); p.texto(linhas(c, [comHora && !diaTodo(e) && e.fim - e.ini <= DIA + HORA && hora(e.ini), e.sub, e.local].filter(Boolean).join(' · '), 1140 - x, 1)[0], x, y + 74, 600, 32, FRACA);
    y += alto; c.fillStyle = LINHA; c.fillRect(60, y - 10, 1080, 2);
  }
  if (l.length > max) p.texto(`e mais ${l.length - max + 1} na agenda completa`, 92, y + 44, 700, 36, FRACA);
}
function doDia(p, todos, agora, estado) {
  const d = comeco(agora), l = todos.filter(e => noDia(e, d)); p.item.link = l.length ? AGENDA : NOVO; p.item.textoLink = l.length ? COMPLETA : AVISAR;
  p.comecar('Hoje na cidade', maiuscula(data(agora, { weekday: 'long', day: 'numeric', month: 'long' })));
  if (estado) { p.item.link = AGENDA; p.item.textoLink = COMPLETA; p.vazio(estado); p.pronto(`Hoje na cidade: ${estado}`); return; }
  if (l.length) { lista(p, l, agora, e => (diaTodo(e) || e.ini < d ? 'O dia todo' : hora(e.ini)), 7); p.pronto(`Hoje na cidade: ${l.length} ${l.length === 1 ? 'atração' : 'atrações'}`); return; }
  p.texto('Nada marcado para hoje.', 60, 282, 700, 46); const e = todos[0];
  if (e) {
    const { c } = p; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(60, 330, 1080, 330, 22); c.fill(); c.fillStyle = CORES[e.tipo] || CORES.Outros; c.beginPath(); c.roundRect(60, 330, 14, 330, 7); c.fill();
    p.texto('A próxima atração', 108, 390, 700, 36, FRACA); p.texto(quandoE(e, agora), 108, 462, 800, 60, VERMELHO); const y = paragrafo(p, e.titulo, 108, 534, 1000, 1, 800, 54, TINTA); paragrafo(p, [e.sub, e.local].filter(Boolean).join(' · '), 108, y - 2, 1000, 1, 600, 38, FRACA);
  }
  convite(p, 706); p.pronto(e ? `Nada marcado para hoje. A próxima: ${e.titulo}, ${quandoE(e, agora).toLowerCase()}. ${PEDIDO}` : `Nada marcado por enquanto. ${PEDIDO}`);
}
function daSemana(p, l, agora, estado) {
  const d = comeco(agora); p.comecar('Próximos 7 dias', `De ${data(d, { day: 'numeric', month: 'long' })} a ${data(d + 6 * DIA, { day: 'numeric', month: 'long' })}`); p.item.link = l.length ? AGENDA : NOVO; p.item.textoLink = l.length ? COMPLETA : AVISAR;
  if (estado) { p.item.link = AGENDA; p.item.textoLink = COMPLETA; p.vazio(estado); p.pronto(`Próximos 7 dias: ${estado}`); return; }
  if (!l.length) { p.texto('Nada marcado nesta semana.', 60, 300, 700, 46); convite(p, 420); p.pronto(`Nada marcado nesta semana. ${PEDIDO}`); return; }
  lista(p, l, agora, e => { const t = Math.max(e.ini, d); return comeco(t) === d ? 'Hoje' : curta(t); }, 7, true); p.pronto(`Próximos 7 dias: ${l.length} ${l.length === 1 ? 'atração' : 'atrações'}`);
}
function umaSo(p, e, agora, foto) {
  const vivo = e.ini - 15 * 6e4 <= agora && e.fim > agora && !diaTodo(e), q = vivo ? 'Acontecendo agora' : quandoE(e, agora), { c } = p, semFim = /t[eé]rmino (n[aã]o informado|[eé] estimado)/i.test(e.texto); /* o fim, aí, é só um palpite do cadastro */ p.comecar(q, e.fim - e.ini > DIA + HORA || diaTodo(e) ? '' : vivo ? `${e.ini > agora ? 'Começa' : 'Começou'} às ${hora(e.ini)}${semFim ? '' : `, vai até ${hora(e.fim)}`}` : semFim ? `Começa às ${hora(e.ini)}` : `Das ${hora(e.ini)} às ${hora(e.fim)}`);
  let x = 60;
  if (foto) { const w = 430, h = 600, k = Math.min(w / foto.naturalWidth, h / foto.naturalHeight), fw = foto.naturalWidth * k, fh = foto.naturalHeight * k; c.save(); c.beginPath(); c.roundRect(60, 240, fw, fh, 14); c.clip(); c.drawImage(foto, 60, 240, fw, fh); c.restore(); x = 60 + fw + 44; }
  const larga = 1140 - x; p.selo(e.tipo, x, 240, CORES[e.tipo] || CORES.Outros, '#fff'); let y = paragrafo(p, e.titulo, x, 396, larga, 4, 800, 62, TINTA);
  if (e.sub) y = paragrafo(p, e.sub, x, y, larga, 2, 700, 42, FRACA); if (e.local) y = paragrafo(p, e.local, x, y + 14, larga, 2, 700, 42, TINTA);
  if (e.texto && y < 780) paragrafo(p, e.texto, x, y + 16, larga, Math.floor((862 - y - 16) / 38), 600, 32, FRACA);
  p.item.link = AGENDA; p.item.textoLink = COMPLETA; p.pronto(`${e.titulo}: ${q.toLowerCase()}${e.local ? `, ${e.local}` : ''}`);
}

// onde: { x, z }: o coreto; dentro(p): o boneco está nele, a mesma medida do botão de ligar o telão (projetor.js)
export function agenda(area, { onde, dentro, circulo }) {
  const letra = getComputedStyle(area).fontFamily, fotos = new Map(), paineis = new Map(); let eventos = null, falhou = false, pedi = -1e9, vez = 1, itens = null, chave = '';
  const caixa = document.createElement('div'); caixa.className = 'vista-projetor agenda-convite'; caixa.hidden = true; area.querySelector('.aqui').append(caixa);
  const botao = document.createElement('button'); botao.type = 'button'; botao.className = 'chip'; rotular(botao, 'agenda', 'Agenda da cidade'); caixa.append(botao);
  const papel = nome => { if (!paineis.has(nome)) paineis.set(nome, painel(letra)); return paineis.get(nome); };
  const foto = (e, veio) => { // o cartaz entra quando chega
    if (!e.imagem) return null; if (fotos.has(e.imagem)) return fotos.get(e.imagem);
    fotos.set(e.imagem, null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { fotos.set(e.imagem, i); veio(); }; i.onerror = () => {}; i.src = e.imagem; return null;
  };
  function montar() {
    const agora = horaCerta(), d = comeco(agora), todos = (eventos || []).filter(e => e.fim > agora), l = todos.filter(e => e.ini < d + 7 * DIA), estado = eventos ? '' : falhou ? 'A agenda não veio agora.' : 'Buscando a agenda…';
    doDia(papel('dia'), todos, agora, estado); daSemana(papel('semana'), l, agora, estado);
    const mostra = l.length || !todos.length ? l.slice(0, 12) : todos.slice(0, 1), nomes = mostra.map(e => `e${e.id}`); // semana vazia: ao menos a próxima
    for (const e of mostra) umaSo(papel(`e${e.id}`), e, agora, foto(e, () => { if (paineis.has(`e${e.id}`)) umaSo(papel(`e${e.id}`), e, horaCerta(), fotos.get(e.imagem)); }));
    for (const [k, p] of paineis) if (k[0] === 'e' && !nomes.includes(k)) { p.item.textura.dispose(); paineis.delete(k); }
    itens = ['dia', 'semana', ...nomes].map(k => papel(k).item); const nova = nomes.join(), mudou = nova !== chave; chave = nova; return mudou;
  }
  const quadroAgenda = { nome: 'Agenda da cidade', itens: () => { if (!itens) montar(); return itens; }, dica: 'Arraste para girar os painéis e toque num para ver grande', espera: () => '', minimo: 7, get link() { return itens?.[0].link || AGENDA; }, get textoLink() { return itens?.[0].textoLink || COMPLETA; } };
  async function atualizar() {
    pedi = performance.now(); try { eventos = await buscar(); falhou = false; } catch (e) { falhou = true; console.warn('Coreto sem a agenda:', e); }
    if (itens && montar()) circulo.mudou(quadroAgenda);
  }
  const dista = p => Math.hypot(p.x - onde.x, p.z - onde.z);
  return {
    grupo: new THREE.Group(), botao, obstaculos: [], diante: [onde.x, onde.z],
    abrir(distancia) { montar(); circulo.abrir(quadroAgenda, distancia); if (performance.now() - pedi > 60e3) atualizar(); },
    perto: dentro,
    quadro(dt, p, solta) {
      caixa.hidden = solta || circulo.aberta || !dentro(p) || area.classList.contains('assistindo'); // com o telão na frente, só os botões dele
      if ((vez += dt) < .3) return; vez = 0; const d = dista(p);
      if (d < CARREGA && !document.hidden && performance.now() - pedi > (falhou ? 30e3 : RELER)) atualizar();
    },
  };
}
