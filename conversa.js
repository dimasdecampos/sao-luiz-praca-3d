// Conversa no passeio: chegando perto de alguém aparece "💬 Falar", e a frase escolhida sai num balão sobre o boneco.
// Só frases prontas: pela rede vai o número da frase, nunca um texto.
import * as THREE from 'three';

export const FRASES = ['Oi! 👋', 'Bora pro bloco?', 'Cadê o Juca Teles?', 'Vamos pro coreto?', 'Adorei a fantasia!', 'Me segue!', 'Que calor! 🥵', 'Tchau! 👋', '🎉', '💃', '🎺', '❤️', '😂', '👍'];
const DURA = 5000, INTERVALO = 1500; // ms: quanto o balão fica, e o mínimo entre duas falas

// area: a vista; camada: onde vão os balões; onde(id): posição do boneco (id null = o meu), ou undefined; dizer(n): avisa os outros
export function conversa(area, camada, { onde, dizer }) {
  const novo = (tag, classe, pai, texto = '') => { const el = document.createElement(tag); el.className = classe; el.textContent = texto; if (tag === 'button') el.type = 'button'; pai.append(el); return el; };
  const abrir = novo('button', 'chip vista-falar', area, '💬 Falar'), menu = novo('div', 'vista-frases', area);
  const mostrarMenu = sim => { menu.hidden = !sim; abrir.setAttribute('aria-expanded', sim); };
  abrir.hidden = true; mostrarMenu(false);
  abrir.addEventListener('click', () => mostrarMenu(menu.hidden));
  const baloes = new Map(); // id → { el, ate }
  const apagar = id => { baloes.get(id)?.el.remove(); baloes.delete(id); };
  let ultima = 0;

  function falou(id, n) {
    apagar(id);
    baloes.set(id, { el: novo('div', 'vista-balao', camada, FRASES[n]), ate: performance.now() + DURA });
  }
  FRASES.forEach((frase, n) => novo('button', 'chip', menu, frase).addEventListener('click', () => {
    mostrarMenu(false);
    if (performance.now() - ultima < INTERVALO) return;
    ultima = performance.now(); falou(null, n); dizer(n);
  }));

  const v = new THREE.Vector3();
  return {
    falou,
    // a cada quadro: perto = há alguém ao alcance
    quadro(camera, perto) {
      abrir.hidden = !perto; if (!perto && !menu.hidden) mostrarMenu(false);
      const W = camada.clientWidth, H = camada.clientHeight;
      for (const [id, b] of baloes) {
        const p = onde(id);
        if (!p || performance.now() > b.ate) { apagar(id); continue; }
        v.copy(p); v.y += 2.4; v.project(camera);
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        b.el.hidden = v.z > 1 || x < 0 || x > W || y < 0 || y > H;
        b.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      }
    },
    fechar() { abrir.hidden = true; mostrarMenu(false); for (const id of [...baloes.keys()]) apagar(id); },
  };
}
