// O carregamento: quanto já chegou, a velocidade da internet e se a abertura passada foi até o fim. Usado pela tela de abertura (jogo.js), pelas
// melhorias automáticas (melhorias.js) e pelo que baixa em segundo plano (cidade.js).
const ler = (onde, chave) => { try { return JSON.parse(onde.getItem(chave)); } catch { return null; } };
const por = (onde, chave, v) => { try { onde.setItem(chave, JSON.stringify(v)); } catch { /* sem armazenamento: não lembra */ } };
export const lembrar = (chave, v) => { try { return v === undefined ? ler(localStorage, chave) : por(localStorage, chave, v); } catch { return null; } };

// A abertura deixa um bilhete e tira quando termina, ou quando a pessoa sai. Se ele ainda está lá na visita seguinte, a página caiu no meio (em geral, falta de memória)
const BILHETE = 'jogo3d-abrindo';
export const caiu = !!lembrar(BILHETE);
export const abrindo = sim => lembrar(BILHETE, sim ? 1 : 0);

// KB por segundo do que veio mesmo da rede (o que saiu do cache não conta); null: não deu para medir
export function velocidade() {
  const l = performance.getEntriesByType('resource').filter(e => e.transferSize > 2000 && e.responseEnd).sort((a, b) => a.startTime - b.startTime);
  let bytes = 0, tempo = 0, ate = 0; for (const e of l) { bytes += e.transferSize; tempo += Math.max(0, e.responseEnd - Math.max(ate, e.startTime)); ate = Math.max(ate, e.responseEnd); } // só o tempo em que havia algo baixando
  return bytes > 60000 ? bytes / 1024 / (tempo / 1000) : null;
}
export const KB_BONECOS = 920; // gente/*.gz: dois terços de tudo o que o jogo baixa
// 'rapida'; 'lenta': os bonecos novos vêm por último; 'minima': nem são pedidos (demorariam mais de 40 s, ou a pessoa pediu para economizar dados)
export function rede() {
  const c = navigator.connection, v = velocidade();
  if (c?.saveData || /2g/.test(c?.effectiveType || '') || (v && KB_BONECOS / v > 40)) return 'minima';
  return v && KB_BONECOS / v > 6 ? 'lenta' : 'rapida';
}
// O aparelho não dá conta mesmo? Junta 10 s de quadros: média abaixo de 20 por segundo, ou muitas travadas. Só vale com tudo o que
// podia ser desligado já desligado (esgotado), a não ser que esteja abaixo de 10 por segundo
export function engasgo() {
  let soma = 0, n = 0, travadas = 0;
  return (ms, esgotado) => {
    if (!(ms < 3000)) { soma = n = travadas = 0; return false; } // a aba ficou escondida: começa de novo
    soma += ms; n++; if (ms > 200) travadas++;
    if (soma < 10000) return false;
    const media = soma / n, ruim = media > 100 || (esgotado && (media > 50 || travadas >= 8));
    soma = n = travadas = 0; return ruim;
  };
}
// quantos dos arquivos da abertura já chegaram (0 a 1)
export function chegou() {
  const quer = [...document.querySelectorAll('link[rel=modulepreload], link[rel=preload]')].map(l => l.href), tem = new Set(performance.getEntriesByType('resource').filter(e => e.responseEnd).map(e => e.name));
  return quer.length ? quer.filter(u => tem.has(u)).length / quer.length : 1;
}
