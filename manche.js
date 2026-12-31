// Dirigir: com a tela cheia ou deitada, um joystick debaixo do polegar esquerdo; com o celular em pé, inclinando, com um botão só para acelerar. Sem o sensor (computador, ou quem não deu licença), entram as setas na tela; o teclado vale sempre.
import { rotular } from './icones.js';

const GRAU = Math.PI / 180, FOLGA = 4 * GRAU, CHEIO = 26 * GRAU, FOLGA_BICO = 5 * GRAU, CHEIO_BICO = 20 * GRAU, QUIETA = 3 * GRAU; // para subir e descer basta inclinar menos do que para virar
const curva = (a, folga = FOLGA, cheio = CHEIO) => { const m = Math.abs(a); return m < folga ? 0 : Math.sign(a) * Math.min(1, (m - folga) / (cheio - folga)); };

export function manche(casca, teclas) {
  const caixa = document.createElement('div'), preso = new Set(), B = {}; caixa.className = 'voo-manche'; caixa.hidden = true; caixa.setAttribute('role', 'group'); caixa.setAttribute('aria-label', 'Dirigir'); casca.aqui.before(caixa);
  for (const [t, d, nome, texto] of [['e', 'esquerda', 'Virar à esquerda'], ['f', 'cima', 'Subir'], ['t', 'baixo', 'Descer'], ['reto', 'mirar', 'Centralizar: o jeito em que você está segurando passa a ser o reto', 'Centralizar'], ['re', 'baixo', 'Dar ré', 'Ré'], ['cai', 'baixo', 'Descer', 'Descer'], ['truque', 'girar', 'Truque', 'Pirueta'], ['turbo', 'raio', 'Turbo', 'Turbo'], ['acelera', 'tocar', 'Acelerar', 'Acelerar'], ['d', 'direita', 'Virar à direita']]) {
    const b = B[t] = rotular(document.createElement('button'), d, texto); b.type = 'button'; b.className = `chip ${t}`; b.setAttribute('aria-label', nome); caixa.append(b);
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); preso.add(t); try { b.setPointerCapture(ev.pointerId); } catch { /* sem captura */ } });
    for (const q of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(q, () => preso.delete(t)); b.addEventListener('contextmenu', ev => ev.preventDefault());
    b.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); preso.add(t); } }); b.addEventListener('keyup', () => preso.delete(t));
  }
  // o joystick: a bolinha vai com o dedo até a beirada; para cima sobe, para baixo desce (no carrinho, só os lados)
  const base = document.createElement('div'), bola = document.createElement('i'), alav = { x: 0, y: 0 }; base.className = 'joystick'; base.hidden = true; base.setAttribute('role', 'application'); base.setAttribute('aria-label', 'Joystick'); base.append(bola); caixa.prepend(base); let joy = false, dedo = null;
  const mover = ev => { const r = base.getBoundingClientRect(), R = r.width * .36, dx = ev.clientX - r.left - r.width / 2, dy = ev.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; alav.x = dx * k / R; alav.y = dy * k / R; bola.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`; };
  const soltar = () => { dedo = null; alav.x = alav.y = 0; bola.style.transform = ''; base.classList.remove('preso'); };
  base.addEventListener('pointerdown', ev => { if (dedo !== null) return; ev.preventDefault(); dedo = ev.pointerId; base.classList.add('preso'); try { base.setPointerCapture(dedo); } catch { /* sem captura */ } mover(ev); });
  base.addEventListener('pointermove', ev => { if (ev.pointerId === dedo) mover(ev); }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) base.addEventListener(q, ev => { if (ev.pointerId === dedo) soltar(); }); base.addEventListener('contextmenu', ev => ev.preventDefault());
  const eixo = v => { const m = Math.abs(v); return m < .14 ? 0 : Math.sign(v) * ((m - .14) / .86) ** 1.4; }; // folga no meio, fino perto dele e forte na beirada
  let truque = false, ar = false, heli = false, ouvindo = false, sente = false, zero = null, rola = 0, bico = 0, tela = null, firme = 0, mao = null, comeco = 0, antes = 0;
  const centrar = () => { zero = mao = null; comeco = performance.now(); rola = bico = 0; }; B.reto.addEventListener('click', () => { centrar(); B.reto.blur(); });
  // para onde aponta o "para cima" do mundo, visto da tela (já girada): daí saem a inclinação para os lados e a do bico
  const mexeu = ev => {
    if (ev.beta === null || ev.gamma === null) return;
    const b = ev.beta * GRAU, g = ev.gamma * GRAU, a = (screen.orientation?.angle ?? window.orientation ?? 0) * GRAU, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g);
    const sx = x * Math.cos(a) - y * Math.sin(a), sy = x * Math.sin(a) + y * Math.cos(a), r = Math.asin(Math.max(-1, Math.min(1, sx))), p = (Math.atan2(sy, z) + Math.acos(Math.max(-1, Math.min(1, z))) * (sy < 0 ? -1 : 1)) / 2, agora = performance.now(); // o bico: a média das duas contas, porque girar o celular como volante engana uma e tombá-lo engana a outra
    if (tela !== a) { if (tela !== null) firme = agora + 700; tela = a; centrar(); } // virou a tela: espera a mão parar para achar de novo o reto
    if (!sente) { sente = true; botoes(); } if (agora < firme) { rola = bico = 0; comeco = antes = agora; return; }
    if (!zero) { // o reto é o jeito em que a pessoa segura o celular, depois que a mão sossega (ou em um segundo e meio)
      if (!mao || Math.abs(r - mao.r) > QUIETA || Math.abs(p - mao.p) > QUIETA) mao = { r, p, t: agora };
      if (agora - mao.t < 350 && agora - comeco < 1500) return; zero = [r, p]; antes = agora;
    }
    const dt = Math.min(.1, (agora - antes) / 1000), k = 1 - Math.exp(-dt * 14), q = p - zero[1]; antes = agora; rola += (r - zero[0] - rola) * k; bico += (Math.atan2(Math.sin(q), Math.cos(q)) - bico) * k; // sem o tremor da mão
    if (Math.abs(rola) < FOLGA && Math.abs(bico) < FOLGA_BICO) { const d = 1 - Math.exp(-dt / 7); zero[0] += rola * d; zero[1] += bico * d; } // a mão cansa e escorrega: o reto vai atrás, bem devagar, e só dentro da folga; se valesse também na curva, a pessoa inclinaria mais para compensar e o reto fugiria
  };
  const botoes = () => { base.hidden = !joy; B.e.hidden = B.d.hidden = sente || joy; B.f.hidden = B.t.hidden = sente || joy || !ar; B.re.hidden = B.turbo.hidden = ar; B.cai.hidden = !heli; B.reto.hidden = !sente || joy; };
  addEventListener('keydown', ev => { if (ev.code !== 'Space' || caixa.hidden || ev.target.closest?.('input, textarea, button')) return; ev.preventDefault(); preso.add(ar ? 'acelera' : 'turbo'); });
  B.truque.addEventListener('pointerdown', () => { truque = true; }); B.truque.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') truque = !ev.repeat; });
  addEventListener('keydown', ev => { if (caixa.hidden || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest?.('input, textarea, select')) return; if (ev.code === 'KeyQ') truque = true; else if (ev.key === 'Shift' && heli) preso.add('cai'); }); addEventListener('keyup', ev => { if (ev.key === 'Shift') preso.delete('cai'); }); addEventListener('blur', () => preso.clear()); // Q: o truque; no helicóptero, Shift desce
  addEventListener('keyup', ev => { if (ev.code === 'Space') { preso.delete('acelera'); preso.delete('turbo'); } });
  const ouvir = () => { if (!ouvindo && !caixa.hidden && !joy) { ouvindo = true; addEventListener('deviceorientation', mexeu); } };
  let podeSentir = false; // o iPhone deu a licença, ou o aparelho não pede
  return {
    // liga e desliga o joystick; ligado, o giroscópio não manda nada
    alavanca(sim) { if (sim === joy) return; joy = sim; soltar(); if (sim) { removeEventListener('deviceorientation', mexeu); ouvindo = sente = false; } else { centrar(); if (podeSentir) ouvir(); } botoes(); },
    get joystick() { return joy; },
    get sente() { return sente; },
    ligar(voa, paira = false) { // dentro do toque da pessoa: o iPhone só pede a licença assim. paira: o helicóptero, em que inclinar anda e os botões sobem e descem
      ar = voa; heli = paira; truque = false; caixa.classList.toggle('paira', heli); rotular(B.truque, voa ? 'girar' : 'cima', voa ? 'Pirueta' : 'Pulo'); B.truque.title = `${voa ? 'Pirueta' : 'Pulo'} (Q)`; B.truque.setAttribute('aria-label', voa ? 'Pirueta' : 'Pulo; de novo no ar, cambalhota'); rotular(B.acelera, heli ? 'cima' : 'tocar', heli ? 'Subir' : 'Acelerar'); B.acelera.setAttribute('aria-label', heli ? 'Subir' : 'Acelerar'); B.f.setAttribute('aria-label', heli ? 'Ir para a frente' : 'Subir'); B.t.setAttribute('aria-label', heli ? 'Ir para trás' : 'Descer'); tela = null; firme = 0; sente = false; centrar(); preso.clear(); caixa.hidden = false; botoes();
      const D = window.DeviceOrientationEvent; if (heli || !D || !matchMedia('(pointer: coarse)').matches) return;
      if (D.requestPermission) D.requestPermission().then(r => { if (r === 'granted') { podeSentir = true; ouvir(); } }).catch(() => {}); else { podeSentir = true; ouvir(); }
    },
    desligar() { caixa.hidden = true; soltar(); preso.clear(); removeEventListener('deviceorientation', mexeu); ouvindo = sente = false; },
    carga(k, aceso) { const v = `${Math.round(k * 20) * 5}%`; if (B.turbo.dataset.carga !== v + aceso) { B.turbo.dataset.carga = v + aceso; B.turbo.style.setProperty('--carga', v); B.turbo.classList.toggle('aceso', aceso); B.turbo.setAttribute('aria-disabled', !aceso && k < 1); } },
    // vira: 1 à esquerda, -1 à direita; sobe: 1 puxando o celular para si; acelera; re
    ler(soTela) {
      const fez = truque; truque = false; const tem = q => preso.has(q) || (!soTela && teclas.has(q)), lados = (tem('e') ? 1 : 0) - (tem('d') ? 1 : 0), alto = (tem('f') ? 1 : 0) - (tem('t') ? 1 : 0);
      if (heli) { let x = -lados, y = alto; if (!x && !y) { x = alav.x; y = -alav.y; } const m = Math.hypot(x, y), forca = eixo(Math.min(1, m)); return { truque: fez, x: m ? x / m : 0, y: m ? y / m : 0, forca, acelera: preso.has('acelera'), desce: preso.has('cai') }; } // para onde a alavanca aponta na tela (x: direita; y: para longe de quem olha) e com que força
      return { truque: fez, vira: lados || (joy ? -eixo(alav.x) : sente ? curva(rola) : 0), sobe: alto || (joy ? -eixo(alav.y) : sente ? curva(bico, FOLGA_BICO + Math.abs(rola) * .25, CHEIO_BICO + Math.abs(rola) * .25) : 0) /* na curva, é preciso querer mesmo subir ou descer */, acelera: preso.has('acelera') || (!soTela && teclas.has(ar ? 'correr' : 'f')), turbo: !ar && (preso.has('turbo') || (!soTela && teclas.has('correr'))), re: preso.has('re') || (!soTela && teclas.has('t')) };
    },
  };
}
