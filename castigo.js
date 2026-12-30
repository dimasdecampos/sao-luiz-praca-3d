// Quem desrespeita as regras: o administrador silencia (fica na praça, mas não fala) ou bloqueia (sai da praça e ninguém o vê), em
// slparaitinga.com/admin › Conversa da praça. Cada navegador tem um código sorteado, sem nada da pessoa; o banco devolve só os códigos punidos.
// Duas pessoas denunciaram alguém: o banco silencia por 24 horas, até o administrador decidir. Quem está silenciado só escreve para ele.
// A regra vale nos dois lados: no aparelho punido e em todos os que recebem (sala.js), que não confiam em quem mandou.
import { URL_BASE, CHAVE } from './banco.js';

const ONDE = 'jogo3d-aparelho', RELER = 20e3, VALE = /^[0-9a-f]{32}$/;
export const aparelho = (() => {
  const novo = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { const a = localStorage.getItem(ONDE); if (VALE.test(a || '')) return a; localStorage.setItem(ONDE, novo); } catch { /* navegação privada: vale só nesta visita */ }
  return novo;
})();

let punidos = new Map(), xerifes = new Set(), daRede = null, texto = '', lendo = null, comecou = false; const ouvintes = [];
export const castigoDe = a => punidos.get(a) || null; // { tipo: 'silenciado' | 'bloqueado', ate: ms ou null }
export const ehXerife = id => xerifes.has(id); // id: o do boneco na sala
// o meu: o deste navegador ou, por até 24 horas, o da internet que estou usando (alguém foi bloqueado nela)
export const meuCastigo = () => { const c = castigoDe(aparelho); return daRede && c?.tipo !== 'bloqueado' ? { tipo: 'bloqueado', rede: true, ate: daRede } : c; };
export const aoMudar = f => { ouvintes.push(f); };

export async function pedir(funcao, dados) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${funcao}`, { method: 'POST', headers: { apikey: CHAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(dados), signal: AbortSignal.timeout?.(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json();
}
// 'ok', 'calado' (foi a segunda pessoa a denunciar), 'repetida' ou 'recusada'
export const denunciar = (alvo, nome, falas) => pedir('praca_denunciar', { p_alvo: alvo, p_autor: aparelho, p_nome: nome, p_falas: falas });
export const escreverAoAdmin = (nome, texto) => pedir('praca_recado', { p_aparelho: aparelho, p_nome: nome, p_texto: texto });

export function lerCastigos() {
  return lendo ||= (async () => {
    try {
      const dados = await pedir('praca_regras', { p_aparelho: aparelho }), lista = dados.castigos, t = JSON.stringify(dados); if (t === texto) return; texto = t;
      punidos = new Map(lista.filter(c => VALE.test(c.a)).map(c => [c.a, { tipo: c.t === 'bloqueado' ? 'bloqueado' : 'silenciado', denuncias: c.o === 'denuncias', ate: Number.isFinite(c.ate) ? c.ate : null }]));
      xerifes = new Set(dados.xerifes); daRede = Number.isFinite(dados.rede) ? dados.rede : null; for (const f of ouvintes) f();
    } catch (e) { console.warn('Sem a lista de silenciados:', e); } // fica com o que já tinha
    finally { lendo = null; }
  })();
}
// a sala chama ao entrar: espera a primeira leitura, mas não muito, e daí em diante relê de tempos em tempos
export function vigiar() {
  if (comecou) return Promise.resolve(); comecou = true;
  setInterval(() => { if (!document.hidden) lerCastigos(); }, RELER);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lerCastigos(); });
  return Promise.race([lerCastigos(), new Promise(ok => { setTimeout(ok, 2500); })]);
}

export function avisoDoCastigo(c = meuCastigo()) {
  if (!c) return '';
  const ate = c.ate ? ` até ${new Date(c.ate).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(', ', ' às ')}` : '';
  if (c.rede) return `Alguém foi bloqueado nesta internet por desrespeitar as regras, e ela fica fora da conversa${ate}. Dá para passear, mas sem ver as outras pessoas. Se não foi você, tente por outra internet.`;
  if (c.denuncias) return `Duas pessoas denunciaram você, e você está sem falar${ate}. Se foi engano, escreva para o administrador em Falar.`;
  return c.tipo === 'bloqueado' ? `Você foi bloqueado${ate} por desrespeitar as regras da praça. Dá para passear, mas sem ver as outras pessoas.` : `Você foi silenciado${ate} por desrespeitar as regras da praça. Dá para passear, fazer gestos e escrever para o administrador em Falar.`;
}
