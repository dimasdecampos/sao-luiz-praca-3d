// A praça em 2D, em pixel art, para o aparelho que não dá conta do 3D (ou para quem preferir). O cenário (img/mapa-dia.webp e mapa-noite.webp)
// foi redesenhado a partir da vista inclinada do próprio jogo (filme/mapa.py), que também dá a distância de cada ponto (img/mapa-fundo.png,
// para o boneco passar por trás das árvores e das casas), onde dá para pisar e onde dá para sentar (data/mapa.json).
// É a mesma sala do 3D: quem está aqui anda, senta, conversa e faz gestos com quem está lá.
import * as THREE from 'three';
import { doca, janela } from './doca.js';
import { editor, acompanhar } from './editor.js';
import { conversa } from './conversa.js';
import { sala } from './sala.js';
import { programa, horaCerta } from './programa.js';
import { buscar, quandoE } from './agenda.js';
import { GESTOS, GESTO } from './gestos.js';
import { guardado, guardar, sortear, limparPerfil, conferirNome, MAX_NOME } from './perfil.js';
import { comTraje, opcaoXerife } from './xerife.js';
import { pessoa, cachorro, LARGO, ALTO } from './pixel.js';
import { clima, sons } from './clima.js';
import { lembrar } from './carga.js';
import { rotular } from './icones.js';
import { festa, CARRINHO, clareira } from './festa.js';

const VERSAO = new URL(import.meta.url).search, PASSO = 3.2, CORRIDA = 7; // metros por segundo, os do 3D
const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai?.append(el); return el; };
const par = p => Array.isArray(p) && p.length === 2 && p.every(n => Number.isFinite(n) && Math.abs(n) < 1e4);
const banco = b => (b && Array.isArray(b.trilho) && b.trilho.length >= 2 && b.trilho.length <= 4 && b.trilho.every(par) && [b.y, b.giro, b.chao].every(Number.isFinite) ? b : null);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------- o caminho (A* na grade do jogo) ----------
export function caminhos({ x0, z0, nx, nz, cel, ok }) {
  const celula = ([x, z]) => [Math.round((x - x0) / cel), Math.round((z - z0) / cel)];
  const livre = (i, k) => i >= 0 && k >= 0 && i < nx && k < nz && ok[k * nx + i] === '1';
  const ponto = n => [x0 + (n % nx) * cel, z0 + ((n / nx) | 0) * cel];
  const perto = p => { const [i, k] = celula(p); for (let r = 0; r < 60; r++) { let melhor = null; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && livre(i + a, k + b) && (!melhor || a * a + b * b < melhor[0])) melhor = [a * a + b * b, (k + b) * nx + i + a]; if (melhor) return melhor[1]; } return null; };
  const reto = (a, b) => { const n = Math.ceil(dist(a, b) / (cel / 2)); for (let s = 1; s < n; s++) if (!livre(...celula([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]))) return false; return true; };
  return {
    livre: p => livre(...celula(p)), direto: reto,
    // a lista de pontos de `de` até `para` (ou até o lugar mais perto em que se pode pisar)
    rota(de, para) {
      const a = perto(de), b = perto(para); if (a === null || b === null) return [];
      const veio = new Int32Array(nx * nz).fill(-1), custo = new Float32Array(nx * nz).fill(Infinity), fila = [[0, a]], [bi, bk] = [b % nx, (b / nx) | 0]; custo[a] = 0;
      const por = v => { let i = fila.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (fila[p][0] <= v[0]) break; fila[i] = fila[p]; i = p; } fila[i] = v; };
      const tirar = () => { const r = fila[0], u = fila.pop(); if (fila.length) { let i = 0; for (;;) { let f = 2 * i + 1; if (f >= fila.length) break; if (f + 1 < fila.length && fila[f + 1][0] < fila[f][0]) f++; if (u[0] <= fila[f][0]) break; fila[i] = fila[f]; i = f; } fila[i] = u; } return r; };
      while (fila.length) {
        const n = tirar()[1]; if (n === b) break; const i = n % nx, k = (n / nx) | 0;
        for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) {
          if ((!di && !dk) || !livre(i + di, k + dk) || (di && dk && (!livre(i + di, k) || !livre(i, k + dk)))) continue;
          const m = n + dk * nx + di, c = custo[n] + (di && dk ? 1.414 : 1);
          if (c < custo[m]) { custo[m] = c; veio[m] = n; por([c + Math.hypot(i + di - bi, k + dk - bk), m]); }
        }
      }
      if (a !== b && veio[b] < 0) return [];
      const todos = []; for (let n = b; n !== a; n = veio[n]) todos.push(ponto(n)); todos.reverse();
      if (livre(...celula(para))) todos.push(para);
      const r = []; let daqui = de; // tira os pontos do meio, onde dá para ir reto
      for (let i = 0; i < todos.length; i++) if (i === todos.length - 1 || !reto(daqui, todos[i + 1])) { r.push(todos[i]); daqui = todos[i]; }
      return r;
    },
  };
}

export async function abrirMapa(area) {
  const json = u => fetch(u + VERSAO).then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
  const pegar = u => new Promise((ok, nao) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nao(new Error(`${u} não chegou`)); i.src = u + VERSAO; });
  const [m, dia, escura, distancia, turma] = await Promise.all([json('data/mapa.json'), pegar('img/mapa-dia.webp'), pegar('img/mapa-noite.webp'), pegar('img/mapa-fundo.png'), pegar('img/mapa-gente.png')]);
  area.textContent = ''; area.classList.remove('abrindo'); area.classList.add('mapa');
  const tela = novo('canvas', '', area), g = tela.getContext('2d'), fundo = document.createElement('canvas'), f = fundo.getContext('2d'), camada = novo('div', 'vista-nomes', area), casca = doca(area);
  { const { x0, z0, nx, cel } = m.chao, ok = m.chao.ok.split(''); for (let i = -1; i <= 1; i++) for (let k = -2; k <= 2; k++) ok[(Math.round((CARRINHO[1] - z0) / cel) + k) * nx + Math.round((CARRINHO[0] - x0) / cel) + i] = '0'; m.chao.ok = ok.join(''); } // no carrinho não se pisa
  const andar = caminhos(m.chao), { W: LM, H: AM, px: A, o: [ox, oz], lado: [lu, lv], cima: [cu, cv], sen, cos, u0, v1, perto: MENOR, longe: MAIOR } = m.vista; // A: pontos do desenho por metro
  const longe = (() => { const c = document.createElement('canvas'); c.width = LM; c.height = AM; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(distancia, 0, 0); const d = q.getImageData(0, 0, LM, AM).data, r = new Uint8Array(LM * AM); for (let i = 0; i < r.length; i++) r[i] = d[i * 4]; return r; })();

  // a altura do chão, em metros (null: ali não se pisa)
  const altura = ([x, z]) => { const { x0, z0, nx, nz, cel, ok, alturas } = m.chao, i = Math.round((x - x0) / cel), k = Math.round((z - z0) / cel); let melhor = null; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const n = (k + b) * nx + i + a; if (i + a >= 0 && i + a < nx && k + b >= 0 && k + b < nz && ok[n] === '1' && (!melhor || a * a + b * b < melhor[0])) melhor = [a * a + b * b, alturas[n] / 10]; } return melhor && melhor[1]; };
  // do chão (x, z), a h metros de altura, para o ponto do desenho; e de volta
  const no = ([x, z], h = altura([x, z]) || 0) => { const dx = x - ox, dz = z - oz; return [(dx * lu + dz * lv - u0) * A, (v1 - (dx * cu + dz * cv) * sen - h * cos) * A]; };
  const doChao = ([px, py]) => { const u = px / A + u0, v = v1 - py / A; let h = 0, p; for (let i = 0; i < 6; i++) { const s = (v - h * cos) / sen; p = [ox + lu * u + cu * s, oz + lv * u + cv * s]; h = altura(p) ?? h; } return p; };
  const distanciaDe = ([x, z], h) => (((x - ox) * cu + (z - oz) * cv) * cos - h * sen - MENOR) / (MAIOR - MENOR) * 255; // na mesma conta de img/mapa-fundo.png

  // ---------- quem está na praça ----------
  const boneco = (perfil, p) => ({ perfil, p, rota: [], banco: null, sentado: false, gesto: null, ate: 0, passo: 0, lado: 0, vira: false, andando: false, corre: false, voo: null, rumo: 0, gigante: null, h: altura(p) || 0, pisou: 0, pisca: Math.random() * 4 });
  const COMECO = [2.2, 13.37];
  let guardadoOnde = null; try { guardadoOnde = JSON.parse(sessionStorage.getItem('jogo3d-onde')); } catch { /* sem armazenamento */ }
  const inicio = Array.isArray(guardadoOnde) && par(guardadoOnde.slice(0, 2)) && andar.livre(guardadoOnde.slice(0, 2)) ? guardadoOnde.slice(0, 2) : COMECO;
  const jaTinha = !!guardado(), eu = boneco(comTraje(guardado() || sortear()), inicio.slice()); guardar(eu.perfil); // o mesmo personagem da praça em 3D
  addEventListener('pagehide', () => { try { sessionStorage.setItem('jogo3d-onde', JSON.stringify([...eu.p, 0])); } catch { /* idem */ } });
  const gente = new Map();
  const irPara = (b, para, correr) => {
    const saida = b.sentado && b.banco ? b.banco.trilho[0] : null; b.banco = null; b.sentado = false;
    b.rota = saida ? [saida, ...andar.rota(saida, para)] : andar.rota(b.p, para); b.corre = !!correr;
  };
  const sentar = (b, a) => { irPara(b, a.trilho[0]); b.rota.push(...a.trilho.slice(1)); b.banco = a; };
  const sentarJa = (b, a) => { b.rota = []; b.banco = a; b.sentado = true; b.p = a.trilho.at(-1).slice(); };

  // ---------- a sala ----------
  let daSala = null; // o vídeo do telão: { r, q, v, inicio }
  const receber = x => { if (x && Number.isInteger(x.r) && Number.isFinite(x.s) && (!daSala || x.r > daSala.r || (x.r === daSala.r && x.q > daSala.q))) daSala = { r: x.r, q: String(x.q), v: typeof x.v === 'string' && /^[\w-]{11}$/.test(x.v) ? x.v : null, inicio: performance.now() - x.s * 1000 }; };
  const rede = sala({
    estado: () => ({
      de: eu.sentado && eu.banco ? eu.banco.trilho[0] : eu.p, para: eu.rota.at(-1) || eu.p, perfil: eu.perfil, banco: eu.banco, sentado: eu.sentado, ...(eu.gigante && { gigante: eu.gigante }),
      filme: daSala && { r: daSala.r, q: daSala.q, v: daSala.v, s: Math.round((performance.now() - daSala.inicio) / 100) / 10 },
    }),
    chegou(id, e) {
      receber(e.filme);
      let b = gente.get(id); const era = !!b, perfil = limparPerfil(e.perfil);
      if (!b) { b = boneco(perfil, e.de.slice()); gente.set(id, b); }
      const nomeMudou = b.perfil.nome !== perfil.nome; b.perfil = perfil; b.gigante = e.gigante === 'joao' || e.gigante === 'maria' ? e.gigante : null;
      const a = banco(e.banco);
      if (a && b.banco && dist(a.trilho.at(-1), b.banco.trilho.at(-1)) < .05) { /* já está nele, ou indo */ }
      else if (a && e.sentado === true) sentarJa(b, a);
      else if (a) { if (!era) b.p = e.de.slice(); sentar(b, a); }
      else { if (!b.banco && dist(b.p, e.de) > 22) b.p = e.de.slice(); if (dist(b.p, e.para) > .2) irPara(b, e.para, dist(b.p, e.para) > 12); else b.banco = null, b.sentado = false; }
      if (!era || nomeMudou) contar();
    },
    saiu: id => { gente.delete(id); contar(); },
    falou(id, n, texto, privado) {
      if (jogos.giro(id, n)) return;
      if (Number.isInteger(n) && n >= GESTO) { const b = gente.get(id); if (b && GESTOS[n - GESTO]) fazerGesto(b, n - GESTO); return; }
      papo.falou(id, n, texto, privado);
    },
    filme: receber,
    voou(id, de, ate) { const b = gente.get(id); if (b && par(de) && par(ate)) { b.voo = { de, ate, t: 0 }; b.rota = []; b.banco = null; b.sentado = false; } },
  });
  const de = id => (id === null ? eu : gente.get(id));
  // os balões da conversa são os do 3D: uma câmera de mentira, que vê a tela em pontos
  const olho = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1);
  let k = 3, canto = [0, 0], naCapa = true; // k: pontos da tela por ponto do desenho; naCapa: a tela de abertura ainda está na frente
  const naTela = (p, h) => { const [x, y] = no(p, h); return [(x - canto[0]) * k, (y - canto[1]) * k]; };
  const papo = conversa(area, camada, {
    doca: casca, denunciar: rede.denunciar, dizer: (...a) => { jogos.fez('fala'); return rede.dizer(...a); }, segredo: (...a) => { jogos.fez('fala'); return rede.segredo(...a); }, nome: id => gente.get(id)?.perfil.nome,
    topo(id, v) { const b = de(id); if (!b) return undefined; const [x, y] = naTela(b.p, b.h); return v.set(x, y - (jogos.escondido(b) ? 54 : b.perfil.crianca ? 18 : 23) * k, 0); },
    pessoas: () => [...gente].map(([id, b]) => ({ id, nome: b.perfil.nome })), sozinho: () => avisar('Agora não há mais ninguém na praça.'), falando: () => {},
  });
  const quantos = novo('p', 'mapa-gente', casca.topo), aviso = novo('p', 'mapa-aviso', casca.aqui); aviso.hidden = true;
  let relogio = 0; const avisar = t => { aviso.textContent = t; aviso.hidden = false; clearTimeout(relogio); relogio = setTimeout(() => { aviso.hidden = true; }, 6000); };
  function contar() { quantos.textContent = gente.size ? `${gente.size + 1} na praça` : 'Só você na praça'; papo.listar(); }
  contar(); addEventListener('pagehide', () => rede.sair()); addEventListener('pageshow', ev => { if (ev.persisted && !naCapa) rede.entrar(); });

  // ---------- gestos ----------
  function fazerGesto(b, n) { b.gesto = n; b.ate = performance.now() + (n === 1 ? 6000 : 2500); }
  const bGestos = casca.item('gesto', 'Gestos', 3), gestos = casca.folha('gestos', 'Gestos', bGestos, 'folha-ajuda');
  GESTOS.forEach(([emoji, nome], n) => novo('button', 'chip', gestos.corpo, `${emoji} ${nome}`).addEventListener('click', () => { gestos.mostrar(false); if (jogos.girar()) return; fazerGesto(eu, n); rede.dizer(GESTO + n); }));

  // ---------- andar e sentar ----------
  const [cx, cz] = m.coreto, ar = clima(LM, AM), som = sons(), cao = { p: [cx + 7, cz + 3], rota: [], passo: 0, t: 2, vira: false, feliz: 0 };
  let olhar = no(eu.p); // para onde a câmera olha: vai atrás do boneco, macia
  const marca = { p: null, ate: 0 };
  const livreDe = a => [...gente.values()].every(b => !b.banco || dist(b.banco.trilho.at(-1), a.trilho.at(-1)) > .56);
  function tocar(ponto) { // ponto: do desenho
    if (eu.voo) return; if (jogos.tocar(ponto)) { rede.avisar(); return; }
    const banca = eu.gigante ? null : m.bancos.map(a => [dist(no(a.trilho.at(-1), (altura(a.trilho[0]) || 0) + .4), ponto), a]).filter(([d, a]) => d < 8 && dist(a.trilho.at(-1), [cx, cz]) > m.coreto[2] && livreDe(a)).sort((a, b) => a[0] - b[0])[0]?.[1];
    if (dist(no(cao.p, 0), ponto) < 9 || dist(no(cao.p), [ponto[0], ponto[1] + 4]) < 9) { cao.feliz = 2.5; som.latir(); jogos.fez('cao'); }
    if (banca) sentar(eu, banca); else irPara(eu, doChao(ponto));
    marca.p = eu.rota.at(-1) || null; marca.ate = performance.now() + 900; rede.avisar();
  }
  const dedos = new Map(); let arrastou = false, abre = 0, zoom = 1, solta = null; // solta: a vista arrastada para longe do boneco
  tela.addEventListener('pointerdown', ev => { area.dispatchEvent(new CustomEvent('janela', { detail: '' })); tela.setPointerCapture(ev.pointerId); if (jogos.dirigindo) { mirar(ev); return; } dedos.set(ev.pointerId, [ev.clientX, ev.clientY, ev.clientX, ev.clientY]); if (dedos.size === 1) arrastou = false; else { arrastou = true; const [a, b] = [...dedos.values()]; abre = dist(a, b) || 1; } });
  const mirar = ev => { const r = tela.getBoundingClientRect(); solta = null; jogos.apontar([ev.clientX - r.left, ev.clientY - r.top]); }; // no aviãozinho e no carrinho, ele vai para onde se segura
  tela.addEventListener('pointermove', ev => {
    if (jogos.dirigindo) { if (ev.buttons) mirar(ev); return; }
    const d = dedos.get(ev.pointerId); if (!d) return; const dx = ev.clientX - d[0], dy = ev.clientY - d[1]; d[0] = ev.clientX; d[1] = ev.clientY;
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], n = dist(a, b) || 1; zoom = Math.max(.4, Math.min(2.5, zoom * n / abre)); abre = n; return; }
    if (!arrastou && dist([d[0], d[1]], [d[2], d[3]]) < 8) return; arrastou = true; solta ||= olhar.slice(); solta = [Math.max(0, Math.min(LM, solta[0] - dx / k)), Math.max(0, Math.min(AM, solta[1] - dy / k))];
  });
  const largar = ev => { jogos.apontar(null); if (!dedos.delete(ev.pointerId) || arrastou || ev.type !== 'pointerup') return; const r = tela.getBoundingClientRect(); solta = null; tocar([canto[0] + (ev.clientX - r.left) / k, canto[1] + (ev.clientY - r.top) / k]); };
  tela.addEventListener('pointerup', largar); tela.addEventListener('pointercancel', largar);
  tela.addEventListener('wheel', ev => { ev.preventDefault(); zoom = Math.max(.4, Math.min(2.5, zoom * Math.exp(-ev.deltaY / 600))); }, { passive: false });
  const TECLAS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }, apertadas = new Set();
  let correndo = false;
  addEventListener('keydown', ev => { correndo = ev.shiftKey; if (naCapa || eu.voo || !TECLAS[ev.code] || ev.ctrlKey || ev.metaKey || ev.target.matches?.('input, select, textarea')) return; ev.preventDefault(); apertadas.add(ev.code); solta = null; });
  addEventListener('keyup', ev => { correndo = ev.shiftKey; if (apertadas.delete(ev.code) && !apertadas.size) { eu.rota = []; rede.avisar(); } });
  addEventListener('blur', () => apertadas.clear());
  let passoTecla = 0; const direcao = () => { let dx = 0, dy = 0; for (const t of apertadas) { dx += TECLAS[t][0]; dy += TECLAS[t][1]; } return dx || dy ? [dx, dy] : null; };
  function teclado(dt) {
    if (!apertadas.size || eu.voo || jogos.dirigindo || (passoTecla -= dt) > 0) return; passoTecla = .15;
    const seta_ = direcao(); if (!seta_) return; const [dx, dy] = seta_;
    // o rumo da seta no chão da praça; se ali não dá, tenta um pouco para os lados, e assim contorna canteiro, parede e beirada de escada
    const wx = lu * dx - cu * dy, wz = lv * dx - cv * dy, n = Math.hypot(wx, wz); for (const a of [0, .4, -.4, .8, -.8, 1.2, -1.2]) for (const d of [1.5, .8]) { const c = Math.cos(a) * d / n, s = Math.sin(a) * d / n, p = [eu.p[0] + wx * c - wz * s, eu.p[1] + wx * s + wz * c]; if (andar.livre(p) && andar.direto(eu.p, p)) { irPara(eu, p, correndo); rede.avisar(); return; } }
  }

  function mover(b, dt) {
    if (b.voo) { const v = b.voo; v.t = Math.min(1, v.t + dt / 1.2); b.p = [v.de[0] + (v.ate[0] - v.de[0]) * v.t, v.de[1] + (v.ate[1] - v.de[1]) * v.t]; if (v.t === 1) { b.voo = null; if (v.volta) irPara(b, v.volta); } return; }
    let falta = (b.corre ? CORRIDA : PASSO) * dt; b.andando = b.rota.length > 0;
    while (falta > 0 && b.rota.length) {
      const [x, z] = b.rota[0], d = Math.hypot(x - b.p[0], z - b.p[1]);
      if (d > .01) { const [ax, ay] = no(b.p), [qx, qy] = no([x, z]), dx = qx - ax, dy = qy - ay; b.lado = Math.abs(dx) > Math.abs(dy) ? 2 : dy < 0 ? 1 : 0; b.vira = dx < 0; b.rumo = Math.atan2(x - b.p[0], z - b.p[1]); }
      if (d <= falta) { b.p = [x, z]; b.rota.shift(); falta -= d; } else { b.p = [b.p[0] + (x - b.p[0]) / d * falta, b.p[1] + (z - b.p[1]) / d * falta]; falta = 0; }
    }
    if (b.andando) { b.passo += dt * (b.corre ? 12 : 8); if (!b.rota.length && b.banco && !b.sentado) { b.sentado = true; b.lado = 0; if (b === eu) rede.avisar(); } }
    const chao = b.sentado && b.banco ? (altura(b.banco.trilho[0]) || 0) + .25 : altura(b.p); if (chao !== null) b.h += (chao - b.h) * Math.min(1, dt * 14);
    if (b.andando && Math.floor(b.passo / 2) !== b.pisou) { b.pisou = Math.floor(b.passo / 2); if (b === eu) som.passo(); if (b.corre) ar.poeira(...no(b.p, b.h)); }
    if ((b.pisca -= dt) < -.13) b.pisca = 2 + Math.random() * 4;
    if (b.gesto !== null && (performance.now() > b.ate || b.andando)) b.gesto = null;
  }

  // o vira-lata caramelo: passeia, senta, e vem atrás de quem passa perto
  function levarCao(dt) {
    cao.feliz -= dt; const d = dist(cao.p, eu.p);
    if (cao.rota.length) {
      let falta = (d > 5 ? 4 : 2.4) * dt; cao.passo += dt * 9;
      while (falta > 0 && cao.rota.length) { const [x, z] = cao.rota[0], q = Math.hypot(x - cao.p[0], z - cao.p[1]); if (q > .01) cao.vira = no([x, z], 0)[0] < no(cao.p, 0)[0]; if (q <= falta) { cao.p = cao.rota.shift(); falta -= q; } else { cao.p = [cao.p[0] + (x - cao.p[0]) / q * falta, cao.p[1] + (z - cao.p[1]) / q * falta]; falta = 0; } }
    } else if ((cao.t -= dt) < 0) { const segue = d < 9 && d > 1.8 && Math.random() < .75; cao.t = segue ? .5 : 2 + Math.random() * 5; const a = Math.random() * 6.283, r = segue ? 1.3 : 2 + Math.random() * 6, c = segue ? eu.p : cao.p, q = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; if (andar.livre(q) && dist(q, [cx, cz]) < 30) cao.rota = andar.rota(cao.p, q); }
  }

  // ---------- o desenho ----------
  const QUER = new URLSearchParams(location.search).get('hora'); // ?hora=21: para ver a praça em outra hora
  const noite = () => { const h = QUER !== null && Number.isFinite(+QUER) ? +QUER : ((horaCerta() / 36e5 - 3) % 24 + 24) % 24; return Math.max(0, Math.min(1, h >= 12 ? (h - 18) / 1.3 : (6.2 - h) / 1.2)); };
  const nomes = [], recorte = document.createElement('canvas'), rc = recorte.getContext('2d', { willReadFrequently: true }); recorte.width = recorte.height = 72;
  // põe um desenho em pé no chão em p: some atrás do que está mais perto da câmera; ali fica só a silhueta (cor) ou o próprio desenho meio transparente (vulto, de 0 a 255), se houver
  function emPe(d, p, h, { vira, pulo = 0, escala = 1, cor, vulto = 0, n, alto = 1.75 }) {
    const [x, y] = no(p, h), L = Math.round(d.width * escala), T = Math.round(d.height * escala), X = Math.round(x - L / 2), Y = Math.round(y) - T + 2 - Math.round(pulo);
    rc.clearRect(0, 0, 72, 72); rc.imageSmoothingEnabled = false; rc.save(); if (vira) { rc.translate(L, 0); rc.scale(-1, 1); } rc.drawImage(d, 0, 0, L, T); rc.restore();
    if (n) { rc.globalCompositeOperation = 'source-atop'; rc.fillStyle = `rgba(38,34,110,${n * .34})`; rc.fillRect(0, 0, L, T); rc.globalCompositeOperation = 'source-over'; }
    const im = rc.getImageData(0, 0, L, T), q = im.data, pe = distanciaDe(p, h); let some = 0, tem = 0;
    for (let j = 0; j < T; j++) { const meu = pe - (T - 1 - j + pulo) / T * alto * sen / (MAIOR - MENOR) * 255 - 1.6; for (let i = 0; i < L; i++) { const o = (j * L + i) * 4; if (!q[o + 3]) continue; tem++; const X1 = X + i, Y1 = Y + j; if (X1 < 0 || Y1 < 0 || X1 >= LM || Y1 >= AM || longe[Y1 * LM + X1] >= meu) continue; some++; if (cor) { q[o] = cor[0]; q[o + 1] = cor[1]; q[o + 2] = cor[2]; q[o + 3] = cor[3]; } else q[o + 3] = vulto; } }
    rc.putImageData(im, 0, 0); f.drawImage(recorte, 0, 0, L, T, X - canto[0], Y - canto[1], L, T); return { x: x - canto[0], y: Y - canto[1], some: some / Math.max(1, tem) };
  }
  const sombra = (p, h, r) => { const [x, y] = no(p, h), X = Math.round(x), Y = Math.round(y); if (longe[Math.max(0, Math.min(AM - 1, Y)) * LM + Math.max(0, Math.min(LM - 1, X))] < distanciaDe(p, h) - 1.6) return; f.fillStyle = 'rgba(42,22,70,.38)'; f.fillRect(X - canto[0] - r, Y - canto[1] - 1, r * 2, 3); f.fillRect(X - canto[0] - r + 2, Y - canto[1] - 2, r * 2 - 4, 5); };
  function figura(b, agora, n) {
    const t = agora / 1000, gesto = b.gesto, passo = b.andando ? Math.floor(b.passo) % 4 : gesto === 1 ? Math.floor(t * 6) % 4 : 0, bracos = gesto === 0 ? 1 : gesto === 1 ? 1 + Math.floor(t * 3) % 2 : gesto === 2 ? (Math.floor(t * 6) % 2 ? 2 : 0) : 0, meu = b === eu, e = b.perfil.crianca ? .76 : 1;
    const pulo = (b.voo ? Math.sin(b.voo.t * Math.PI) * 36 : 0) + (gesto === 1 ? Math.abs(Math.sin(t * 9)) * 2 : 0), lado = b.andando ? b.lado : gesto === 1 ? [0, 2, 1, 2][Math.floor(t * 2) % 4] : b.sentado ? 0 : b.lado;
    sombra(b.p, b.h, 5);
    const r = emPe(pessoa(b.perfil, lado, passo, b.sentado && !b.andando, bracos === 1 && gesto === 0 && Math.floor(t * 5) % 2 ? 0 : bracos, b.pisca < 0), b.p, b.h, { vira: lado === 2 && b.vira, pulo, escala: e, n, vulto: 205, cor: clareira(b.p) ? null : meu ? [255, 214, 90, 150] : [255, 255, 255, 80] });
    nomes.push([meu ? '' : b.perfil.nome, r.x, r.y, gesto, meu]);
  }
  let antes = performance.now(), W = 0, H = 0, ratio = 1, iris = 1, vaiPara = null; // iris: o círculo que fecha e abre na troca de lugar
  function medir() { ratio = Math.min(2, devicePixelRatio || 1); W = area.clientWidth; H = area.clientHeight; if (!W || !H) return; tela.width = Math.round(W * ratio); tela.height = Math.round(H * ratio); olho.right = W; olho.bottom = H; olho.updateProjectionMatrix(); }
  new ResizeObserver(medir).observe(area); medir();
  const saltar = p => { vaiPara = p; };
  function quadro(agora) {
    requestAnimationFrame(quadro); if (agora - antes < 30) return; const dt = Math.min(.1, (agora - antes) / 1000), t = agora / 1000, n = noite(); antes = agora; if (!W || !H) return; // 30 quadros por segundo bastam
    if (vaiPara) { iris -= dt * 3; if (iris <= 0) { iris = 0; eu.rota = []; eu.banco = null; eu.sentado = false; eu.p = vaiPara.slice(); eu.h = altura(eu.p) || 0; olhar = no(eu.p); solta = null; vaiPara = null; rede.avisar(); } } else iris = Math.min(1, iris + dt * 2.2);
    if (!naCapa) teclado(dt); mover(eu, dt); for (const b of gente.values()) mover(b, dt); jogos.quadro(dt); levarCao(dt); som.quadro(dt, n);
    k = Math.max(1, Math.min(W, H) / 235) * zoom; k = Math.max(k, W / LM, H / AM); k = Math.max(1, Math.round(k * ratio)) / ratio; // sempre um número inteiro de pontos da tela: o pixel fica quadrado
    const vw = Math.ceil(W / k) + 1, vh = Math.ceil(H / k) + 1, meu = no(eu.p, eu.h), alvo = solta || (naCapa ? [no([cx, cz], 0)[0] + Math.sin(t * .11) * 95, 300 - Math.cos(t * .12) * 130] : jogos.dirigindo ? jogos.foco() : [meu[0], meu[1] - 14]), m1 = naCapa ? 1 : Math.min(1, dt * 5);
    olhar = solta ? alvo : [olhar[0] + (alvo[0] - olhar[0]) * m1, olhar[1] + (alvo[1] - olhar[1]) * m1];
    const real = [[olhar[0], W / k, LM], [olhar[1], H / k, AM, naCapa ? 0 : Math.min(H * .3, 230) / k]].map(([c, v, l, sobra = 0]) => (v >= l + sobra ? (l - v) / 2 : Math.max(0, Math.min(l + sobra - v, c - v / 2)))); // embaixo sobra um pouco, para os botões não taparem quem está na última rua
    if (jogos.treme) real[1] = Math.max(0, real[1] + Math.sin(t * 70) * jogos.treme * 8); canto = real.map(Math.floor);
    if (fundo.width !== vw || fundo.height !== vh) { fundo.width = vw; fundo.height = vh; }
    f.imageSmoothingEnabled = false; f.fillStyle = '#241a30'; f.fillRect(0, 0, vw, vh); if (n < 1) f.drawImage(dia, -canto[0], -canto[1]); if (n) { f.globalAlpha = n; f.drawImage(escura, -canto[0], -canto[1]); f.globalAlpha = 1; }
    const [kx, ky] = no([cx, cz], 1.2), toca = daSala?.v && (performance.now() - daSala.inicio) / 1000 < (prog.videos?.find(v => v.youtube === daSala.v)?.dura ?? 0) || prog.agora()?.video; if (toca && Math.random() < dt * 1.6) ar.nota(kx, ky - 42);
    if (marca.p && agora < marca.ate) { const [x, y] = no(marca.p), X = Math.round(x - canto[0]), Y = Math.round(y - canto[1]), r = 7 - Math.floor((marca.ate - agora) / 150) % 3; f.fillStyle = '#fff6c8'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { f.fillRect(X + a * r - (a > 0 ? 2 : 0), Y + b * Math.round(r * .6), 3, 1); f.fillRect(X + a * r, Y + b * Math.round(r * .6) - (b > 0 ? 1 : 0), 1, 2); } }
    jogos.chao(f, canto, t, n, (x, y, p) => !clareira(p) && longe[Math.max(0, Math.min(AM - 1, Math.round(y))) * LM + Math.max(0, Math.min(LM - 1, Math.round(x)))] < distanciaDe(p, altura(p) || 0) - 1.6);
    nomes.length = 0;
    const chao = p => no(p, 0)[1], todos = [[cao.p, () => { const hc = altura(cao.p) || 0, para = !cao.rota.length; sombra(cao.p, hc, 4); const r = emPe(cachorro(para ? (cao.feliz > 0 ? Math.floor(t * 10) : Math.floor(t * 1.5)) : Math.floor(cao.passo), para), cao.p, hc, { vira: cao.vira, n, alto: .9, pulo: cao.feliz > 0 ? Math.abs(Math.sin(t * 8)) * 3 : 0 }); if (cao.feliz > 0) { f.fillStyle = '#ff5d7a'; const X = Math.round(r.x), Y = Math.round(r.y - 5 - (2.5 - cao.feliz) * 4); f.fillRect(X - 2, Y, 2, 2); f.fillRect(X + 1, Y, 2, 2); f.fillRect(X - 1, Y + 1, 3, 2); f.fillRect(X, Y + 3, 1, 1); } }], ...(naCapa ? [...gente.values()] : [eu, ...gente.values()]).filter(b => !jogos.escondido(b)).map(b => [b.p, () => figura(b, agora, n)]), ...jogos.lista(f, canto, t, n, nomes)];
    for (const [, pintar] of todos.sort((a, b) => chao(a[0]) + (a[2] || 0) - chao(b[0]) - (b[2] || 0))) pintar();
    ar.quadro(f, canto[0], canto[1], vw, vh, dt, t, n); jogos.cima(f, canto, vw, vh, dt, t);
    if (iris < 1) { const [x, y] = [meu[0] - canto[0], meu[1] - 10 - canto[1]], r = iris * Math.hypot(vw, vh); f.fillStyle = '#160e1e'; f.beginPath(); f.rect(0, 0, vw, vh); f.arc(x, y, Math.max(.1, r), 0, 7, true); f.fill(); }
    const fx = Math.round((real[0] - canto[0]) * k * ratio), fy = Math.round((real[1] - canto[1]) * k * ratio); g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fundo, -fx, -fy, Math.round(vw * k * ratio), Math.round(vh * k * ratio));
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const [nome, x, y, gesto, sou] of nomes) {
      const X = x * k - fx / ratio, Y = y * k - fy / ratio - 5; if (nome) { g.font = `800 13px ${letra}`; g.lineWidth = 4; g.strokeStyle = 'rgba(38,20,44,.9)'; g.strokeText(nome, X, Y); g.fillStyle = '#fff6dc'; g.fillText(nome, X, Y); }
      if (gesto !== null) { g.font = '22px system-ui, sans-serif'; g.fillStyle = '#fff'; g.fillText(GESTOS[gesto][0], X, Y - (nome ? 18 : 2) + Math.sin(t * 8) * 2); }
      if (sou && gesto === null && !eu.sentado && !naCapa && agora < seta) { const q = Math.round(Math.abs(Math.sin(t * 4)) * 5); g.fillStyle = '#2c182c'; g.fillRect(X - 7, Y - 12 - q, 14, 5); g.fillRect(X - 4, Y - 8 - q, 8, 5); g.fillStyle = '#ffd23c'; g.fillRect(X - 5, Y - 11 - q, 10, 3); g.fillRect(X - 2, Y - 8 - q, 4, 3); }
    }
    papo.quadro(olho, gente.size > 0, false);
  }
  const jogos = festa({ m, folha: turma, andar, altura, no, eu, gente, rede, casca, area, som, ar, emPe, sombra, noite, naCapa: () => naCapa, irPara, saltar, avisar, versao: VERSAO, longe, distanciaDe, naTela, direcao });
  const letra = getComputedStyle(area).fontFamily; let seta = 0; // seta: até quando a setinha mostra qual é o meu boneco
  requestAnimationFrame(quadro);
  area.mapa = { eu, gente, no, naTela, jogos }; // para os testes

  // ---------- lugares ----------
  const LUGARES = [['Praça', 'praca', COMECO], ['Coreto', 'coreto', [3.6, 4.97]], ['Matriz', 'matriz', [44.56, 24.33]], ...jogos.lugares];
  casca.lugares(LUGARES.map(([nome, foto, p]) => ({ nome, detalhe: '', foto: `img/mapa-lugares/${foto}.webp`, ir: () => saltar(typeof p === 'function' ? p() : p) })));

  // ---------- a agenda ----------
  const bAgenda = casca.item('agenda', 'Agenda', 4), agenda = casca.folha('agenda', 'Agenda da cidade', bAgenda, 'folha-ajuda', null, async () => {
    agenda.corpo.textContent = 'Buscando a agenda…';
    try {
      const agora = horaCerta(), l = (await buscar()).filter(e => e.fim > agora).slice(0, 8); agenda.corpo.textContent = l.length ? '' : 'Nada marcado por enquanto.';
      for (const e of l) { const x = novo('span', '', novo('div', 'linha', agenda.corpo)); novo('b', '', x, e.titulo); novo('small', '', x, [quandoE(e, agora), e.local].filter(Boolean).join(' · ')); }
    } catch { agenda.corpo.textContent = 'A agenda não veio agora.'; }
    const a = novo('a', 'chip', agenda.corpo, 'Agenda completa'); a.href = 'https://slparaitinga.com/agenda.html'; a.target = '_blank'; a.rel = 'noopener';
  });

  // ---------- o telão do coreto: o que alguém pôs para todos; senão, a programação. Cada um pode assistir outro, ou pôr para todos ----------
  const prog = programa(() => {}), bVideo = casca.item('filme', 'Vídeo', 5);
  // o que passa no telão agora: o que alguém pôs para todos, a programação ou os vídeos de fundo
  const oQuePassa = () => { const s = daSala?.v ? (performance.now() - daSala.inicio) / 1000 : 0, dura = daSala?.v && (prog.videos?.find(v => v.youtube === daSala.v)?.dura ?? 3600), deTodos = daSala?.v && s < dura ? { id: daSala.v, s, nome: prog.videos?.find(v => v.youtube === daSala.v)?.nome || 'Vídeo da praça' } : null, noAr = prog.agora(), da = noAr?.video ? noAr : prog.fundo(); return { deTodos, da, passa: deTodos || (da && { id: da.video.youtube, s: da.video.aoVivo ? 0 : da.s, teto: da.video.volume, nome: da.video.nome, vivo: !!da.video.aoVivo }) }; };
  // o rádio dos veículos (brinquedos.js): aqui não há telão tocando o tempo todo, então ele tem um tocador só dele, fora da vista
  { let tocador = null, id = '', teto = 100, passa = null, olhou = -1e9, vigia = 0; const YT = 'https://www.youtube-nocookie.com', olhar = () => { if (performance.now() - olhou > 500) { olhou = performance.now(); passa = oQuePassa().passa; } return passa; };
    const mandar = (func, ...args) => tocador?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), YT), parar = () => { tocador?.remove(); tocador = null; id = ''; };
    const conferir = () => { const p = olhar(); if (!p) { parar(); return; } const v = p.teto ?? 100;
      if (p.id !== id) { parar(); id = p.id; teto = v; tocador = novo('iframe', 'mapa-radio', area); tocador.title = 'Rádio da praça'; tocador.tabIndex = -1; tocador.allow = 'autoplay; encrypted-media'; tocador.referrerPolicy = 'strict-origin-when-cross-origin'; tocador.src = `${YT}/embed/${encodeURIComponent(p.id)}?autoplay=1&playsinline=1&rel=0&controls=0&disablekb=1&enablejsapi=1&mute=${v ? 0 : 1}&origin=${encodeURIComponent(location.origin)}${p.vivo ? '' : `&start=${Math.max(0, Math.floor(p.s))}`}`; }
      else if (!v !== !teto) mandar(v ? 'unMute' : 'mute'); teto = v; mandar('setVolume', v); };
    casca.radio = { get passando() { return !!olhar(); }, get titulo() { return olhar()?.nome || ''; }, ouvir(sim) { clearInterval(vigia); if (!sim) { parar(); return; } video.corpo.textContent = ''; /* a janela do telão não toca junto */ conferir(); vigia = setInterval(conferir, 1000); } }; }
  const video = casca.folha('video', 'No telão do coreto', bVideo, 'folha-video', null, () => {
    video.corpo.textContent = '';
    const { deTodos, da, passa } = oQuePassa(), lista = (prog.videos || []).filter(v => v.visivel);
    if (!passa && !lista.length) { video.corpo.textContent = 'Os vídeos não vieram agora.'; return; }
    const escolha = novo('select', 'mapa-escolha', video.corpo), quadroYT = novo('iframe', '', video.corpo), controle = novo('div', 'projetor-colar projetor-regua', video.corpo), botao = novo('button', 'chip principal', video.corpo, 'Pôr para todos');
    escolha.setAttribute('aria-label', 'Escolher o vídeo'); escolha.add(new Option(passa ? 'Passando agora' : 'Escolha um vídeo', ''));
    for (const v of lista) escolha.add(new Option(v.artista ? `${v.nome} · ${v.artista}` : v.nome, v.youtube));
    quadroYT.title = 'Vídeo do telão'; quadroYT.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; quadroYT.referrerPolicy = 'strict-origin-when-cross-origin';
    const tocar = p => { quadroYT.hidden = !p; if (p) quadroYT.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(p.id)}?autoplay=1&playsinline=1&rel=0&controls=0&disablekb=1&enablejsapi=1&mute=${p.teto === 0 || semSom ? 1 : 0}&origin=${encodeURIComponent(location.origin)}&start=${Math.max(0, Math.floor(p.s))}`; comTeto = !!p && p.teto !== undefined; posto = null; vezes = 0; situacao = null; segundo = dura2 = 0; controle.hidden = !p; mostrar(); };
    // o volume que o administrador escolheu no "Tocar agora": vale também aqui, e muda com o vídeo tocando. Só é mandado ao abrir e quando ele muda: no resto, valem os controles do YouTube
    let comTeto = false, posto = null, vezes = 0; const mandar = (func, ...args) => quadroYT.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com');
    // os controles do YouTube não aparecem (a engrenagem dele muda a velocidade, e não dá para tirar só isso): pausar, régua, som e tela cheia são daqui
    let situacao = null, segundo = 0, dura2 = 0, semSom = false; const YT = 'https://www.youtube-nocookie.com', relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const bPausa = novo('button', 'chip', controle), regua = novo('input', '', controle), tempo = novo('span', '', controle), bSom = novo('button', 'chip', controle), bCheia = novo('button', 'chip', controle, 'Tela cheia');
    regua.type = 'range'; regua.min = 0; regua.step = 1; regua.setAttribute('aria-label', 'Ponto do vídeo'); bCheia.hidden = !document.fullscreenEnabled;
    function mostrar() { const toca = situacao === 1 || situacao === 3; rotular(bPausa, toca ? 'pausar' : 'tocar', toca ? 'Pausar' : 'Tocar'); rotular(bSom, semSom ? 'mudo' : 'som', 'Som'); bSom.setAttribute('aria-pressed', !semSom); regua.hidden = tempo.hidden = !(dura2 > 0) || (!escolha.value && !!da?.video?.aoVivo && !deTodos); if (dura2 > 0) regua.max = dura2; if (document.activeElement !== regua) regua.value = segundo; tempo.textContent = `${relogio(segundo)} / ${relogio(dura2)}`; }
    bPausa.addEventListener('click', () => mandar(situacao === 1 || situacao === 3 ? 'pauseVideo' : 'playVideo'));
    bSom.addEventListener('click', () => { semSom = !semSom; mandar(semSom || (comTeto && !posto) ? 'mute' : 'unMute'); mostrar(); });
    bCheia.addEventListener('click', () => quadroYT.requestFullscreen?.().catch(() => {}));
    regua.addEventListener('change', () => { segundo = +regua.value; mandar('seekTo', segundo, true); regua.blur(); });
    const ouvinte = ev => { if (ev.origin !== YT || ev.source !== quadroYT.contentWindow) return; let i; try { i = JSON.parse(ev.data).info; } catch { return; } if (!i || typeof i !== 'object') return; if (Number.isInteger(i.playerState)) situacao = i.playerState; if (i.duration > 0) dura2 = i.duration; if (Number.isFinite(i.currentTime)) segundo = i.currentTime; mostrar(); };
    addEventListener('message', ouvinte);
    const vigia = setInterval(() => { if (!quadroYT.isConnected) { clearInterval(vigia); removeEventListener('message', ouvinte); return; } if (situacao === null) quadroYT.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT); const v = comTeto ? prog.agora()?.video?.volume : undefined; if (v === undefined) return; if (v !== posto) { vezes = posto === null ? 0 : 5; if (posto !== null) mandar(v && !semSom ? 'unMute' : 'mute'); posto = v; } if (vezes++ < 6) mandar('setVolume', v); }, 1000);
    const outroDono = !!deTodos && daSala.q !== rede.id && gente.has(daSala.q); botao.hidden = true;
    escolha.addEventListener('change', () => { botao.hidden = !escolha.value || outroDono; tocar(escolha.value ? { id: escolha.value, s: 0 } : passa); }); tocar(passa);
    botao.addEventListener('click', () => { daSala = { r: (daSala?.r || 0) + 1, q: rede.id, v: escolha.value, inicio: performance.now() }; rede.passarFilme({ r: daSala.r, q: daSala.q, v: daSala.v, s: 0 }); botao.hidden = true; avisar('No telão para todos.'); });
    if (outroDono) novo('small', '', video.corpo, `${gente.get(daSala.q).perfil.nome || 'Um visitante'} pôs este vídeo; o que você escolher é só para você.`);
  });
  new MutationObserver(() => { if (video.el.hidden) video.corpo.textContent = ''; }).observe(video.el, { attributes: true, attributeFilter: ['hidden'] }); // fechou a janela: o vídeo para

  // ---------- Mais: nome, visual e a volta ao 3D ----------
  const vestir = p => { eu.perfil = comTraje(limparPerfil({ ...p, xerife: 0 })); if (!naCapa) rede.avisar(); }, meu = { get perfil() { return eu.perfil; }, vestir };
  // o retrato em pixels, virando devagar: na abertura e no editor
  const retratar = tela => { tela.width = LARGO; tela.height = ALTO; let pose = 0; const c = tela.getContext('2d'), posar = () => { if (!tela.isConnected) { clearInterval(gira); return; } if (!tela.offsetParent) return; pose++; c.clearRect(0, 0, LARGO, ALTO); tela.classList.toggle('crianca', eu.perfil.crianca === 1); c.drawImage(pessoa(eu.perfil, [0, 0, 0, 2, 1, 2][Math.floor(pose / 8) % 6], pose % 4, false, 0, false), 0, 0); }, gira = setInterval(posar, 160); return () => { pose = 0; posar(); }; };
  const caixa = novo('section', 'vista-perfil', area); caixa.hidden = true; caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-label', 'Seu personagem');
  novo('h2', '', caixa, 'Seu personagem'); novo('p', 'perfil-dica', caixa, 'É o mesmo na praça em pixels e na praça em 3D.');
  const abrirPerfil = sim => { if (sim) { avisarPerfil(); ed.abrir('Pronto'); } caixa.hidden = !sim; area.classList.toggle('no-perfil', sim); };
  let mudouPerfil = () => {}; const ed = editor(caixa, meu, { listar: () => mudouPerfil(), fechar: () => abrirPerfil(false) }), avisarPerfil = janela(area, 'perfil', porFora => { if (!porFora && !caixa.hidden) ed.pronto.click(); });
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && !caixa.hidden) ed.pronto.click(); });
  const provador = novo('canvas', 'mapa-provador'); ed.bloco.prepend(provador); retratar(provador);
  acompanhar(meu, () => caixa.hidden, () => mudouPerfil());
  casca.opcao('pessoa', 'Meu personagem', 'Homem ou mulher, roupa, cabelo e nome', () => abrirPerfil(true));
  opcaoXerife(casca, async () => { vestir(eu.perfil); if (!await rede.xerife()) vestir(eu.perfil); });
  casca.opcao('lugar', 'Voltar à praça em 3D', 'Pode engasgar em aparelho fraco', () => { lembrar('jogo3d-2d', false); location.href = `${location.pathname}?2d=0`; });
  const opSom = casca.opcao('som', 'Sons da praça', som.mudo ? 'Desligados' : 'Ligados', () => { som.mudo = !som.mudo; opSom.querySelector('small').textContent = som.mudo ? 'Desligados' : 'Ligados'; som.acordar(); som.entrar(); });
  novo('div', 'mapa-moldura', area); // o escurinho nas beiradas

  // ---------- a tela de abertura: o nome, o boneco e a praça passando atrás. Recarregou a página: vai direto ----------
  casca.recolher();
  const comecar = () => { naCapa = false; area.classList.remove('na-capa'); olhar = no(eu.p); iris = 0; seta = performance.now() + 7000; rede.entrar(); avisar(matchMedia('(pointer: coarse)').matches ? 'Toque no chão para andar e num banco para sentar.' : 'Clique no chão ou use as setas para andar. Com Shift, corre.'); try { sessionStorage.setItem('jogo3d-capa', '1'); } catch { /* sem armazenamento */ } };
  let viu = false; try { viu = sessionStorage.getItem('jogo3d-capa') === '1'; } catch { /* idem */ }
  if (viu) { comecar(); addEventListener('pointerdown', som.acordar, { once: true }); return; }
  area.classList.add('na-capa');
  const capa = novo('section', 'mapa-capa', area), marca2 = novo('h1', '', capa); novo('small', '', marca2, 'São Luiz do'); novo('span', '', marca2, 'Paraitinga'); novo('p', '', capa, 'A praça, em pixels');
  const ficha = novo('form', 'mapa-ficha', capa), espelho = novo('div', 'mapa-espelho', ficha), menos = novo('button', 'redondo', espelho, '‹'), retrato = novo('canvas', '', espelho), mais = novo('button', 'redondo', espelho, '›'), apelido = novo('input', '', ficha), nota = novo('p', 'mapa-erro', ficha);
  menos.setAttribute('aria-label', 'Visual anterior'); mais.setAttribute('aria-label', 'Outro visual'); apelido.maxLength = MAX_NOME; apelido.placeholder = 'Seu nome'; apelido.value = eu.perfil.nome; apelido.autocomplete = 'off'; apelido.setAttribute('aria-label', 'Seu nome'); novo('button', 'chip principal', ficha, 'Entrar na praça').type = 'submit';
  const legenda = novo('p', 'mapa-legenda'), editar = novo('button', 'chip', null, 'Mudar visual'); espelho.after(legenda, editar); editar.addEventListener('click', () => abrirPerfil(true));
  const visuais = [eu.perfil], posar = retratar(retrato); let qual = 0; const mostrar = () => { legenda.textContent = qual ? 'Outro visual' : jaTinha ? 'Seu personagem da praça' : 'Seu personagem'; menos.disabled = !qual; posar(); }, trocar = () => { eu.perfil = visuais[qual]; mostrar(); }; mostrar();
  mudouPerfil = () => { visuais[qual] = eu.perfil; apelido.value = eu.perfil.nome; mostrar(); };
  menos.addEventListener('click', () => { qual = Math.max(0, qual - 1); trocar(); }); mais.addEventListener('click', () => { if (++qual === visuais.length) visuais.push(comTraje(limparPerfil({ ...sortear(), crianca: eu.perfil.crianca }))); trocar(); });
  ficha.addEventListener('submit', ev => { ev.preventDefault(); const r = conferirNome(apelido.value); if (r.erro) { nota.textContent = r.erro; return; } if (!caixa.hidden) abrirPerfil(false); eu.perfil = limparPerfil({ ...eu.perfil, nome: r.texto }); guardar(eu.perfil); mudouPerfil = () => {}; som.acordar(); setTimeout(som.entrar, 60); capa.remove(); comecar(); });
}
