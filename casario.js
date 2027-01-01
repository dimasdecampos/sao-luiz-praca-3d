// Casarões em volta da Praça Dr. Oswaldo Cruz. Cada fachada é desenhada aqui (canvas) a partir do que se vê na rua
// (2025 e 2026); onde hoje há tapume, a partir das panorâmicas de foto.slparaitinga.com. Larguras aproximadas.
import * as THREE from 'three';
import { acender } from './noite.js';
import { anotar, fachadaEmRelevo, FUNDO } from './relevo.js';
import { aguas, corDaCapa, materialDeTelha } from './telhados.js';
import { dentroDaLoja } from './lojas.js';
import { desgastar, marcarVao, tira, sorteio, semente } from './tempo.js';

const ALTURA = 1.2; // um pouco mais altos, para acompanhar a igreja ampliada
const VERGA = .13; // quanto a verga dos vãos retos sai da parede, em metros (os letreiros ficam na frente dela)
let PX = 64; // pontos da textura por metro (as casas de rua afora usam menos: lado.px)

// terreo: um sinal por vão — J janela, P porta de folhas, O porta aberta, R porta de enrolar, G porta com gradil, A porta em arco.
// V janela de madeira (folhas; ripas: a cor das frestas), U a mesma em arco, j janelinha quadrada, ponto: parede sem vão. abertas: as folhas da porta em arco, abertas contra a parede; filete: a cor das almofadas
// segue: o barrado acompanha a rua inclinada; beiral: cor da tábua do beiral; cano: a descida da calha, na ponta esquerda (canoDir: na direita)
// telhado (visto do alto em dois vídeos: referencias/, fora do site): telha = tipo (telhados.js); esq/dir: naquela ponta desce em água, senão é oitão; fundos: vira a
// cumeeira para os fundos (esq = a ponta da frente); corpo: metros da frente aos fundos; junto: emendado no vizinho de mesma letra, na mesma altura;
// empena: cor das paredes dos lados; borda: cor do arremate do oitão; puxados: corpos atrás { x, L, z (metros da frente), D, H, telha, fundos, esq, dir }
// listras: a cor das ripas das portas; tijolinhos: a cor das juntas do barrado; metade: a cor da parede da metade direita; painel: um quadro claro em volta de cada vão; losango: o enfeite no alto da parede;
// cobogo: o rendilhado em cima da porta; enxaimel: as ripas do oitão da frente; toldos: [primeiro vão, último, cor, texto, cor do texto, da faixa]; frontao: { h, cor, topo: 'telhas' | 'arco' | 'pilares', capa }, a platibanda;
// aoLado: o que muda na lateral direita (cores, sacada)
// loja: o ramo, para o que se vê pela porta aberta (lojas.js): doces, farmacia, roupa, bar, bazar, restaurante; sem isso, uma casa
// gasto: quanto a pintura envelheceu (1: o normal). arco: vergas curvas; tri: frontões triangulares; sacada: cor do gradil; faixas: cores da cimalha
// Em ladeira (lado.rua): a parede desce até a calçada, com o barrado reto em cima e torto embaixo, e cada porta começa na altura da rua ali. H: altura da parede, em metros;
// emCima: as janelas de cima quando não seguem os vãos de baixo; larguraVao: a da porta larga de loja
// laje: a cor da laje de quem é plano; telha.capa: a cor da cumeeira, quando é caiada; barra: altura do barrado; vaoAlto: do alto da porta ao piso; plano: sem telhado à vista, só a platibanda (muro, garagem); sacadaEm: só naqueles vãos
export const casa = (larg, andares, parede, moldura, barrado, terreo, mais = {}) => ({ larg, andares, parede, moldura, barrado, terreo, ...mais });

// Cada lado: duas pontas (x, z) de uma linha em frente às casas, o recuo até as fachadas e as casas da esquerda para a
// direita, de quem as olha de frente. de/ate: trecho ocupado, em metros a partir da primeira ponta. Sem parede = rua.
const LADOS = [
  { a: [-3.4, -31.9], b: [35.6, -13.7], recuo: 0, de: -5.5, ate: 75.5, casas: [
    casa(10, 2, '#f7f4ec', '#8e2a28', '#8e2a28', 'GOO', { cima: 'JJJ', faixas: ['#d9a53c', '#4f7a45', '#8e2a28'], letreiro: { texto: '', fundo: '#e9d9b0', oval: true }, corpo: 20, telha: { tipo: 'clara', fundos: true, esq: true, dir: true } }),
    casa(7, 1, '#ecebdd', '#63b57c', '#7d3a42', 'OJO', { loja: 'doces', letreiro: { texto: 'Delicious Cake', fundo: '#ecebdd', cor: '#5a2d4a' }, telha: { tipo: 'velha' } }),
    casa(6, 1, '#e8ac78', '#f1e6d6', '#a9664a', 'JP', { portas: '#e2dfd8', letreiro: { texto: 'FOTO SÃO LUÍS', fundo: '#33291c', cor: '#f2c63c' }, corpo: 12, telha: { tipo: 'laranja' } }),
    casa(8, 1, '#cfe4c1', '#ecd9d2', '#5f8a68', 'JJP', { corpo: 13, telha: { tipo: 'laranja' } }),
    casa(8, 1, '#f3d481', '#24498f', '#a63f36', 'OO', { loja: 'bazar', lampioes: true, letreiro: { texto: 'BAZAR SALLES', fundo: '#5a2b1c', cor: '#f6e7c4' }, corpo: 13, telha: { tipo: 'laranja', borda: '#3d62b5' }, puxados: [{ x: 0, L: 6.4, z: 13, D: 6, H: 5.6, telha: 'laranja' }] }),
    { larg: 3 }, // a travessa
    { larg: 3, muro: true }, // muro branco do jardim, com portão preto (Street View jul. 2025)
    // Casa da Cultura, reconstruída e inaugurada em 18/12/2026 (foto da inauguração, Brasilturis): branca nova, esquadrias marrons, telhado de barro novo
    casa(15, 1, '#f8f6f0', '#7b4a36', '#efede7', 'JJJAJJPP', { gasto: .3, portas: '#74452f', lampioes: true, corpo: 11, telha: { tipo: 'laranja' } }),
    casa(6.5, 1, '#e0a33e', '#7a3b22', '#8a5a2a', 'OOO', { corpo: 11, telha: { tipo: 'laranja' }, puxados: [{ x: 0, L: 4.6, z: 11, D: 14, H: 4.2, telha: 'laranja', fundos: true }] }), // lojinha laranja (Street View jul. 2025)
    // Farma Conde (Street View jul. 2025): quatro portas azuis com gradil em cima; embaixo três abertas e uma fechada
    casa(9, 2, '#fbfbf7', '#2d4f9c', '#2d4f9c', 'OOOP', { sacada: '#33405c', portasEmCima: true, loja: 'farmacia', letreiro: { texto: 'FARMA CONDE', fundo: '#27306f', cor: '#ffffff' }, corpo: 13, telha: { tipo: 'clara', borda: '#2d4f9c' }, puxados: [{ x: .4, L: 6.4, z: 13, D: 8, H: 4.6, telha: 'clara', fundos: true }] }),
    { larg: 4.3, tapume: '#45423e' }, // lote vazio (Street View 2011 a 2025)
    // a casa amarela da esquina da R. do Carvalho, que caiu com a enchente de 2010 (hoje há ali uma construção parada). Da foto da enchente vêm a cor,
    // as molduras azul-acinzentadas, a quina branca e, na rua de cima, duas janelas e uma porta; a frente para a praça não aparece: repete as janelas
    casa(8, 1, '#e3b13f', '#8399a6', '#c4963a', 'JJJ', { cunhal: '#f1ede2', faixas: ['#f1ede2', '#f1ede2', '#f1ede2'], portas: '#f1efe8', lateralDireita: 'JJP', elevar: .6, telha: { tipo: 'velha', esq: true, dir: true } }),
  ] },
  { a: [6.4, 43.7], b: [-34.0, 24.4], recuo: 0, de: -4, ate: 46.5, casas: [
    // Street View jul. 2025, da esquina para o Restaurante. Encanto Bar: três vãos, portas abertas embaixo
    casa(11, 2, '#eef2e5', '#68ab38', '#68ab38', 'OOO', { sacada: '#5f7a58', alto: .92, loja: 'bar', letreiro: { texto: 'Encanto Bar', fundo: '#eef2e5', cor: '#4f8a3a', solto: true }, lateral: 'OPOOPOO', naLateral: { cima: 'JJJJJJJ', portasEmCima: false, sacada: null, madeira: '#eef4ea' }, corpo: 15, telha: { tipo: 'palha', esq: true, junto: 'S' } }),
    // São Luiz Country: molduras marrom-claras, sacadas de ferro trabalhado; duas portas abertas e uma fechada
    casa(11, 2, '#f6f5f0', '#b88a60', '#a39e92', 'OOP', { sacada: '#a07a5e', alto: .95, faixas: ['#94673d', '#d8c9a8', '#94673d'], loja: 'roupa', letreiro: { texto: 'São Luiz Country', fundo: '#6b4a2e', cor: '#f1e3c8', oval: true }, corpo: 15, telha: { tipo: 'palha', junto: 'S' } }),
    casa(16, 2, '#fcfbf7', '#da222b', '#aab4b5', 'GGAGG', { gasto: .45, sacada: '#da222b', letreiro: { texto: 'Santander', fundo: '#fcfbf7', cor: '#da222b' }, corpo: 15, telha: { tipo: 'clara' } }),
    // hoje tapume (Street View jul. 2025); desenhado como era nas fotos: verde-claro, cunhais verde-escuros, frontões verdes,
    // cinco sacadas de ferro em cima e portas brancas embaixo, com a de arco no meio
    casa(12, 2, '#cfe9c9', '#2f8a4c', '#2f7d46', 'PPAPP', { sacada: '#2a2f33', tri: true, portas: '#f2f2ec', cunhal: '#2e8b4e', faixas: ['#2e8b4e', '#e9f3e4', '#2e8b4e'], telha: { tipo: 'palha' } }),
    // na R. Barão do Paraitinga ele desce 24 m, com nove portas e nove sacadas (Street View ago. 2026)
    casa(14, 2, '#f8efe9', '#9a4842', '#b4665e', 'OOAOO', { lateralDireita: 'OOPOOPOOP', aoLado: { sacadas: true, portasEmCima: true, parede: '#f3dfb4', paredeCima: '#fbf6ea', barrado: '#a5575a', portas: '#f4eee6', filete: '#ddd4c6' }, sacada: '#8d524e', faixas: ['#9a4842', '#d6a79c', '#9a4842'], loja: 'restaurante', letreiro: { texto: 'RESTAURANTE LANCHONETE E PIZZARIA', fundo: '#2a1c18', cor: '#f1e3c8' }, corpo: 24.2, fundo: 15, empena: '#b3aea6', telha: { tipo: 'clara', dir: true, D: 15 }, alaDireita: { L: 9.5, tipo: 'clara' } }),
  ] },
  { a: [-36.9, 2.6], b: [-22.9, -25.0], recuo: 0, de: -27.21, ate: 45, casas: [
    // à esquerda da Prefeitura, da esquina para ela (Street View 2026): o creme de arcos azul-esverdeados, o ocre de arcos,
    // o branco de arcos azuis e o estreitinho amarelo e branco de ameias. Larguras daqui × 0,714 = metros (a escala não muda)
    casa(6.5, 2, '#f3ead2', '#3f8fa0', '#c9bfa5', 'AJA', { arco: true, portas: '#f2efe6', sacada: '#3f8fa0', alto: .92, cunhal: '#e9dfc4', faixas: ['#d8ccb0', '#f3ead2', '#d8ccb0'], corpo: 16, telha: { tipo: 'velha', junto: 'O' } }),
    casa(5.2, 2, '#f4ecd6', '#d6ae4f', '#c9b98f', 'AAA', { arco: true, portas: '#d2a447', sacada: '#d6ae4f', alto: .92, corpo: 16, telha: { tipo: 'clara', junto: 'O' } }),
    casa(6.6, 2, '#f7f6f1', '#2c3b6e', '#9aa0ad', 'AJA', { arco: true, portas: '#58698a', sacada: '#2c3b6e', realce: '#f7f6f1', alto: .92, cunhal: '#ecebe5', faixas: ['#dcd9d0', '#f7f6f1', '#dcd9d0'], corpo: 16, telha: { tipo: 'clara', junto: 'O' } }),
    casa(5.8, 2, '#f6f2e6', '#e4ae45', '#d9a443', 'OOP', { portas: '#f2f0ea', sacada: '#d8d4ca', ameias: true, alto: .8, corpo: 15, telha: { tipo: 'mista' } }),
    // a Prefeitura: cinco sacadas em cima (as bandeiras no meio), quatro portas envidraçadas e a de arco embaixo; alto: a
    // altura em relação à Prefeitura e ao rosado de arcos, os mais altos deste lado (Street View)
    casa(13, 2, '#f3e8c3', '#a9bfb6', '#cdc4aa', 'PPAPP', { sacada: '#3d4c49', portas: '#b9d0c8', bandeiras: true, corpo: 16, telha: { tipo: 'clara', junto: 'P' }, puxados: [{ x: -.5, L: 5.4, z: 16, D: 8, H: 6.4, telha: 'palha', fundos: true, dir: true }] }),
    casa(11, 2, '#eedbca', '#8c2a25', '#8c2a25', 'AAAA', { arco: true, sacada: '#8c2a25', realce: '#d9962f', faixas: ['#d9962f', '#8c2a25', '#d9962f'], corpo: 16, empena: '#ddcdcb', telha: { tipo: 'palha', junto: 'P' }, puxados: [{ x: .6, L: 5.6, z: 16, D: 7, H: 6, telha: 'palha', fundos: true, dir: true }] }),
    casa(10, 1, '#2f64da', '#9ec2ff', '#2448a6', 'POP', { mercado: true, letreiro: { texto: 'SUPERMERCADO CURSINO', fundo: '#b6342c', cor: '#ffe9b8' }, corpo: 20, telha: { tipo: 'escura', fundos: true, esq: true }, puxados: [{ x: 0, L: 5.6, z: 20, D: 6, H: 6, telha: 'escura', fundos: true, dir: true }] }),
    casa(9, 1, '#f1da94', '#86282b', '#86282b', 'JJP', { madeira: '#86282b', telha: { tipo: 'laranja' }, puxados: [{ x: -1, L: 3.6, z: 10, D: 7, H: 3.6, telha: 'laranja', fundos: true }, { x: 2, L: 2.4, z: 10, D: 4, H: 3.2, telha: 'laranja', fundos: true }] }),
    casa(14, 2, '#f1d076', '#3768b2', '#bd8a2e', 'OOAOO', { ogiva: true, sacada: '#2d4470', estandartes: '#7c2232', friso: true, corpo: 16, empena: '#b39da0', telha: { tipo: 'clara' }, puxados: [{ x: -2, L: 5.8, z: 16, D: 9, H: 7, telha: 'palha', fundos: true }] }),
    casa(11, 1, '#f3dacd', '#852b3a', '#a9525c', 'JJAJ', { faixas: ['#852b3a', '#c98a8e', '#852b3a'], corpo: 11, telha: { tipo: 'palha' }, puxados: [{ x: -.6, L: 5, z: 11, D: 7, H: 4, telha: 'palha', fundos: true, dir: true }] }),
    // Loja Salles (Street View ago. 2026): amarelo-claro, molduras azuis, barrado vermelho alto, duas portas largas abertas
    casa(9, 2, '#f5e4ae', '#2f5fae', '#8b3a30', 'OO', { sacada: '#2f5fae', estandartes: '#86222c', loja: 'roupa', letreiro: { texto: 'Loja Salles', fundo: '#f5e4ae', cor: '#9a2f26', solto: true, cursiva: true }, corpo: 11, telha: { tipo: 'laranja', dir: true }, puxados: [{ x: -.4, L: 5.4, z: 11, D: 7, H: 7.4, telha: 'laranja', fundos: true, dir: true }] }),
  ] },
  // O sobrado de esquina à direita da Matriz: a frente, com as lojas, olha para a praça; a lateral sobe a Rua Cônego Costa Bueno.
  // lateralLisa (foto aérea do Carnaval, mandada pelo usuário): parede lisa embaixo, sem porta nem sacada; só as janelas de cima e uma porta em arco, na parte alta da ladeira
  { a: [23.1, 38.6], b: [15.5, 54.9], recuo: 0, de: 0, ate: 18, elevacao: .62, casas: [
    casa(18, 2, '#ece8de', '#a32f2b', '#b23a30', 'RROOJO', { sacada: '#8f857c', paredeCima: '#b9b19f', ogiva: true, lateral: 'JJPJJJJJ', lateralLisa: true, fundo: 22, toldo: '#f4f2ec', loja: 'bazar', letreiro: { texto: 'SMIDI MAGAZINE', fundo: '#f4f2ec', cor: '#4a4440' }, telha: { tipo: 'velha', esq: true, dir: true, D: 14 }, ala: { L: 8.5, tipo: 'velha' } }),
  ] },
  // rua acima, do mesmo lado: casas térreas brancas de frente para a lateral da igreja
  { a: [81.4, 65.65], b: [32.6, 43], recuo: 0, de: 0, ate: 42.3, semVista: true, casas: [ // até onde acaba a lateral do sobrado de esquina
    // a biblioteca, na esquina da R. Mons. Ignácio Gioia (Street View ago. 2026): dois andares brancos, janelas cor de ocre com moldura de cimento e o barrado cinza, que aparece mais rua abaixo
    casa(21, 2, '#fbfaf7', '#918b84', '#a09b95', '.......', { cima: 'JJJJJJJ', alto: 1.04, elevar: .55, barra: 1.1, madeira: '#d9a24a', cunhal: '#a09b95', faixas: ['#8a5530', '#fbfaf7', '#fbfaf7'], beiral: '#8a5530', gasto: .5, lateral: 'POJJJJJJ', aoLado: {}, portas: '#e2b45c', corpo: 23.4, telha: { tipo: 'laranja', esq: true, dir: true, D: 15.6 }, ala: { L: 8.4, tipo: 'laranja' } }),
    casa(9.8, 1, '#f4f3ee', '#8a6a42', '#bab6ad', 'PPP', { portas: '#b9823f', telha: { tipo: 'palha' } }),
    casa(11.5, 1, '#f7f6f2', '#9d9486', '#bdb9b0', 'JJJJ', { telha: { tipo: 'palha' } }),
  ] },
];

// ---------- desenho das fachadas ----------
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * PX)); c.height = Math.max(1, Math.round(h * PX)); const g = c.getContext('2d'); g.scale(PX, PX); return [c, g]; };
const ret = (g, x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
const traco = (g, x1, y1, x2, y2, cor, esp) => { g.strokeStyle = cor; g.lineWidth = esp; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
// vão com topo reto ou em arco (y = alto do trecho reto)
const forma = (g, x, y, w, h, curvo, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); if (curvo) g.arc(x + w / 2, y, w / 2, Math.PI, 0); else g.lineTo(x + w, y); g.lineTo(x + w, y + h); g.fill(); };

// bandeira envidraçada em leque, acima do vão
function leque(g, cx, y, r, cor) {
  g.save(); g.beginPath(); g.arc(cx, y, r, Math.PI, 0); g.clip(); ret(g, cx - r, y - r, r * 2, r, '#3d5266');
  for (let i = 1; i < 6; i++) { const a = Math.PI * (1 + i / 6); traco(g, cx, y, cx + Math.cos(a) * r, y + Math.sin(a) * r, cor, .045); }
  g.strokeStyle = cor; g.lineWidth = .045; for (const k of [.45, .97]) { g.beginPath(); g.arc(cx, y, r * k, Math.PI, 0); g.stroke(); }
  g.restore(); traco(g, cx - r, y, cx + r, y, cor, .07);
}
// vidraça de guilhotina, com caixilho miúdo
function vidraca(g, x, y, w, h, caixilho) {
  const ceu = g.createLinearGradient(x, y, x + w, y + h); ceu.addColorStop(0, '#8fa9bd'); ceu.addColorStop(.5, '#41566a'); ceu.addColorStop(1, '#263646');
  ret(g, x, y, w, h, ceu);
  for (let i = 1; i < 4; i++) traco(g, x + w * i / 4, y, x + w * i / 4, y + h, caixilho, i === 2 ? .07 : .035);
  for (let i = 1; i < 6; i++) traco(g, x, y + h * i / 6, x + w, y + h * i / 6, caixilho, i === 3 ? .08 : .035);
  g.strokeStyle = caixilho; g.lineWidth = .08; g.strokeRect(x + .02, y + .02, w - .04, h - .04);
  if (Math.floor(x * 7.3 + y * 5.1) % 5 < 3) acender(g, x, y, w, h); // à noite, umas acesas e outras não
}
// folhas de porta almofadadas
function folhas(g, x, y, w, h, cor, filete = 'rgba(255,255,255,.22)') {
  ret(g, x, y, w, h, cor);
  for (const m of [0, 1]) for (const [a, b] of [[.05, .38], [.47, .25], [.76, .19]]) {
    const px = x + m * w / 2 + w * .08, py = y + h * a, pw = w * .34, ph = h * b;
    ret(g, px, py, pw, ph, filete); ret(g, px + .04, py + .04, pw - .06, ph - .06, 'rgba(0,0,0,.2)');
  }
  traco(g, x + w / 2, y, x + w / 2, y + h, 'rgba(0,0,0,.55)', .035);
}
// gradil de ferro com volutas
function gradil(g, x, y, w, h, cor) {
  g.strokeStyle = cor; g.lineWidth = .035;
  for (let i = 0; i <= 4; i++) { const px = x + w * i / 4; g.beginPath(); g.moveTo(px, y); g.lineTo(px, y + h); g.stroke(); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + w * (i + .5) / 4, y + h * (k + .5) / 4, w / 10, 0, 7); g.stroke(); }
}

// um vão: cantaria, verga (cornija, frontão ou arco) e o enchimento
function vao(g, c, tipo, cx, w, topo, base, r) {
  const m = c.moldura, curvo = !!c.arco || tipo === 'A' || tipo === 'U', jan = 'JVU'.includes(tipo), x = cx - w / 2, y = curvo ? topo + w / 2 : topo, h = base - y;
  const { rel } = g; rel.vao(x, y, w, base, curvo, tipo === 'O' ? .23 : jan ? .16 : .2); // o relevo (relevo.js)
  if (curvo) rel.barra(cx - .09, topo - .22, .18, .26, .1); else rel.barra(x - .28, topo - .24, w + .56, .1, VERGA);
  if (c.tri && !curvo) rel.salto([[x - .24, topo - .24], [cx, topo - .58], [x + w + .24, topo - .24]], .08);
  if (jan) rel.barra(x - .24, base, w + .48, .1, .12);
  forma(g, x - .16, y, w + .32, h, curvo, m);
  forma(g, x - .05, y, w + .1, h, curvo, 'rgba(0,0,0,.28)');
  forma(g, x, y, w, h, curvo, '#2b231f');
  if (curvo) {
    g.strokeStyle = c.realce || 'rgba(255,255,255,.5)'; g.lineWidth = .05; g.beginPath(); g.arc(cx, y, w / 2 + .1, Math.PI, 0); g.stroke();
    leque(g, cx, y, w / 2, c.realce ? m : '#f2efe6');
    ret(g, cx - .09, topo - .22, .18, .26, m); // fecho do arco
  } else {
    ret(g, x - .28, topo - .24, w + .56, .1, m); ret(g, x - .2, topo - .14, w + .4, .06, 'rgba(0,0,0,.25)');
    if (c.tri) { g.fillStyle = m; g.beginPath(); g.moveTo(x - .24, topo - .24); g.lineTo(cx, topo - .58); g.lineTo(x + w + .24, topo - .24); g.fill(); }
  }
  const claro = c.madeira || '#f4f1e8';
  if (tipo === 'J') {
    vidraca(g, x + .04, y, w - .08, h - .04, claro);
    ret(g, x - .24, base, w + .48, .1, m);
    if (c.ogiva && base < 5) { // bandeira de arcos cruzados
      ret(g, x + .04, y, w - .08, .6, '#31465a'); g.strokeStyle = claro; g.lineWidth = .05;
      for (let k = 0; k < 4; k++) { const a = x + k * w / 4; g.beginPath(); g.moveTo(a, y + .6); g.quadraticCurveTo(a, y + .15, a + w / 4, y); g.moveTo(a + w / 4, y + .6); g.quadraticCurveTo(a + w / 4, y + .15, a, y); g.stroke(); }
      traco(g, x, y + .6, x + w, y + .6, claro, .08);
    }
  } else if (jan) { // folhas de madeira fechadas
    const topo_ = tipo === 'U' ? y - w * .02 : y, cor = c.folha || c.portas || m; if (tipo === 'U') forma(g, x + .03, y, w - .06, h, true, cor); folhas(g, x, topo_, w, h, cor, c.filete);
    if (c.ripas) for (let k = 0; k < 5; k++) ret(g, x + w * (k + .5) / 5 - .035, y + .06, .07, h - .12, c.ripas); if (tipo === 'U') traco(g, cx, topo + .05, cx, base, 'rgba(0,0,0,.45)', .035); ret(g, x - .24, base, w + .48, .1, m);
  } else if (tipo === 'A' && c.abertas) { // a loja aberta: o escuro de dentro, com as mercadorias, e as folhas contra a parede
    ret(g, x, y, w, h, '#2a1d16'); const cores = ['#d9a441', '#c4472f', '#3f8fa6', '#efe6d2', '#6b9a4d', '#d9739a']; for (let i = 0; i < 26; i++) ret(g, x + .1 + r() * (w - .3), y + .1 + r() * (h - .5), .08 + r() * .12, .1 + r() * .16, cores[Math.floor(r() * 6)]); acender(g, x, y, w, h);
    for (const l of [-1, 1]) { const d = .44, a = l < 0 ? x - .1 - d : x + w + .1; ret(g, a, y - .02, d, h, c.abertas); ret(g, a + d / 2 - .035, y - .02, .07, h, '#f8f3e6'); for (const k of [.3, .62]) ret(g, a, y + h * k, d, .03, 'rgba(0,0,0,.25)'); rel.barra(a, y - .02, d, h, .05); }
  } else if (tipo === 'O') { // porta aberta: o que se vê lá dentro (lojas.js)
    dentroDaLoja(g, x, y + .02, w, h, c.loja, Math.round(cx * 3)); acender(g, x, y + .02, w, h, true); folhas(g, x, y, w * .16, h, m);
  } else if (tipo === 'R') {
    ret(g, x, y, w, h, '#6f7073');
    for (let k = y + .1; k < y + h; k += .13) traco(g, x, k, x + w, k, 'rgba(0,0,0,.35)', .035);
  } else {
    folhas(g, x, y, w, h, tipo === 'G' ? m : c.portas || m, c.filete); if (c.listras) for (let k = 0; k < 6; k++) ret(g, x + w * (k + .5) / 6 - .03, y + (curvo ? .04 : .5), .06, h - (curvo ? .1 : .56), c.listras);
    if (c.listras && !curvo) { ret(g, x, y, w, .42, '#33424d'); for (const k of [0, .33, .66, 1]) ret(g, x + (w - .05) * k, y, .05, .42, '#f4f1e8'); ret(g, x, y + .4, w, .06, '#f4f1e8'); } // a bandeirinha de vidro
    if (tipo === 'G') for (const k of [.1, .56]) { ret(g, x + w * k, y + .25, w * .34, h * .6, '#2e3a44'); gradil(g, x + w * k, y + .25, w * .34, h * .6, '#e9e6dd'); }
  }
  marcarVao(g, x, y, w, base, !curvo, r);
}

function letreiro(g, l, cx, y, larg) {
  g.font = l.cursiva ? 'italic 700 .85px "Brush Script MT", "Segoe Script", cursive' : '700 .42px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(larg, l.texto ? g.measureText(l.texto).width + .5 : 1.3);
  g.fillStyle = l.fundo; g.beginPath();
  if (l.oval) g.ellipse(cx, y, w / 2 + .1, .38, 0, 0, 7); else g.rect(cx - w / 2, y - .32, w, .64);
  if (g.rel && l.solto) g.rel.saltos = g.rel.saltos.filter(([p, d]) => d !== VERGA || p[1][0] < cx - w / 2 || p[0][0] > cx + w / 2 || p[2][1] < y - .3 || p[0][1] > y + .3); // letras na parede: a verga que passa por elas fica só pintada
  if (g.rel && !l.solto) { if (l.oval) g.rel.salto(Array.from({ length: 20 }, (_, i) => [cx + Math.cos(i * Math.PI / 10) * (w / 2 + .1), y + Math.sin(i * Math.PI / 10) * .38]), VERGA + .02); else g.rel.barra(cx - w / 2, y - .32, w, .64, VERGA + .02); }
  g.fill(); g.strokeStyle = l.cor || '#7a5a30'; g.lineWidth = .03; if (!l.solto) g.stroke(); // solto: letras pintadas direto na parede
  g.fillStyle = l.cor || '#7a5a30'; g.fillText(l.texto, cx, y + .02, w - .2);
}

function pintarFachada(c, L, H) {
  if (typeof c.segue !== 'function') c = { ...c, segue: (c.segue && c.desce) || null };
  const [t, g] = tela(L, H), chao = H, S = c.sobe || 0, nivel = H - S, // S: quanto a rua sobe de uma ponta à outra; nivel: o piso da casa, na ponta alta
     sobrado = c.andares === 2, rel = g.rel = anotar();
  ret(g, 0, 0, L, H, c.parede);
  if (c.paredeCima) ret(g, 0, 0, L, nivel - 4, c.paredeCima); // em cima, o reboco sem pintura
  // reboco: manchas leves
  const r = sorteio(semente(c.parede + c.moldura + c.terreo));
  for (let i = 0; i < L * H * 14; i++) ret(g, r() * L, r() * H, .05 + r() * .12, .04 + r() * .08, r() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.06)');
  // barrado de pedra
  const alto = c.segue ? .3 : S + (c.barra || 1.05); if (c.segue) for (let x = 0; x < L; x += .1) { const h = c.segue(x) + (c.barra || 1.05); ret(g, x, chao - h, .12, h, c.barrado); } else ret(g, 0, chao - alto, L, alto, c.barrado);
  for (let i = 0; i < L * 45; i++) ret(g, r() * L, chao - alto + r() * alto, .06 + r() * .16, .05 + r() * .09, r() < .5 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.12)');
  ret(g, 0, chao - alto - .06, L, .09, 'rgba(0,0,0,.22)');
  if (c.metade) ret(g, L / 2, 0, L / 2, chao - alto - .06, c.metade);
  if (c.tijolinhos) for (let k = 0, y = chao - alto; y < chao; y += .27, k++) { ret(g, 0, y, L, .035, c.tijolinhos); for (let x = k % 2 * .3; x < L; x += .6) ret(g, x, y, .035, .27, c.tijolinhos); }
  if (c.losango) { const x = L * c.losango, y = 1.05; g.fillStyle = c.moldura; g.beginPath(); g.moveTo(x, y - .5); g.lineTo(x + .33, y); g.lineTo(x, y + .5); g.lineTo(x - .33, y); g.fill(); g.fillStyle = c.parede; g.beginPath(); g.moveTo(x, y - .32); g.lineTo(x + .2, y); g.lineTo(x, y + .32); g.lineTo(x - .2, y); g.fill(); }
  desgastar(g, L, H, { pe: alto, topo: .57, forca: c.gasto ?? 1, r });
  // cimalha sob o beiral
  (c.faixas || [c.moldura, c.parede, c.moldura]).forEach((cor, i) => { ret(g, 0, .02 + i * .15, L, .15, cor); rel.barra(0, .02 + i * .15, L, .15, .2 - i * .05); });
  for (let x = .1; x < L; x += .22) { ret(g, x, .47, .11, .1, c.moldura); rel.barra(x, .47, Math.min(.11, L - x), .1, .07); } // dentículos
  ret(g, 0, .57, L, .05, 'rgba(0,0,0,.25)');
  // cunhais (cunhal: cor própria, quando não são da cor das molduras)
  if (c.sobe !== undefined) for (const x of [0, L - .38]) { ret(g, x, .45, .38, H - .45 - alto, c.cunhal || c.moldura); ret(g, x + .09, .7, .2, H - 1.1 - alto, 'rgba(255,255,255,.16)'); rel.barra(x, .57, .38, H - .57 - alto, .05); } // na ladeira, a quina para no barrado
  else for (const x of [0, L - .38]) { ret(g, x, .45, .38, H - .45, c.cunhal || (c.mercado ? c.barrado : c.moldura)); ret(g, x + .09, .7, .2, H - 1.9, 'rgba(255,255,255,.16)'); ret(g, x - .04, chao - alto - .15, .46, alto + .15, c.barrado); rel.barra(x, .57, .38, H - .57, .05); rel.barra(x ? x - .04 : 0, chao - alto - .15, .42, alto + .15, .08); }
  if (c.friso) { g.strokeStyle = c.moldura; g.lineWidth = .05; g.beginPath(); for (let x = .4; x < L - .4; x += .05) g[x === .4 ? 'moveTo' : 'lineTo'](x, .86 + Math.sin(x * 7) * .09); g.stroke(); }

  const n = c.terreo.length, passo = (L - .8) / n, w = c.larguraVao || Math.min(1.35, passo * .64), eixo = i => .4 + passo * (i + .5);
  const piso = sobrado ? nivel - 4 : 0, sobePorta = c.vaoAlto || 3.25; // linha do segundo pavimento
  if (sobrado && !c.lisa) { rel.barra(0, piso - .08, L, .2, .065); ret(g, 0, piso - .08, L, .2, c.moldura); ret(g, 0, piso + .12, L, .07, 'rgba(0,0,0,.2)'); }
  for (let i = 0; i < n; i++) {
    const tipo = c.terreo[i], cx = eixo(i);
    if (c.lisa) { if (tipo === 'P') vao(g, c, 'A', cx, w * 1.1, chao - c.lisa(cx) - 3.3, chao - c.lisa(cx), r); else vao(g, c, 'J', cx, w, piso - 2.6, piso - .75, r); continue; } // lisa(x): a altura da rua ali
    if (tipo === 'j') { const y = c.peitoril ? nivel - c.peitoril - .95 : nivel - 2.9; vao(g, { ...c, tri: false }, 'J', cx, 1.05, y, y + 1, r); continue; }
    if (c.mercado && tipo === 'O') { // a entrada larga do mercado
      rel.vao(cx - 1.9, chao - 3, 3.8, chao - .02, false, .23); ret(g, cx - 1.9, chao - 3, 3.8, 3, '#1f1a18');
      for (let k = 0; k < 3; k++) for (let j = 0; j < 12; j++) ret(g, cx - 1.75 + j * .29, chao - 2.2 + k * .62, .2, .3, ['#d8b13c', '#c0392b', '#2e86ab', '#eee6d2', '#5b8c3e'][(j * 2 + k) % 5]);
      acender(g, cx - 1.9, chao - 2.45, 3.8, 1.6);
      vidraca(g, cx - 1.9, chao - 3, 3.8, .55, '#cfe0ff'); continue;
    }
    const jan = 'JVU'.includes(tipo);
    if (c.painel && tipo !== '.') { g.fillStyle = c.painel; g.beginPath(); g.roundRect(cx - w / 2 - .55, nivel - sobePorta - .3, w + 1.1, sobePorta - (c.peitoril || 1.25) + .75, .25); g.fill(); }
    if (c.cobogo && tipo === 'P') { const y = nivel - sobePorta - 1.05; ret(g, cx - w / 2 - .1, y, w + .2, .62, '#5a4a40'); g.strokeStyle = '#f3ece0'; g.lineWidth = .05; for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) { g.beginPath(); g.arc(cx - w / 2 - .1 + (w + .2) * (a + .5) / 6, y + .62 * (b + .5) / 3, .1, 0, 7); g.stroke(); } }
    if (tipo !== '.') vao(g, c, tipo, cx, w, jan ? nivel - sobePorta + .2 : nivel - sobePorta, jan ? nivel - (c.peitoril || 1.25) : chao - (c.desce ? c.desce(cx) + .1 : .06), r);
    if (sobrado && c.emCima) { if (!i) [...c.emCima].forEach((q, j, l) => vao(g, c, q, .4 + (L - .8) * (j + .5) / l.length, 1.35, piso - 2.4, piso - .8, r)); } else if (sobrado && (c.cima || '')[i] !== '.') vao(g, c, (c.cima || '')[i] || (c.portasEmCima ? 'P' : 'J'), cx, w, c.cima ? piso - 2.4 : piso - 2.75, c.cima ? piso - .8 : piso - .12, r);
    if (!sobrado && c.parede === '#f1d076') { g.fillStyle = c.moldura; g.beginPath(); g.arc(cx, .95, .14, 0, 7); g.fill(); }
  }
  if (c.lampioes) for (let i = 0; i <= n; i++) { const x = .4 + passo * i; if (x < .5 || x > L - .5) continue; rel.barra(x - .09, chao - 3.35, .18, .32, .16); ret(g, x - .09, chao - 3.35, .18, .32, '#2b2b2b'); ret(g, x - .05, chao - 3.28, .1, .18, '#f6d98a'); }
  if (c.letreiro && !c.mercado) letreiro(g, c.letreiro, eixo(Math.floor((n - 1) / 2)) + (n % 2 ? 0 : passo / 2), sobrado ? piso + .42 : H - 3.82, L - 1);
  return [t, rel];
}

// gradil da sacada (transparente entre os ferros), com o estandarte quando há
function pintarSacada(w, cor, estandarte) {
  const [t, g] = tela(w, 1);
  ret(g, 0, 0, w, .1, cor); ret(g, 0, .9, w, .1, cor);
  g.strokeStyle = cor; g.lineWidth = .045;
  for (let x = .03; x < w; x += .17) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1); g.stroke(); g.beginPath(); g.arc(x + .085, .5, .075, 0, 7); g.stroke(); }
  if (estandarte) {
    g.fillStyle = estandarte; g.beginPath(); g.moveTo(w / 2 - .32, .05); g.lineTo(w / 2 + .32, .05); g.lineTo(w / 2 + .32, .6); g.lineTo(w / 2, .98); g.lineTo(w / 2 - .32, .6); g.fill();
    g.fillStyle = '#f4efe2'; g.beginPath(); g.ellipse(w / 2, .42, .13, .19, 0, 0, 7); g.fill();
  }
  return t;
}

// telhado de quatro águas com as telhas na medida certa
export function telhado(w, d, h) {
  const a = w / 2, b = d / 2, q = Math.max(0, a - b);
  const A = [-a, 0, -b], B = [a, 0, -b], C = [a, 0, b], E = [-a, 0, b], P = [-q, h, 0], Q = [q, h, 0];
  const pos = [], uv = [], queda = Math.hypot(b, h), salto = Math.round(w * 97 % 16) / 16; // salto: as manchas caem em lugares diferentes em cada casa
  const face = (pts, eixo) => { for (const p of pts) { pos.push(...p); uv.push(p[eixo] / 4 + salto, (p[1] / h) * queda / 4 + salto * 3); } };
  face([E, C, Q, E, Q, P], 0); face([B, A, P, B, P, Q], 0); face([C, B, Q], 2); face([A, E, P], 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

// alt: altura do terreno. Devolve { lisos: peças de uma cor só (podem ser juntadas), pintados: fachadas, gradis e telhados, frentes }
// Vai aos poucos (uma casa por passo). soPlantas: só o chão que cada casa ocupa, sem montar nada: é o que o resto da praça precisa saber ao abrir (cidade.js)
// quadras: as casas da praça ou as de outra rua (ladeira.js)
export function* casario(alt, soPlantas = false, quadras = LADOS) {
  const lisos = new THREE.Group(), pintados = new THREE.Group(), relevos = new THREE.Group(), material = {};
  const pele = (c, L, H) => { const [t, rel] = pintarFachada(c, L, H); return fachadaEmRelevo(textura(t, {}, 1), L, H, rel); };
  const liso = cor => (material[cor] ||= new THREE.MeshLambertMaterial({ color: cor }));
  const textura = (c, opcoes = {}, janelas = 0) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: t, ...opcoes }); if (janelas) m.defines = { JANELAS: janelas }; return m; };

  const nodoa = tira(1, 1).material, tiraGeo = (...a) => tira(...a).geometry;
  const plantas = []; // o chão ocupado por cada casa (x, z, direção da fachada, largura, fundo)
  const cumes = {}; // a altura dos telhados emendados: a do mais alto
  const frentes = []; // para a câmera parar de frente a cada lado: meio das fachadas, direção e largura
  for (const lado of quadras) {
    const [ax, az] = lado.a, comp = Math.hypot(lado.b[0] - ax, lado.b[1] - az);
    const ux = (lado.b[0] - ax) / comp, uz = (lado.b[1] - az) / comp; // ao longo da rua, para a direita de quem olha
    const fx = -uz, fz = ux; // para onde as fachadas olham
    const escala = (lado.ate - lado.de) / lado.casas.reduce((s, c) => s + c.larg, 0);
    let andado = lado.de;
    const centro = (lado.de + lado.ate) / 2, mx = ax + ux * centro - fx * lado.recuo, mz = az + uz * centro - fz * lado.recuo;
    if (!lado.semVista) frentes.push({ x: mx, y: alt(mx, mz) + 5, z: mz, olhar: [fx, lado.elevacao || .24, fz], larg: lado.ate - lado.de });
    let soma = lado.de;
    for (const c of lado.casas) {
      const m = soma + c.larg * escala / 2; soma += c.larg * escala; if (!c.telha?.junto) continue;
      const F = (c.corpo || 10) / 2, chave = c.telha.junto + quadras.indexOf(lado), topo = alt(ax + ux * m - fx * (lado.recuo + F), az + uz * m - fz * (lado.recuo + F)) + (c.andares === 2 ? 8 : 4.6) * ALTURA * (c.alto || 1);
      cumes[chave] = Math.max(cumes[chave] ?? -Infinity, topo);
    }
    for (let c of lado.casas) {
      if (!soPlantas) yield; PX = lado.px || 64;
      const L = c.larg * escala - .1, meio = andado + (L + .1) / 2; andado += L + .1;
      if (c.muro || c.tapume) { // muro de jardim ou tapume de obra na linha das fachadas: branco, portão preto e plantas por cima
        const F = 5, x = ax + ux * meio - fx * (lado.recuo + F), z = az + uz * meio - fz * (lado.recuo + F), y = alt(x, z);
        plantas.push({ x, z, fx, fz, L, D: F * 2 }); if (soPlantas) continue;
        const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(fx, fz); lisos.add(g);
        const bloco = (w, h, d, cor, px, py, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), liso(cor)); o.position.set(px, py, pz); g.add(o); };
        if (c.tapume) { // chapas de madeira pintadas, com as emendas
          bloco(L, 4, .08, c.tapume, 0, .4, F - .1);
          for (let k = -L / 2 + .6; k < L / 2; k += 1.2) bloco(.05, 4, .1, '#33302d', k, .4, F - .08);
          continue;
        }
        bloco(L, 3.4, .3, '#f1efe9', 0, .9, F - .15); bloco(L, .12, .4, '#cfcbc2', 0, 2.62, F - .15);
        bloco(L * .42, 2.2, .06, '#2a2c2e', L * .2, 1.1, F + .02);
        bloco(L * .5, .7, .7, '#4f7a3c', -L * .2, 3, F - .6); bloco(L * .25, .45, .6, '#5f8a46', L * .25, 2.9, F - .6);
        continue;
      }
      if (!c.parede) continue;
      const F = (c.corpo || c.fundo || 10) / 2, x = ax + ux * meio - fx * (lado.recuo + F), z = az + uz * meio - fz * (lado.recuo + F), k = ALTURA * (c.alto || 1);
      const naRua = lado.rua && (q => lado.rua(x + ux * (q - L / 2) + fx * F, z + uz * (q - L / 2) + fz * F)), pontas = naRua && [naRua(0), naRua(L / 2), naRua(L)]; // q: metros da ponta esquerda da fachada
      const y = (naRua ? Math.min(...pontas) : alt(x, z)) + (c.elevar || 0), S = naRua ? (Math.max(...pontas) - y) / k : 0, H = (c.H ? c.H / k : c.andares === 2 ? 8 : 4.6) + S; // elevar: piso acima da rua
      if (naRua) c = { ...c, sobe: S, desce: q => (naRua(q) - y) / k };
      const lote = (c.fundo || 10) / 2; plantas.push({ x, z, fx, fz, L, D: F * 2, lote: { x: x + fx * (F - lote), z: z + fz * (F - lote), D: lote * 2 } }); if (soPlantas) continue; // lote: o que já valia para escolher as casas do entorno
      const monta = grupo => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(fx, fz); g.scale.y = k; grupo.add(g); return g; };
      const solido = monta(lisos), arte = monta(pintados), frente = monta(relevos);
      const peca = (pai, geo, mat, px, py, pz) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); pai.add(o); return o; };
      const caixa = (w, h, d, cor, px, py, pz) => peca(solido, new THREE.BoxGeometry(w, h, d), liso(cor), px, py, pz);

      caixa(L, 3, F * 2, naRua && !lado.noAlto ? c.barrado : '#8d877c', 0, -1.5, 0); // alicerce (o terreno é inclinado)
      const eR = c.lateral ? FUNDO : 0, dR = c.lateralDireita ? FUNDO : 0; caixa(L - eR - dR, H, F * 2 - FUNDO, c.parede, (eR - dR) / 2, H / 2, -FUNDO / 2);
      const por = (o, px, pz, giro) => { o.position.set(px, 0, pz); o.rotation.y = giro; frente.add(o); }; por(pele(c, L, H), 0, F + .03, 0);
      for (const l of [-1, 1]) if (!(c.lateral && l < 0) && !(c.lateralDireita && l > 0)) { // as laterais, de uma cor só: umidade embaixo e a sombra do telhado em cima
        peca(arte, tiraGeo(F * 2, 2.2, false, meio), nodoa, l * (L / 2 + .02), 1.1, 0).rotation.y = l * Math.PI / 2;
        peca(arte, tiraGeo(F * 2, 1.2, true, meio + 3), nodoa, l * (L / 2 + .02), H - .6, 0).rotation.y = l * Math.PI / 2;
      }
      caixa(L + .1, .14, F * 2 + .9, c.cunhal || c.moldura, 0, H + .07, 0); // beiral
      if (c.beiral) { caixa(L, .13, .62, c.beiral, 0, H + .02, F + .3); for (let q = .5; q < L; q += .95) caixa(.12, .16, .55, c.beiral, q - L / 2, H - .1, F + .28); } // a tábua e os cachorros
      for (const [cor, l] of [[c.cano, -1], [c.canoDir, 1]]) if (cor) { caixa(.1, H - .1, .1, cor, l * (L / 2 - .1), H / 2, F + .12); caixa(.1, .1, .5, cor, l * (L / 2 - .1), H - .12, F + .32); }
      if (c.lanterna) { caixa(.2, .32, .2, '#1f2022', c.lanterna, 3.75, F + .22); caixa(.05, .05, .25, '#1f2022', c.lanterna, 3.98, F + .12); }
      const T = c.telha;
      const cobrir = (o, px, pz, topo, tipo, parede, borda) => { // o telhado com a parede do oitão e as fiadas de arremate; fundos: a cumeeira vira para trás
        const q = aguas({ ...o, esticado: k, salto: Math.round(meio * 97 % 16) / 16 }), giro = o.fundos ? Math.PI / 2 : 0;
        for (const [grupo, geos, mat] of [[arte, [q.aguas], materialDeTelha(tipo)], [solido, q.oitoes, liso(parede)], [solido, q.capas, liso(o.capa || corDaCapa(tipo))]]) for (const g of geos) peca(grupo, g, mat, px, topo, pz).rotation.y = giro;
        if (borda) for (const l of [-1, 1]) if (!(l < 0 ? o.esq : o.dir)) for (const f of [-1, 1]) { // só onde há oitão: na ponta que desce em água a beirada ficava solta no ar
          const b = o.D / 2 + (o.beira ?? .5), geo = new THREE.BoxGeometry(o.caiada || .08, .22, Math.hypot(b, q.h)).rotateX(f * Math.atan2(q.h, b)).translate(l * (o.L / 2 + .02 - (o.caiada || 0) / 2), q.h / 2 - .06, f * b / 2);
          peca(solido, geo, liso(borda), px, topo, pz).rotation.y = giro;
        }
      };
      const sobe = T.junto ? cumes[T.junto + quadras.indexOf(lado)] / k - y / k - H : 0, lados = c.empena || c.parede, frenteFundos = T.D || F * 2;
      if (sobe > .02) caixa(L, sobe, F * 2 - .02, c.parede, 0, H + .14 + sobe / 2, 0);
      if (c.plano) caixa(L + .06, .16, F * 2 + .1, c.laje || '#a5a096', 0, H + .2, 0); else cobrir(T.fundos ? { ...T, L: F * 2 + 1, D: L - .9, beira: .5 } : { ...T, L: L + .1, D: frenteFundos }, 0, F - frenteFundos / 2, H + .15 + sobe, T.tipo, lados, T.borda);
      if (c.empena && !c.lateralDireita) caixa(L + .02, H - .02, F * 2 - .4, c.empena, 0, H / 2, -.1);
      if (c.alaDireita) { // a ala ao longo da rua da direita: o telhado emenda no da frente
        const D = F * 2 - T.D; cobrir({ L: D + 4, D: c.alaDireita.L, fundos: true }, L / 2 - c.alaDireita.L / 2, -F + (D + 4) / 2, H + .15, c.alaDireita.tipo, c.parede); caixa(L - c.alaDireita.L, .3, D, '#77746e', -c.alaDireita.L / 2, H + .22, -F + D / 2);
      }
      if (c.ala) { // a ala dos fundos, ao longo da rua do lado, e a laje no resto
        const D = F * 2 - T.D; cobrir({ L: D + 3, D: c.ala.L, fundos: true }, -L / 2 + c.ala.L / 2, -F + (D + 3) / 2, H + .15, c.ala.tipo, c.parede);
        caixa(L - c.ala.L + .3, .3, D + .5, '#77746e', c.ala.L / 2, H + .22, -F + D / 2 - .3);
      }
      if (c.andares === 2 && c.corpo) { // as janelas dos fundos, que só se veem do alto
        const n = Math.max(2, Math.round(L / 2.6));
        for (let i = 0; i < n; i++) for (const alto of [1.9 + S, 5.7 + S]) { const px = -L / 2 + L * (i + .5) / n; caixa(1.15, 1.6, .06, '#efece4', px, alto, -F - .02); caixa(.95, 1.4, .06, '#46535e', px, alto, -F - .04); caixa(.06, 1.4, .06, '#efece4', px, alto, -F - .05); }
      }
      for (const p of c.puxados || []) { // os corpos de trás, mais baixos
        const pz = F - p.z - p.D / 2; caixa(p.L, p.H + 3, p.D, lados, p.x, p.H / 2 - 1.5, pz);
        cobrir(p.fundos ? { ...p, L: p.D + .4, D: p.L, beira: .3 } : { ...p, L: p.L + .1, beira: .3 }, p.x, pz, p.H, p.telha, lados);
      }

      if (c.lateral) { // casa de esquina: a lateral esquerda também é fachada
        const ruaAo = q => { const fz2 = q - F, lx = -L / 2 - .5; return Math.max(.06, (alt(x + fz * lx + fx * fz2, z - fx * lx + fz * fz2) - y) / (ALTURA * (c.alto || 1)) + .12); }; // q: metros a partir dos fundos
        por(pele({ ...c, terreo: c.lateral, letreiro: null, paredeCima: null, desce: null, segue: c.segue && (q => ruaAo(q) - .12), ...(c.lateralLisa && { lisa: ruaAo, moldura: '#cfcabd', cunhal: c.moldura, barrado: '#d8d3c7', portas: '#4b2f27', ogiva: false, faixas: ['#e2ddd1', c.parede, '#e2ddd1'] }), ...c.naLateral }, F * 2, H), -L / 2 - .03, 0, -Math.PI / 2);
      }
      if (c.lateralDireita) { // a outra esquina: da frente para os fundos
        const ruaD = q => { const lx = L / 2 + .5, fz2 = F - q; return Math.max(.06, (alt(x + fz * lx + fx * fz2, z - fx * lx + fz * fz2) - y) / k); };
        por(pele({ ...c, terreo: c.lateralDireita, letreiro: null, desce: null, metade: null, losango: null, segue: c.segue && ruaD, ...c.aoLado }, F * 2, H), L / 2 + .03, 0, Math.PI / 2);
      }
      if (naRua) { // o degrau de cada porta, na calçada
        const n = c.terreo.length, passo = (L - .8) / n, w = Math.min(1.35, passo * .64);
        for (let i = 0; i < n; i++) if ('PAOG'.includes(c.terreo[i])) { const q = .4 + passo * (i + .5), h = .1 + .5; caixa(w + .3, h, .32, '#a39c8f', q - L / 2, c.desce(q) + .1 - h / 2, F + .14); }
      }
      if (c.toldos) { // os toldos das lojas: a lona inclinada, a saia recortada e o nome
        const n = c.terreo.length, passo = (L - .8) / n, fundo = 1.15 / 1;
        for (const [i0, i1, cor, texto, tinta = '#ffffff', faixa] of c.toldos) {
          const x0 = -L / 2 + .4 + passo * i0 + passo * .08, x1 = -L / 2 + .4 + passo * (i1 + 1) - passo * .08, w = x1 - x0, y1 = S + (c.vaoAlto || 3.25) + .45, y0 = y1 - .72, z0 = F + .04, z1 = F + fundo, [t, g] = tela(w, 1.65);
          const m = Math.max(3, Math.round(w / .3)), onda = (q, c2) => { g.fillStyle = c2; g.fillRect(w * q / m, 0, w / m + .01, 1.4); g.beginPath(); g.arc(w * (q + .5) / m, 1.39, w / m / 2, 0, Math.PI); g.fill(); }; for (let q = 0; q < m; q++) onda(q, cor);
          if (faixa) for (let q = 0; q < m; q += 2) onda(q, faixa);
          const d = g.createLinearGradient(0, 0, 0, 1.2); d.addColorStop(0, 'rgba(255,255,255,.16)'); d.addColorStop(1, 'rgba(0,0,0,.05)'); ret(g, 0, 0, w, 1.2, d); ret(g, 0, 1.2, w, .03, 'rgba(0,0,0,.22)');
          if (texto) { g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 .4px Georgia, serif'; g.fillText(texto, w / 2, .72, w - .24); }
          const v = (y, u) => [u, 1 - y / 1.65], geo = new THREE.BufferGeometry(), A = [x0, y1, z0], B = [x1, y1, z0], C = [x1, y0, z1], D = [x0, y0, z1], P = [x1, y0 - .42, z1], Q = [x0, y0 - .42, z1];
          geo.setAttribute('position', new THREE.Float32BufferAttribute([A, D, C, A, C, B, D, Q, P, D, P, C].flat(), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([v(0, 0), v(1.2, 0), v(1.2, 1), v(0, 0), v(1.2, 1), v(0, 1), v(1.2, 0), v(1.65, 0), v(1.65, 1), v(1.2, 0), v(1.65, 1), v(1.2, 1)].flat(), 2)); geo.computeVertexNormals();
          peca(arte, geo, textura(t, { alphaTest: .5, side: THREE.DoubleSide }), 0, 0, 0); for (const x of [x0 + .05, x1 - .05]) caixa(.03, .03, fundo, '#4a4a48', x, y0 - .02, F + fundo / 2);
        }
      }
      if (c.frontao) { // a platibanda na frente do telhado
        const { h, cor = c.parede, topo, capa = c.moldura } = c.frontao, z = F - .13; caixa(L, h, .26, cor, 0, H + .14 + h / 2, z); caixa(L + .06, .1, .36, capa, 0, H + .14 + h, z);
        if (topo === 'telhas') for (let q = 0; q < Math.round(L / .42); q++) { const o = peca(solido, new THREE.CylinderGeometry(.13, .15, .5, 7, 1), liso(q % 3 ? '#b5653f' : '#a45835'), -L / 2 + L * (q + .5) / Math.round(L / .42), H + h + .22, z); o.rotation.x = Math.PI / 2; }
        if (topo === 'arco') { const o = peca(solido, new THREE.CylinderGeometry(L * .17, L * .17, .28, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), liso(cor), 0, H + h + .16, z); o.scale.y = .8; const a = peca(solido, new THREE.TorusGeometry(L * .17, .07, 5, 20, Math.PI), liso(capa), 0, H + h + .16, z + .12); a.scale.y = .8; }
        if (topo) for (const l of topo === 'telhas' ? [] : [-1, 1]) { caixa(.42, .62, .36, capa, l * (L / 2 - .2), H + h + .4, z); if (topo === 'pilares') peca(solido, new THREE.CylinderGeometry(.16, .06, .3, 8), liso('#e8b23a'), l * (L / 2 - .2), H + h + .86, z); }
      }
      if (c.enxaimel) { // as ripas pintadas do oitão da frente
        const b = (L - .9) / 2 + .5, h = b * .56 / k, z = F + .46, y0 = H + .16; for (const x of [-.5, 0, .5]) { const px = x * L * .5, a = h * (1 - Math.abs(px) / b) - .12; if (a > .1) caixa(.14, a, .06, c.enxaimel, px, y0 + a / 2, z); }
        for (const l of [-1, 1]) { const o = caixa(Math.hypot(b, h), .26, .1, c.enxaimel, l * b / 2, y0 + h / 2 - .1, F + .52); o.rotation.z = -l * Math.atan2(h, b); } caixa(L, .16, .1, c.enxaimel, 0, y0 + .02, z);
      }
      if (c.toldo) caixa(L * .94, .07, 1.2, c.toldo, 0, 3.08, F + .55).rotation.x = .3;
      if (c.platibanda || c.mercado) { // platibanda escalonada e marquise do mercado
        caixa(L, 1.5, .5, c.parede, 0, H + .75, F - .2); caixa(L * .5, .6, .5, c.parede, 0, H + 1.8, F - .2);
        const [t, g] = tela(L * .8, 1); letreiro(g, c.letreiro, L * .4, .5, L * .8);
        peca(arte, new THREE.PlaneGeometry(L * .8, 1), textura(t, { transparent: true, alphaTest: .3 }), 0, H + .85, F + .07);
        caixa(L * .96, .16, 1.3, c.barrado, 0, 3.55, F + .65);
      }
      if (c.ameias) { // platibanda de ameias na frente do telhado
        caixa(L, .9, .3, c.parede, 0, H + .45, F - .15); caixa(L, .12, .4, c.moldura, 0, H + .06, F - .1);
        for (let k = -L / 2 + .2; k < L / 2 - .1; k += .55) caixa(.3, .35, .3, c.parede, k + .15, H + 1.07, F - .15);
      }
      if (c.sacada) {
        const n = c.terreo.length, passo = (L - .8) / n, w = Math.min(1.35, passo * .64) + .5;
        const ferro = textura(pintarSacada(w, c.sacada, c.estandartes), { transparent: true, alphaTest: .4, side: THREE.DoubleSide });
        for (let i = 0; i < n; i++) {
          if (c.sacadaEm && !c.sacadaEm.includes(i)) continue;
          const px = -L / 2 + .4 + passo * (i + .5);
          caixa(w + .08, .14, .6, '#8d877c', px, 4.02 + S, F + .3);
          peca(arte, new THREE.PlaneGeometry(w, 1), ferro, px, 4.58 + S, F + .58);
          for (const lado2 of [-1, 1]) caixa(.05, 1, .56, c.sacada, px + lado2 * w / 2, 4.58 + S, F + .3);
        }
        if (c.lateralDireita && c.aoLado?.sacadas) { // e as da lateral direita
          const m = c.lateralDireita.length, p2 = (F * 2 - .8) / m, w2 = Math.min(1.35, p2 * .64) + .5, f2 = textura(pintarSacada(w2, c.sacada), { transparent: true, alphaTest: .4, side: THREE.DoubleSide });
          for (let i = 0; i < m; i++) { const pz = F - .4 - p2 * (i + .5); caixa(.4, .14, w2 + .08, '#8d877c', L / 2 + .2, 4.02, pz); peca(arte, new THREE.PlaneGeometry(w2, 1), f2, L / 2 + .38, 4.58, pz).rotation.y = Math.PI / 2; for (const l of [-1, 1]) caixa(.36, 1, .05, c.sacada, L / 2 + .2, 4.58, pz + l * w2 / 2); }
        }
        if (c.lateral && !c.lateralLisa && c.andares === 2) { // as sacadas da lateral também
          const m = c.lateral.length, p2 = (F * 2 - .8) / m, w2 = Math.min(1.35, p2 * .64) + .5;
          for (let i = 0; i < m; i++) {
            const pz = -F + .4 + p2 * (i + .5);
            caixa(.6, .14, w2 + .08, '#8d877c', -L / 2 - .3, 4.02, pz);
            peca(arte, new THREE.PlaneGeometry(w2, 1), ferro, -L / 2 - .58, 4.58, pz).rotation.y = -Math.PI / 2;
          }
        }
      }
      if (c.bandeiras) for (const [dx, cor, miolo] of [[-2.3, '#eceae4', '#22262c'], [-.9, '#1f8a43', '#f2c418'], [.5, '#c8202c', '#f4f1e8']]) {
        caixa(.06, 2.2, .06, '#d8d4c8', dx, 5.9, F + 1).rotation.x = .55;
        caixa(.9, 1.1, .04, cor, dx + .45, 6.1, F + 1.45); caixa(.36, .36, .06, miolo, dx + .45, 6.1, F + 1.46);
      }
    }
  }
  return { lisos, pintados, relevos, frentes, plantas };
}
