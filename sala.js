// A sala do passeio (Supabase Realtime, nada gravado): cada um avisa para onde vai e os outros animam o boneco.
// O plano grátis entrega até 100 mensagens por segundo e cada aviso conta uma vez por pessoa na sala: por isso as salas
// são pequenas, os avisos têm um intervalo mínimo e as respostas a quem chega são espalhadas no tempo.
import { conectar, SUFIXO } from './presenca.js';
import { receber, MAX_FALA } from './moderacao.js';
import { aparelho, denunciar, castigoDe, ehXerife, meuCastigo, aoMudar, lerCastigos, vigiar } from './castigo.js';
import { souXerife, contarXerife } from './xerife.js';
import { GESTO } from './gestos.js';

const LOTACAO = 15, SALAS = 6; // lotadas todas, quem chega passeia sozinho
const INTERVALO = 700; // ms entre dois avisos do mesmo aparelho
const AUSENTE = 5000; // ms: a conexão oscila; só some da praça quem ficou fora esse tempo
const agora = Date.now.bind(Date); // o de verdade: montando um vídeo, o Date.now da página é o da cena (video.js)
const em64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), de64 = t => Uint8Array.from(atob(t), l => l.charCodeAt(0));
const ponto = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

// estado(): { de, para, perfil, filme } do meu boneco; chegou(id, estado), saiu(id) e falou(id, frase, texto, privado): os dos outros
// voou(id, de, ate): alguém levou a mãozada dos bonecões (bonecoes.js)
// filme(f): alguém ligou, trocou ou desligou o filme do coreto (projetor.js); quem chega depois o recebe junto do estado dos outros
// correu(id, p): os recados da corrida de carrinho (corrida.js)
export function sala({ estado, chegou, saiu, falou, filme, voou, correu }) {
  const id = Math.random().toString(36).slice(2, 12); // um por aba, sorteado
  let canal = null, banco = null, vez = 0, presentes = new Set(), ultimo = 0, marcado = null;
  const conhecidos = new Set(), ausentes = new Map(); // ausentes: id → o relógio que o tira da praça

  // ---------- silenciados e bloqueados (castigo.js) ----------
  const aparelhos = new Map(), ultimos = new Map(); let quero = false; // aparelhos: id → o código do navegador, da lista de presença; ultimos: id → o último estado que veio; quero: estou na praça
  const punido = quem => { const a = canal?.presenceState()[quem]?.at(-1)?.a; if (typeof a === 'string') aparelhos.set(quem, a); return castigoDe(aparelhos.get(quem))?.tipo; };
  const mostrar = (quem, p) => { ultimos.set(quem, p); chegou(quem, { ...p, perfil: { ...p.perfil, xerife: ehXerife(quem) ? 1 : 0, ...(punido(quem) && { nome: '' }) } }); }; // silenciado: o apelido também é um jeito de falar
  let eu_ = null; aoMudar(() => {
    const antes = eu_; eu_ = meuCastigo()?.tipo || null;
    if (eu_ === 'bloqueado') { if (quero) { vez++; fechar(); } return; }
    if (antes === 'bloqueado' && quero) { entrar(); return; }
    for (const quem of [...conhecidos]) if (punido(quem) === 'bloqueado') esquecer(quem); else if (ultimos.has(quem)) mostrar(quem, ultimos.get(quem));
    if (antes && !eu_ || !antes && eu_) avisar();
  });

  // ---------- conversa privada: a sala entrega tudo a todos, então o texto vai cifrado e só quem recebe consegue abrir.
  // Cada aba cria o seu par de chaves (a secreta nunca sai dela); a pública vai na lista de presença, que é a que diz quem é quem na sala ----------
  const CURVA = { name: 'ECDH', namedCurve: 'P-256' }, par = Promise.resolve().then(() => crypto.subtle.generateKey(CURVA, false, ['deriveKey'])).catch(() => null);
  const minhaChave = par.then(p => p && crypto.subtle.exportKey('raw', p.publicKey)).then(b => (b ? em64(b) : undefined)).catch(() => undefined), feitas = new Map(); // feitas: chave pública → a chave dos dois
  async function chaveCom(quem) {
    const k = canal?.presenceState()[quem]?.at(-1)?.k, meu = await par; if (!meu || typeof k !== 'string' || k.length > 120) return null;
    if (!feitas.has(k)) feitas.set(k, crypto.subtle.importKey('raw', de64(k), CURVA, false, []).then(publica => crypto.subtle.deriveKey({ name: 'ECDH', public: publica }, meu.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])));
    return feitas.get(k);
  }
  const selo = (iv, de, para) => ({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(`${de}>${para}`) });
  async function abrirSegredo(p) {
    try {
      const chave = await chaveCom(p.id); if (!chave) return;
      const texto = receber(new TextDecoder().decode(await crypto.subtle.decrypt(selo(de64(p.iv), p.id, id), chave, de64(p.c))), MAX_FALA); if (texto && conhecidos.has(p.id)) falou(p.id, null, texto, true);
    } catch { /* não era para mim, ou veio estragado */ }
  }

  const enviar = () => {
    marcado = null; ultimo = agora();
    canal?.send({ type: 'broadcast', event: 'ir', payload: { id, ...estado() } });
  };
  // junta toques seguidos: vai só o destino mais novo
  const avisar = (espera = 0) => { if (canal && !marcado) marcado = setTimeout(enviar, Math.max(espera, ultimo + INTERVALO - agora())); };
  const voltou = quem => { clearTimeout(ausentes.get(quem)); ausentes.delete(quem); };
  const esquecer = quem => { voltou(quem); conhecidos.delete(quem); ultimos.delete(quem); saiu(quem); };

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
        avisar(); if (souXerife()) xerife();
      }
      presentes = new Set(Object.keys(lista));
      for (const quem of [...conhecidos]) if (punido(quem) === 'bloqueado') esquecer(quem);
      for (const quem of conhecidos) if (presentes.has(quem)) voltou(quem); else if (!ausentes.has(quem)) ausentes.set(quem, setTimeout(esquecer, AUSENTE, quem));
    })
      .on('broadcast', { event: 'oi' }, () => { if (c === canal && sentado) avisar(Math.random() * 2500); })
      .on('broadcast', { event: 'ir' }, ({ payload: p }) => {
        // vem de fora: confere antes de usar, e não aceita mais bonecos do que cabem na sala
        if (c !== canal || !sentado || typeof p?.id !== 'string' || p.id === id || !ponto(p.de) || !ponto(p.para) || punido(p.id) === 'bloqueado') return;
        if (!conhecidos.has(p.id) && conhecidos.size >= LOTACAO && ausentes.size) esquecer(ausentes.keys().next().value); // sala cheia: quem já saiu cede o lugar
        if (!conhecidos.has(p.id) && (!presentes.has(p.id) && presentes.size >= LOTACAO || conhecidos.size >= LOTACAO)) return;
        conhecidos.add(p.id); mostrar(p.id, p);
      })
      .on('broadcast', { event: 'filme' }, ({ payload: p }) => { if (c === canal && conhecidos.has(p?.id)) filme(p.f); })
      .on('broadcast', { event: 'voo' }, ({ payload: p }) => { if (c === canal && conhecidos.has(p?.id) && ponto(p.de) && ponto(p.ate)) voou(p.id, p.de, p.ate); })
      .on('broadcast', { event: 'corrida' }, ({ payload: p }) => { if (c === canal && conhecidos.has(p?.id) && p.id !== id && punido(p.id) !== 'bloqueado') correu?.(p.id, p); })
      .on('broadcast', { event: 'fala' }, ({ payload: p }) => {
        if (c !== canal || !conhecidos.has(p?.id) || (punido(p.id) && !(p.n >= GESTO))) return; // silenciado: só os gestos
        if (Number.isInteger(p.n)) falou(p.id, p.n);
        else if (typeof p.t === 'string') { const texto = receber(p.t, MAX_FALA); if (texto) falou(p.id, null, texto); } // texto livre: confere de novo aqui, sem confiar em quem mandou
      })
      .on('broadcast', { event: 'segredo' }, ({ payload: p }) => { if (c === canal && p?.para === id && conhecidos.has(p.id) && !punido(p.id) && typeof p.iv === 'string' && p.iv.length < 30 && typeof p.c === 'string' && p.c.length < 1600) abrirSegredo(p); })
      // o painel silenciou ou soltou alguém: relê já a lista no banco (o aviso sozinho não pune ninguém)
      .on('broadcast', { event: 'castigo' }, () => { if (c === canal) setTimeout(lerCastigos, Math.random() * 1500); })
      // também ao reconectar (celular que apagou a tela): volta a se apresentar
      .subscribe(situacao => { if (situacao === 'SUBSCRIBED' && c === canal) { sentado = false; minhaChave.then(k => { if (c === canal) c.track({ desde, k, a: aparelho }); }); } });
  }

  const relerTodos = () => { canal?.send({ type: 'broadcast', event: 'castigo', payload: {} }); return lerCastigos(); };
  // de xerife, ou tirou o traje: primeiro o banco, depois os outros releem
  async function xerife() { try { const vale = await contarXerife(id); relerTodos(); return vale; } catch (e) { console.warn('Xerife sem conexão:', e); return false; } }
  async function entrar() {
    const minha = ++vez; quero = true;
    try { [banco] = await Promise.all([conectar(), (souXerife() ? contarXerife(id).catch(() => {}) : Promise.resolve()).then(vigiar)]); /* o xerife se apresenta antes: o bloqueio da internet não vale para ele */ } catch (e) { console.warn('Passeio sem as outras pessoas:', e); return; }
    if (minha === vez && meuCastigo()?.tipo !== 'bloqueado') { fechar(); abrir(1, minha); } // saiu enquanto conectava: não abre
  }

  return {
    id, entrar, xerife,
    sair() { quero = false; vez++; fechar(); },
    avisar: () => avisar(),
    passarFilme: f => { canal?.send({ type: 'broadcast', event: 'filme', payload: { id, f } }); },
    correr: p => { canal?.send({ type: 'broadcast', event: 'corrida', payload: { ...p, id } }); },
    voar: (de, ate) => { canal?.send({ type: 'broadcast', event: 'voo', payload: { id, de, ate } }); },
    // só para uma pessoa; devolve se foi (a versão antiga do jogo não tem chave e não recebe)
    async segredo(para, t) {
      if (meuCastigo()) return false;
      const c = canal, chave = await chaveCom(para).catch(() => null); if (!chave || c !== canal || !presentes.has(para)) return false;
      const iv = crypto.getRandomValues(new Uint8Array(12)), cifra = await crypto.subtle.encrypt(selo(iv, id, para), chave, new TextEncoder().encode(t));
      return await c.send({ type: 'broadcast', event: 'segredo', payload: { id, para, iv: em64(iv), c: em64(cifra) } }) === 'ok';
    },
    // devolve 'ok', 'calado', 'repetida', 'recusada' ou 'antiga' (a pessoa está com a página de antes, sem código)
    async denunciar(quem, nome, falas) {
      const alvo = (punido(quem), aparelhos.get(quem)); if (!alvo) return 'antiga';
      const r = await denunciar(alvo, nome, falas); if (r === 'calado') relerTodos(); return r;
    },
    // n: número da frase pronta, ou texto livre (já conferido por quem escreveu)
    dizer: (n, t) => { if (!meuCastigo() || n >= GESTO) canal?.send({ type: 'broadcast', event: 'fala', payload: t ? { id, t } : { id, n } }); },
  };
}
