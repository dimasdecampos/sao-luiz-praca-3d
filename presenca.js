// A conexão com o Supabase Realtime (nada é gravado), usada pela sala do passeio (sala.js).
import { URL_BASE, CHAVE } from './banco.js';

// uma conexão só por aparelho
let cliente;
export const conectar = () => (cliente ||= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
  // sem sessão: não mexe no login do /admin
  .then(({ createClient }) => createClient(URL_BASE, CHAVE, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'jogo3d' } })));
// fora do site publicado as salas são outras, para teste não misturar com visitante
export const SUFIXO = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) ? '-teste' : '';
