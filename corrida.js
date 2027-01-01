// A corrida pelas ruas, de uma a quatro pessoas, no carrinho, no jipe ou no Fusca; quem larga sozinho corre contra três pilotos do jogo (rivais.js): sai da beira da praça, desce a R. Barão do Paraitinga, vai pela R. Domingues de Castro até os Quatro Cantos e volta pela
// R. Monsenhor Ignácio Gioia. Cada aparelho dirige o seu carro e marca o seu tempo; os carros dos outros passam um pelo outro, sem bater.
// O plano grátis do Supabase entrega 100 mensagens por segundo e 2 milhões por mês, contando uma por pessoa que recebe (e não pode ser estourado: é o mesmo do portal). Por isso:
// o convite e o resultado vão pela sala do passeio (sala.js), bem de vez em quando; as posições, por um canal só de quem corre, poucas por segundo; e quem assiste recebe um resumo.
import * as THREE from 'three';
import { rotular } from './icones.js';
import { conectar, SUFIXO } from './presenca.js';
import { emBarao, naGioia, CRUZA } from './barao.js';
import { rivais, trajeto } from './rivais.js';

const VAGAS = 4, CHAVE = 'praca-corrida-recorde', CONTA = 3.4, PASSOU = 4.6, SOME = 6, ESPERA = 180, SOBRA = 60, TUDO = 300; // segundos: da largada ao "já"; sem notícia de alguém; de sala de espera; depois do primeiro chegar; de corrida, no máximo
const RITMO = [0, 1, 5, 4, 3.3], RESUMO = 1500, CORES = ['#1f74c9', '#1b9b5a', '#8b3fc0', '#e0b012']; // posições por segundo, conforme quantos correm; ms entre os resumos de quem assiste
// por onde se passa, na ordem; o último é a chegada, que é a mesma linha da largada
const LINHA = [-2, 17], PONTOS = [[-3, 5.5], [9, 0], [32, 0], [55, 0], [78, 0], [CRUZA, 5], [CRUZA, 32], [CRUZA, 62], [CRUZA, 92], [CRUZA, 120]].map(q => emBarao(...q)).concat([naGioia(94, 0), naGioia(68, 0), naGioia(40, 0), naGioia(12, 0), naGioia(-14, -2)], [[-16, 110], [-16, 86], [-12, 63], [-3, 40], LINHA].map(q => emBarao(...q)));
const VOLTA = [emBarao(...LINHA), ...PONTOS], ANDADO = VOLTA.reduce((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - VOLTA[i - 1][0], p[1] - VOLTA[i - 1][1]) : 0], []), INTEIRA = ANDADO.at(-1); // metros da largada a cada marco
export const percurso = { pontos: PONTOS, metros: INTEIRA };
const RUMO = Math.atan2(PONTOS[0][0] - VOLTA[0][0], PONTOS[0][1] - VOLTA[0][1]), lim = (v, a, b) => Math.max(a, Math.min(b, v)), giro = a => Math.atan2(Math.sin(a), Math.cos(a)), agora = () => performance.now();
const vaga = i => { const d = 1.6 + Math.floor(i / 2) * 1.7, l = i % 2 ? -.6 : .6; return [VOLTA[0][0] - Math.sin(RUMO) * d + Math.cos(RUMO) * l, VOLTA[0][1] - Math.cos(RUMO) * d - Math.sin(RUMO) * l]; }; // dois a dois, atrás da linha
const tempo = s => `${Math.floor(s / 60)}:${(Math.floor(s * 10) / 10 % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
export const correu = () => ler() > 0; // já terminou alguma corrida neste aparelho (caderninho.js)
const ler = () => { try { return Number(localStorage.getItem(CHAVE)) || 0; } catch { return 0; } }, gravar = n => { try { localStorage.setItem(CHAVE, n); } catch { /* sem guardar */ } };
const num = (v, m) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= m, texto = v => typeof v === 'string' && v.length > 0 && v.length < 40;
// quanto alguém já andou da volta: até o marco que falta, descontada a distância dele
const quanto = (m, x, z) => m >= PONTOS.length ? INTEIRA : ANDADO[m + 1] - Math.min(ANDADO[m + 1] - ANDADO[m], Math.hypot(PONTOS[m][0] - x, PONTOS[m][1] - z));
// o lugar a d metros da largada, e o rumo da rua ali
function naVolta(d) { d = lim(d, 0, INTEIRA); let i = 1; while (i < ANDADO.length - 1 && ANDADO[i] < d) i++; const a = VOLTA[i - 1], b = VOLTA[i], k = (d - ANDADO[i - 1]) / (ANDADO[i] - ANDADO[i - 1]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])]; }

// voo: os brinquedos (brinquedos.js); eu: o passeio (passeio.js); altura(x, z): o chão; ruas(): promessa das ruas do centro montadas, ou null se este aparelho não as monta; chegarPerto(): leva o boneco até o carrinho
export function corridaDeRua(cena, casca, { voo, eu, altura, ruas, chegarPerto }) {
  const novo = (tag, classe, dentro) => { const o = document.createElement(tag); o.className = classe; if (tag === 'button') o.type = 'button'; dentro?.append(o); return o; };
  const placar = novo('p', 'jogo-placar argolas-placar corrida-placar'), recado = novo('p', 'jogo-placar argolas-placar corrida-recado'), conta = novo('p', 'corrida-conta', casca.base.parentElement); recado.setAttribute('role', 'status'); conta.setAttribute('role', 'status'); placar.hidden = recado.hidden = conta.hidden = true; casca.aqui.before(placar, recado);
  const convite = novo('div', 'vista-projetor corrida-convite', casca.aqui), aceitar = novo('button', 'chip principal', convite), recusar = novo('button', 'chip', convite); convite.hidden = true; rotular(recusar, 'fechar', 'Agora não');
  const botao = novo('button', 'chip corrida-botao'); botao.hidden = true; voo.caixa?.append(botao);
  let prova = null, chamado = null, some = 0, t = 0, canal = null, banco = null, malhas = null, ocupado = false, outra = null, mudos = new Set(); // prova: a minha corrida; chamado: a de outra pessoa, que posso aceitar; outra: a que estou só assistindo
  const carros = new Map(), livres = [], v = new THREE.Vector3(); // carros: id → { m, x, z, ... } os dos outros, na tela
  const dizer = (s, q = 5) => { recado.textContent = s; recado.hidden = false; some = q; }, quem = id => { const n = nome(id); return n === 'Um visitante' ? 'um visitante' : n; }, nome = id => (id === eu.id ? 'Você' : eu.pessoas().find(p => p.id === id)?.nome || 'Um visitante'), noCarro = () => voo.dentro && voo.em?.tipo === 'carro';
  const trilho = trajeto(VOLTA[0]), pilotos = rivais({ voo, cena, altura, trilho, vaga, rumo: RUMO }), soVale = () => prova?.q.length === 1, MARCAS = ANDADO.map(d => d / INTEIRA * trilho.metros); // MARCAS: a quantos metros do trilho fica cada marco
  voo.sentido = (x, z) => { const d = trilho.onde(x, z, 0, trilho.metros - 1), q = trilho.em(d); return Math.hypot(q.x - x, q.z - z) < 6 ? q.r : null; };
  // o painel: o lugar, o tempo, a velocidade e a volta inteira numa barra, com todo mundo nela
  const painel = novo('div', 'corrida-painel'), pLugar = novo('b', 'lugar', painel), pTempo = novo('span', 'tempo', painel), pVel = novo('span', 'vel', painel), barra = novo('div', 'barra', painel), pontos = new Map(); painel.hidden = true; painel.setAttribute('role', 'timer'); casca.aqui.before(painel);
  const final = novo('div', 'corrida-final'), fTitulo = novo('h3', '', final), fLista = novo('ol', '', final), fNota = novo('p', '', final); final.hidden = true; final.setAttribute('role', 'status'); casca.base.parentElement.append(final);
  function pintar(o, s, fim) {
    const lugar = o.findIndex(q => q.id === eu.id) + 1, a = `${lugar}º`, b = tempo(fim ? prova.tempos.get(eu.id) : s), c = `${Math.round(Math.abs(voo.vel) * 10)} km/h`; if (pLugar.textContent !== a) { pLugar.textContent = a; pLugar.dataset.de = `/${o.length}`; if (prova.lugar && !fim && s > 3) { pLugar.classList.remove('subiu', 'caiu'); void pLugar.offsetWidth; pLugar.classList.add(lugar < prova.lugar ? 'subiu' : 'caiu'); } prova.lugar = lugar; } if (pTempo.textContent !== b) pTempo.textContent = b; if (pVel.textContent !== c) pVel.textContent = c;
    for (const q of o) { let e = pontos.get(q.id); if (!e) { e = novo('i', q.id === eu.id ? 'eu' : '', barra); e.style.background = q.id === eu.id ? '' : q.cor || carros.get(q.id)?.m.cor || '#fff'; pontos.set(q.id, e); } e.style.left = `${(lim(q.f < Infinity ? 1 : q.d / (soVale() ? trilho.metros : INTEIRA), 0, 1) * 100).toFixed(1)}%`; } painel.hidden = false;
  }
  function mostrarFinal(o, nota) {
    const meu = o.findIndex(q => q.id === eu.id); fTitulo.textContent = meu === 0 ? 'Vitória!' : meu > 0 ? `${meu + 1}º lugar` : 'Fim da corrida'; fLista.replaceChildren(...o.map((q, i) => { const li = document.createElement('li'), n = document.createElement('b'), s = document.createElement('span'); li.className = q.id === eu.id ? 'eu' : ''; n.textContent = `${i + 1}º ${q.nome || nome(q.id)}`; s.textContent = q.f < Infinity ? tempo(q.f) : 'não chegou'; li.append(n, s); return li; })); fNota.textContent = nota; fNota.hidden = !nota; final.classList.toggle('ganhou', meu === 0 && o.length > 1); final.hidden = false; recado.hidden = true;
  }
  const limparPainel = () => { painel.hidden = final.hidden = true; for (const e of pontos.values()) e.remove(); pontos.clear(); pLugar.textContent = ''; };
  const mandar = p => eu.correr({ ...p }), ativos = () => prova.q.filter(id => id === eu.id || !prova.fora.has(id));

  // ---------- os carros dos outros ----------
  function carroDe(id, qual = '') {
    let c = carros.get(id); if (c && qual && qual !== c.m.qual) { tirar(id); c = null; } if (c) return c; qual ||= 'carro'; if (carros.size >= VAGAS) return null;
    const usadas = [...carros.values()].map(q => q.m.cor), cor = CORES.find(q => !usadas.includes(q)); let m = livres.find(q => q.cor === cor && q.qual === qual); if (m) livres.splice(livres.indexOf(m), 1); else { m = voo.fantasma(cor, qual); m.cor = cor; m.qual = qual; cena.add(m.g); }
    m.g.visible = true; c = { m, id, x: 0, z: 0, r: 0, v: 0, h: 0, novo: true, visto: agora(), quando: agora(), marco: 0, d: 0, lado: 0 }; carros.set(id, c); return c;
  }
  function tirar(id) { const c = carros.get(id); if (!c) return; c.m.g.visible = false; livres.push(c.m); carros.delete(id); const b = eu.boneco(id); if (b) { b.guiando = false; voo.crescer(b.grupo); } }
  const limparCarros = () => { for (const id of [...carros.keys()]) tirar(id); };
  function desenhar(c, dt) {
    const age = Math.min(.7, (agora() - c.quando) / 1000), { g, rodas, chave } = c.m; let x, z, r;
    if (c.assiste) { c.d += (c.quer + c.v * Math.min(2.5, (agora() - c.quando) / 1000) - c.d) * Math.min(1, dt * 3); const [a, b, q] = naVolta(c.d); c.lado += (c.ladoQuer - c.lado) * Math.min(1, dt * 2); x = a + Math.cos(q) * c.lado; z = b - Math.sin(q) * c.lado; r = q; }
    else { x = c.px + Math.sin(c.pr) * c.v * age; z = c.pz + Math.cos(c.pr) * c.v * age; r = c.pr; }
    const longe = Math.hypot(x - c.x, z - c.z) > 9, k = c.novo || longe ? 1 : 1 - Math.exp(-dt * (c.assiste ? 12 : 9)); c.novo = false; c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.r += giro(r - c.r) * Math.min(1, longe ? 1 : dt * 8);
    const chao = altura(c.x, c.z); if (Number.isFinite(chao)) c.y = c.y === undefined || Math.abs(chao - c.y) > 1.5 ? chao : c.y + (chao - c.y) * Math.min(1, dt * 14); c.sobe = (c.sobe || 0) + (c.h - (c.sobe || 0)) * Math.min(1, dt * 10);
    g.position.set(c.x, (c.y || 0) + c.sobe, c.z); g.rotation.set(0, c.r, 0); for (const q of rodas) { q.roda.rotation.x += c.v * dt / q.raio / g.scale.x; q.eixo.rotation.y = 0; } chave.rotation.x -= c.v * dt * 1.2;
    const b = eu.boneco(c.id); if (b) { b.guiando = true; voo.sentar(b.grupo, c.m); b.posicao.set(c.x, g.position.y, c.z); }
  }

  // ---------- a linha, os arcos e a seta: só para quem está correndo ----------
  function montar() {
    const arco = (cor, o) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.3, .13, 8, 30, Math.PI), new THREE.MeshBasicMaterial({ color: cor, transparent: o < 1, opacity: o, depthWrite: o === 1 })); m.visible = false; cena.add(m); return m; };
    const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#15161a' : '#fbfaf4'; g.fillRect(i * 8, j * 8, 8, 8); }
    const mapa = new THREE.CanvasTexture(c); mapa.colorSpace = THREE.SRGBColorSpace; mapa.magFilter = THREE.NearestFilter;
    const linha = new THREE.Group(), chao = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 1.3, 10, 3).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: mapa, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), y0 = altura(...VOLTA[0]);
    linha.position.set(VOLTA[0][0], y0, VOLTA[0][1]); linha.rotation.y = RUMO; linha.updateMatrixWorld(); const p = chao.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(linha.matrixWorld); const h = altura(v.x, v.z); p.setY(i, (Number.isFinite(h) ? h - y0 : 0) + .04); } chao.receiveShadow = true; linha.add(chao);
    const faixa = new THREE.Mesh(new THREE.BoxGeometry(5.3, .66, .06), new THREE.MeshBasicMaterial({ map: mapa })); faixa.position.y = 3.3; linha.add(faixa); for (const l of [-2.65, 2.65]) { const pau = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 3.7, 8), new THREE.MeshLambertMaterial({ color: '#d8342c' })); pau.position.set(l, 1.85, 0); linha.add(pau); } linha.visible = false; cena.add(linha);
    const ponta = new THREE.Shape([[0, .26], [.2, -.1], [0, -.02], [-.2, -.1]].map(q => new THREE.Vector2(...q))), seta = new THREE.Mesh(new THREE.ShapeGeometry(ponta).rotateX(Math.PI / 2 - .35), new THREE.MeshBasicMaterial({ color: '#ffc21a', side: THREE.DoubleSide })); /* deitada, para apontar sem tapar a rua */ seta.visible = false; cena.add(seta); malhas = { arcos: [arco('#ffc21a', 1), arco('#ffffff', .4)], linha, seta };
  }
  function arrumar() { malhas.arcos.forEach((a, k) => { const i = prova.marco + k; a.visible = prova.fase === 'corre' && i < PONTOS.length - 1; if (!a.visible) return; const [x, z] = PONTOS[i], de = VOLTA[i], ate = PONTOS[i + 1]; a.position.set(x, altura(x, z) || 0, z); a.rotation.y = Math.atan2(ate[0] - de[0], ate[1] - de[1]); }); }

  // ---------- o canal de quem corre ----------
  async function ligarCanal(c) {
    try {
      banco = await conectar(); if (prova?.c !== c || canal) return;
      canal = banco.channel(`jogo3d-corrida${SUFIXO}-${c}`); canal.on('broadcast', { event: 'p' }, ({ payload: p }) => aoAndar(c, p)).subscribe();
    } catch (e) { console.warn('Corrida sem conexão:', e); }
  }
  const desligarCanal = () => { if (canal) banco.removeChannel(canal); canal = null; };
  function aoAndar(c, p) { // vem de fora: confere tudo antes de usar
    if (prova?.c !== c || !p || p.i === eu.id || !prova.q.includes(p.i) || !Array.isArray(p.p) || !num(p.p[0], 500) || !num(p.p[1], 500) || !num(p.r, 1e4) || !num(p.v, 25) || !num(p.h, 12) || !Number.isInteger(p.m) || p.m < 0 || p.m > PONTOS.length) return;
    const q = carroDe(p.i, ['carro', 'jipe', 'fusca'].includes(p.k) ? p.k : ''); if (!q) return; prova.fora.delete(p.i); [q.px, q.pz] = p.p; q.pr = p.r; q.v = p.v; q.h = p.h; q.marco = p.m; q.quando = q.visto = agora(); if (num(p.f, 900) && p.f > 15 && p.m === PONTOS.length && !prova.tempos.has(p.i)) { prova.tempos.set(p.i, p.f); prova.primeiro ??= agora(); if (prova.fase === 'corre' && !prova.tempos.has(eu.id)) dizer(`${nome(p.i)} chegou em ${tempo(p.f)}!`, 4); }
  }
  function avisarPosicao() {
    const quantos = ativos().length, acabou = prova.tempos.has(eu.id); if (!canal || quantos < 2 || agora() - prova.mandou < 1000 / (acabou ? 1 : RITMO[quantos])) return; prova.mandou = agora();
    const { pos, vai, rumo } = voo.em, chao = altura(pos.x, pos.z), r = q => Math.round(q * 100) / 100; canal.send({ type: 'broadcast', event: 'p', payload: { i: eu.id, p: [r(pos.x), r(pos.z)], r: r(giro(Math.abs(voo.vel) > 1 ? vai ?? rumo : rumo)), v: r(lim(voo.vel, -25, 25)), h: Number.isFinite(chao) ? r(lim(pos.y - chao, 0, 10)) : 0, m: prova.marco, k: voo.em.qual, ...(acabou && { f: prova.tempos.get(eu.id) }) } });
  }

  // ---------- chamar, entrar, largar ----------
  const alinhar = () => { const i = prova.q.indexOf(eu.id), so = soVale(), [x, z] = vaga(so ? VAGAS - 1 : Math.max(0, i)); /* contra os pilotos do jogo, larga atrás */ voo.por(x, z, RUMO); if (so) pilotos.alinhar(); else pilotos.guardar(); prova.posto = i; voo.prova = 'parado'; };
  function abrirProva(c, q, dono) { chamado = outra = null; limparCarros(); prova = { c, q, dono, fase: 'espera', desde: agora(), avisou: 0, mandou: 0, marco: 0, posto: -1, fora: new Set(), tempos: new Map(), primeiro: undefined }; if (!malhas) montar(); malhas.linha.visible = true; mostrarFila(); ligarCanal(c); }
  function mostrarFila() { const outros = prova.q.filter(id => id !== eu.id); dizer(prova.dono === eu.id ? (outros.length ? `${outros.map(nome).join(', ')} ${outros.length > 1 ? 'vão' : 'vai'} correr. Toque em Largar!` : 'Chamei quem está na praça. Espere alguém entrar, ou largue já contra três pilotos do jogo.') : `Esperando ${quem(prova.dono)} dar a largada. ${prova.q.length} na linha.`, 1e6); }
  function sairDaProva(aviso, s) { if (!prova) return; const p = prova; prova = null; voo.prova = null; desligarCanal(); limparCarros(); pilotos.guardar(); limparPainel(); malhas.linha.visible = malhas.seta.visible = false; for (const a of malhas.arcos) a.visible = false; placar.hidden = conta.hidden = recado.hidden = true; if (aviso) dizer(aviso, s); if (p.fase !== 'fim') mandar({ t: p.dono === eu.id && p.fase === 'espera' ? 'cancela' : 'sai', c: p.c }); }
  async function irParaOCarro() {
    if (noCarro()) return true; if (eu.gigante) { dizer('Saia do bonecão para poder correr.'); return false; }
    if (voo.dentro) voo.descer(); await chegarPerto(); if (!voo.subir('carro')) return false;
    for (let i = 0; i < 60 && !voo.dirige; i++) await new Promise(ok => setTimeout(ok, 100)); return voo.dirige;
  }
  async function preparar() { // as ruas do centro chegam depois de o jogo abrir
    const r = ruas(); if (!r) { dizer('A corrida usa as ruas do centro, que estão desligadas neste aparelho.', 7); return false; } dizer('Preparando a pista…', 1e6); await r; recado.hidden = true; return irParaOCarro();
  }
  async function chamar() {
    if (ocupado || prova) return; if (chamado) { entrar(); return; } if (outra?.n > 1 && agora() - outra.quando < 7000) { dizer('Já tem uma corrida na rua. Espere ela acabar.'); return; }
    ocupado = true; try { if (await preparar() && !prova) { if (chamado) { ocupado = false; entrar(); return; } abrirProva(Math.random().toString(36).slice(2, 10), [eu.id], eu.id); } } finally { ocupado = false; }
  }
  async function entrar() {
    const q = chamado; if (ocupado || prova || !q) return; ocupado = true; convite.hidden = true;
    try { if (!await preparar()) return; if (!chamado || chamado.c !== q.c) { dizer('Essa corrida já largou ou foi cancelada.'); return; } q.pediu = agora(); mandar({ t: 'quero', c: q.c, para: q.dono }); dizer('Entrando na corrida…', 6); } finally { ocupado = false; }
  }
  function largar() { if (prova?.dono !== eu.id || prova.fase !== 'espera') return; mandar({ t: 'larga', c: prova.c, q: prova.q }); contar(); }
  function contar() { prova.fase = 'larga'; prova.parte = agora() + CONTA * 1000; dizer('Toque no Turbo quando aparecer o 1: largada perfeita!', CONTA); prova.marco = prova.longe = prova.semAvancar = 0; prova.lado = 0; for (const id of prova.q) if (id !== eu.id) prova.fora.delete(id); }
  aceitar.addEventListener('click', () => { aceitar.blur(); entrar(); }); recusar.addEventListener('click', () => { recusar.blur(); if (chamado) mudos.add(chamado.c); chamado = null; });
  botao.addEventListener('click', () => { botao.blur(); if (!prova || prova.fase === 'fim') { if (prova) sairDaProva(); chamar(); } else if (prova.fase === 'espera') largar(); else if (prova.fase === 'corre') voltarAPista(); });
  function voltarAPista() { const q = trilho.em(lim(prova.longe || 0, 0, Math.max(0, MARCAS[Math.min(prova.marco + 1, MARCAS.length - 1)] - 3))); voo.por(q.x, q.z, q.r); prova.semAvancar = 0; } // no ponto mais adiantado a que já chegou

  // o que chega pela sala. id: de quem (sala.js já conferiu que está na praça e não está bloqueado)
  function receber(id, p) {
    if (!p || !texto(p.c)) return; const lista = Array.isArray(p.q) && p.q.length <= VAGAS && p.q.every(texto) ? p.q : null, minha = prova?.c === p.c;
    if (p.t === 'chama' && lista?.[0] === id) {
      if (minha) { if (prova.dono !== id || prova.fase !== 'espera') return; if (!lista.includes(eu.id)) return; const mudou = prova.q.join() !== lista.join(); prova.q = lista; prova.visto = agora(); if (mudou) { for (const c of [...carros.keys()]) if (!lista.includes(c)) tirar(c); mostrarFila(); alinhar(); } return; }
      if (chamado?.c === p.c && lista.includes(eu.id) && noCarro()) { abrirProva(p.c, lista, id); prova.visto = agora(); return; }
      if (chamado?.pediu && lista.includes(eu.id)) { mandar({ t: 'sai', c: p.c }); chamado = null; return; } // desceu do carrinho antes de entrar
      if (prova?.fase === 'espera' && prova.dono === eu.id && prova.q.length === 1 && id < eu.id) { sairDaProva(); chamado = { c: p.c, dono: id, q: lista, quando: agora() }; entrar(); return; } // os dois chamaram ao mesmo tempo: fica a corrida de um só
      if (prova && prova.fase !== 'fim' || mudos.has(p.c)) return; if (lista.length >= VAGAS && !lista.includes(eu.id)) { if (chamado?.c === p.c) chamado = null; return; }
      chamado = { ...(chamado?.c === p.c ? chamado : {}), c: p.c, dono: id, q: lista, quando: agora() };
    } else if (p.t === 'quero' && minha && prova.dono === eu.id && prova.fase === 'espera') { if (!prova.q.includes(id) && prova.q.length < VAGAS) { prova.q = [...prova.q, id]; alinhar(); } prova.avisou = 0; mostrarFila(); }
    else if (p.t === 'larga') { if (minha && prova.dono === id && prova.fase === 'espera' && lista?.includes(eu.id)) { prova.q = lista; alinhar(); contar(); } else if (chamado?.c === p.c) { if (chamado.pediu) dizer('Essa corrida já largou. Chame a próxima!'); chamado = null; } }
    else if (p.t === 'cancela') { if (minha && prova.dono === id) { prova.fase = 'fim'; sairDaProva(`${nome(id)} cancelou a corrida.`); } else if (chamado?.c === p.c && chamado.dono === id) chamado = null; }
    else if (p.t === 'sai' && minha) saiu(id);
    else if (p.t === 'onde' && !minha && Array.isArray(p.q) && p.q.length <= VAGAS) { // o resumo, para quem assiste
      if (prova && prova.fase !== 'fim') return; if (prova) sairDaProva(); chamado = null; outra = { c: p.c, n: p.q.length, quando: agora() };
      for (const e of p.q) { if (!Array.isArray(e) || !texto(e[0]) || e[0] === eu.id || !num(e[1], 2000) || !num(e[2], 25) || !num(e[3], 6) || !eu.boneco(e[0])) continue; const c = carroDe(e[0]); if (!c) continue; if (c.novo) c.d = e[1]; c.assiste = true; c.quer = e[1]; c.v = Math.max(0, e[2]); c.ladoQuer = lim(e[3], -2.6, 2.6); c.quando = c.visto = agora(); }
    } else if (p.t === 'fim' && !minha && Array.isArray(p.r) && p.r.length && texto(p.r[0][0]) && num(p.r[0][1], 900)) { if (outra?.c === p.c) { limparCarros(); outra = null; if (!prova && p.r.length > 1) dizer(`${nome(p.r[0][0])} ganhou a corrida de carrinho, em ${tempo(p.r[0][1])}!`, 7); } }
  }
  function saiu(id) {
    if (!prova || !prova.q.includes(id) || id === eu.id) return; tirar(id); const n = nome(id);
    if (prova.fase === 'espera') { if (id === prova.dono) { prova.fase = 'fim'; sairDaProva('Quem chamou a corrida saiu.'); return; } if (prova.dono === eu.id) { prova.q = prova.q.filter(q => q !== id); alinhar(); prova.avisou = 0; mostrarFila(); } return; }
    if (!prova.fora.has(id) && !prova.tempos.has(id)) { prova.fora.add(id); if (prova.fase !== 'fim') dizer(`${n} saiu da corrida.`, 3); }
  }
  // a chegada: cada um com o seu tempo; quem não chegou fica por último
  const meuMetro = () => { const { x, z } = voo.em.pos, m = prova.marco; if (m >= PONTOS.length) return trilho.metros; if (!m && (x - VOLTA[0][0]) * Math.sin(RUMO) + (z - VOLTA[0][1]) * Math.cos(RUMO) < 0) return -3.3; const d = trilho.onde(x, z, Math.max(0, MARCAS[m] - 12), Math.min(trilho.metros - 1, MARCAS[m + 1] + 6)), q = trilho.em(d); prova.lado = (x - q.x) * Math.cos(q.r) - (z - q.z) * Math.sin(q.r); return d; };
  const ordem = () => soVale() && pilotos.ativos ? [{ id: eu.id, f: prova.tempos.get(eu.id) ?? Infinity, d: prova.metro ?? 0 }, ...pilotos.lista.map(c => ({ id: c.id, nome: c.nome, cor: c.cor, f: c.tempo ?? Infinity, d: c.d }))].sort((a, b) => a.f - b.f || b.d - a.d) : [...prova.q].map((id, i) => ({ id, i, f: prova.tempos.get(id) ?? Infinity, d: id === eu.id ? quanto(prova.marco, voo.em.pos.x, voo.em.pos.z) : carros.has(id) ? quanto(carros.get(id).marco, carros.get(id).x, carros.get(id).z) : 0 })).sort((a, b) => a.f - b.f || b.d - a.d || a.i - b.i);
  function encerrar() {
    const o = ordem(), chegaram = o.filter(q => q.f < Infinity), meu = prova.tempos.get(eu.id); prova.fase = 'fim'; prova.acabou = agora(); voo.prova = null; placar.hidden = true; malhas.seta.visible = false; for (const a of malhas.arcos) a.visible = false; painel.hidden = true;
    if (ativos()[0] === eu.id && prova.q.length > 1 && chegaram.length) mandar({ t: 'fim', c: prova.c, r: chegaram.map(q => [q.id, q.f]) }); if (prova.q.length === 1) { mandar({ t: 'fim', c: prova.c, r: [[eu.id, meu || TUDO]] }); const s = (agora() - prova.parte) / 1000; mostrarFinal([{ id: eu.id, f: meu ?? Infinity }, ...pilotos.lista.map(c => ({ id: c.id, nome: c.nome, f: pilotos.chegada(c, s) }))].sort((a, b) => a.f - b.f), meu ? (prova.melhor ? 'Seu novo recorde!' : `Seu recorde: ${tempo(ler())}`) : ''); return; }
    mostrarFinal(o, prova.melhor ? 'Seu novo recorde!' : '');
  }

  return {
    filmados: () => [...[...pilotos.lista.map(c => c.g), ...[...carros.values()].map(c => c.m.g)].map(grupo => ({ grupo, tudo: true })), ...(malhas ? [...malhas.arcos, malhas.linha, malhas.seta] : []).map(grupo => ({ grupo, tudo: false }))], // para o vídeo (video.js): os carros dos outros e os arcos
    receber, percurso, abrirVista(p) { for (const c of pilotos.lista) c.g.visible = c.g.position.distanceTo(p) > 1.25; for (const c of carros.values()) c.m.g.visible = c.m.g.position.distanceTo(p) > 1.25; }, /* quem passa colado na câmera não tapa a pista */ get foco() { return ocupado || !!prova && prova.fase !== 'fim'; } /* o aparelho trabalha só para a pista */, get prova() { return prova; }, get chamado() { return chamado; }, carros, chamar, entrar, largar,
    quadro(dt) {
      t += dt; const g = agora(), dirige = voo.dirige; if (!recado.hidden && (some -= dt) < 0) recado.hidden = true;
      if (chamado && g - chamado.quando > 12000) { chamado = null; }
      if (outra && g - outra.quando > SOME * 1000) { outra = null; if (!prova) limparCarros(); }
      if (prova && !noCarro()) sairDaProva(prova.fase === 'fim' ? '' : 'Você saiu da corrida.');
      if (prova) {
        const p = voo.em?.pos, aqui = new Set(eu.pessoas().map(q => q.id)); if (dirige && prova.posto < 0) alinhar();
        for (const id of prova.q) if (id !== eu.id && !prova.fora.has(id)) { const c = carros.get(id); if (!aqui.has(id) || (prova.fase === 'corre' && !prova.tempos.has(id) && g - Math.max(c?.visto || 0, prova.parte) > SOME * 1000)) { if (prova.fase !== 'fim') saiu(id); if (!prova) return; } }
        if (prova.fase === 'espera') {
          prova.q.forEach((id, i) => { if (id === eu.id) return; const c = carroDe(id), [x, z] = vaga(i); if (c) { c.px = x; c.pz = z; c.pr = RUMO; c.v = c.h = 0; c.quando = c.visto = g; } });
          if (prova.dono === eu.id) { if (g - prova.avisou > 4000) { prova.avisou = g; mandar({ t: 'chama', c: prova.c, q: prova.q }); } if (g - prova.desde > ESPERA * 1000) { sairDaProva('Ninguém largou, e a corrida foi cancelada.', 6); return; } } else if (g - prova.visto > 14000) { prova.fase = 'fim'; sairDaProva('Quem chamou a corrida perdeu a conexão.'); return; }
        } else if (prova.fase === 'larga') {
          const falta = Math.ceil((prova.parte - g) / 1000), s = falta > 3 ? 'Preparar…' : `${Math.max(1, falta)}`; if (g >= prova.parte) { prova.fase = 'corre'; voo.prova = 'corre'; { const l = voo.largou(); if (l === 'perfeita') dizer('Largada perfeita!', 2); else if (l) dizer('Turbo cedo demais!', 2); else recado.hidden = true; } conta.textContent = 'Já!'; conta.hidden = false; voo.ronco.tocar('largou'); arrumar(); } else if (conta.hidden || conta.textContent !== s) { conta.textContent = s; conta.hidden = false; if (falta <= 3) voo.ronco.tocar('bipe'); }
        } else if (prova.fase === 'corre') {
          const s = (g - prova.parte) / 1000, meu = prova.tempos.get(eu.id); if (s > 1 && !conta.hidden) conta.hidden = true;
          prova.metro = meuMetro(); if (meu === undefined) { // perdido, entalado ou na contramão: avisa e, sem avançar por uns segundos, volta à pista sozinho
            if (prova.metro > (prova.longe || 0) + 1.5) { prova.longe = prova.metro; prova.semAvancar = 0; } else if (Math.abs(voo.vel) > .3) { const era = prova.semAvancar; prova.semAvancar += dt; if (era < 2.2 && prova.semAvancar >= 2.2) dizer(Math.cos(trilho.em(prova.metro).r - voo.em.rumo) < 0 ? 'Contramão! Dê meia-volta.' : 'Siga a seta amarela.', 2.3); if (prova.semAvancar > 5) { voltarAPista(); dizer('De volta à pista!', 1.8); } }
          }
          if (soVale()) { pilotos.quadro(dt, s, { d: prova.metro, lado: prova.lado || 0, x: p.x, y: p.y, z: p.z, v: Math.abs(voo.vel) }); }
          if (voo.vel > 4.5 && meu === undefined) { const sn = Math.sin(voo.em.rumo), cs = Math.cos(voo.em.rumo); let atras = false; for (const c of soVale() ? pilotos.lista : carros.values()) { const dx = c.x - p.x, dz = c.z - p.z, f = dx * sn + dz * cs; if (f > .6 && f < 5.5 && Math.abs(dx * cs - dz * sn) < .6 && c.v > 4) { atras = true; break; } } prova.cola = atras ? (prova.cola || 0) + dt : 0; if (prova.cola > .45 && voo.vacuo() && !(g - (prova.soprou || 0) < 6000)) { prova.soprou = g; dizer('Vácuo! Saia de trás e ultrapasse.', 1.8); } }
          if (meu === undefined) {
            const [x, z] = PONTOS[prova.marco]; const perto = Math.hypot(p.x - x, p.z - z), r = trilho.em(MARCAS[prova.marco + 1]).r; let passou = perto < PASSOU || perto < 9 && (p.x - x) * Math.sin(r) + (p.z - z) * Math.cos(r) > 0; /* ao lado do arco, na mesma rua, também vale */ if (prova.marco === PONTOS.length - 1) passou = Math.hypot(p.x - x, p.z - z) < 7 && (p.x - x) * Math.sin(RUMO) + (p.z - z) * Math.cos(RUMO) >= 0; // a chegada é na linha
            if (passou) { prova.marco++; if (prova.marco === PONTOS.length) { prova.tempos.set(eu.id, Math.round(s * 100) / 100); prova.primeiro ??= g; prova.mandou = 0; const velho = ler(); prova.melhor = !velho || s < velho; if (prova.melhor) gravar(Math.round(s * 100) / 100); voo.ronco.tocar('largou'); if (ativos().some(id => !prova.tempos.has(id))) dizer(`Você chegou em ${tempo(s)}! Esperando os outros…`, 1e6); } else voo.ronco.tocar('bipe'); arrumar(); }
          }
          const o = ordem(), lugar = o.findIndex(q => q.id === eu.id) + 1, fim = prova.tempos.has(eu.id); pintar(o, s, fim); const txt = `${prova.q.length > 1 ? `${lugar}º de ${prova.q.length} · ` : ''}${tempo(fim ? prova.tempos.get(eu.id) : s)}${fim ? '' : ` · faltam ${Math.max(0, Math.round((INTEIRA - quanto(prova.marco, p.x, p.z)) / 10) * 10)} m`}`; if (placar.textContent !== txt) placar.textContent = txt;
          if (ativos().every(id => prova.tempos.has(id)) || s > TUDO || (prova.primeiro && g - prova.primeiro > SOBRA * 1000)) encerrar();
          else if (ativos()[0] === eu.id && g - (prova.resumiu || 0) > RESUMO && eu.pessoas().some(q => !prova.q.includes(q.id))) { prova.resumiu = g; mandar({ t: 'onde', c: prova.c, q: (soVale() ? [{ id: eu.id, f: Infinity, d: quanto(prova.marco, p.x, p.z) }] : ordem()).filter(q => !prova.fora.has(q.id)).map(q => { const c = q.id === eu.id ? { x: p.x, z: p.z, v: voo.vel } : carros.get(q.id) || { x: 0, z: 0, v: 0 }, [a, b, r] = naVolta(q.d); return [q.id, Math.round(q.d * 10) / 10, q.f < Infinity ? 0 : Math.round(lim(c.v, 0, 25) * 10) / 10, Math.round(lim((c.x - a) * Math.cos(r) - (c.z - b) * Math.sin(r), -3, 3) * 10) / 10]; }) }); }
        }
        if (prova.fase !== 'espera' && voo.em) avisarPosicao();
        malhas.seta.visible = prova.fase === 'corre' && prova.marco < PONTOS.length; if (malhas.seta.visible) { const [x, z] = PONTOS[prova.marco]; malhas.seta.position.copy(p); malhas.seta.position.y += voo.em.qual === 'jipe' ? 1.05 : .8; malhas.seta.lookAt(x, malhas.seta.position.y, z); malhas.arcos[0].scale.setScalar(1 + Math.sin(t * 5) * .02); }
        if (prova.fase === 'fim' && g - prova.acabou > 15000) sairDaProva();
      }
      for (const c of [...carros.values()]) if (c.px !== undefined || c.assiste) desenhar(c, dt);
      const q = chamado && !prova && !ocupado && !chamado.pediu; convite.hidden = !q || voo.dentro; if (q) { const s = `Correr com ${quem(chamado.dono)}`; if (aceitar.dataset.s !== s) { aceitar.dataset.s = s; rotular(aceitar, 'tempo', s); } }
      botao.hidden = !dirige || !!voo.mega || ocupado || (prova && (prova.fase === 'larga' || (prova.fase === 'espera' && prova.dono !== eu.id) || prova.tempos.has(eu.id) && prova.fase !== 'fim')); const rot = !prova ? (q ? 'Entrar na corrida' : 'Corrida') : prova.fase === 'fim' ? 'Correr de novo' : prova.fase === 'espera' ? (prova.q.length > 1 ? 'Largar!' : 'Largar contra 3') : 'Voltar à pista'; if (!botao.hidden && botao.dataset.s !== rot) { botao.dataset.s = rot; botao.classList.toggle('largar', prova?.fase === 'espera'); rotular(botao, prova?.fase === 'corre' ? 'desfazer' : 'tempo', rot); }
    },
  };
}
