// Dirigir inclinando o celular, com um botão só para acelerar. Sem o sensor (computador, ou quem não deu licença), entram as setas na tela; o teclado vale sempre.
import { rotular } from './icones.js';

const GRAU = Math.PI / 180, FOLGA = 4 * GRAU, CHEIO = 26 * GRAU, FOLGA_BICO = 3 * GRAU, CHEIO_BICO = 17 * GRAU; // para subir e descer basta inclinar menos do que para virar
const curva = (a, folga = FOLGA, cheio = CHEIO) => { const m = Math.abs(a); return m < folga ? 0 : Math.sign(a) * Math.min(1, (m - folga) / (cheio - folga)); };

export function manche(casca, teclas) {
  const caixa = document.createElement('div'), preso = new Set(), B = {}; caixa.className = 'voo-manche'; caixa.hidden = true; caixa.setAttribute('role', 'group'); caixa.setAttribute('aria-label', 'Dirigir'); casca.aqui.before(caixa);
  for (const [t, d, nome, texto] of [['e', 'esquerda', 'Virar à esquerda'], ['f', 'cima', 'Subir'], ['t', 'baixo', 'Descer'], ['re', 'baixo', 'Dar ré', 'Ré'], ['turbo', 'raio', 'Turbo', 'Turbo'], ['acelera', 'tocar', 'Acelerar', 'Acelerar'], ['d', 'direita', 'Virar à direita']]) {
    const b = B[t] = rotular(document.createElement('button'), d, texto); b.type = 'button'; b.className = `chip ${t}`; b.setAttribute('aria-label', nome); caixa.append(b);
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); preso.add(t); try { b.setPointerCapture(ev.pointerId); } catch { /* sem captura */ } });
    for (const q of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(q, () => preso.delete(t)); b.addEventListener('contextmenu', ev => ev.preventDefault());
    b.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); preso.add(t); } }); b.addEventListener('keyup', () => preso.delete(t));
  }
  let ar = false, ouvindo = false, sente = false, zero = null, rola = 0, bico = 0, tela = null, firme = 0;
  // para onde aponta o "para cima" do mundo, visto da tela (já girada): daí saem a inclinação para os lados e a do bico
  const mexeu = ev => {
    if (ev.beta === null || ev.gamma === null) return;
    const b = ev.beta * GRAU, g = ev.gamma * GRAU, a = (screen.orientation?.angle ?? window.orientation ?? 0) * GRAU, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g);
    const sx = x * Math.cos(a) - y * Math.sin(a), sy = x * Math.sin(a) + y * Math.cos(a), r = Math.asin(Math.max(-1, Math.min(1, sx))), p = Math.atan2(sy, z);
    if (tela !== a) { if (tela !== null) firme = performance.now() + 700; tela = a; zero = null; } // virou a tela: espera a mão parar para achar de novo o reto
    if (performance.now() < firme) { rola = bico = 0; return; }
    if (!zero) zero = [r, p]; // o jeito em que a pessoa segura o celular ao começar é o reto
    rola = r - zero[0]; const q = p - zero[1]; bico = Math.atan2(Math.sin(q), Math.cos(q)); if (!sente) { sente = true; botoes(); }
  };
  const botoes = () => { B.e.hidden = B.d.hidden = sente; B.f.hidden = B.t.hidden = sente || !ar; B.re.hidden = B.turbo.hidden = ar; };
  addEventListener('keydown', ev => { if (ev.code !== 'Space' || caixa.hidden || ev.target.closest?.('input, textarea, button')) return; ev.preventDefault(); preso.add(ar ? 'acelera' : 'turbo'); });
  addEventListener('keyup', ev => { if (ev.code === 'Space') { preso.delete('acelera'); preso.delete('turbo'); } });
  const ouvir = () => { if (!ouvindo && !caixa.hidden) { ouvindo = true; addEventListener('deviceorientation', mexeu); } };
  return {
    get sente() { return sente; },
    ligar(voa) { // dentro do toque da pessoa: o iPhone só pede a licença assim
      ar = voa; zero = tela = null; firme = 0; sente = false; rola = bico = 0; preso.clear(); caixa.hidden = false; botoes();
      const D = window.DeviceOrientationEvent; if (!D || !matchMedia('(pointer: coarse)').matches) return;
      if (D.requestPermission) D.requestPermission().then(r => { if (r === 'granted') ouvir(); }).catch(() => {}); else ouvir();
    },
    desligar() { caixa.hidden = true; preso.clear(); removeEventListener('deviceorientation', mexeu); ouvindo = sente = false; },
    carga(k, aceso) { const v = `${Math.round(k * 20) * 5}%`; if (B.turbo.dataset.carga !== v + aceso) { B.turbo.dataset.carga = v + aceso; B.turbo.style.setProperty('--carga', v); B.turbo.classList.toggle('aceso', aceso); B.turbo.setAttribute('aria-disabled', !aceso && k < 1); } },
    // vira: 1 à esquerda, -1 à direita; sobe: 1 puxando o celular para si; acelera; re
    ler(soTela) {
      const tem = q => preso.has(q) || (!soTela && teclas.has(q)), lados = (tem('e') ? 1 : 0) - (tem('d') ? 1 : 0), alto = (tem('f') ? 1 : 0) - (tem('t') ? 1 : 0);
      return { vira: lados || (sente ? curva(rola) : 0), sobe: alto || (sente ? curva(bico, FOLGA_BICO, CHEIO_BICO) : 0), acelera: preso.has('acelera') || (!soTela && teclas.has(ar ? 'correr' : 'f')), turbo: !ar && (preso.has('turbo') || (!soTela && teclas.has('correr'))), re: preso.has('re') || (!soTela && teclas.has('t')) };
    },
  };
}
