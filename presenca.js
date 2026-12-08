// Quantas pessoas estão com o site aberto agora (cada uma vira um bonequinho na praça, na vista 3D).
// Presença do Supabase Realtime: nada é gravado; cada navegador manda só um número sorteado, e várias abas contam uma vez.
// Para ver a praça cheia num teste: ?praca=40
import { URL_BASE, CHAVE } from './banco.js';

let total = 1; // quem está vendo já conta, mesmo se o servidor não responder
const ouvintes = new Set();
export function aoMudarVisitantes(fn) { ouvintes.add(fn); fn(total); return () => ouvintes.delete(fn); }
const mudar = n => { total = Math.max(1, n); for (const fn of ouvintes) fn(total); };

// uma conexão só por aparelho: a contagem e o passeio (sala.js) usam o mesmo cliente
let cliente;
export const conectar = () => (cliente ||= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
  // sem sessão: não mexe no login do /admin
  .then(({ createClient }) => createClient(URL_BASE, CHAVE, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'jogo3d' } })));
// fora do site publicado as salas são outras, para teste não misturar com visitante
export const SUFIXO = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) ? '-teste' : '';

async function entrar() {
  const falso = +new URLSearchParams(location.search).get('praca');
  if (falso) return mudar(falso);
  let eu; try { eu = localStorage.getItem('jogo3d-visitante'); if (!eu) localStorage.setItem('jogo3d-visitante', eu = crypto.randomUUID()); } catch { eu = String(Math.random()); }
  const banco = await conectar();
  const canal = banco.channel('jogo3d-praca' + SUFIXO, { config: { presence: { key: eu } } });
  canal.on('presence', { event: 'sync' }, () => mudar(Object.keys(canal.presenceState()).length))
    .subscribe(situacao => { if (situacao === 'SUBSCRIBED') canal.track({}); });
}
entrar().catch(e => console.warn('Sem contagem de visitantes:', e));
