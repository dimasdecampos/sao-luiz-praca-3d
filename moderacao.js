// Moderação do texto livre (apelidos e conversa): barra palavrões, xingamentos, ofensas a grupos, links e telefones.
// Roda no aparelho de quem escreve E no de quem recebe (quem recebe não confia em quem mandou).
// Nenhum filtro é perfeito: por isso cada um também pode silenciar quem incomoda (lista de pessoas).

export const MAX_FALA = 80; // letras de uma mensagem

// letras trocadas por número ou símbolo ("p0rr@", "m3rda")
const TROCAS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '€': 'e', '¢': 'c' };
// letras repetidas valem uma só ("puuuta", "porraaa"): a lista passa pela mesma regra
const encurtar = s => s.replace(/(.)\1+/g, '$1');

// palavras inteiras (já sem acento, em minúsculas)
const PALAVRAS = new Set(`
puta puto putas putos putinha putaria putona puteiro punheta punheteiro
caralho caralhos karalho carai caraio crl krl
porra porras poha
merda merdas merdinha bosta bostinha bostao cagao cagado cagar cagada
cu cus cuzao cuzinho cuzona
buceta bucetao bucetas xoxota xereca xana perereca ppk piroca pirocao
foda foder fodido fodida fodidos fodase fodasse fodeu fodendo fodeo fdp fdps vsf vtnc vtnc tnc pqp
arrombado arrombada arrombados desgracado desgracada
vagabundo vagabunda vagabundos vadia vadio piranha prostituta rapariga safada safado
cretino cretina idiota idiotas imbecil imbecis otario otaria babaca babacas retardado retardada mongoloide
corno corna cornudo
viado viada viadinho veado bicha bichona sapatao sapatona traveco boiola baitola
crioulo crioula neguinho
nazista estupro estuprar estuprador estuprada
fuck fucking fucker motherfucker shit bullshit bitch asshole dick cock pussy cunt whore slut bastard
nigger nigga niggers faggot fag retard
`.split(/\s+/).filter(Boolean));

// começos de palavra que bastam para barrar (só os longos e sem outro sentido, para não pegar palavra inocente)
const RADICAIS = ['caralh', 'buceta', 'xoxota', 'putari', 'puteir', 'filhodaput', 'arromb', 'estupr', 'vagabund', 'punhet', 'merdinh', 'bostinh', 'fodid', 'viadin', 'desgracad'];

const SEM_ACENTO = /[̀-ͯ]/g;
const LIMPEZA = new Set([...PALAVRAS].map(p => encurtar(p.replace(/-/g, ''))));

// separa em palavras: sem acento, minúsculas; letras soltas ("p u t a") se juntam. Os números e símbolos de `trocar` viram
// letras ("m3rda"); os outros só separam as palavras ("merda!!", "porra1")
function palavras(texto, trocar) {
  const t = texto.normalize('NFD').replace(SEM_ACENTO, '').toLowerCase().replace(/[0134578@$!€¢]/g, c => (trocar.includes(c) ? TROCAS[c] : ' '));
  const soltas = t.split(/[^a-z]+/).filter(Boolean), juntas = [];
  let fila = '';
  for (const w of soltas) {
    if (w.length === 1) { fila += w; continue; }
    if (fila) { juntas.push(fila); fila = ''; }
    juntas.push(w);
  }
  if (fila) juntas.push(fila);
  // além de cada palavra, o texto todo colado ("f o d a - s e") só para palavras longas
  return [...juntas, ...soltas.length > 1 ? [soltas.join('')] : []];
}

const barra = w => {
  const c = encurtar(w);
  if (LIMPEZA.has(c) || LIMPEZA.has(c.replace(/s$/, ''))) return true;
  return RADICAIS.some(r => c.startsWith(encurtar(r)));
};

// frases com mais de uma palavra só ofendem juntas
const FRASES = [/filho\s*d[aeo]s?\s*put/, /vai\s*(se\s*)?(tomar|toma)\s*n[oa]\s*c/, /vai\s*(se\s*)?foder/, /vai\s*(se\s*)?f[o0]d/, /(seu|sua)\s*(lixo|nojento|nojenta)/, /preto\s*(fedido|sujo|imundo)/, /vou\s*te\s*(matar|bater|pegar)/];

export function ofensivo(texto) {
  if (typeof texto !== 'string') return true;
  for (const trocar of ['0134578@$!€¢', '0134578@$€¢', '']) { // o ! pode ser letra ou só o fim da frase
    const palavrasDoTexto = palavras(texto, trocar);
    if (palavrasDoTexto.some(barra)) return true;
    // o texto todo colado só vale para as palavras longas (senão "computador" tem "puta" dentro)
    const colado = palavrasDoTexto[palavrasDoTexto.length - 1];
    if (colado && RADICAIS.some(r => encurtar(colado).includes(encurtar(r)))) return true;
  }
  const plano = texto.normalize('NFD').replace(SEM_ACENTO, '').toLowerCase();
  return FRASES.some(f => f.test(plano));
}

// link, e-mail ou telefone: ninguém passa contato nem leva ninguém para fora do jogo
export const contato = t => /https?:|www\.|\.(com|net|org|br|io|gg|me|ly|app)\b|@[a-z0-9_.]{3,}|(\d[\s.()-]*){8,}|wa\.me|t\.me/i.test(t);

const INVISIVEIS = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g;

// arruma o texto: sem caracteres invisíveis nem espaços demais, no máximo `max` letras
export const arrumar = (texto, max) => (typeof texto === 'string' ? texto.replace(INVISIVEIS, '').replace(/\s+/g, ' ').trim().slice(0, max) : '');

// confere o que a pessoa escreveu: devolve { texto } se pode, ou { erro } com o motivo (para mostrar a ela)
export function conferir(texto, max) {
  const t = arrumar(texto, max);
  if (!t) return { erro: '' };
  if (ofensivo(t)) return { erro: 'Opa! Essa palavra não pode por aqui. Vamos manter a praça gostosa para todo mundo 🙂' };
  if (contato(t)) return { erro: 'Links, e-mails e telefones não podem ser enviados.' };
  return { texto: t };
}

// o que chegou da rede: texto limpo, ou '' (descartado) se for ofensivo ou tiver contato
export const receber = (texto, max) => { const { texto: t } = conferir(texto, max); return t || ''; };
