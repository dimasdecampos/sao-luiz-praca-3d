// O som dos brinquedos, feito na hora pelo navegador, sem baixar nada: o ronco do carrinho, a hélice e o vento do aviãozinho, a batida e o toque no chão.
import { rotular } from './icones.js';

const CHAVE = 'praca-brinquedos-mudo', ALTO = .22;
const ler = () => { try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; } };
const gravar = v => { try { localStorage.setItem(CHAVE, v ? '1' : '0'); } catch { /* sem guardar */ } };

export function motor(caixa) {
  const botao = document.createElement('button'); botao.type = 'button'; botao.className = 'chip voo-som'; botao.setAttribute('aria-label', 'Som'); botao.hidden = true; caixa.append(botao);
  let mudo = ler(), ctx = null, geral = null, chiado = null, som = null; // som: o motor que está ligado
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
  return {
    botao,
    ligar(voa, heli = false) {
      if (!abrir()) return; this.desligar(); const saida = ctx.createGain(); saida.gain.value = 0; saida.connect(geral); vai(saida.gain, 1, .12);
      const pulso = ctx.createGain(); pulso.gain.value = .55; const abafa = filtro('lowpass', 500, 1.2, pulso); pulso.connect(saida); // o pulso é cada explosão do motor, ou cada pá da hélice
      const base = heli ? 58 : voa ? 88 : 46, tons = voa ? [onda('sawtooth', base, abafa, .5), onda('sawtooth', base * 1.012, abafa, .4), onda('square', base / 2, abafa, .22)] : [onda('sawtooth', base, abafa, .5), onda('square', base * 1.5, abafa, .22), onda('triangle', base / 2, abafa, .6)];
      const bate = onda('sine', voa ? 24 : 13, pulso.gain, heli ? .45 : voa ? .28 : .36), ar = ctx.createBufferSource(), vento = ctx.createGain(); ar.buffer = chiado; ar.loop = true; vento.gain.value = 0; vento.connect(saida); const sopro = filtro('bandpass', voa ? 700 : 1600, .6, vento); ar.connect(sopro); ar.start();
      som = { voa, heli, base, tons, razao: tons.map(o => o.frequency.value / base), bate, abafa, saida, sopro, vento, fontes: [...tons, bate, ar], giro: 0 }; botao.hidden = false;
    },
    // vel em m/s; acelera: o pé no fundo; vira: de -1 a 1; dt em segundos
    quadro(dt, vel, acelera, vira = 0) {
      if (!som) return; const v = Math.abs(vel), alvo = som.voa ? .35 + v / 10 * .55 + (acelera ? .15 : 0) : .12 + v / 6.5 * .7 + (acelera ? .25 : 0);
      som.giro += (alvo - som.giro) * Math.min(1, dt * 5); const g = som.giro, f = som.base * (som.voa ? .75 + g * .7 : .8 + g * 1.7);
      som.tons.forEach((o, i) => vai(o.frequency, f * som.razao[i], .05)); vai(som.bate.frequency, som.heli ? 7 + g * 7 : som.voa ? 14 + g * 20 : 10 + g * 26, .05); vai(som.abafa.frequency, (som.voa ? 380 : 260) + g * 900);
      vai(som.vento.gain, som.voa ? .1 + v / 10 * .35 : Math.max(0, Math.abs(vira) * v / 6.5 - .35) * .5); if (som.voa) vai(som.sopro.frequency, 420 + v * 70); // no carrinho, o sopro é o pneu escorregando na curva
    },
    tocar(nome) { // os sons do helicóptero: a corda sendo dada, a mola e o ímã que gruda
      if (!ctx || mudo) return; const t = ctx.currentTime, nota = (tipo, em, de, ate, forca, dura) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(de, em); o.frequency.exponentialRampToValueAtTime(ate, em + dura); g.gain.setValueAtTime(forca, em); g.gain.exponentialRampToValueAtTime(.001, em + dura); o.connect(g).connect(geral); o.start(em); o.stop(em + dura); return o; };
      if (nome === 'corda') for (let i = 0; i < 6; i++) { const e = t + i * .11 + (i > 2 ? .1 : 0); nota('square', e, 1500 + i * 90, 500, .35, .035); nota('triangle', e + .02, 420, 220, .4, .05); }
      else if (nome === 'boing') { const o = nota('triangle', t, 170, 420, .9, .6), l = ctx.createOscillator(), f = ctx.createGain(); l.frequency.setValueAtTime(22, t); l.frequency.exponentialRampToValueAtTime(9, t + .6); f.gain.setValueAtTime(90, t); f.gain.exponentialRampToValueAtTime(8, t + .6); l.connect(f).connect(o.frequency); l.start(t); l.stop(t + .6); }
      else if (nome === 'bipe') nota('triangle', t, 660, 655, .7, .22); else if (nome === 'largou') { nota('triangle', t, 1320, 1310, .8, .6); nota('sine', t, 990, 985, .5, .6); } // a corrida
      else for (const [f, q] of [[1870, .5], [2930, .35], [4410, .2]]) nota('sine', t, f, f * .985, q, .35);
    },
    turbo() { // o sopro do turbo
      if (!ctx || mudo) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = chiado; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + .35); f.frequency.exponentialRampToValueAtTime(500, t + 2); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(1, t + .12); g.gain.exponentialRampToValueAtTime(.001, t + 2.1); s.connect(f).connect(g).connect(geral); s.start(t); s.stop(t + 2.15);
    },
    bateu(forca) { if (forca > .8) baque(150, Math.min(1.2, forca * .22), .16); }, pousou() { baque(95, .9, .25); },
    desligar() { botao.hidden = true; if (!som) return; const s = som; som = null; vai(s.saida.gain, 0, .1); for (const o of s.fontes) o.stop(ctx.currentTime + .6); setTimeout(() => s.saida.disconnect(), 800); },
    get saida() { return geral; }, get ligado() { return !!som; },
  };
}
