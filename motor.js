// O som dos brinquedos, feito na hora pelo navegador, sem baixar nada: o ronco do carrinho, a hélice e o vento do aviãozinho, o motor a ar do Fusca, a batida e o toque no chão.
import { rotular } from './icones.js';

const CHAVE = 'praca-brinquedos-mudo', ALTO = .22;
const ler = () => { try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; } };
const gravar = v => { try { localStorage.setItem(CHAVE, v ? '1' : '0'); } catch { /* sem guardar */ } };

const BOXER = 24, MARCHAS = [2, 3.9, 5.8, 11.6]; // Fusca: explosões por segundo na gravação de base, e até que velocidade vai cada marcha
export function motor(caixa) {
  const botao = document.createElement('button'); botao.type = 'button'; botao.className = 'chip voo-som'; botao.setAttribute('aria-label', 'Som'); botao.hidden = true; caixa.append(botao);
  let calado = false, mudo = ler(), ctx = null, geral = null, chiado = null, som = null; // som: o motor que está ligado
  const mostrar = () => { rotular(botao, mudo ? 'mudo' : 'som', 'Som'); botao.setAttribute('aria-pressed', !mudo); botao.title = mudo ? 'Ligar o som' : 'Desligar o som'; };
  const vai = (p, v, s = .08) => p.setTargetAtTime(v, ctx.currentTime, s);
  const volume = () => { if (ctx) vai(geral.gain, mudo || document.hidden ? 0 : ALTO, .04); };
  botao.addEventListener('click', () => { botao.blur(); mudo = !mudo; gravar(mudo); mostrar(); volume(); }); mostrar(); document.addEventListener('visibilitychange', volume);
  function abrir() { // dentro do toque da pessoa: antes disso o navegador não deixa tocar
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx = new A(); geral = ctx.createGain(); geral.gain.value = 0; const freio = ctx.createDynamicsCompressor(); geral.connect(freio).connect(ctx.destination);
      chiado = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume?.().catch?.(() => {}); volume(); return true;
  }
  const onda = (tipo, f, para, g) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = tipo; o.frequency.value = f; v.gain.value = g; o.connect(v).connect(para); o.start(); return o; };
  const filtro = (tipo, f, q, para) => { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(para); return b; };
  function baque(f, forca, dura) { // uma pancada surda
    if (!ctx || mudo) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .4, t + dura); g.gain.setValueAtTime(forca, t); g.gain.exponentialRampToValueAtTime(.001, t + dura); o.connect(g).connect(geral); o.start(t); o.stop(t + dura);
  }
  // O motor do Fusca: quatro cilindros deitados, refrigerados a ar. Cada explosão é um estalo curto, um cilindro mais forte que o outro, e quem dá a voz é o escapamento (os filtros, que não mudam com o giro)
  let explosoes = null;
  function fusca(saida) {
    if (!explosoes) {
      const sr = ctx.sampleRate, n = 48, passo = sr / BOXER, tam = Math.round(n * passo), d = (explosoes = ctx.createBuffer(1, tam, sr)).getChannelData(0), FORCA = [1, .66, .88, .54], ATRASO = [0, .05, -.03, .07];
      for (let k = 0; k < n; k++) { const a = FORCA[k % 4] * (.9 + Math.random() * .2), i0 = Math.round((k + ATRASO[k % 4]) * passo); for (let i = 0; i < sr * .05; i++) { const t = i / sr; d[(i0 + i + tam) % tam] += a * (Math.exp(-t / .0028) * (Math.random() * 2 - 1) * .55 + Math.sin(t * 2 * Math.PI * 92) * Math.exp(-t / .012)); } }
    }
    const src = ctx.createBufferSource(), cano = ctx.createGain(), corpo = ctx.createGain(), T = ctx.currentTime; src.buffer = explosoes; src.loop = true; cano.gain.value = .5; corpo.gain.value = 0; corpo.gain.setValueAtTime(0, T + .62); corpo.gain.linearRampToValueAtTime(1, T + .72); corpo.connect(saida);
    const ganho = (v, para) => { const g = ctx.createGain(); g.gain.value = v; g.connect(para); return g; }; src.connect(filtro('lowpass', 210, .9, ganho(.55, corpo))); src.connect(filtro('bandpass', 430, 4.5, ganho(9, cano))); src.connect(filtro('bandpass', 1050, 3, ganho(6, cano))); cano.connect(corpo); src.start(); // o grave, e o assobio dos dois canos
    const ventoinha = ganho(.02, corpo), zumbe = onda('triangle', 480, ventoinha, 1), ar = ctx.createBufferSource(), sopro = ganho(.03, corpo); ar.buffer = chiado; ar.loop = true; const passa = filtro('bandpass', 1900, .8, sopro); ar.connect(passa); ar.start(); // a ventoinha
    const pneu = ganho(0, saida), risca = ctx.createBufferSource(); risca.buffer = chiado; risca.loop = true; risca.connect(filtro('bandpass', 1600, .6, pneu)); risca.start();
    const arranque = ganho(0, saida), nhe = onda('sawtooth', 150, filtro('bandpass', 700, 1.4, arranque), 1); for (let i = 0; i < 5; i++) { const t = T + .06 + i * .12; arranque.gain.setValueAtTime(.05, t); arranque.gain.linearRampToValueAtTime(.8, t + .05); arranque.gain.linearRampToValueAtTime(.05, t + .115); nhe.frequency.setValueAtTime(125, t); nhe.frequency.linearRampToValueAtTime(175 + i * 6, t + .06); } arranque.gain.linearRampToValueAtTime(0, T + .7); nhe.stop(T + .8); // a partida
    return { fusca: true, saida, src, cano, ventoinha, zumbe, sopro, passa, pneu, fontes: [src, zumbe, ar, risca], giro: .35, marcha: 0, troca: 0, pe: false };
  }
  // o pneu: o cantar de quem derrapa (duas notas quase iguais, tremidas) e o rolar no calçamento, que cresce com a velocidade
  function borracha(saida) {
    const canta = ctx.createGain(), rola = ctx.createGain(), chia = ctx.createBufferSource(); canta.gain.value = rola.gain.value = 0; canta.connect(saida); rola.connect(saida); const passa = filtro('bandpass', 980, 2.2, canta), chao = filtro('lowpass', 240, .8, rola), risca = filtro('bandpass', 1700, .7, canta);
    chia.buffer = chiado; chia.loop = true; chia.connect(chao); const areia = ctx.createGain(); areia.gain.value = .7; chia.connect(areia).connect(risca); chia.start(); const a = onda('sawtooth', 760, passa, .5), b = onda('sawtooth', 787, passa, .4), treme = onda('sine', 17, a.frequency, 26); return { canta, rola, a, b, passa, fontes: [chia, a, b, treme] };
  }
  // o carrinho e o jipe também trocam de marcha: o ronco sobe, cai na troca e sobe de novo
  const LIMITE = [2.6, 5, 7.9, 12];
  function marchar(s, dt, v, acelera) { s.marcha ??= 0; if (s.marcha < 3 && v > LIMITE[s.marcha]) { s.marcha++; s.troca = .16; } else if (s.marcha && v < LIMITE[s.marcha - 1] - .7) s.marcha--; s.troca = Math.max(0, (s.troca || 0) - dt); return s.troca ? .3 : .14 + .72 * v / LIMITE[s.marcha] + (acelera ? .2 : 0); }
  function girar(s, dt, v, acelera, vira) {
    if (s.marcha < 3 && v > MARCHAS[s.marcha]) { s.marcha++; s.troca = .2; } else if (s.marcha && v < MARCHAS[s.marcha - 1] - .6) s.marcha--;
    s.troca = Math.max(0, s.troca - dt); const parado = v < .25 && !acelera, alvo = parado ? 0 : s.troca ? .3 : (.22 + .78 * v / MARCHAS[s.marcha]) * (acelera ? 1 : .82); s.giro += (alvo - s.giro) * Math.min(1, dt * (s.troca ? 9 : 5)); const g = s.giro;
    if (s.pe && !acelera && g > .55 && !calado) for (let i = 0; i < 2; i++) setTimeout(() => som === s && baque(190 - i * 40, .55, .07), 130 + i * 110 + Math.random() * 60); s.pe = acelera; // tirou o pé: estala no escapamento
    vai(s.src.playbackRate, .92 + g * 2.1, .05); vai(s.cano.gain, .6 + g * .25 + (acelera && !s.troca ? .3 : 0)); vai(s.zumbe.frequency, 480 + g * 1100, .06); vai(s.ventoinha.gain, .015 + g * .035); vai(s.sopro.gain, .03 + g * .12); vai(s.passa.frequency, 1700 + g * 1500); vai(s.pneu.gain, Math.max(0, Math.abs(vira) * v / 6.5 - .35) * .5);
  }
  return {
    botao,
    ligar(voa, heli = false, qual = '') {
      if (!abrir()) return; this.desligar(); const saida = ctx.createGain(); saida.gain.value = 0; saida.connect(geral); vai(saida.gain, calado ? 0 : 1, .12); if (qual === 'fusca') { som = fusca(saida); som.pneus = borracha(saida); som.fontes.push(...som.pneus.fontes); botao.hidden = calado; return; }
      const pulso = ctx.createGain(); pulso.gain.value = .55; const abafa = filtro('lowpass', 500, 1.2, pulso); pulso.connect(saida); // o pulso é cada explosão do motor, ou cada pá da hélice
      const base = heli ? 58 : voa ? 88 : qual === 'jipe' ? 36 : 46, tons = voa ? [onda('sawtooth', base, abafa, .5), onda('sawtooth', base * 1.012, abafa, .4), onda('square', base / 2, abafa, .22)] : [onda('sawtooth', base, abafa, .5), onda('square', base * 1.5, abafa, .22), onda('triangle', base / 2, abafa, .6)];
      const bate = onda('sine', voa ? 24 : 13, pulso.gain, heli ? .45 : voa ? .28 : .36), ar = ctx.createBufferSource(), vento = ctx.createGain(); ar.buffer = chiado; ar.loop = true; vento.gain.value = 0; vento.connect(saida); const sopro = filtro('bandpass', voa ? 700 : 1600, .6, vento); ar.connect(sopro); ar.start();
      som = { voa, heli, base, tons, razao: tons.map(o => o.frequency.value / base), bate, abafa, saida, sopro, vento, fontes: [...tons, bate, ar], giro: 0 }; if (!voa) { som.pneus = borracha(saida); som.fontes.push(...som.pneus.fontes); } botao.hidden = calado;
    },
    calar(sim) { calado = sim; botao.hidden = sim || !som; if (som) vai(som.saida.gain, sim ? 0 : 1, .12); }, // com o rádio tocando, o motor fica quieto (batidas e molas continuam)
    // vel em m/s; acelera: o pé no fundo; vira: de -1 a 1; dt em segundos
    quadro(dt, vel, acelera, vira = 0) {
      if (!som) return; const v = Math.abs(vel); if (som.fusca) { girar(som, dt, v, !!acelera, vira); return; } const alvo = som.voa ? .35 + v / 10 * .55 + (acelera ? .15 : 0) : som.heli ? .12 + v / 8.2 * .7 + (acelera ? .25 : 0) : marchar(som, dt, v, acelera);
      som.giro += (alvo - som.giro) * Math.min(1, dt * 5); const g = som.giro, f = som.base * (som.voa ? .75 + g * .7 : .8 + g * 1.7);
      som.tons.forEach((o, i) => vai(o.frequency, f * som.razao[i], .05)); vai(som.bate.frequency, som.heli ? 7 + g * 7 : som.voa ? 14 + g * 20 : 10 + g * 26, .05); vai(som.abafa.frequency, (som.voa ? 380 : 260) + g * 900);
      vai(som.vento.gain, som.voa ? .1 + v / 10 * .35 : Math.max(0, Math.abs(vira) * v / 6.5 - .35) * .5); if (som.voa) vai(som.sopro.frequency, 420 + v * 70); // no carrinho, o sopro é o pneu escorregando na curva
    },
    // desliza: de 0 (agarrado) a 1 (de lado); v: m/s; no ar, 0 e 0
    pneu(desliza, v) { const p = som?.pneus; if (!p) return; vai(p.canta.gain, desliza * .34, desliza ? .03 : .07); vai(p.rola.gain, Math.min(.5, v * .05), .06); const f = 640 + v * 26 + desliza * 90; vai(p.a.frequency, f); vai(p.b.frequency, f * 1.035); vai(p.passa.frequency, f * 1.4); },
    guia(forca) { baque(120, Math.min(1.3, .25 + forca * .2), .14); if (ctx && !mudo) { const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = chiado; g.gain.setValueAtTime(Math.min(.6, forca * .12), t); g.gain.exponentialRampToValueAtTime(.001, t + .09); s.connect(filtro('bandpass', 2400, 1.2, g)); g.connect(geral); s.start(t, Math.random()); s.stop(t + .1); } }, // a pancada seca do pneu no concreto
    tocar(nome) { // os sons do helicóptero: a corda sendo dada, a mola e o ímã que gruda
      if (!ctx || mudo) return; const t = ctx.currentTime, nota = (tipo, em, de, ate, forca, dura) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(de, em); o.frequency.exponentialRampToValueAtTime(ate, em + dura); g.gain.setValueAtTime(forca, em); g.gain.exponentialRampToValueAtTime(.001, em + dura); o.connect(g).connect(geral); o.start(em); o.stop(em + dura); return o; };
      if (nome === 'corda') for (let i = 0; i < 6; i++) { const e = t + i * .11 + (i > 2 ? .1 : 0); nota('square', e, 1500 + i * 90, 500, .35, .035); nota('triangle', e + .02, 420, 220, .4, .05); }
      else if (nome === 'boing') { const o = nota('triangle', t, 170, 420, .9, .6), l = ctx.createOscillator(), f = ctx.createGain(); l.frequency.setValueAtTime(22, t); l.frequency.exponentialRampToValueAtTime(9, t + .6); f.gain.setValueAtTime(90, t); f.gain.exponentialRampToValueAtTime(8, t + .6); l.connect(f).connect(o.frequency); l.start(t); l.stop(t + .6); }
      else if (nome === 'bipe') nota('triangle', t, 660, 655, .7, .22); else if (nome === 'largou') { nota('triangle', t, 1320, 1310, .8, .6); nota('sine', t, 990, 985, .5, .6); } // a corrida
      else for (const [f, q] of [[1870, .5], [2930, .35], [4410, .2]]) nota('sine', t, f, f * .985, q, .35);
    },
    turbo() { // o sopro do turbo
      if (!ctx || mudo || calado) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = chiado; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + .35); f.frequency.exponentialRampToValueAtTime(500, t + 2); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(1, t + .12); g.gain.exponentialRampToValueAtTime(.001, t + 2.1); s.connect(f).connect(g).connect(geral); s.start(t); s.stop(t + 2.15);
    },
    bateu(forca) { if (forca > .8) baque(150, Math.min(1.2, forca * .22), .16); }, pousou() { baque(95, .9, .25); },
    desligar() { botao.hidden = true; if (!som) return; const s = som; som = null; vai(s.saida.gain, 0, .1); for (const o of s.fontes) o.stop(ctx.currentTime + .6); setTimeout(() => s.saida.disconnect(), 800); },
    get saida() { return geral; }, get ligado() { return !!som; },
  };
}
