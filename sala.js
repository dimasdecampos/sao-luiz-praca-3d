// A sala do passeio (Supabase Realtime, nada gravado): cada um avisa para onde vai e os outros animam o boneco.
// O plano grátis entrega até 100 mensagens por segundo e cada aviso conta uma vez por pessoa na sala: por isso as salas
// são pequenas, os avisos têm um intervalo mínimo e as respostas a quem chega são espalhadas no tempo.
import { conectar, SUFIXO } from './presenca.js';
import { receber, MAX_FALA } from './moderacao.js';

const LOTACAO = 15, SALAS = 6; // lotadas todas, quem chega passeia sozinho
const INTERVALO = 700; // ms entre dois avisos do mesmo aparelho
const AUSENTE = 5000; // ms: a conexão oscila; só some da praça quem ficou fora esse tempo
const agora = Date.now.bind(Date); // o de verdade: montando um vídeo, o Date.now da página é o da cena (video.js)
const ponto = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

// estado(): { de, para, perfil, filme } do meu boneco; chegou(id, estado), saiu(id) e falou(id, frase, texto): os dos outros
// voou(id, de, ate): alguém levou a mãozada dos bonecões (bonecoes.js)
// filme(f): alguém ligou, trocou ou desligou o filme do coreto (projetor.js); quem chega depois o recebe junto do estado dos outros
export function sala({ estado, chegou, saiu, falou, filme, voou }) {
  const id = Math.random().toString(36).slice(2, 12); // um por aba, sorteado
  let canal = null, banco = null, vez = 0, presentes = new Set(), ultimo = 0, marcado = null;
  const conhecidos = new Set(), ausentes = new Map(); // ausentes: id → o relógio que o tira da praça

  const enviar = () => {
    marcado = null; ultimo = agora();
    canal?.send({ type: 'broadcast', event: 'ir', payload: { id, ...estado() } });
  };
  // junta toques seguidos: vai só o destino mais novo
  const avisar = (espera = 0) => { if (canal && !marcado) marcado = setTimeout(enviar, Math.max(espera, ultimo + INTERVALO - agora())); };
  const voltou = quem => { clearTimeout(ausentes.get(quem)); ausentes.delete(quem); };
  const esquecer = quem => { voltou(quem); conhecidos.delete(quem); saiu(quem); };

  function fechar() {
    clearTimeout(marcado); marcado = null;
    if (canal) banco.removeChannel(canal);
    canal = null; presentes = new Set();
    for (const quem of [...conhecidos]) esquecer(quem);
  }

  function abrir(n, minha) {
    if (n > SALAS) return;
    const desde = agora(), c = banco.channel(`jogo3d-passeio${SUFIXO}-${n}`, { config: { presence: { key: id } } });
    let sentado = false;
    canal = c;
    c.on('presence', { event: 'sync' }, () => {
      if (c !== canal || minha !== vez) return;
      const lista = c.presenceState();
      if (!sentado) {
        if (!lista[id]) return;
        // sala cheia: sobra quem chegou por último, que passa para a próxima
        const fila = Object.entries(lista).sort(([a, x], [b, y]) => x[0].desde - y[0].desde || a.localeCompare(b));
        if (fila.findIndex(([k]) => k === id) >= LOTACAO) { fechar(); abrir(n + 1, minha); return; }
        sentado = true;
        c.send({ type: 'broadcast', event: 'oi', payload: { id } });
        avisar();
      }
      presentes = new Set(Object.keys(lista));
      for (const quem of conhecidos) if (presentes.has(quem)) voltou(quem); else if (!ausentes.has(quem)) ausentes.set(quem, setTimeout(esquecer, AUSENTE, quem));
    })
      .on('broadcast', { event: 'oi' }, () => { if (c === canal && sentado) avisar(Math.random() * 2500); })
      .on('broadcast', { event: 'ir' }, ({ payload: p }) => {
        // vem de fora: confere antes de usar, e não aceita mais bonecos do que cabem na sala
        if (c !== canal || !sentado || typeof p?.id !== 'string' || p.id === id || !ponto(p.de) || !ponto(p.para)) return;
        if (!conhecidos.has(p.id) && conhecidos.size >= LOTACAO && ausentes.size) esquecer(ausentes.keys().next().value); // sala cheia: quem já saiu cede o lugar
        if (!conhecidos.has(p.id) && (!presentes.has(p.id) && presentes.size >= LOTACAO || conhecidos.size >= LOTACAO)) return;
        conhecidos.add(p.id); chegou(p.id, p);
      })
      .on('broadcast', { event: 'filme' }, ({ payload: p }) => { if (c === canal && conhecidos.has(p?.id)) filme(p.f); })
      .on('broadcast', { event: 'voo' }, ({ payload: p }) => { if (c === canal && conhecidos.has(p?.id) && ponto(p.de) && ponto(p.ate)) voou(p.id, p.de, p.ate); })
      .on('broadcast', { event: 'fala' }, ({ payload: p }) => {
        if (c !== canal || !conhecidos.has(p?.id)) return;
        if (Number.isInteger(p.n)) falou(p.id, p.n);
        else if (typeof p.t === 'string') { const texto = receber(p.t, MAX_FALA); if (texto) falou(p.id, null, texto); } // texto livre: confere de novo aqui, sem confiar em quem mandou
      })
      // também ao reconectar (celular que apagou a tela): volta a se apresentar
      .subscribe(situacao => { if (situacao === 'SUBSCRIBED' && c === canal) { sentado = false; c.track({ desde }); } });
  }

  return {
    id,
    async entrar() {
      const minha = ++vez;
      try { banco = await conectar(); } catch (e) { console.warn('Passeio sem as outras pessoas:', e); return; }
      if (minha === vez) { fechar(); abrir(1, minha); } // saiu enquanto conectava: não abre
    },
    sair() { vez++; fechar(); },
    avisar: () => avisar(),
    passarFilme: f => { canal?.send({ type: 'broadcast', event: 'filme', payload: { id, f } }); },
    voar: (de, ate) => { canal?.send({ type: 'broadcast', event: 'voo', payload: { id, de, ate } }); },
    // n: número da frase pronta, ou texto livre (já conferido por quem escreveu)
    dizer: (n, t) => { canal?.send({ type: 'broadcast', event: 'fala', payload: t ? { id, t } : { id, n } }); },
  };
}
