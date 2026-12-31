// A pintura do chão em volta da praça, copiada da vista quase em planta de Edson Nagase (abr. 2024; quadros em referencias/, fora do site): faixas de pedestres, vagas
// inclinadas e de motos, setas, linhas de retenção e a travessia elevada da Casa da Cultura. Só desenha, no papel do chão (praca.js e ladeira.js); g: em metros do mundo.
// O quadro da praça: a corre ao longo da fileira da Casa da Cultura, da ponte para a Matriz; b sai da fachada dela para o outro lado da praça (a fachada de lá fica em 64)
const O = [-3.4, -31.9], D = [.9062, .4229];
export const noQuadro = (x, z) => [(x - O[0]) * D[0] + (z - O[1]) * D[1], (z - O[1]) * D[0] - (x - O[0]) * D[1]];
export const doQuadro = (a, b) => [O[0] + a * D[0] - b * D[1], O[1] + a * D[1] + b * D[0]];
const COMECO = 5, MEIO = 31.4;
// a praça da planta saiu comprida demais nesse sentido, e comia metade da rua da Casa da Cultura: do coreto para fora ela encolhe até a medida da foto
export const encolher = (x, z) => { const [a, b] = noQuadro(x, z), q = b - MEIO; return doQuadro(a, MEIO + (q < -COMECO ? -COMECO + (q + COMECO) * .78 : q > COMECO ? COMECO + (q - COMECO) * .95 : q)); };

const BRANCA = 'rgba(240,238,230,.9)', AMARELA = 'rgba(224,178,66,.9)';
export function sinais(g) {
  const risco = (x0, y0, x1, y1, w = .15, cor = BRANCA) => { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const zebra = (x0, y0, x1, y1, comp = 3) => { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(l / .95), folga = (l - n * .95 + .47) / 2; g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.fillStyle = BRANCA; for (let i = 0; i < n; i++) g.fillRect(folga + i * .95, -comp / 2, .48, comp); g.restore(); }; // de uma guia à outra
  const seta = (x, y, giro, dobra = 0) => { // aponta para +x, girada; dobra: 1 ou -1, com um ramo para o lado
    g.save(); g.translate(x, y); g.rotate(giro); g.fillStyle = BRANCA; g.fillRect(-2.2, -.09, 3.1, .18); g.beginPath(); g.moveTo(.8, -.42); g.lineTo(2.1, 0); g.lineTo(.8, .42); g.fill();
    if (dobra) { g.beginPath(); g.moveTo(-.9, 0); g.lineTo(-.1, dobra * .75); g.lineTo(.12, dobra * .6); g.lineTo(-.5, 0); g.fill(); g.beginPath(); g.moveTo(-.35, dobra * .95); g.lineTo(.75, dobra * 1.25); g.lineTo(.3, dobra * .35); g.fill(); } g.restore(); };
  g.save(); g.transform(D[0], D[1], -D[1], D[0], O[0], O[1]); // daqui em diante, em a e b
  // a rua da Casa da Cultura: as vagas encostam na calçada dela
  for (let a = 5.2; a < 61; a += 2.7) if (Math.abs(a + 1.1 - 28.9) > 3.6) risco(a, 2.15, a + 2.1, 5.9);
  g.fillStyle = '#b3aea4'; g.fillRect(26.9, 2, 4, 7.5); g.fillStyle = BRANCA; for (let b = 2.3; b < 9.3; b += 1) for (const [a, s] of [[26.9, 1], [30.9, -1]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(a + s * .75, b + .3); g.lineTo(a, b + .6); g.fill(); } // a travessia elevada
  risco(1.7, 5.9, 1.7, 9.9, .32); seta(8, 7.7, Math.PI, 1); seta(20.5, 7.7, Math.PI); zebra(-1.2, 2.1, -1.2, 10.8);
  // a rua da Prefeitura, que vem da ponte: duas pistas, a linha de retenção e as vagas de motos junto da praça
  zebra(-13.5, 15.4, -5.2, 15.4); zebra(-13.5, 50, -5.2, 50); risco(-13.3, 47.4, -6.9, 47.4, .32); risco(-10, 34, -10, 47.2); seta(-11.8, 42, Math.PI / 2); seta(-8.4, 42, Math.PI / 2, -1);
  for (let b = 19; b < 46; b += 1.15) if (Math.abs(b - 31.4) > 2.4) risco(-6.75, b, -5.25, b, .13);
  // a rua do Santander: as vagas do lado das casas, uma delas amarela, de carga
  risco(-1, 63, 43.6, 63, .13); for (let i = 0, a = -.6; a < 41.6; a += 2.7, i++) risco(a, 59.1, a + 2.1, 62.95, .15, i === 7 || i === 8 ? AMARELA : BRANCA); risco(18.3, 59.1, 21, 59.1, .15, AMARELA);
  zebra(-6.6, 62.6, -2.4, 54.6); zebra(49.8, 62.6, 45.6, 53.6);
  // a boca da R. Cônego Costa Bueno e a rua entre a praça e a Matriz
  zebra(56, 45, 56, 50.8, 2.6); zebra(45.9, 14.6, 50.6, 14.6);
  g.restore();
  // ao lado da Matriz, na subida: as vagas do lado da igreja e a de cadeirante, azul, na ponta de baixo
  g.save(); g.transform(.8666, .499, -.499, .8666, 72.6, 17); for (let k = 3.4; k < 16; k += 2.7) risco(k, 3.35, k + 1.9, .35);
  g.fillStyle = 'rgba(58,112,178,.85)'; g.fillRect(-1.2, 1.1, 3.6, 2.2); g.strokeStyle = BRANCA; g.lineWidth = .14; g.strokeRect(-1.2, 1.1, 3.6, 2.2); g.fillStyle = BRANCA; g.beginPath(); g.arc(.45, 2.95, .17, 0, 7); g.fill(); g.beginPath(); g.moveTo(.45, 2.7); g.lineTo(.5, 2.15); g.lineTo(1, 2.1); g.lineTo(1.2, 1.55); g.moveTo(.48, 2.45); g.lineTo(.9, 2.42); g.stroke(); g.beginPath(); g.arc(.58, 1.85, .45, 2.1, 5.9); g.stroke(); g.restore(); // o cadeirante
}
