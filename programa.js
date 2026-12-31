// A programação do cinema do coreto: os vídeos e as playlists com horário cadastrados em slparaitinga.com/admin (aba "Cinema da praça").
// Todos os aparelhos fazem a mesma conta com a hora do servidor, então veem o mesmo vídeo no mesmo ponto, sem trocar mensagens.
import { URL_BASE, CHAVE } from './banco.js';

const DIA = 864e5, BRASILIA = -3 * 36e5; // ms (o Brasil não tem mais horário de verão)
const RELER = 20e3; // de quanto em quanto tempo olha se a programação mudou
const hora = t => { const [h, m, s = 0] = String(t).split(':').map(Number); return ((h * 60 + m) * 60 + s) * 1000; };

// o que está passando em `agora` (ms, hora do servidor): { chave, nome, video, s, proximo } ou null.
// video null: é o intervalo entre dois vídeos. Duas programações ao mesmo tempo: vale a que começou por último
export function noAr({ videos, sessoes }, agora) {
  const local = agora + BRASILIA, hoje = Math.floor(local / DIA) * DIA;
  let melhor = null;
  for (const p of sessoes) for (const dia of [hoje, hoje - DIA]) { // a de ontem pode ter passado da meia-noite
    const d = new Date(dia); if (p.data ? p.data !== d.toISOString().slice(0, 10) : !p.dias.includes(d.getUTCDay())) continue;
    const lista = p.videos.map(id => videos.find(v => v.id === id)).filter(Boolean); if (!lista.length) continue;
    const ini = dia + hora(p.inicio), soma = lista.reduce((a, v) => a + v.dura, 0), n = lista.length;
    const fim = p.fim ? dia + hora(p.fim) + (hora(p.fim) <= hora(p.inicio) ? DIA : 0) : ini + (soma + p.intervalo * (n - 1)) * 1000;
    if (local < ini || local >= fim || (melhor && melhor.ini >= ini)) continue;
    const t = (local - ini) / 1000, volta = soma + p.intervalo * n, qual = Math.floor(t / volta);
    let s = t - qual * volta, i = 0;
    while (s >= lista[i].dura + p.intervalo && i < n - 1) { s -= lista[i].dura + p.intervalo; i++; }
    const passou = s >= lista[i].dura;
    melhor = { ini, chave: `p${p.id}-${ini}-${qual}-${i}${passou ? 'i' : ''}`, nome: p.nome, video: passou ? null : lista[i], s, falta: lista[i].dura + p.intervalo - s, proximo: lista[(i + 1) % n] };
  }
  return melhor;
}

// o plano de fundo: os vídeos marcados no painel, repetindo na ordem da lista sem parar. A conta parte de uma hora fixa,
// então todos os aparelhos estão no mesmo vídeo e no mesmo segundo. { chave, video, s } ou null
export function fundo({ videos }, agora) {
  const lista = videos.filter(v => v.fundo && v.dura > 0), soma = lista.reduce((a, v) => a + v.dura, 0); if (!soma) return null;
  const t = agora / 1000, volta = Math.floor(t / soma); let s = t - volta * soma, i = 0;
  while (s >= lista[i].dura && i < lista.length - 1) { s -= lista[i].dura; i++; }
  return { chave: `f${volta}-${i}-${lista[i].youtube}`, video: lista[i], s };
}

// o link que o administrador mandou tocar agora (painel): passa na frente da programação. Sem duração: transmissão ao vivo, até ele parar
export function doDono({ tocando: d }, agora) {
  if (!d) return null; const dura = d.dura || 43200, s = Math.max(0, (agora - d.inicio) / 1000); if (s >= dura) return null;
  const video = { youtube: d.youtube, nome: d.nome || 'Ao vivo', artista: '', dura, aoVivo: !d.dura, volume: d.volume ?? 100 }; // volume: o teto que o administrador escolheu
  return { chave: `a${d.inicio}`, nome: video.nome, video, s, falta: dura - s, proximo: video };
}

// o que ainda vem: [{ quando (ms, hora de Brasília), falta (segundos), dia: 'Hoje', hora: '19h30', nome (da programação), video }], cada vídeo só na próxima vez dele
const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], dois = n => String(n).padStart(2, '0');
export function proximas({ videos, sessoes }, agora, max = 8) {
  const local = agora + BRASILIA, hoje = Math.floor(local / DIA) * DIA, saida = new Map();
  for (const p of sessoes) {
    const lista = p.videos.map(id => videos.find(v => v.id === id)).filter(Boolean);
    const dias = p.data ? [Date.parse(p.data)] : [0, 1, 2, 3, 4, 5, 6, 7].map(i => hoje + i * DIA).filter(d => p.dias.includes(new Date(d).getUTCDay()));
    const ini = dias.map(d => d + hora(p.inicio)).find(t => t > local); if (!ini) continue;
    const fim = p.fim ? ini - hora(p.inicio) + hora(p.fim) + (hora(p.fim) <= hora(p.inicio) ? DIA : 0) : Infinity;
    let quando = ini;
    for (const video of lista) {
      if (quando >= fim) break;
      if (!(saida.get(video.id)?.quando <= quando)) {
        const d = new Date(quando), falta = Math.floor(quando / DIA) - hoje / DIA;
        saida.set(video.id, { quando, falta: (quando - local) / 1000, nome: p.nome, video, dia: ['Hoje', 'Amanhã'][falta] || `${SEMANA[d.getUTCDay()]}, ${dois(d.getUTCDate())}/${dois(d.getUTCMonth() + 1)}`, hora: `${d.getUTCHours()}h${dois(d.getUTCMinutes())}` });
      }
      quando += (video.dura + p.intervalo) * 1000;
    }
  }
  return [...saida.values()].sort((a, b) => a.quando - b.quando).slice(0, max);
}

// a hora do servidor (ms): a mesma em todos os aparelhos, mesmo com o relógio de algum errado
let diferenca = 0;
const real = Date.now.bind(Date); // montando um vídeo, o Date.now da página é o da cena (video.js)
export const horaCerta = () => Date.now() + diferenca;

// aoMudar(): a lista de vídeos ou a programação mudou
export function programa(aoMudar) {
  let dados = null, texto = '';
  async function ler() {
    try {
      const antes = real();
      const r = await fetch(`${URL_BASE}/rest/v1/rpc/praca_programacao`, { method: 'POST', headers: { apikey: CHAVE, 'Content-Type': 'application/json' }, body: '{}' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const { agora, videos, sessoes, tocando } = await r.json();
      diferenca = agora - (antes + real()) / 2;
      const novo = JSON.stringify([videos, sessoes, tocando && { ...tocando, volume: 0 }]); dados = { videos, sessoes, tocando }; // só o volume mudou: o telão o lê sozinho, sem mexer no vídeo
      if (novo !== texto) { texto = novo; aoMudar(); }
    } catch (e) { console.warn('Cinema sem a programação:', e); } // fica com o que já tinha
  }
  ler(); setInterval(() => { if (!document.hidden) ler(); }, RELER);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ler(); });
  return { get videos() { return dados?.videos; }, agora: () => dados && (doDono(dados, Date.now() + diferenca) || noAr(dados, Date.now() + diferenca)), fundo: () => dados && fundo(dados, Date.now() + diferenca), proximas: () => (dados ? proximas(dados, Date.now() + diferenca) : []) };
}
