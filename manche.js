// Pilotar: os mesmos comandos no carrinho, no aviãozinho e no helicóptero (pedido do usuário, 31/12/2026). Na mão esquerda, a alavanca: o brinquedo vai para onde
// ela aponta na tela, e quanto mais se empurra, mais depressa. Na direita, dois botões grandes (Subir e Descer, ou Turbo e Ré) e a bolinha do truque.
// O avião é diferente (pedido do usuário, 31/12/2026): só o manche e o acelerador. Manche: para os lados inclina e vira; puxar para trás sobe, empurrar desce. O acelerador
// é um cursor que fica onde se deixa; embaixo de tudo, motor cortado: plana e pousa. Dois toques no manche fazem a pirueta.
// No teclado: setas ou WASD, Espaço (o de cima), Shift (o de baixo) e Q (o truque). No 2D os comandos são outros (mapa-brinquedos.js).
import { rotular } from './icones.js';

const FOLGA = .14, lim = (v, a, b) => Math.min(b, Math.max(a, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));

// Do que se aponta na tela para o que cada brinquedo entende. olhar: o rumo da câmera; L.vira: 1 à esquerda; L.frente: de -1 (ré) a 1.
// guarda: { re, lado }, lembrado de um quadro para o outro, para não ficar trocando de ideia. semRe: o avião, que dá meia-volta
export function apontar(L, rumo, olhar, guarda, { semRe = false, ganho = 2, entra = 2.6, sai = 2.1 } = {}) {
  L.vira = L.frente = 0; if (!L.forca) { guarda.re = false; guarda.lado = 0; return L; }
  const a = Math.atan2(L.x, L.y); guarda.re = !semRe && Math.abs(a) > (guarda.re ? sai : entra);
  let falta = volta(olhar - a + (guarda.re ? Math.PI : 0) - rumo); if (Math.abs(falta) > 2.5 && guarda.lado) falta = Math.abs(falta) * guarda.lado; else guarda.lado = Math.sign(falta); // bem para trás: continua virando para o mesmo lado
  L.vira = lim(falta * ganho, -1, 1); L.frente = L.forca * Math.max(0, Math.cos(falta)) * (guarda.re ? -1 : 1); return L;
}

// O manche do avião: cada eixo por si, com uma folga no meio. L.vira: 1 à esquerda; L.sobe: 1 puxando para trás; L.acelera: o quanto o motor puxa, até 1.
// Sem motor o avião plana e perde altura: puxar tudo só segura a descida. A ponta do acelerador (acima de ESPORTE) é o voo rápido
export const ESPORTE = .8;
export function pilotar(L, gas) {
  const eixo = v => Math.sign(v) * Math.max(0, Math.abs(v) - .1) / .9, motor = Math.min(1, gas / .25);
  L.vira = -eixo(L.x * L.forca); L.sobe = -eixo(L.y * L.forca); L.sobe = L.sobe * (.45 + .55 * motor) - .5 * (1 - motor); L.acelera = gas; return L;
}

const NOMES = {
  aviao: { cima: ['cima', 'Subir'], baixo: ['baixo', 'Descer'], truque: ['girar', 'Pirueta'] },
  heli: { cima: ['cima', 'Subir'], baixo: ['baixo', 'Descer'], truque: ['girar', 'Pirueta'] },
  carro: { cima: ['raio', 'Turbo'], baixo: ['baixo', 'Ré'], truque: ['cima', 'Pulo'] },
};

export function manche(casca, teclas) {
  const caixa = document.createElement('div'), preso = new Set(), B = {}, tecla = new Set(); caixa.className = 'voo-manche comando'; caixa.hidden = true; caixa.setAttribute('role', 'group'); caixa.setAttribute('aria-label', 'Pilotar'); casca.aqui.before(caixa);
  let tipo = 'carro', truque = false; const tremer = ms => { try { navigator.vibrate?.(ms); } catch { /* sem vibração */ } };
  const aceso = () => { for (const q in B) B[q].classList.toggle('apertado', preso.has(q) || tecla.has(q)); }, largar = () => { preso.clear(); tecla.clear(); aceso(); };
  for (const q of ['truque', 'cima', 'baixo']) {
    const b = B[q] = document.createElement('button'); b.type = 'button'; b.className = `chip ${q}`; caixa.append(b);
    const por = () => { if (q === 'truque') truque = true; preso.add(q); aceso(); }, tirar = () => { preso.delete(q); aceso(); };
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); por(); tremer(10); try { b.setPointerCapture(ev.pointerId); } catch { /* sem captura */ } });
    for (const e of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) b.addEventListener(e, tirar); b.addEventListener('contextmenu', ev => ev.preventDefault());
    b.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); if (!ev.repeat) por(); } });
  }

  // a alavanca: a bolinha vai com o dedo até a beirada, e o arco em volta acende para o lado apontado
  const base = document.createElement('div'), arco = document.createElement('b'), bola = document.createElement('i'), alav = { x: 0, y: 0 }; let dedo = null, cheia = false;
  base.className = 'joystick'; base.setAttribute('role', 'application'); base.setAttribute('aria-label', 'Alavanca: aponte para onde quer ir'); base.append(arco, bola); caixa.prepend(base);
  const desenhar = (x, y) => { const m = Math.min(1, Math.hypot(x, y)); base.style.setProperty('--lado', `${(Math.atan2(x, -y) * 180 / Math.PI).toFixed(1)}deg`); base.style.setProperty('--forca', m < FOLGA ? 0 : m.toFixed(2)); };
  const mover = ev => { const r = base.getBoundingClientRect(), R = r.width * .36, dx = ev.clientX - r.left - r.width / 2, dy = ev.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; alav.x = dx * k / R; alav.y = dy * k / R; bola.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`; desenhar(alav.x, alav.y); if (d > R !== cheia) { cheia = d > R; if (cheia) tremer(6); } };
  const soltar = () => { dedo = null; cheia = false; alav.x = alav.y = 0; bola.style.transform = ''; base.classList.remove('preso'); desenhar(0, 0); };
  base.addEventListener('pointerdown', ev => { if (dedo !== null) return; ev.preventDefault(); dedo = ev.pointerId; base.classList.add('preso'); try { base.setPointerCapture(dedo); } catch { /* sem captura */ } mover(ev); });
  base.addEventListener('pointermove', ev => { if (ev.pointerId === dedo) mover(ev); }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) base.addEventListener(q, ev => { if (ev.pointerId === dedo) soltar(); }); base.addEventListener('contextmenu', ev => ev.preventDefault());

  // o acelerador do avião: sobe e desce com o dedo e fica onde ele o deixou
  const gas = document.createElement('div'), punho = document.createElement('i'); let forca_ = 0, noGas = null, relogio = 0;
  gas.className = 'acelerador'; gas.tabIndex = 0; for (const [q, v] of [['role', 'slider'], ['aria-label', 'Acelerador'], ['aria-orientation', 'vertical'], ['aria-valuemin', 0], ['aria-valuemax', 100]]) gas.setAttribute(q, v); gas.append(punho); caixa.append(gas);
  const porGas = v => { v = lim(v, 0, 1); if (v < .05) v = 0; const era = forca_; forca_ = v; gas.style.setProperty('--gas', v.toFixed(3)); gas.classList.toggle('rapido', v > ESPORTE); gas.classList.toggle('cortado', !v); gas.setAttribute('aria-valuenow', Math.round(v * 100)); gas.setAttribute('aria-valuetext', v ? `${Math.round(v * 100)}%` : 'Motor cortado'); return (!era !== !v) || (era > ESPORTE) !== (v > ESPORTE); };
  const levar = ev => { const r = gas.getBoundingClientRect(), meio = punho.offsetHeight / 2 + 5; if (porGas((r.bottom - meio - ev.clientY) / (r.height - meio * 2))) tremer(10); };
  gas.addEventListener('pointerdown', ev => { if (noGas !== null) return; ev.preventDefault(); noGas = ev.pointerId; gas.classList.add('preso'); try { gas.setPointerCapture(noGas); } catch { /* sem captura */ } levar(ev); });
  gas.addEventListener('pointermove', ev => { if (ev.pointerId === noGas) levar(ev); }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) gas.addEventListener(q, ev => { if (ev.pointerId === noGas) { noGas = null; gas.classList.remove('preso'); } }); gas.addEventListener('contextmenu', ev => ev.preventDefault());
  gas.addEventListener('keydown', ev => { const v = { PageUp: forca_ + .2, PageDown: forca_ - .2, Home: 0, End: 1 }[ev.key]; if (v === undefined) return; ev.preventDefault(); porGas(v); }); porGas(0);
  // dois toques curtos no manche: a pirueta, para o lado do segundo toque (embaixo, o looping)
  let desceu = 0, curto = 0; base.addEventListener('pointerdown', ev => { if (tipo !== 'aviao' || ev.pointerId !== dedo) return; desceu = ev.timeStamp; if (desceu - curto < 300) { truque = true; curto = 0; tremer(10); } }); base.addEventListener('pointerup', ev => { curto = ev.timeStamp - desceu < 220 ? ev.timeStamp : 0; });

  // Shift no carrinho também é o turbo: para trás já é a ré
  const qual = ev => (ev.code === 'Space' ? 'cima' : ev.key === 'Shift' ? (tipo === 'carro' ? 'cima' : 'baixo') : null);
  addEventListener('keydown', ev => { if (caixa.hidden || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest?.('input, textarea, select')) return; if (ev.code === 'KeyQ') { if (!ev.repeat) truque = true; return; } const q = qual(ev); if (!q || ev.target.closest?.('button')) return; ev.preventDefault(); tecla.add(q); aceso(); });
  addEventListener('keyup', ev => { if (ev.code === 'Space') tecla.delete('cima'); else if (ev.key === 'Shift') { tecla.delete('cima'); tecla.delete('baixo'); } else return; aceso(); }); addEventListener('blur', () => { largar(); soltar(); });

  let antes = false;
  return {
    get gas() { return forca_; }, set gas(v) { porGas(v); },
    ligar(voa, paira = false) {
      tipo = paira ? 'heli' : voa ? 'aviao' : 'carro'; truque = false; soltar(); largar(); caixa.dataset.tipo = tipo; caixa.hidden = false; relogio = 0; base.setAttribute('aria-label', tipo === 'aviao' ? 'Manche: para os lados vira, para trás sobe, para a frente desce; dois toques, pirueta' : 'Alavanca: aponte para onde quer ir');
      for (const q in B) { const [icone, nome] = NOMES[tipo][q]; rotular(B[q], icone, nome); B[q].setAttribute('aria-label', q === 'truque' && tipo === 'carro' ? 'Pulo; de novo no ar, cambalhota' : nome); B[q].title = `${nome} (${q === 'truque' ? 'Q' : q === 'cima' ? 'Espaço' : tipo === 'carro' ? 'seta para baixo' : 'Shift'})`; }
      if (tipo !== 'carro') { delete B.cima.dataset.carga; B.cima.removeAttribute('aria-disabled'); }
    },
    desligar() { caixa.hidden = true; soltar(); largar(); },
    // o turbo enchendo de novo: o botão mostra quanto falta
    carga(k, solto) { const v = `${Math.round(k * 20) * 5}%`; if (B.cima.dataset.carga !== v + solto) { B.cima.dataset.carga = v + solto; B.cima.style.setProperty('--carga', v); B.cima.classList.toggle('aceso', solto); B.cima.setAttribute('aria-disabled', !solto && k < 1); } },
    // x: direita da tela; y: para longe de quem olha; forca: de 0 a 1
    ler(soTela) {
      const fez = truque, tem = q => !soTela && teclas.has(q), lados = (tem('d') ? 1 : 0) - (tem('e') ? 1 : 0), alto = (tem('f') ? 1 : 0) - (tem('t') ? 1 : 0), porTecla = !!(lados || alto); truque = false;
      if (tipo === 'aviao') { const agora = performance.now(), dt = relogio ? Math.min(.1, (agora - relogio) / 1000) : 0, m = (tecla.has('cima') ? 1 : 0) - (tecla.has('baixo') ? 1 : 0); relogio = agora; if (m && !soTela) porGas(forca_ + m * dt * .9 + (m > 0 && !forca_ ? .05 : 0)); }
      const x = porTecla ? lados : alav.x, y = porTecla ? alto : -alav.y, m = Math.hypot(x, y), forca = m < FOLGA ? 0 : ((Math.min(1, m) - FOLGA) / (1 - FOLGA)) ** 1.3; // folga no meio, fino perto dele e forte na beirada
      if (porTecla || antes) { desenhar(x, -y); antes = porTecla; }
      return { truque: fez, x: m ? x / m : 0, y: m ? y / m : 0, forca, cima: preso.has('cima') || tecla.has('cima'), baixo: preso.has('baixo') || tecla.has('baixo') };
    },
  };
}
