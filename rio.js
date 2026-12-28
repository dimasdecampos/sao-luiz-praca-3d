// O Rio Paraitinga na praça, do outro lado da escadaria da Matriz: um tubo com água, em tamanho real, na altura em que o rio está agora na régua da
// Passarela (SP Águas). Tocando nele, os painéis aparecem em volta do boneco (circulo.js): agora, a bacia, cotas, 24 horas, 30 dias, maiores cheias e meses.
// Mesma fonte, mesmas cotas e mesmos descartes do portal (slparaitinga/portal/rio-nivel.js): mudou lá, mudar aqui. As cheias vêm do Monitor dos Rios.
import * as THREE from 'three';
import { rotular } from './icones.js';
import { fundir } from './leve.js';

const FONTE = 'https://cth.daee.sp.gov.br/sibh/api/v2/measurements', ESTACAO = '664', MONITOR = 'https://rio.slparaitinga.com/paraitinga/';
const COTAS = [ // da mais alta para a mais baixa (cm)
  { nome: 'Transbordamento', cm: 312, cor: '#8b1a1a', letra: '#fff' }, { nome: 'Emergência', cm: 272, cor: '#d03b3b', letra: '#fff' }, { nome: 'Alerta', cm: 231.9, cor: '#ec835a', letra: '#1d1b18' },
  { nome: 'Atenção', cm: 191.9, cor: '#fab219', letra: '#1d1b18' }, { nome: 'Normal', cm: 0, cor: '#0ca30c', letra: '#fff' }];
// as outras réguas da bacia, da cabeceira para a cidade, com as cotas de cada uma (Monitor dos Rios, paraitinga/config.json). pino: o lugar dela no rio desenhado
const SEM = [], REGUAS = [
  { id: '820', nome: 'Rio Jacuí', cotas: [444, 400, 360, 320], pino: [453, 479], x: 300, cima: true }, { id: '35413', nome: 'Catuçaba', cotas: [309], pino: [645, 410], x: 517, cima: true }, { id: '489', nome: 'Chapéu', cotas: [588.9, 538.9, 488.9, 438.9], pino: [772, 440], x: 734, cima: true },
  { id: '818', nome: 'Cunha', cotas: [461, 420, 381, 341], pino: [345, 527], x: 41 }, { id: '35402', nome: 'Lagoinha', cotas: [497.5, 457.4, 417.5, 377.4], pino: [495, 498], x: 258 }, { id: '662', nome: 'B. Vermelho', cotas: [504, 463.9, 424, 383.9], pino: [563, 471], x: 475 },
  { id: '35388', nome: 'Ribeira', cotas: SEM, pino: [670, 503], x: 692 }, { id: ESTACAO, nome: 'Passarela, centro', cotas: [312, 272, 231.9, 191.9], pino: [733, 493], x: 909, larga: 250 }];
const ALTO = 3.5, PERTO = 5, LONGE = 60, RELER = 5 * 60e3, ATRASO = 3600e3; // metros; metros; metros; ms; ms sem leitura nova
const LUGAR = { x: 31.2, z: 32.4 }, FRENTE = Math.atan2(-.907, -.421); // virado para a praça
const metros = cm => (cm / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const quando = (t, f) => new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', ...f }), hora = t => quando(t, { hour: '2-digit', minute: '2-digit' });
const cotaDe = cm => COTAS.find(k => cm >= k.cm);

const ler = async horas => (await lerVarias([ESTACAO], horas))[ESTACAO]; // [{ t (ms), cm }], da mais antiga para a mais nova
async function lerVarias(ids, horas) { // { estação: [{ t, cm }] }
  const iso = t => new Date(t).toISOString().slice(0, 16), r = await fetch(`${FONTE}?${ids.map(i => `station_prefix_ids[]=${i}`).join('&')}&start_date=${iso(Date.now() - horas * 36e5)}&end_date=${iso(Date.now() + 36e5)}`);
  if (!r.ok) throw new Error(`SP Águas respondeu ${r.status}`);
  const todas = (await r.json()).measurements || []; return Object.fromEntries(ids.map(i => [i, limpas(ids.length > 1 ? todas.filter(m => String(m.station_prefix_id) === i) : todas)]));
}
function limpas(leituras) {
  const l = leituras.filter(m => m.value != null && +m.value >= 0).map(m => ({ t: Date.parse(`${m.date.replace(/\//g, '-').replace(' ', 'T')}:00Z`), cm: +m.value })).sort((a, b) => a.t - b.t), bons = [];
  for (const m of l) { const u = bons.at(-1); if (!u || Math.abs(m.cm - u.cm) <= 300 || m.t - u.t > 6 * 36e5) bons.push(m); } // salto de mais de 3 m em até 6 h: a régua voltando de uma falha
  return bons;
}

// ---------- os painéis: papel creme com bandeirinhas ----------
const LP = 1200, AP = 900, TINTA = '#1d1b18', FRACA = '#655f55', LINHA = '#e3dccd', AGUA = '#2a6f9e', FESTA = ['#e5243b', '#f6b81a', '#1f8a4c', '#2a6fb0', '#e8722a'];
export function painel(letra) { // também os da agenda (agenda.js)
  const tela = document.createElement('canvas'); tela.width = LP; tela.height = AP; const c = tela.getContext('2d'), t = new THREE.CanvasTexture(tela); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const fonte = (peso, px) => { c.font = `${peso} ${px}px ${letra}`; }, texto = (s, x, y, peso, px, cor = TINTA, lado = 'left') => { fonte(peso, px); c.fillStyle = cor; c.textAlign = lado; c.fillText(s, x, y); };
  const item = { textura: t, razao: LP / AP, titulo: '', grande: () => tela.toDataURL('image/png') };
  return { c, item, texto, fonte,
    comecar(titulo, sub) {
      c.fillStyle = '#fbf7ee'; c.fillRect(0, 0, LP, AP); c.textBaseline = 'alphabetic';
      for (let i = 0; i < 20; i++) { c.fillStyle = FESTA[i % 5]; const x = i * 60; c.beginPath(); c.moveTo(x + 5, 0); c.lineTo(x + 55, 0); c.lineTo(x + 55, 52); c.lineTo(x + 30, 34); c.lineTo(x + 5, 52); c.fill(); }
      texto(titulo, 60, 138, 800, 60); if (sub) texto(sub, 60, 190, 600, 36, FRACA);
    },
    selo(nome, x, y, cor, tinta) { fonte(800, 46); const l = c.measureText(nome).width + 56; c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, l, 76, 38); c.fill(); texto(nome, x + 28, y + 54, 800, 46, tinta); return l; },
    vazio(s) { texto(s, LP / 2, 500, 600, 42, FRACA, 'center'); },
    pronto(titulo) { item.titulo = titulo; t.needsUpdate = true; },
  };
}
// a linha do nível no tempo, com as cotas atrás. marcas: [{ t, nome }] no eixo de baixo
function grafico(p, pontos, de, ate, marcas) {
  const { c, texto } = p, x0 = 130, x1 = 880, y0 = 760, y1 = 250, maior = Math.max(...pontos.map(a => a.cm)), menor = Math.min(...pontos.map(a => a.cm));
  const topo = Math.max(menor + 100, Math.ceil((maior + 25) / 50) * 50), base = Math.max(0, Math.floor((menor - 25) / 50) * 50), X = t => x0 + (t - de) / (ate - de) * (x1 - x0), Y = cm => y0 - (cm - base) / (topo - base) * (y0 - y1), passo = topo - base > 250 ? 100 : 50;
  for (let v = Math.ceil(base / passo) * passo; v <= topo; v += passo) { c.fillStyle = LINHA; c.fillRect(x0, Y(v) - 1, x1 - x0, 2); texto(`${(v / 100).toLocaleString('pt-BR', { minimumFractionDigits: passo < 100 ? 1 : 0 })} m`, x0 - 18, Y(v) + 12, 600, 34, FRACA, 'right'); }
  for (const m of marcas) texto(m.nome, X(m.t), y0 + 52, 600, 34, FRACA, 'center');
  // a linha quebra onde faltou leitura
  const trechos = []; for (const a of pontos) { const u = trechos.at(-1); if (!u || a.t - u.at(-1).t > 3 * 36e5) trechos.push([a]); else u.push(a); }
  for (const l of trechos) {
    c.beginPath(); c.moveTo(X(l[0].t), y0); for (const a of l) c.lineTo(X(a.t), Y(a.cm)); c.lineTo(X(l.at(-1).t), y0); c.fillStyle = 'rgba(42,111,158,.13)'; c.fill();
    c.beginPath(); for (const a of l) c.lineTo(X(a.t), Y(a.cm)); c.strokeStyle = AGUA; c.lineWidth = 6; c.lineJoin = c.lineCap = 'round'; c.stroke();
  }
  for (const k of COTAS) if (k.cm > base && k.cm < topo) { c.strokeStyle = k.cor; c.lineWidth = 4; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(x0, Y(k.cm)); c.lineTo(x1, Y(k.cm)); c.stroke(); c.setLineDash([]); texto(k.nome, x1 + 24, Y(k.cm) + 11, 700, 32, TINTA); }
  return { X, Y };
}
const bolinha = (p, x, y) => { const { c } = p; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fillStyle = '#fbf7ee'; c.fill(); c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = AGUA; c.fill(); };

// a bacia simplificada: os rios em faixas que engrossam até a represa e um cartão para cada régua. leituras: { estação: [{ t, cm }] } ou null
function bacia(p, leituras, falhou) {
  const { c, texto } = p; p.comecar('A bacia do Paraitinga', 'O nível agora em cada régua, da serra até a cidade');
  const faixa = (pts, de, ate) => { // curva suave pelos pontos, engrossando de uma ponta à outra
    const curva = new THREE.SplineCurve(pts.map(a => new THREE.Vector2(...a))).getSpacedPoints(500); c.fillStyle = AGUA;
    curva.forEach((q, i) => { c.beginPath(); c.arc(q.x, q.y, (de + (ate - de) * i / 500) / 2, 0, 7); c.fill(); });
  };
  for (const [x, l, h, cor] of [[60, 80, 58, '#8fa596'], [150, 80, 52, '#8fa596'], [105, 110, 84, '#6f8a79']]) { c.fillStyle = cor; c.beginPath(); c.moveTo(x - l / 2, 440); c.lineTo(x, 440 - h); c.lineTo(x + l / 2, 440); c.fill(); }
  texto('Serra da Bocaina', 40, 340, 700, 28);
  c.fillStyle = AGUA; c.beginPath(); c.moveTo(955, 508); c.bezierCurveTo(1010, 480, 1080, 440, LP, 410); c.lineTo(LP, 645); c.bezierCurveTo(1110, 655, 1020, 600, 955, 552); c.fill();
  faixa([[295, 430], [380, 458], [453, 479], [495, 498]], 8, 20); faixa([[645, 410], [695, 388], [742, 402], [772, 440], [800, 490]], 9, 22); faixa([[965, 262], [1000, 240], [1024, 290], [1034, 370], [1080, 475]], 8, 26);
  faixa([[50, 510], [115, 465], [180, 492], [260, 535], [345, 527], [425, 522], [495, 498], [563, 471], [610, 494], [670, 503], [733, 493], [785, 482], [820, 496], [870, 490], [935, 508], [1000, 538]], 8, 42);
  texto('Rio Paraitinga', 60, 582, 700, 28); texto('Rio Jacuí', 296, 402, 700, 28); texto('Ribeirão', 806, 392, 700, 28); texto('do Chapéu', 806, 424, 700, 28); texto('Rio', 1054, 296, 700, 28); texto('Paraibuna', 1054, 328, 700, 28); // os nomes dos rios
  texto('Represa de', 1100, 535, 700, 28, '#fff', 'center'); texto('Paraibuna', 1100, 568, 800, 30, '#fff', 'center');
  const cartoes = REGUAS.map(r => { const w = r.larga || 205, y = r.cima ? 215 : 680; return { r, w, y, h: 128, ate: Math.max(r.x + 28, Math.min(r.x + w - 28, r.pino[0])) }; });
  c.strokeStyle = '#a49b8a'; c.lineWidth = 3; for (const { r, y, h, ate } of cartoes) { c.beginPath(); c.moveTo(...r.pino); c.lineTo(ate, r.cima ? y + h : y); c.stroke(); }
  p.fonte(800, 32); { const s = 'São Luiz do Paraitinga', l = c.measureText(s).width + 40; c.fillStyle = TINTA; c.beginPath(); c.roundRect(745 - l / 2, 552, l, 50, 25); c.fill(); texto(s, 745, 588, 800, 32, '#fff', 'center'); }
  for (const { r, w, y, h } of cartoes) {
    const l = leituras?.[r.id] || [], u = l.at(-1), vale = u && Date.now() - u.t <= ATRASO, i = vale ? r.cotas.findIndex(cm => u.cm >= cm) : -1, k = !vale || !r.cotas.length ? null : i < 0 ? COTAS.at(-1) : COTAS[i], cor = k ? k.cor : '#a49b8a';
    c.beginPath(); c.arc(...r.pino, 14, 0, 7); c.fillStyle = '#fbf7ee'; c.fill(); c.beginPath(); c.arc(...r.pino, 10, 0, 7); c.fillStyle = cor; c.fill();
    c.fillStyle = '#fff'; c.strokeStyle = LINHA; c.lineWidth = 2; c.beginPath(); c.roundRect(r.x, y, w, h, 12); c.fill(); c.stroke(); c.fillStyle = cor; c.beginPath(); c.roundRect(r.x, y, 12, h, [12, 0, 0, 12]); c.fill();
    texto(r.nome, r.x + 24, y + 34, 700, 25, FRACA);
    if (!vale) { texto(leituras || falhou ? 'sem leitura' : 'buscando…', r.x + 24, y + 82, 700, 29, FRACA); continue; }
    texto(`${metros(u.cm)} m`, r.x + 24, y + 80, 800, 42); texto(k ? k.nome : 'sem cotas', r.x + 24, y + 114, 700, 25, k ? TINTA : FRACA);
    const antes = l.findLast(a => u.t - a.t >= 2.75 * 36e5), d = antes ? u.cm - antes.cm : null; if (d === null) continue;
    c.save(); c.translate(r.x + w - 28, y + 102); c.rotate(d >= 5 ? -Math.PI / 2 : d <= -5 ? Math.PI / 2 : 0); c.fillStyle = TINTA; c.beginPath(); for (const q of [[-17, -5], [0, -5], [0, -15], [18, 0], [0, 15], [0, 5], [-17, 5]]) c.lineTo(...q); c.fill(); c.restore(); // a seta
  }
  texto('Seta: como o nível mudou em 3 horas. Cor: a cota de cada régua.', 60, 864, 600, 34, FRACA); p.pronto('A bacia do Paraitinga: o nível agora em cada régua');
}

export function rio(cena, area, { chao, circulo }) {
  const g = new THREE.Group(), fixo = new THREE.Group(), tinta = (cor, mais) => new THREE.MeshLambertMaterial({ color: cor, ...mais }), letra = getComputedStyle(area).fontFamily, ferro = tinta('#2b2c2f');
  const por = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; fixo.add(o); }, X = -.2;
  por(new THREE.CylinderGeometry(.55, .6, .16, 24), tinta('#8d8a83'), 0, .08, 0); por(new THREE.BoxGeometry(.06, ALTO, .06), ferro, .2, .16 + ALTO / 2, -.05);
  for (const y of [.18, .16 + ALTO + .02]) por(new THREE.CylinderGeometry(.17, .17, .05, 20), ferro, X, y, 0);
  g.add(fundir(fixo));
  { // a régua: um traço a cada 10 cm, o número a cada metro e a cor de cada cota
    const tela = document.createElement('canvas'); tela.width = 256; tela.height = 2048; const c = tela.getContext('2d'), t = new THREE.CanvasTexture(tela), y = cm => 2048 * (1 - cm / 100 / ALTO); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    c.fillStyle = '#f7f5ee'; c.fillRect(0, 0, 256, 2048); COTAS.forEach((k, i) => { const de = i ? COTAS[i - 1].cm : ALTO * 100; c.fillStyle = k.cor; c.fillRect(0, y(de), 70, y(k.cm) - y(de)); });
    c.fillStyle = TINTA; c.font = `800 64px ${letra}`; c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let k = 0; k <= 35; k++) { const m = k % 10 === 0, h = y(k * 10); c.fillRect(70, h - (m ? 4 : 2), m ? 60 : k % 5 ? 28 : 44, m ? 8 : 4); if (m && k) c.fillText(`${k / 10} m`, 250, h); }
    const o = new THREE.Mesh(new THREE.PlaneGeometry(.44, ALTO), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); o.position.set(.2, .16 + ALTO / 2, 0); g.add(o);
  }
  const vidro = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, ALTO, 20, 1, true), tinta('#cfe8f2', { transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide })); vidro.position.set(X, .16 + ALTO / 2, 0); vidro.renderOrder = 2; g.add(vidro);
  const agua = new THREE.Mesh(new THREE.CylinderGeometry(.135, .135, 1, 20), tinta('#2f8fc4', { emissive: '#0d3f5e' })); agua.visible = false; g.add(agua);
  g.position.set(LUGAR.x, chao(LUGAR.x, LUGAR.z), LUGAR.z); g.rotation.y = FRENTE; cena.add(g); g.updateMatrixWorld(true);

  const convite = document.createElement('div'); convite.className = 'vista-projetor'; convite.hidden = true; area.querySelector('.aqui').append(convite);
  const botao = document.createElement('button'); botao.type = 'button'; botao.className = 'chip'; rotular(botao, 'rio', 'Ver o nível do rio'); convite.append(botao);

  let recentes = [], mes = [], cheias = null, pedi = -1e9, pediMes = -1e9, falhou = false, falhouMes = false, daBacia = null, falhouBacia = false, mostra = 0, vez = 1, paineis = null;
  const ultima = () => recentes.at(-1), velha = u => Date.now() - u.t > ATRASO;
  function desenhar() {
    const [agora, mapa, cotas, dia, trinta, maiores, meses] = paineis ||= Array.from({ length: 7 }, () => painel(letra)), u = ultima();
    mapa.item.link = `${MONITOR}bacia/`; bacia(mapa, daBacia, falhouBacia);
    { // agora
      const p = agora, { c, texto } = p; p.comecar('Rio Paraitinga agora', 'Régua da Passarela, no centro');
      if (!u) { p.vazio(falhou ? 'A régua não respondeu agora.' : 'Buscando a leitura…'); p.pronto('Rio Paraitinga agora: sem leitura'); }
      else {
        const k = cotaDe(u.cm), parada = velha(u), antes = recentes.findLast(a => u.t - a.t >= 55 * 6e4), d = antes ? u.cm - antes.cm : 0, porHora = antes ? d / ((u.t - antes.t) / 36e5) : 0, prox = COTAS.findLast(a => a.cm > u.cm);
        texto(`${metros(u.cm)} m`, 52, 420, 800, 220); const nome = parada ? 'Sem leitura recente' : k.nome; p.selo(nome, 60, 470, parada ? '#6f6a61' : k.cor, parada ? '#fff' : k.letra);
        const tend = parada ? 'A régua pode estar sem transmitir.' : !antes ? '' : Math.abs(porHora) < 3 ? '→ Estável na última hora' : porHora > 0 ? `↑ Subindo: ${Math.round(porHora)} cm por hora` : `↓ Descendo: ${Math.round(-porHora)} cm por hora`;
        texto(tend, 60, 630, 700, 48); texto(prox ? `Faltam ${metros(prox.cm - u.cm)} m para ${prox.nome === 'Transbordamento' ? 'o transbordamento' : `a cota de ${prox.nome.toLowerCase()}`}.` : 'O rio está acima da cota de transbordamento.', 60, 700, 600, 42);
        texto(`Leitura das ${hora(u.t)}${parada ? ` de ${quando(u.t, { day: '2-digit', month: '2-digit' })}` : ''}, SP Águas.`, 60, 800, 600, 36, FRACA); texto('É a altura na régua do rio, não da água na praça.', 60, 848, 600, 36, FRACA);
        p.pronto(`Agora: ${metros(u.cm)} m, ${nome.toLowerCase()}`);
      }
    }
    { // as cotas, com o nível de agora ao lado
      const p = cotas, { c, texto } = p, y = cm => 800 - cm / 350 * 560; p.comecar('As cotas do rio', 'O que cada altura da régua significa');
      COTAS.forEach((k, i) => { const de = i ? COTAS[i - 1].cm : 350; c.fillStyle = k.cor; c.beginPath(); c.roundRect(300, y(de) + 2, 90, y(k.cm) - y(de) - 4, 8); c.fill(); const m = (y(de) + y(k.cm)) / 2 + 14; texto(k.nome, 430, m, 800, 42); texto(k.cm ? `a partir de ${metros(k.cm)} m` : `até ${metros(COTAS[i - 1].cm)} m`, 1140, m, 600, 38, FRACA, 'right'); });
      if (u && !velha(u)) { const h = y(Math.min(350, u.cm)); c.fillStyle = TINTA; c.beginPath(); c.moveTo(292, h); c.lineTo(262, h - 18); c.lineTo(262, h + 18); c.fill(); texto('Agora', 250, h - 6, 700, 34, TINTA, 'right'); texto(`${metros(u.cm)} m`, 250, h + 36, 800, 42, TINTA, 'right'); }
      texto('Em situação de risco, siga a Defesa Civil: ligue 199.', 60, 864, 600, 36, FRACA); p.pronto('As cotas do rio: atenção, alerta, emergência e transbordamento');
    }
    const linha = (p, titulo, sub, l, de, marcas, qual) => { // 24 horas e 30 dias
      p.comecar(titulo, sub); if (l.length < 2) { p.vazio(falhouMes ? 'A régua não respondeu agora.' : 'Buscando as leituras…'); p.pronto(titulo); return; }
      const { X: x, Y: y } = grafico(p, l, de, Date.now(), marcas), pico = l.reduce((a, b) => (b.cm > a.cm ? b : a)), fim = l.at(-1);
      bolinha(p, x(fim.t), y(fim.cm)); bolinha(p, x(pico.t), y(pico.cm)); const px = Math.min(810, Math.max(200, x(pico.t))), t = `${metros(pico.cm)} m`; p.fonte(800, 38); const lt = p.c.measureText(t).width; p.c.fillStyle = 'rgba(251,247,238,.9)'; p.c.fillRect(px - lt / 2 - 8, y(pico.cm) - 62, lt + 16, 42); p.texto(t, px, y(pico.cm) - 28, 800, 38, TINTA, 'center');
      p.texto(qual(pico, fim), 60, 864, 600, 36, FRACA); p.pronto(`${titulo}: o ponto mais alto foi ${metros(pico.cm)} m, ${quando(pico.t, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`);
    };
    const n = Date.now(), h24 = n - 24 * 36e5, d30 = n - 30 * 864e5;
    linha(dia, 'Últimas 24 horas', 'Nível do rio na régua', mes.filter(a => a.t >= h24), h24, [22, 16, 10, 4].map(k => ({ t: n - k * 36e5, nome: hora(n - k * 36e5) })), (a, b) => `Mais alto: ${metros(a.cm)} m, às ${hora(a.t)}. Agora: ${metros(b.cm)} m.`);
    const horas = new Map(); for (const a of mes) { const k = Math.floor(a.t / 36e5), b = horas.get(k); if (!b || a.cm > b.cm) horas.set(k, a); } // o mais alto de cada hora
    linha(trinta, 'Últimos 30 dias', 'O nível mais alto de cada hora', [...horas.values()].filter(a => a.t >= d30), d30, [27, 20, 13, 6].map(k => ({ t: n - k * 864e5, nome: quando(n - k * 864e5, { day: '2-digit', month: '2-digit' }) })), a => `Mais alto: ${metros(a.cm)} m, em ${quando(a.t, { day: '2-digit', month: '2-digit' })}, às ${hora(a.t)}.`);
    { // as maiores cheias
      const p = maiores, { c, texto } = p, l = cheias && [...cheias.recessao.eventos].sort((a, b) => b.pico - a.pico).slice(0, 7); p.comecar('As maiores cheias', cheias ? `Os picos mais altos na régua desde ${cheias.desde}` : '');
      if (!l) { p.vazio(falhouMes ? 'O histórico não veio agora.' : 'Buscando o histórico…'); p.pronto('As maiores cheias'); }
      else {
        const W = 620 / l[0].pico; l.forEach((e, i) => { const y = 236 + i * 78, d = new Date(`${e.data.slice(0, 10)}T12:00:00Z`); texto(d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace(/ de /g, ' ').replace('.', ''), 330, y + 42, 700, 38, TINTA, 'right'); c.fillStyle = AGUA; c.beginPath(); c.roundRect(356, y + 6, e.pico * W, 48, [0, 8, 8, 0]); c.fill(); texto(`${metros(e.pico)} m`, 372 + e.pico * W, y + 44, 800, 38); });
        c.fillStyle = TINTA; for (let y = 236; y < 780; y += 26) c.fillRect(356 + 312 * W - 2, y, 4, 15); texto(`Linha tracejada: transbordamento, ${metros(312)} m.`, 60, 818, 600, 36, FRACA); texto('Fonte: Monitor dos Rios. Não inclui a enchente de 2010.', 60, 864, 600, 36, FRACA);
        p.pronto(`As maiores cheias desde ${cheias.desde}: a maior chegou a ${metros(l[0].pico)} m`);
      }
    }
    { // os meses em que o rio sobe
      const p = meses, { c, texto } = p, l = cheias?.sazonal; p.comecar('Quando o rio sobe', l ? `Em quantos dos ${Math.max(...l.map(m => m.anos))} anos ele chegou ao alerta, mês a mês` : '');
      if (!l) { p.vazio(falhouMes ? 'O histórico não veio agora.' : 'Buscando o histórico…'); p.pronto('Quando o rio sobe'); }
      else {
        const max = Math.max(...l.map(m => m.anos)), ord = [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6].map(n => l.find(m => m.mes === n)); c.fillStyle = LINHA; c.fillRect(60, 740, 1080, 3);
        ord.forEach((m, i) => { const x = 60 + i * 90, h = m.alerta / max * 440; if (m.alerta) { c.fillStyle = AGUA; c.beginPath(); c.roundRect(x + 14, 740 - h, 62, h, [8, 8, 0, 0]); c.fill(); } texto(String(m.alerta), x + 45, 740 - h - 16, 800, 38, m.alerta ? TINTA : FRACA, 'center'); texto(['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][m.mes - 1], x + 45, 790, 600, 36, FRACA, 'center'); });
        texto(`Régua da Passarela, desde ${cheias.desde}. Fonte: Monitor dos Rios.`, 60, 864, 600, 36, FRACA); p.pronto('Quando o rio sobe: os meses em que ele mais chegou ao alerta');
      }
    }
  }
  const quadroRio = { nome: 'Rio Paraitinga', itens: () => { if (!paineis) desenhar(); return paineis.map(p => p.item); }, dica: 'Arraste para girar os painéis e toque num para ver grande', espera: () => '', link: MONITOR, textoLink: '↗ Painel completo' };
  async function lerBacia() { try { daBacia = await lerVarias(REGUAS.map(r => r.id), 6); falhouBacia = false; } catch (e) { falhouBacia = true; console.warn('Rio sem as réguas da bacia:', e); } }
  async function atualizar() { pedi = performance.now(); if (paineis) await lerBacia(); try { const l = await ler(6); if (l.length) recentes = l; falhou = false; } catch (e) { falhou = true; console.warn('Rio sem a leitura:', e); } if (paineis) desenhar(); }
  // os 30 dias e as cheias só vêm quando alguém abre os painéis
  async function historico() {
    if (performance.now() - pediMes < (falhouMes ? 20e3 : 2 * RELER)) return; pediMes = performance.now(); falhouMes = false;
    await Promise.all([lerBacia(), ler(30 * 24).then(l => { mes = l; if (l.length && !(l.at(-1).t < ultima()?.t)) recentes = l.filter(a => a.t > Date.now() - 6 * 36e5); }), cheias ? null : fetch(`${MONITOR}estatisticas.json`).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }).then(d => { if (d.recessao?.eventos?.length && d.sazonal?.length === 12) cheias = d; })]
      .map(p => Promise.resolve(p).catch(e => { falhouMes = true; console.warn('Rio sem o histórico:', e); }))); desenhar();
  }
  const dista = p => Math.hypot(p.x - LUGAR.x, p.z - LUGAR.z);
  return {
    grupo: g, botao, obstaculos: [{ ...LUGAR, r: .75 }], diante: [LUGAR.x - .907 * 2.4, LUGAR.z - .421 * 2.4],
    get ultima() { return ultima(); },
    abrir(distancia) { circulo.abrir(quadroRio, distancia); historico(); },
    perto: p => dista(p) < PERTO,
    quadro(dt, p, solta) {
      if ((vez += dt) > .3) { vez = 0; const d = dista(p); convite.hidden = solta || circulo.aberta || d > PERTO; if (d < LONGE && !document.hidden && performance.now() - pedi > (falhou ? 30e3 : RELER)) atualizar(); }
      const u = ultima(); if (!u) return; const quer = Math.min(ALTO, u.cm / 100); if (Math.abs(mostra - quer) < .001 && agua.visible) return;
      mostra += (quer - mostra) * (1 - Math.exp(-dt * 1.5)); agua.visible = mostra > .01; agua.scale.y = Math.max(.01, mostra); agua.position.set(X, .16 + mostra / 2, 0); // a água sobe até o nível de agora
    },
  };
}
