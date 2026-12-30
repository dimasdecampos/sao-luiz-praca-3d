// Os desenhos em pixel art da praça em 2D (mapa.js): a pessoa, com as cores do perfil, e o cachorro. Tudo feito em código, ponto a ponto, e guardado.
import { PELES, CABELOS, trajeDeXerife } from './perfil.js';

const tom = (cor, f) => { const n = parseInt(cor.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) + [6, 0, 16][i] * -f : v + (255 - v) * f)))); return `rgb(${c})`; }; // f < 0: sombra, puxando para o roxo
const prontos = new Map(), CONTORNO = [44, 24, 44, 255];
function guardar(chave, L, A, pintar) {
  if (prontos.has(chave)) return prontos.get(chave);
  if (prontos.size > 900) prontos.clear();
  const c = document.createElement('canvas'); c.width = L; c.height = A; const g = c.getContext('2d', { willReadFrequently: true });
  pintar((cor, x, y, w = 1, h = 1) => { g.fillStyle = cor; g.fillRect(x + 1, y + 1, w, h); });
  const d = g.getImageData(0, 0, L, A), a = d.data.slice(); // o contorno escuro, em volta de tudo
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) { const i = (y * L + x) * 4; if (!a[i + 3] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => x + u >= 0 && x + u < L && y + v >= 0 && y + v < A && a[((y + v) * L + x + u) * 4 + 3])) d.data.set(CONTORNO, i); }
  g.putImageData(d, 0, 0); prontos.set(chave, c); return c;
}

export const LARGO = 16, ALTO = 23;
// lado: 0 de frente, 1 de costas, 2 de lado (virado para a direita); passo: 0 a 3; bracos: 0, 1 (um levantado) ou 2 (os dois)
export function pessoa(p, lado, passo, sentado, bracos, pisca) {
  if (p.xerife) p = trajeDeXerife(p);
  return guardar(['p', p.pele, p.cabelo, p.estilo, p.camisa, p.calca, p.chapeu, p.roupa, p.baixo, p.estampa, p.barba, p.acessorio, p.calcado, p.tema, p.estampaBaixo, p.sexo, p.crianca, p.xerife, lado, passo, sentado, bracos, pisca].join(), LARGO, ALTO, r => {
    const pele = PELES[p.pele], cab = CABELOS[p.cabelo], vestido = p.roupa > 3, saia = vestido || p.baixo > 1, longa = p.baixo === 3 || p.roupa === 5, calca = vestido ? p.camisa : p.calca, sapato = ['#f4f1ea', '#5a3420', '#c98a4a', '#2a2026', pele][p.calcado] || '#2a2026';
    const saci = p.tema === 4, tecido = (qual, base, x, y0, w, h) => { // xadrez, listrado ou chita por cima da cor lisa
      if (!qual || h < 1) return; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (qual === 1 && (i % 3 === 1 || j % 3 === 1)) r(i % 3 === 1 && j % 3 === 1 ? tom(base, .45) : tom(base, -.38), x + i, y0 + j);
        if (qual === 2 && j % 2) r(base === '#ffffff' ? '#5a6fb0' : '#ffffff', x + i, y0 + j);
        if (qual === 3 && (i + j * 2) % 4 === 0) r(j % 2 ? '#ffd23c' : '#ff7fa6', x + i, y0 + j);
      }
    };
    const y = 3 + (sentado ? 2 : passo % 2 ? 0 : 1) - (sentado ? 0 : 1); // a cabeça sobe e desce ao andar
    // pernas
    const perna = p.baixo === 1 || saia ? pele : calca;
    if (sentado) { r(calca, 4, 17, 6, 2); tecido(vestido ? p.estampa : p.estampaBaixo, calca, 4, 17, 6, 2); r(perna, 4, 18, 2, 1); r(perna, 8, 18, 2, 1); r(sapato, 4, 19, 2, 1); r(sapato, 8, 19, 2, 1); }
    else if (lado === 2) { const a = passo === 1 ? 2 : passo === 3 ? -2 : 0; if (!saci) { r(tom(perna, -.3), 6 - a, 16, 2, 3); r(tom(sapato, -.3), 6 - a, 19, 3, 1); } r(perna, 6 + a, 16, 2, 3); r(sapato, 6 + a, 19, 3, 1); if (!saia && p.baixo === 0) tecido(p.estampaBaixo, calca, 6 + a, 16, 2, 3); if (p.calcado === 1) r(sapato, 6 + a, 18, 2, 1); if (p.tema === 5) r('#ffc21a', 6 + a, 17, 2, 1); }
    else { const e = passo === 1 ? 1 : 0, d = passo === 3 ? 1 : 0; r(perna, 4, 16, 2, 3 - e); r(sapato, 4, 19 - e, 2, 1); if (!saia && p.baixo === 0) tecido(p.estampaBaixo, calca, 4, 16, 2, 3 - e); if (p.calcado === 1) r(sapato, 4, 18 - e, 2, 1); if (!saci) { r(tom(perna, -.15), 8, 16, 2, 3 - d); r(sapato, 8, 19 - d, 2, 1); if (!saia && p.baixo === 0) tecido(p.estampaBaixo, calca, 8, 16, 2, 3 - d); if (p.calcado === 1) r(sapato, 8, 18 - d, 2, 1); } if (p.tema === 5) { r('#ffc21a', 4, 17 - e, 2, 1); r('#ffc21a', 8, 17 - d, 2, 1); } }
    if (!sentado) { if (saia) { r(calca, 4, 14, 6, 2); r(calca, 3, 16, 8, longa ? 3 : 1); r(tom(calca, -.25), 8, 15, 2, longa ? 4 : 2); tecido(vestido ? p.estampa : p.estampaBaixo, calca, 4, 14, 6, 2); tecido(vestido ? p.estampa : p.estampaBaixo, calca, 3, 16, 8, longa ? 3 : 1); } else { r(calca, 4, 15, 6, p.baixo === 1 ? 2 : 1); } }
    // tronco
    const t = y + 8, camisa = p.camisa, escuro = tom(camisa, -.28);
    r(camisa, 4, t, 6, 16 - t); r(escuro, 8, t, 2, 16 - t); r(tom(camisa, .25), 4, t, 3, 1);
    tecido(p.estampa, camisa, 4, t + 1, 6, 15 - t); if (vestido) r(p.calca, 4, t + 5, 6, 1); // no vestido, a cor de baixo é a da faixa
    if (p.tema === 5) for (let i = 0; i < 6; i++) { r('#e5243b', 4 + i, t + 1 + i); r('#1d4fb8', 9 - i, t + 1 + i); }
    if (p.tema === 3) { const V = '#c1121f', E = '#8f0d18'; if (lado === 1) { r(V, 3, t, 8, 8); r(E, 8, t, 3, 8); r('#ffc21a', 6, t + 3, 2, 2); } else if (lado === 2) { r(V, 2, t, 3, 8); r(E, 2, t + 6, 3, 2); } else { r(E, 2, t + 1, 1, 7); r(E, 11, t + 1, 1, 7); for (let i = 0; i < 5; i++) r(V, 4 + i, t + 1 + i, 2, 1); } }
    const braco = (x, sobe, v) => { const m = p.roupa === 1 || p.roupa === 4 ? 1 : 3; if (sobe) { r(pele, x, t - 4, 1, 4); r(x < 7 ? camisa : escuro, x, t - (m > 1 ? 2 : 0), 1, m > 1 ? 3 : 1); } else { r(pele, x, t + v, 1, 4); r(x < 7 ? camisa : escuro, x, t + v, 1, m); } }, v = passo === 1 ? 1 : passo === 3 ? -1 : 0;
    if (lado === 2 && !bracos) { r(escuro, 6 + v * 2, t + 1, 2, 3); r(pele, 6 + v * 2, t + 4, 2, 1); } else { braco(3, bracos === 2, v); braco(10, bracos > 0, -v); }
    if (p.acessorio === 3) { if (lado === 1) { r('#7a4a2e', 4, t, 6, 5); r('#9c6238', 5, t + 1, 4, 2); } else if (lado === 2) r('#7a4a2e', 2, t, 3, 5); else { r('#7a4a2e', 4, t, 1, 4); r('#7a4a2e', 9, t, 1, 4); } }
    // cabeça
    r(pele, 3, y + 1, 8, 7); r(pele, 2, y + 3, 10, 3); r(tom(pele, -.2), 4, y + 7, 6, 1); r(tom(pele, -.16), 10, y + 2, 1, 5);
    const olho = '#2a1a2c';
    if (lado === 0) { if (pisca) { r(olho, 4, y + 5, 2, 1); r(olho, 8, y + 5, 2, 1); } else { r(olho, 5, y + 4, 1, 2); r(olho, 8, y + 4, 1, 2); r('#fff', 4, y + 4, 1, 1); r('#fff', 9, y + 4, 1, 1); } r('rgba(230,80,80,.4)', 3, y + 6, 1, 1); r('rgba(230,80,80,.4)', 10, y + 6, 1, 1); r(tom(pele, -.45), 6, y + 7, 2, 1); }
    if (lado === 2) { r(olho, 9, y + 4, 1, pisca ? 1 : 2); r(pele, 12, y + 5, 1, 1); r(tom(pele, -.45), 9, y + 7, 2, 1); }
    if (p.barba && lado !== 1) { const b = tom(cab, -.1); if (p.barba !== 2) r(b, 4, y + 7, 6, 1); if (p.barba === 1) { r(b, 3, y + 6, 1, 2); r(b, 10, y + 6, 1, 2); } if (p.barba !== 3) r(b, 5, y + 6, 4, 1); }
    // cabelo
    const claro = tom(cab, .28), escuroC = tom(cab, -.3), e = p.estilo;
    if (e !== 2) {
      if (e === 3) { r(tom(cab, .1), 3, y, 8, 2); if (lado === 1) r(tom(cab, .1), 3, y, 8, 5); }
      else {
        r(cab, 3, y - 1, 8, 3); r(cab, 2, y, 10, 3); r(claro, 4, y - 1, 3, 1); r(claro, 3, y, 2, 1);
        if (lado === 0) { r(cab, 2, y + 3, 1, 2); r(cab, 11, y + 3, 1, 2); r(cab, 6, y + 2, 4, 1); }
        if (lado === 1) { r(cab, 2, y + 1, 10, 6); r(escuroC, 3, y + 6, 8, 1); r(claro, 4, y + 1, 4, 1); }
        if (lado === 2) { r(cab, 2, y + 1, 5, 5); r(escuroC, 2, y + 5, 4, 1); }
        if (e === 5 || e === 6) { r(cab, 1, y - 1, 12, 4); r(cab, 2, y - 2, 10, 2); r(claro, 4, y - 2, 4, 1); r(cab, 1, y + 2, 2, 3); if (lado !== 2) r(cab, 11, y + 2, 2, 3); }
        if (e === 1 || e === 4 || e === 9) { const c = e === 4 ? 5 : 8; r(cab, 1, y + 2, 2, c); if (lado !== 2) r(escuroC, 11, y + 2, 2, c); if (lado === 1) r(cab, 2, y + 2, 10, c); }
        if (e === 7) { r(cab, 5, y - 3, 4, 2); r(claro, 5, y - 3, 2, 1); }
        if (e === 8) { if (lado === 2) r(cab, 0, y + 2, 2, 6); else if (lado === 1) r(escuroC, 6, y + 3, 2, 7); else r(cab, 12, y + 1, 1, 4); }
      }
    }
    if ((p.acessorio === 1 || p.acessorio === 2) && lado !== 1) { const c = p.acessorio === 2 ? '#1a1420' : 'rgba(40,30,60,.75)'; if (lado === 0) { r(c, 4, y + 4, 2, 2); r(c, 8, y + 4, 2, 2); r(c, 6, y + 4, 2, 1); } else r(c, 8, y + 4, 3, 2); }
    if (p.acessorio === 4) { if (lado === 0) { r('#ffc21a', 2, y + 6); r('#ffc21a', 11, y + 6); } else if (lado === 2) r('#ffc21a', 6, y + 6); }
    if (p.sexo === 1 && p.tema !== 2) { const c = tom(pele, -.6); if (lado === 0) { r(c, 3, y + 4); r(c, 10, y + 4); } else if (lado === 2) r(c, 8, y + 4); } // cílios: de longe se vê se é homem ou mulher
    if (p.sexo === 1 && !p.crianca && lado !== 1) r('#c9344a', lado === 2 ? 9 : 6, y + 7, 2, 1);
    if (p.tema === 1) { r('#e5243b', 4, t, 6, 1); if (lado === 0) r('#a3172a', 6, t + 1, 2, 1); }
    if (p.tema === 2 && lado !== 1) { if (lado === 0) { r('#ffc21a', 3, y + 3, 8, 3); r('#ff5d8f', 3, y + 3, 2, 1); r('#22a45d', 9, y + 3, 2, 1); r('#2a1a2c', 5, y + 4, 1, pisca ? 1 : 2); r('#2a1a2c', 8, y + 4, 1, pisca ? 1 : 2); } else { r('#ffc21a', 7, y + 3, 4, 3); r('#2a1a2c', 9, y + 4, 1, pisca ? 1 : 2); } }
    if (p.tema === 2 && lado !== 1) for (let i = 0; i < 6; i++) r(['#ffc21a', '#22a45d', '#ff5d8f'][i % 3], 4 + i, t + (i > 0 && i < 5 ? 1 : 0));
    if (saci && !p.crianca && lado !== 1) { const x = lado === 2 ? 11 : 9; r('#7a4a2a', x, y + 7, 3, 1); r('#5a3420', x + 2, y + 6, 2, 2); }
    if (p.xerife) { // colete de couro, estrela no peito, cinto e coldre
      const V = '#7a4a2a', E = '#573219', O = '#ffd23c', c = Math.min(15, t + 6);
      if (lado === 0) { r(V, 4, t + 1, 2, c - t - 1); r(V, 8, t + 1, 2, c - t - 1); r(O, 8, t + 2, 2, 2); r('#fff3b0', 8, t + 2); } else r(V, 4, t + 1, lado === 1 ? 6 : 5, c - t - 1);
      r('#2c1a10', 4, c, 6, 1); if (lado === 0) r(O, 6, c, 2, 1); if (!sentado && lado !== 1) { r(E, lado === 2 ? 6 : 3, c, 1, 3); r('#d9d2c4', lado === 2 ? 6 : 3, c - 1); }
    }
    // chapéu
    const h = p.chapeu; if (h) {
      const cor = ['', '#e6bf62', '#d8342c', '#7a4a2a', '#352a48', '#d8342c', '#ffd23c'][h], s = tom(cor, -.25), l = tom(cor, .3);
      r(cor, 3, y - 2, 8, 3); r(l, 4, y - 2, 3, 1); r(s, 9, y - 1, 2, 2);
      if (h === 1 || h === 3) { r(cor, 0, y + 1, 14, 1); r(s, 0, y + 2, 14, 1); r(h === 1 ? '#c22f2a' : '#3a2416', 3, y, 8, 1); }
      if (h === 2) r(s, lado === 2 ? 9 : 3, y + 1, lado === 2 ? 5 : 8, lado === 1 ? 0 : 1);
      if (h === 4) { r(cor, 4, y - 3, 6, 2); r('#ffd23c', 3, y, 8, 1); r(cor, 1, y + 1, 12, 1); }
      if (h === 5) { r(cor, 2, y, 10, 2); r(s, 2, y + 1, 10, 1); r(cor, 10, y - 2, 3, 1); }
      if (p.xerife && lado !== 1) r('#ffd23c', lado === 2 ? 8 : 6, y - 1, 2, 1); // a estrela do chapéu
      if (h === 6) { r('#e0263d', 3, y, 2, 1); r('#1d4fb8', 6, y, 2, 1); r('#22a45d', 9, y, 2, 1); }
    }
  });
}

// o vira-lata caramelo, virado para a direita: 18 × 15 pontos
export const cachorro = (passo, sentado) => guardar(`c${passo % 4}${sentado}`, 20, 17, r => {
  const c = '#d9924a', e = '#a9652f', l = '#f3cd94', n = '#2a1a2c', a = passo % 2;
  if (sentado) { // de cócoras: o dorso desce em diagonal até o chão
    r(c, 7, 7, 4, 3); r(c, 5, 9, 6, 3); r(c, 3, 11, 7, 3); r(e, 3, 13, 5, 1); r(l, 9, 8, 2, 4); r(c, 9, 12, 2, 2); r(l, 9, 14, 3, 1); r(e, 4, 14, 4, 1); r(c, 1, a ? 10 : 11, 2, 1); r(c, 0, a ? 8 : 10, 1, 2);
  } else {
    r(c, 3, 7, 9, 3); r(e, 3, 9, 7, 1); r(l, 9, 9, 3, 1); r(c, 1, a ? 5 : 6, 2, 2); r(c, 0, a ? 3 : 4, 1, 2);
    const k = [0, 1, 0, -1][passo % 4]; r(e, 4 - k, 10, 1, 3); r(c, 6 + k, 10, 1, 4); r(e, 9 + k, 10, 1, 3); r(c, 11 - k, 10, 1, 4);
  }
  const y = sentado ? 1 : 2, x = sentado ? 8 : 10; // a cabeça, com a orelha caída e o focinho claro
  r(c, x, y + 1, 5, 5); r(c, x + 1, y, 3, 1); r(e, x - 1, y + 1, 2, 4); r(l, x + 4, y + 3, 3, 2); r(n, x + 6, y + 3, 1, 1); r(n, x + 3, y + 2, 1, 1); r('#d8342c', x, y + 6, 4, 1);
});
