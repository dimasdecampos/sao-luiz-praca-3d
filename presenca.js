// A conexão com o Supabase Realtime (nada é gravado), usada pela sala do passeio (sala.js).
import { URL_BASE, CHAVE } from './banco.js';

// uma conexão só por aparelho
let cliente;
export const conectar = () => (cliente ||= import('./lib/supabase-js-2.121.0.js') // guardado aqui, e não num servidor de fora: em 28/12/2026 o jsDelivr passou a recusar parte dos pedidos
 
  // sem sessão: não mexe no login do /admin
  .then(({ createClient }) => createClient(URL_BASE, CHAVE, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'jogo3d' } })));
// fora do site publicado as salas são outras, para teste não misturar com visitante
export const SUFIXO = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) ? '-teste' : '';
